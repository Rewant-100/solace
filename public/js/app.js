// =========================================================
//  App: login, navigation between sections, helplines
// =========================================================
const VIEWS = ['checkin', 'tracker', 'cbt', 'lift', 'chat'];

const App = {
  current: null,
  started: false,
  helplines: null,

  async boot() {
    this.setupAuth();
    document.querySelectorAll('.tabs button').forEach((b) =>
      b.addEventListener('click', () => this.go(b.dataset.view)));
    document.getElementById('logout').addEventListener('click', () => this.logout());
    document.getElementById('open-help').addEventListener('click', () => this.openHelp());
    document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());

    if (!API.token) return this.showAuth();
    try {
      const me = await API.get('/api/auth/me');
      this.enter(me.username);
    } catch {
      this.showAuth();
    }
  },

  // ---------- login / sign up ----------
  showAuth() {
    document.getElementById('auth-screen').hidden = false;
    document.getElementById('app').hidden = true;
  },

  setupAuth() {
    let mode = 'login';
    const submit = document.getElementById('auth-submit');
    const error = document.getElementById('auth-error');
    const password = document.getElementById('auth-password');

    document.querySelectorAll('.auth-tabs button').forEach((btn) => btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      document.querySelectorAll('.auth-tabs button').forEach((b) => b.classList.toggle('active', b === btn));
      submit.textContent = mode === 'login' ? 'Log in' : 'Create account';
      password.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
      error.hidden = true;
    }));

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      error.hidden = true;
      submit.disabled = true;
      try {
        const res = await API.post(`/api/auth/${mode}`, {
          username: document.getElementById('auth-username').value,
          password: password.value,
        });
        API.setToken(res.token);
        password.value = '';
        this.enter(res.username);
      } catch (err) {
        error.textContent = err.message;
        error.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });
  },

  async logout() {
    try { await API.post('/api/auth/logout'); } catch { /* ignore */ }
    API.setToken(null);
    location.hash = '';
    location.reload();
  },

  enter(username) {
    document.getElementById('auth-screen').hidden = true;
    document.getElementById('app').hidden = false;
    document.getElementById('hello').textContent = username;
    document.getElementById('avatar').textContent = username.charAt(0).toUpperCase();
    const hour = new Date().getHours();
    const part = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    document.getElementById('greeting').textContent = `${part}, ${username}`;

    if (!this.started) {
      this.started = true;
      Checkin.init().catch((err) => toast(err.message));
      Tracker.init();
      CBT.init();
      Lift.init();
      Chat.init();
    }
    const fromUrl = location.hash.slice(1);
    this.go(VIEWS.includes(fromUrl) ? fromUrl : 'checkin');
  },

  // ---------- light / dark theme (remembered in this browser) ----------
  toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('solace_theme', next);
    if (this.current === 'tracker') Tracker.load(); // redraw the chart in the new colours
  },

  // ---------- switching sections ----------
  go(view, { keepPanel = false } = {}) {
    this.current = view;
    VIEWS.forEach((v) => { document.getElementById(`view-${v}`).hidden = v !== view; });
    document.querySelectorAll('.tabs button').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    history.replaceState(null, '', `#${view}`);
    window.scrollTo({ top: 0 });

    if (view === 'tracker') Tracker.load();
    if (view === 'chat') Chat.load();
    if (view === 'cbt' && !keepPanel) CBT.showHome();
  },

  // ---------- helplines ----------
  async getHelplines() {
    if (!this.helplines) this.helplines = await API.get('/api/helplines');
    return this.helplines;
  },

  phoneLink(phone) {
    // Only make it tappable if it's a plain number
    return /^[\d\s+-]+$/.test(phone)
      ? `<a class="phone" href="tel:${phone.replace(/[^\d+]/g, '')}">${escapeHtml(phone)}</a>`
      : `<strong>${escapeHtml(phone)}</strong>`;
  },

  helplineInline(h) {
    const contact = h.phone ? this.phoneLink(h.phone)
      : h.url ? `<a href="${h.url}" target="_blank" rel="noopener">${escapeHtml(h.url)}</a>` : '';
    return `${escapeHtml(h.name)} ${contact ? '— ' + contact : ''}`;
  },

  async openHelp() {
    const lines = await this.getHelplines();
    document.getElementById('helplines').innerHTML = lines.map((h) => `
      <li>
        <div class="region">${escapeHtml(h.region)}</div>
        <div>${escapeHtml(h.name)}</div>
        ${h.phone ? this.phoneLink(h.phone) : ''}
        ${h.alt ? `<span class="muted"> or ${this.phoneLink(h.alt)}</span>` : ''}
        ${h.url ? `<a href="${h.url}" target="_blank" rel="noopener">${escapeHtml(h.url)}</a>` : ''}
      </li>`).join('');
    document.getElementById('help-dialog').showModal();
  },
};

App.boot();
