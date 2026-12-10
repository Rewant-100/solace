// =========================================================
//  Daily check-in: mood slider + mood-based tags + booster
// =========================================================
const Checkin = {
  tags: [],
  selected: new Set(),
  slider: null,

  async init() {
    document.getElementById('checkin-date').textContent =
      new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

    this.slider = createMoodSlider(document.getElementById('checkin-slider'), {
      value: 5,
      onChange: (v) => this.onMoodChange(v),
    });

    document.getElementById('feeling-tags').addEventListener('click', (e) => this.toggleTag(e));
    document.getElementById('context-tags').addEventListener('click', (e) => this.toggleTag(e));
    document.getElementById('add-custom-tag').addEventListener('click', () => this.addCustomTag());
    document.getElementById('custom-tag-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.addCustomTag(); }
    });
    document.getElementById('save-checkin').addEventListener('click', () => this.save());

    this.tags = await API.get('/api/mood/tags');
    this.renderTags();
  },

  onMoodChange(v) {
    document.querySelector('.checkin-card').style.setProperty('--tint', moodTint(v));
    this.renderTags();
  },

  // Feeling tags change with the slider: low moods show "Anxious, Lonely…",
  // high moods show "Grateful, Proud…". Selected tags always stay visible.
  renderTags() {
    if (!this.slider) return;
    const band = moodBand(this.slider.value);
    const chip = (t) => `<button type="button" class="chip" data-id="${t.id}" aria-pressed="${this.selected.has(t.id)}">${escapeHtml(t.name)}</button>`;

    const feelings = this.tags.filter((t) => t.kind === 'feeling'
      && (t.group === band || t.group === 'custom' || this.selected.has(t.id)));
    const contexts = this.tags.filter((t) => t.kind === 'context');

    document.getElementById('feeling-tags').innerHTML = feelings.map(chip).join('');
    document.getElementById('context-tags').innerHTML = contexts.map(chip).join('');
  },

  toggleTag(e) {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (this.selected.has(id)) this.selected.delete(id);
    else this.selected.add(id);
    btn.setAttribute('aria-pressed', String(this.selected.has(id)));
  },

  async addCustomTag() {
    const input = document.getElementById('custom-tag-input');
    const name = input.value.trim();
    if (!name) return;
    try {
      const tag = await API.post('/api/mood/tags', { name });
      if (!this.tags.some((t) => t.id === tag.id)) this.tags.push(tag);
      this.selected.add(tag.id);
      input.value = '';
      this.renderTags();
    } catch (err) {
      toast(err.message);
    }
  },

  async save() {
    const btn = document.getElementById('save-checkin');
    btn.disabled = true;
    try {
      const { booster } = await API.post('/api/mood', {
        mood: this.slider.value,
        note: document.getElementById('mood-note').value,
        tagIds: [...this.selected],
      });
      toast('Check-in saved ✨');
      this.selected.clear();
      document.getElementById('mood-note').value = '';
      this.renderTags();
      Tracker.dirty = true;
      this.renderBooster(booster);
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  },

  // The "emotional motivation" card shown after saving
  renderBooster(b) {
    const el = document.getElementById('booster');
    const tips = b.tips.length
      ? `<h3>💡 For what you're dealing with</h3><ul class="tips">${b.tips.map((t) => `<li><strong>${escapeHtml(t.tag)}:</strong> ${escapeHtml(t.tip)}</li>`).join('')}</ul>`
      : '';
    const exercises = b.exercises.map((id) => EXERCISES[id])
      .map((ex, i) => ex && `<button class="btn ghost small" data-ex="${b.exercises[i]}">${ex.emoji} ${ex.title}</button>`)
      .filter(Boolean).join('');

    el.innerHTML = `
      <div class="booster-head">
        <div class="big-emoji burst">${b.emoji}</div>
        <div><h2>${escapeHtml(b.headline)}</h2><p class="muted" style="margin:0">${escapeHtml(b.message)}</p></div>
      </div>
      <blockquote class="affirmation">"${escapeHtml(b.affirmation)}"</blockquote>
      ${tips}
      <h3>🧠 Try one of these</h3>
      <div class="ex-mini">${exercises}</div>
      <div class="row">
        ${b.suggestLift ? '<button class="btn primary" data-go="lift">🚀 Pump up my mood (5 min)</button>' : ''}
        <button class="btn ghost" data-go="chat">💬 Talk it through</button>
        <button class="btn ghost" data-go="tracker">📈 See my trends</button>
      </div>
      ${b.showHelp ? `<div class="help-note">It sounds like things are really heavy right now. You deserve support —
        <button class="link strong" data-help>see people you can talk to today</button>.</div>` : ''}`;
    el.hidden = false;

    el.querySelectorAll('[data-ex]').forEach((btn) => btn.addEventListener('click', () => CBT.open(btn.dataset.ex)));
    el.querySelectorAll('[data-go]').forEach((btn) => btn.addEventListener('click', () => {
      if (btn.dataset.go === 'lift') Lift.start();
      App.go(btn.dataset.go);
    }));
    const help = el.querySelector('[data-help]');
    if (help) help.addEventListener('click', () => App.openHelp());
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
};
