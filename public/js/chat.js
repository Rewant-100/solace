// =========================================================
//  AI Companion chat
// =========================================================
const STARTERS = [
  "I'm stressed about exams 😰",
  'I feel lonely on campus',
  "I can't focus on anything",
  "I think I'm burnt out",
  'Something good happened today!',
];

const Chat = {
  loaded: false,
  sending: false,

  init() {
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      input.style.height = '';
      this.send(text);
    });
    // Enter = send, Shift+Enter = new line
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
    });
    // Grow the box as you type
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = `${input.scrollHeight}px`;
    });

    const starters = document.getElementById('starters');
    starters.innerHTML = STARTERS.map((s) => `<button type="button" class="chip">${escapeHtml(s)}</button>`).join('');
    starters.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (chip) this.send(chip.textContent);
    });

    document.getElementById('clear-chat').addEventListener('click', async () => {
      if (!confirm('Clear the whole conversation?')) return;
      await API.del('/api/chat');
      document.getElementById('messages').innerHTML = '';
      document.getElementById('crisis-card').hidden = true;
      this.welcome();
    });

    API.get('/api/chat/status').then((s) => {
      document.getElementById('ai-status').textContent = s.ai
        ? '✨ Powered by Claude. Replies are AI-generated.'
        : '🌙 Offline companion mode. Add a Claude API key for smarter replies.';
    }).catch(() => {});
  },

  async load() {
    if (this.loaded) return;
    try {
      const history = await API.get('/api/chat');
      document.getElementById('messages').innerHTML = '';
      if (!history.length) this.welcome();
      history.forEach((m) => this.add(m.role, m.text));
      document.getElementById('starters').hidden = history.length > 2;
      this.loaded = true;
    } catch (err) {
      toast(err.message);
    }
  },

  welcome() {
    this.add('assistant', "Hi, I'm Solace 🌱 This is a safe space to vent, think out loud, or untangle what's weighing on you. How are you really doing today?");
    document.getElementById('starters').hidden = false;
  },

  add(role, text) {
    const box = document.getElementById('messages');
    const div = document.createElement('div');
    div.className = `msg ${role}`;
    div.innerHTML = escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  },

  async send(text) {
    if (this.sending) return;
    this.sending = true;
    document.getElementById('starters').hidden = true;
    this.add('user', text);
    const typing = this.add('assistant', 'Solace is typing…');
    typing.classList.add('typing');

    try {
      const res = await API.post('/api/chat', { message: text });
      typing.remove();
      this.add('assistant', res.reply);
      if (res.crisis) this.showCrisis();
    } catch (err) {
      typing.remove();
      this.add('assistant', "Sorry, I couldn't respond just now. Please try again in a moment.");
    } finally {
      this.sending = false;
    }
  },

  async showCrisis() {
    const card = document.getElementById('crisis-card');
    const lines = await App.getHelplines();
    card.innerHTML = `<strong>💜 You matter, and help is available right now.</strong>
      If you're thinking about harming yourself, please contact one of these or someone you trust:
      <ul>${lines.slice(0, 4).map((h) => `<li>${App.helplineInline(h)}</li>`).join('')}</ul>
      <button class="link strong" data-all>See all helplines</button>`;
    card.querySelector('[data-all]').addEventListener('click', () => App.openHelp());
    card.hidden = false;
  },
};
