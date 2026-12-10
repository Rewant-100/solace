// =========================================================
//  CBT Toolkit: exercise definitions + how they're shown
// =========================================================

const DISTORTIONS = [
  { id: 'all-or-nothing', name: 'All-or-nothing thinking', desc: 'Seeing things as total success or total failure.', example: '"If I don\'t get an A, I\'m a failure."' },
  { id: 'catastrophizing', name: 'Catastrophizing', desc: 'Jumping to the worst possible outcome.', example: '"If I bomb this quiz, I\'ll never get a job."' },
  { id: 'mind-reading', name: 'Mind reading', desc: 'Assuming you know what others think.', example: '"My group thinks my ideas are dumb."' },
  { id: 'overgeneralization', name: 'Overgeneralization', desc: 'One event becomes "always" or "never".', example: '"I always mess up presentations."' },
  { id: 'should', name: '"Should" statements', desc: 'Rigid rules about how you must be.', example: '"I should handle all of this without help."' },
  { id: 'labeling', name: 'Labeling', desc: 'Defining yourself by one mistake.', example: '"I\'m so stupid."' },
  { id: 'emotional-reasoning', name: 'Emotional reasoning', desc: 'Treating feelings as facts.', example: '"I feel like a fraud, so I must be one."' },
  { id: 'discounting', name: 'Discounting the positive', desc: 'Brushing off the good things.', example: '"I only passed because it was easy."' },
];

const QUIZ = [
  { thought: "My friend hasn't replied in an hour. They must be annoyed with me.", answer: 'mind-reading' },
  { thought: "I failed one midterm, so I'm going to fail out of college.", answer: 'catastrophizing' },
  { thought: "I got 92% but missed one question. I'm terrible at this.", answer: 'all-or-nothing' },
  { thought: 'I never get anything right.', answer: 'overgeneralization' },
  { thought: "I feel nervous about the interview, so it's definitely going to go badly.", answer: 'emotional-reasoning' },
  { thought: "The professor praised my essay, but she's just being nice.", answer: 'discounting' },
  { thought: 'I should be studying every waking hour.', answer: 'should' },
  { thought: "I forgot the group meeting. I'm such a loser.", answer: 'labeling' },
];

const ACTIVITIES = ['🚶 10-minute walk', '🚿 Take a shower', '📚 Study for just 15 minutes', '🧹 Tidy my desk',
  '📞 Text a friend', '🍎 Eat a proper meal', '🎵 Listen to 3 favourite songs', '☀️ Sit in the sun for 10 min'];

