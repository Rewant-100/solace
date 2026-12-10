// =========================================================
//  Mood Lift: a 5-step guided journey from "sad" toward "happy"
//  rate -> breathe -> move -> reframe -> tiny win -> re-rate
// =========================================================
const LIFT_QUOTES = [
  'Small steps still move you forward.',
  "You don't have to feel ready to start.",
  'Every storm runs out of rain.',
  'Be proud of yourself for trying.',
  'Your future self will thank you for this.',
  'Feelings are visitors. Let them come and go.',
  "You've got this — one breath at a time.",
];

const MOVES = ['💃 Dance to one favourite song', '🤸 20 jumping jacks', '🙆 Big full-body stretch',
  '🚪 Step outside for 10 deep breaths', '💧 Splash cold water on your face', '😆 Watch one funny video'];

const Lift = {
  step: 0,
  state: {},
  slider: null,
  breather: null,
  timer: null,

  init() {
    this.start();
  },

  start() {
    this.step = 0;
    this.state = { before: 4 };
    this.render();
  },

  cleanup() {
    clearInterval(this.timer);
    if (this.breather) this.breather.stop();
    this.breather = null;
  },

  next() { this.collect(); this.step += 1; this.render(); },
  back() { this.collect(); this.step -= 1; this.render(); },

  // Read the inputs of the current step into this.state
  collect() {
    const el = document.getElementById('lift');
    if (this.step === 0 && this.slider) this.state.before = this.slider.value;
    if (this.step === 3) {
      this.state.harshThought = el.querySelector('[name=harsh]').value.trim();
      this.state.kindWords = el.querySelector('[name=kind]').value.trim();
    }
    if (this.step === 5 && this.slider) this.state.after = this.slider.value;
  },

  render() {
    this.cleanup();
    const el = document.getElementById('lift');
    const total = 6;
    const progress = this.step < total
      ? `<div class="lift-progress">${Array.from({ length: total }, (_, i) => `<span class="${i <= this.step ? 'on' : ''}"></span>`).join('')}</div>
         <p class="lift-quote">"${pick(LIFT_QUOTES)}"</p>`
      : '';
    const nav = (nextLabel = 'Next →') => `
      <div class="row" style="justify-content:space-between">
        ${this.step > 0 ? '<button class="btn ghost" data-back>← Back</button>' : '<span></span>'}
        <button class="btn primary" data-next>${nextLabel}</button>
      </div>`;

    let html = '';
    switch (this.step) {
      case 0:
        html = `<h2>🚀 Ready for a lift?</h2>
          <p class="muted">A 5-minute guided journey to nudge your mood upward, one small step at a time. No pressure — any movement counts.</p>
          <h3>Where are you right now?</h3><div id="lift-slider"></div>${nav("Let's go →")}`;
        break;
      case 1:
        html = `<h2>Step 1 · Breathe 🫁</h2>
          <p class="muted">Slow breathing tells your nervous system you're safe. Follow the circle for 3 rounds.</p>
          <div id="lift-breather"></div>${nav()}`;
        break;
      case 2:
        html = `<h2>Step 2 · Shake it off ⚡</h2>
          <p class="muted">Emotions live in the body too. Pick one quick move and do it for 60 seconds.</p>
          <div class="choice-group" id="moves">${MOVES.map((mv) =>
            `<button type="button" class="chip" aria-pressed="${this.state.move === mv}" data-value="${mv}">${mv}</button>`).join('')}</div>
          <div class="timer" id="move-timer">1:00</div>
          <div class="row" style="justify-content:center"><button class="btn ghost" id="start-timer">▶ Start 60 seconds</button></div>
          ${nav()}`;
        break;
      case 3:
        html = `<h2>Step 3 · Flip the script 🔄</h2>
          <p class="muted">Our inner critic is often much harsher than we'd ever be to a friend.</p>
          <label>What's one harsh thing your mind is telling you?
            <textarea name="harsh" rows="2" maxlength="500" placeholder="e.g. I'm falling behind everyone else">${escapeHtml(this.state.harshThought || '')}</textarea></label>
          <label>What would you say to your best friend if they felt this way?
            <textarea name="kind" rows="3" maxlength="500" placeholder="e.g. You're doing so much. Everyone moves at their own pace, and you're still learning.">${escapeHtml(this.state.kindWords || '')}</textarea></label>
          <p class="tiny muted">Now read that kind message again, slowly — it's for you. 💜</p>${nav()}`;
        break;
      case 4:
        html = `<h2>Step 4 · Plan one tiny win 🎯</h2>
          <p class="muted">Action creates motivation. Pick one small thing to do in the next hour.</p>
          <div class="choice-group" id="tiny">${ACTIVITIES.map((a) =>
            `<button type="button" class="chip" aria-pressed="${this.state.tinyWin === a}" data-value="${a}">${a}</button>`).join('')}</div>
          ${nav()}`;
        break;
      case 5:
        html = `<h2>Step 5 · Check in again 🌈</h2>
          <p class="muted">You started at ${moodInfo(this.state.before).emoji} ${this.state.before}/10. How do you feel now? Be honest — any answer is okay.</p>
          <div id="lift-slider"></div>${nav('Finish ✨')}`;
        break;
      default:
        html = this.resultHtml();
    }

    el.innerHTML = progress + html;

    // Wire up this step's widgets
    if (this.step === 0) this.slider = createMoodSlider(el.querySelector('#lift-slider'), { value: this.state.before });
    if (this.step === 5) this.slider = createMoodSlider(el.querySelector('#lift-slider'), { value: this.state.after || this.state.before });
    if (this.step === 1) this.breather = createBreather(el.querySelector('#lift-breather'), { rounds: 3 });
    if (this.step === 2) {
      this.bindChoice(el.querySelector('#moves'), 'move');
      el.querySelector('#start-timer').addEventListener('click', () => this.runTimer(60));
    }
    if (this.step === 4) this.bindChoice(el.querySelector('#tiny'), 'tinyWin');

    const nextBtn = el.querySelector('[data-next]');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => (this.step === 5 ? this.finish() : this.next()));
    }
    const backBtn = el.querySelector('[data-back]');
    if (backBtn) backBtn.addEventListener('click', () => this.back());
    if (this.step === 6) this.bindResult(el);
  },

  bindChoice(group, key) {
    group.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      this.state[key] = chip.dataset.value;
      group.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    });
  },

  runTimer(seconds) {
    clearInterval(this.timer);
    const out = document.getElementById('move-timer');
    let left = seconds;
    const show = () => { out.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
    show();
    this.timer = setInterval(() => {
      left -= 1;
      show();
      if (left <= 0) {
        clearInterval(this.timer);
        out.innerHTML = '<span class="burst">🎉 Done!</span>';
      }
    }, 1000);
  },

  async finish() {
    this.collect();
    this.step = 6;
    this.render();
    try {
      await API.post('/api/cbt/journal', {
        exercise: 'mood-lift',
        data: {
          before: this.state.before, after: this.state.after,
          move: this.state.move || '', tinyWin: this.state.tinyWin || '',
          harshThought: this.state.harshThought || '', kindWords: this.state.kindWords || '',
        },
      });
    } catch (err) {
      toast(err.message);
    }
  },

  resultHtml() {
    const { before, after } = this.state;
    const delta = after - before;
    let headline;
    let text;
    if (delta > 0) {
      headline = `You lifted your mood by ${delta} point${delta > 1 ? 's' : ''}!`;
      text = "That's proof your mood can move. Remember what helped today — it's part of your personal toolkit now.";
    } else if (delta === 0) {
      headline = 'Holding steady is still a win 🌊';
      text = 'Feelings move like waves, sometimes slowly. You gave yourself five minutes of care, and that counts.';
    } else {
      headline = 'Thank you for trying 💜';
      text = "Some days are heavier, and that's okay. Talking it through with someone can help when an exercise isn't enough.";
    }
    const recap = [this.state.move && `⚡ ${this.state.move}`, this.state.tinyWin && `🎯 Next up: ${this.state.tinyWin}`]
      .filter(Boolean).map((r) => `<li>${escapeHtml(r)}</li>`).join('');

    return `<div class="lift-result">
      <div class="big-emoji burst" style="font-size:4rem">${moodInfo(before).emoji} → ${moodInfo(after).emoji}</div>
      ${delta > 0 ? `<div class="delta">+${delta}</div>` : ''}
      <h2>${headline}</h2>
      <p class="muted">${text}</p>
      ${recap ? `<ul class="tips" style="text-align:left;display:inline-block">${recap}</ul>` : ''}
      ${this.state.kindWords ? `<blockquote class="affirmation" style="text-align:left">"${escapeHtml(this.state.kindWords)}"</blockquote>` : ''}
      <div class="row" style="justify-content:center">
        <button class="btn primary" data-log>📌 Save as today's check-in</button>
        <button class="btn ghost" data-chat>💬 Talk to Companion</button>
        <button class="btn ghost" data-again>🔁 Do it again</button>
      </div>
      ${after <= 3 ? '<div class="help-note">If you\'re still feeling really low, you deserve support. <button class="link strong" data-help>Find someone to talk to</button>.</div>' : ''}
    </div>`;
  },

  bindResult(el) {
    el.querySelector('[data-log]').addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        await API.post('/api/mood', { mood: this.state.after, note: 'Logged after a Mood Lift session', tagIds: [] });
        Tracker.dirty = true;
        toast('Saved to your mood tracker 📈');
      } catch (err) {
        e.target.disabled = false;
        toast(err.message);
      }
    });
    el.querySelector('[data-chat]').addEventListener('click', () => App.go('chat'));
    el.querySelector('[data-again]').addEventListener('click', () => this.start());
    const help = el.querySelector('[data-help]');
    if (help) help.addEventListener('click', () => App.openHelp());
  },
};
