// =========================================================
//  Shared helpers used by every page section
// =========================================================

// ---- The mood scale (1-10) ----
const MOODS = [
  null,
  { emoji: '😭', label: 'Awful' },
  { emoji: '😢', label: 'Very low' },
  { emoji: '😞', label: 'Low' },
  { emoji: '😕', label: 'Down' },
  { emoji: '😐', label: 'Meh' },
  { emoji: '🙂', label: 'Okay' },
  { emoji: '😊', label: 'Good' },
  { emoji: '😄', label: 'Great' },
  { emoji: '😁', label: 'Awesome' },
  { emoji: '🤩', label: 'Amazing' },
];
const moodInfo = (n) => MOODS[Math.min(10, Math.max(1, Math.round(n)))];
const moodBand = (n) => (n <= 4 ? 'low' : n <= 6 ? 'mid' : 'high');
// Mood colour: cool blue for low moods -> warm gold/green for high moods.
// The CSS mixes it into the card background and the glow behind the emoji.
// One hue per mood step, matching the slider's colour bar (blue -> violet -> pink -> gold -> green).
const MOOD_HUES = [null, 222, 232, 246, 262, 278, 300, 330, 40, 95, 150];
const moodTint = (n) => `hsl(${MOOD_HUES[Math.min(10, Math.max(1, Math.round(n)))]} 78% 62%)`;

// ---- Talking to the backend ----
const API = {
  token: localStorage.getItem('mm_token'),

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('mm_token', token);
    else localStorage.removeItem('mm_token');
  },

  async request(method, url, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }

    // Logged-in token no longer valid -> back to the login screen
    if (res.status === 401 && this.token) {
      this.setToken(null);
      location.reload();
    }
    if (!res.ok) throw new Error((data && data.error) || 'Something went wrong. Please try again.');
    return data;
  },
  get(url) { return this.request('GET', url); },
  post(url, body) { return this.request('POST', url, body || {}); },
  del(url) { return this.request('DELETE', url); },
};

// ---- Small utilities ----
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function toast(message, ms = 2600) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, ms);
}

// Local calendar day, e.g. "2026-12-10"
function dayKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fmtDateTime(iso) {
  return new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ---- Reusable emoji mood slider ----
function createMoodSlider(container, { value = 5, onChange } = {}) {
  container.innerHTML = `
    <div class="mood-slider">
      <div class="mood-face" aria-hidden="true"></div>
      <div class="mood-label"></div>
      <input type="range" class="mood-range" min="1" max="10" step="1" value="${value}" aria-label="Mood from 1 (awful) to 10 (amazing)">
      <div class="range-ends"><span>😭 Awful</span><span>Amazing 🤩</span></div>
    </div>`;
  const face = container.querySelector('.mood-face');
  const label = container.querySelector('.mood-label');
  const input = container.querySelector('input');

  function update() {
    const v = Number(input.value);
    const info = moodInfo(v);
    face.textContent = info.emoji;
    container.style.setProperty('--tint', moodTint(v));
    label.innerHTML = `${info.label} <small>${v}/10</small>`;
    face.classList.remove('pop');
    void face.offsetWidth; // restart the little "pop" animation
    face.classList.add('pop');
    setTimeout(() => face.classList.remove('pop'), 200);
    if (onChange) onChange(v);
  }
  input.addEventListener('input', update);
  update();

  return {
    get value() { return Number(input.value); },
    set value(v) { input.value = v; update(); },
  };
}

// ---- Reusable box-breathing animation (4-4-4-4) ----
function createBreather(container, { rounds = 4, onDone } = {}) {
  container.innerHTML = `
    <div class="breather">
      <div class="breath-circle"><div class="breath-text"><strong>Ready?</strong><span>🫁</span></div></div>
      <div class="breath-count muted">${rounds} rounds · about ${rounds * 16} seconds</div>
      <button type="button" class="btn primary">Start</button>
    </div>`;
  const circle = container.querySelector('.breath-circle');
  const text = container.querySelector('.breath-text');
  const count = container.querySelector('.breath-count');
  const btn = container.querySelector('button');
  const phases = [['Breathe in', 4, true], ['Hold', 4, true], ['Breathe out', 4, false], ['Hold', 4, false]];
  let timer = null;
  let running = false;

  function stop(message = 'Paused') {
    clearTimeout(timer);
    running = false;
    btn.textContent = 'Start';
    circle.classList.remove('grow');
    text.innerHTML = `<strong>${message}</strong><span>🫁</span>`;
  }

  function step(round, phase, secs) {
    if (!running || !container.isConnected) return;
    if (phase === phases.length) { round += 1; phase = 0; }
    if (round >= rounds) {
      running = false;
      btn.textContent = 'Go again';
      circle.classList.remove('grow');
      text.innerHTML = '<strong>Nice work</strong><span>🌿</span>';
      count.textContent = `${rounds} rounds done`;
      if (onDone) onDone(rounds);
      return;
    }
    const [label, length, grow] = phases[phase];
    if (secs === undefined) {
      secs = length;
      circle.style.transitionDuration = `${length}s`;
      circle.classList.toggle('grow', grow);
    }
    text.innerHTML = `<strong>${label}</strong><span>${secs}</span>`;
    count.textContent = `Round ${round + 1} of ${rounds}`;
    timer = setTimeout(() => (secs > 1 ? step(round, phase, secs - 1) : step(round, phase + 1)), 1000);
  }

  btn.addEventListener('click', () => {
    if (running) return stop();
    running = true;
    btn.textContent = 'Stop';
    step(0, 0);
  });

  return { stop };
}