const EXERCISES = {
  'thought-record': {
    title: 'Thought Record', emoji: '📝', minutes: 10,
    goodFor: 'Overthinking, harsh self-talk, exam anxiety',
    intro: 'Catch an upsetting thought, test it like a scientist, and find a more balanced view. This is the core skill of CBT.',
    fields: [
      { key: 'situation', label: 'What happened? (the situation)', type: 'textarea', placeholder: 'e.g. Got my midterm grade back and it was lower than I expected' },
      { key: 'emotion', label: 'What did you feel?', type: 'text', placeholder: 'e.g. anxious, ashamed, frustrated' },
      { key: 'before', label: 'How strong is that feeling? (0–100)', type: 'range', min: 0, max: 100, value: 70 },
      { key: 'thought', label: 'What went through your mind? (the automatic thought)', type: 'textarea', placeholder: "e.g. I'm not smart enough for this major" },
      { key: 'distortion', label: 'Does it match a thinking trap?', type: 'select', options: ['Not sure', ...DISTORTIONS.map((d) => d.name)] },
      { key: 'evidenceFor', label: 'Evidence that supports the thought', type: 'textarea' },
      { key: 'evidenceAgainst', label: "Evidence that doesn't support it", type: 'textarea', placeholder: "e.g. I passed the last two quizzes. One grade isn't the whole course." },
      { key: 'balanced', label: 'A more balanced thought', type: 'textarea', placeholder: 'What would you tell a friend in the same situation?' },
      { key: 'after', label: 'How strong is the feeling now? (0–100)', type: 'range', min: 0, max: 100, value: 50 },
    ],
    summary: (d) => `${d.emotion || 'Feeling'}: ${d.before} → ${d.after}`,
    done: (d) => (d.after < d.before
      ? `Your feeling dropped from ${d.before} to ${d.after}. That's your brain learning thoughts aren't facts. 💪`
      : 'Some thoughts take a few tries to loosen. Coming back to this is how the skill grows. 🌱'),
  },
  distortions: {
    title: 'Spot the Thinking Trap', emoji: '🔍', minutes: 5,
    goodFor: 'Learning the common thinking traps',
    intro: 'Our minds use shortcuts called cognitive distortions. Once you can name them, they lose power. Read the list, then try the quiz.',
    custom: 'quiz',
    summary: (d) => `Quiz score: ${d.score}/${d.total}`,
  },
  breathing: {
    title: 'Box Breathing', emoji: '🫁', minutes: 2,
    goodFor: "Panic, exam nerves, can't sleep",
    intro: "Breathe in for 4, hold 4, out 4, hold 4. Slow breathing switches on your body's calming system. Follow the circle.",
    custom: 'breathing',
    summary: (d) => `${d.rounds} calming rounds`,
  },
  grounding: {
    title: '5-4-3-2-1 Grounding', emoji: '🌿', minutes: 3,
    goodFor: 'Anxiety spirals, racing thoughts',
    intro: 'Anxiety pulls you into the future. Your five senses bring you back to right now. Take your time with each one.',
    fields: [
      { key: 'see', label: '👀 5 things you can see', type: 'textarea' },
      { key: 'touch', label: '✋ 4 things you can touch', type: 'textarea' },
      { key: 'hear', label: '👂 3 things you can hear', type: 'textarea' },
      { key: 'smell', label: '👃 2 things you can smell', type: 'text' },
      { key: 'taste', label: '👅 1 thing you can taste', type: 'text' },
    ],
    summary: () => 'Came back to the present moment',
    done: () => "You just anchored yourself in the present. Notice your breathing — is it a little slower? 🌿",
  },
  'tiny-wins': {
    title: 'Tiny Wins', emoji: '✅', minutes: 5,
    goodFor: 'Low mood, no motivation, burnout',
    intro: "When mood is low we wait to feel motivated, but it works the other way round: small actions come first and motivation follows. This is called behavioural activation.",
    fields: [
      { key: 'activity', label: 'Pick one small, doable activity', type: 'choice', options: ACTIVITIES, allowOther: true },
      { key: 'when', label: 'When will you do it?', type: 'text', placeholder: 'e.g. right after lunch' },
      { key: 'moodNow', label: 'Mood right now (1–10)', type: 'range', min: 1, max: 10, value: 4 },
      { key: 'obstacle', label: 'What might get in the way, and how will you handle it?', type: 'textarea', placeholder: "e.g. I'll want to scroll first, so I'll leave my phone charging in another room" },
    ],
    summary: (d) => `Planned: ${d.activity || 'a tiny win'}`,
    done: (d) => `Plan locked in: ${d.activity || 'your tiny win'}. Small steps really do add up. 🎯`,
  },
  'worry-time': {
    title: 'Worry Sorting', emoji: '🗂️', minutes: 7,
    goodFor: 'Constant worrying, deadline panic',
    intro: "Get the worry out of your head and onto the page. Then decide: can I do something about it? If yes, plan a step. If not, practise letting it go for now.",
    fields: [
      { key: 'worry', label: "What's the worry?", type: 'textarea' },
      { key: 'control', label: 'Can you do something about it right now?', type: 'choice', options: ['Yes, at least partly', 'No, not really'] },
      { key: 'action', label: "If yes: the smallest next step. If no: what can you accept or let go of for today?", type: 'textarea' },
      { key: 'later', label: 'Set a 15-minute "worry time" later today. When?', type: 'text', placeholder: 'e.g. 6:00–6:15 pm' },
    ],
    summary: (d) => (d.worry ? `Worry: ${d.worry.slice(0, 60)}` : 'Sorted a worry'),
    done: () => "Worry sorted. If it comes back before your worry time, tell it: 'Not now, I've scheduled you for later.' 🗂️",
  },
  'three-good-things': {
    title: 'Three Good Things', emoji: '🌟', minutes: 5,
    goodFor: 'Homesickness, burnout, building gratitude',
    intro: "Write down three things that went well today, however small. Done regularly, this is one of the best-studied ways to lift mood.",
    fields: [
      { key: 'good1', label: '1️⃣ Something good that happened', type: 'textarea', placeholder: 'e.g. Had a great chai with my roommate' },
      { key: 'good2', label: '2️⃣ Another good thing', type: 'textarea' },
      { key: 'good3', label: '3️⃣ One more', type: 'textarea' },
      { key: 'why', label: 'Why did one of these happen? What was your part in it?', type: 'textarea' },
    ],
    summary: (d) => d.good1 ? `🌟 ${d.good1.slice(0, 60)}` : 'Three good things',
    done: () => 'Beautiful. Your brain is noticing the good stuff, and that gets easier with practice. 🌟',
  },
};

const CBT = {
  activeBreather: null,

  init() {
    const grid = document.getElementById('exercise-grid');
    grid.innerHTML = Object.entries(EXERCISES).map(([id, ex]) => `
      <button class="ex-card" data-ex="${id}">
        <div class="ex-emoji">${ex.emoji}</div>
        <h3>${ex.title}</h3>
        <p>${ex.goodFor}</p>
        <div class="ex-time">⏱ ${ex.minutes} min</div>
      </button>`).join('');
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-ex]');
      if (card) this.open(card.dataset.ex);
    });
    document.getElementById('journal').addEventListener('click', (e) => this.onJournalClick(e));
  },

  // Show the list of exercises
  showHome() {
    if (this.activeBreather) this.activeBreather.stop();
    document.getElementById('exercise-panel').hidden = true;
    document.getElementById('cbt-home').hidden = false;
    this.loadJournal();
  },

  // Open one exercise (can be called from other sections too)
  open(id) {
    const ex = EXERCISES[id];
    if (!ex) return;
    if (App.current !== 'cbt') App.go('cbt', { keepPanel: true });
    document.getElementById('cbt-home').hidden = true;
    const panel = document.getElementById('exercise-panel');
    panel.hidden = false;
    panel.innerHTML = `
      <button class="link" data-back>← All exercises</button>
      <h1>${ex.emoji} ${ex.title}</h1>
      <div class="ex-intro">${ex.intro}</div>
      <div id="ex-body"></div>`;
    panel.querySelector('[data-back]').addEventListener('click', () => this.showHome());
    const body = panel.querySelector('#ex-body');

    if (ex.custom === 'breathing') this.renderBreathing(body);
    else if (ex.custom === 'quiz') this.renderQuiz(body);
    else this.renderForm(id, ex, body);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  // ---- Generic form-based exercise ----
  renderForm(id, ex, body) {
    body.innerHTML = `<form id="ex-form">${ex.fields.map((f) => this.fieldHtml(f)).join('')}
      <button class="btn primary wide">Save to my journal</button></form>`;
    const form = body.querySelector('form');

    // Live numbers next to range sliders
    form.querySelectorAll('input[type=range]').forEach((r) => {
      r.addEventListener('input', () => { r.nextElementSibling.textContent = r.value; });
    });
    // Choice pills
    form.querySelectorAll('.choice-group').forEach((group) => {
      group.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        group.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {};
      for (const f of ex.fields) {
        if (f.type === 'choice') {
          const chosen = form.querySelector(`[data-choice="${f.key}"] .chip[aria-pressed="true"]`);
          const other = form.querySelector(`[name="${f.key}-other"]`);
          data[f.key] = (other && other.value.trim()) || (chosen ? chosen.dataset.value : '');
        } else {
          const el = form.elements[f.key];
          data[f.key] = f.type === 'range' ? Number(el.value) : el.value.trim();
        }
      }
      if (!Object.values(data).some((v) => v !== '' && typeof v !== 'number')) {
        toast('Write at least a little something first ✍️');
        return;
      }
      await this.save(id, data);
      body.innerHTML = this.doneHtml(ex.done ? ex.done(data) : 'Saved to your journal.');
      this.bindDone(body);
    });
  },

  fieldHtml(f) {
    const label = escapeHtml(f.label);
    const ph = f.placeholder ? `placeholder="${escapeHtml(f.placeholder)}"` : '';
    switch (f.type) {
      case 'textarea':
        return `<label>${label}<textarea name="${f.key}" rows="2" maxlength="2000" ${ph}></textarea></label>`;
      case 'range':
        return `<label>${label}<div class="range-field"><input type="range" name="${f.key}" min="${f.min}" max="${f.max}" value="${f.value}"><output>${f.value}</output></div></label>`;
      case 'select':
        return `<label>${label}<select name="${f.key}">${f.options.map((o) => `<option>${escapeHtml(o)}</option>`).join('')}</select></label>`;
      case 'choice':
        return `<label>${label}<div class="choice-group" data-choice="${f.key}">
          ${f.options.map((o) => `<button type="button" class="chip" aria-pressed="false" data-value="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}
          </div>${f.allowOther ? `<input name="${f.key}-other" placeholder="…or write your own" maxlength="100" style="margin-top:.5rem">` : ''}</label>`;
      default:
        return `<label>${label}<input name="${f.key}" maxlength="300" ${ph}></label>`;
    }
  },

  // ---- Box breathing ----
  renderBreathing(body) {
    this.activeBreather = createBreather(body, {
      rounds: 4,
      onDone: async (rounds) => {
        await this.save('breathing', { rounds });
        toast('Saved to your journal 🌿');
      },
    });
  },

  // ---- Thinking-trap quiz ----
  renderQuiz(body) {
    const questions = [...QUIZ].sort(() => Math.random() - 0.5).slice(0, 5);
    let index = 0;
    let score = 0;

    body.innerHTML = `
      <div class="distortion-list">${DISTORTIONS.map((d) => `
        <div><strong>${d.name}</strong><br><span class="muted">${d.desc}</span><br><em>${d.example}</em></div>`).join('')}
      </div>
      <button class="btn primary wide" data-start>Start the quiz →</button>`;
    body.querySelector('[data-start]').addEventListener('click', () => showQuestion());

    const showQuestion = () => {
      const q = questions[index];
      const others = DISTORTIONS.filter((d) => d.id !== q.answer).sort(() => Math.random() - 0.5).slice(0, 3);
      const options = [DISTORTIONS.find((d) => d.id === q.answer), ...others].sort(() => Math.random() - 0.5);
      body.innerHTML = `
        <p class="muted">Question ${index + 1} of ${questions.length} · Which thinking trap is this?</p>
        <div class="quiz-thought">"${escapeHtml(q.thought)}"</div>
        <div class="quiz-options">${options.map((o) => `<button data-id="${o.id}">${o.name}</button>`).join('')}</div>
        <p id="quiz-feedback"></p>`;
      body.querySelector('.quiz-options').addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const correct = btn.dataset.id === q.answer;
        if (correct) score += 1;
        body.querySelectorAll('.quiz-options button').forEach((b) => {
          b.disabled = true;
          if (b.dataset.id === q.answer) b.classList.add('right');
          else if (b === btn) b.classList.add('wrong');
        });
        const d = DISTORTIONS.find((x) => x.id === q.answer);
        body.querySelector('#quiz-feedback').innerHTML = `
          ${correct ? '✅ Nice spot!' : `💡 This one is <strong>${d.name}</strong>: ${d.desc}`}
          <div class="row"><button class="btn primary small" data-next>${index + 1 < questions.length ? 'Next →' : 'See my score'}</button></div>`;
        body.querySelector('[data-next]').addEventListener('click', async () => {
          index += 1;
          if (index < questions.length) return showQuestion();
          await this.save('distortions', { score, total: questions.length });
          body.innerHTML = this.doneHtml(`You spotted ${score} of ${questions.length} thinking traps! Next time one pops into your head, try naming it. 🔍`);
          this.bindDone(body);
        });
      });
    };
  },

  doneHtml(message) {
    return `<div class="done-box"><div class="big-emoji burst">🎉</div><h2>${escapeHtml(message)}</h2>
      <div class="row" style="justify-content:center">
        <button class="btn ghost" data-home>Back to toolkit</button>
        <button class="btn primary" data-chat>Talk it through 💬</button>
      </div></div>`;
  },

  bindDone(body) {
    body.querySelector('[data-home]').addEventListener('click', () => this.showHome());
    body.querySelector('[data-chat]').addEventListener('click', () => App.go('chat'));
  },

  async save(exercise, data) {
    try {
      await API.post('/api/cbt/journal', { exercise, data });
    } catch (err) {
      toast(err.message);
    }
  },

  // ---- Journal list (stored in the NoSQL database) ----
  async loadJournal() {
    const list = document.getElementById('journal');
    try {
      const docs = await API.get('/api/cbt/journal');
      if (!docs.length) {
        list.innerHTML = '<li class="empty-note">Your completed exercises will appear here.</li>';
        return;
      }
      list.innerHTML = docs.map((doc) => {
        const ex = EXERCISES[doc.exercise];
        const title = ex ? ex.title : 'Mood Lift';
        const emoji = ex ? ex.emoji : '🚀';
        const summary = ex && ex.summary ? ex.summary(doc.data) : `Mood ${doc.data.before} → ${doc.data.after}`;
        return `<li>
          <div class="e-emoji">${emoji}</div>
          <div class="e-body"><strong>${title}</strong>
            <div class="e-meta">${fmtDateTime(doc.createdAt)}</div>
            <div class="e-note">${escapeHtml(summary)}</div></div>
          <button class="del" title="Delete" data-del="${doc._id}">✕</button></li>`;
      }).join('');
    } catch (err) {
      list.innerHTML = `<li class="empty-note">${escapeHtml(err.message)}</li>`;
    }
  },

  async onJournalClick(e) {
    const btn = e.target.closest('[data-del]');
    if (!btn || !confirm('Delete this journal entry?')) return;
    await API.del(`/api/cbt/journal/${encodeURIComponent(btn.dataset.del)}`);
    this.loadJournal();
  },
};
