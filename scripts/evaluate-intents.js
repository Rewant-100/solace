// ===============================================================
//  How good is the intent chatbot?   Run:  npm run eval-bot
//
//  Leave-one-out test: for every example pattern, we build the index
//  WITHOUT that pattern, then ask the bot to classify it. This is fairer
//  than an 80/20 split when most intents have only a few examples.
// ===============================================================
const { loadIntents, buildIndex, MIN_SCORE } = require('../lib/intentBot');

const intents = loadIntents();
const total = intents.reduce((n, i) => n + i.patterns.length, 0);
console.log(`Loaded ${intents.length} intents with ${total} patterns.\n`);

const results = []; // { ok, score, pattern, expected, got }
for (const intent of intents) {
  if (intent.patterns.length < 2) continue; // can't test an intent with one example
  intent.patterns.forEach((pattern, i) => {
    const others = intents.map((it) => (it.tag === intent.tag
      ? { ...it, patterns: it.patterns.filter((_, j) => j !== i) }
      : it));
    const best = buildIndex(others).best(pattern);
    results.push({
      ok: Boolean(best && best.tag === intent.tag),
      score: best ? best.score : 0,
      pattern, expected: intent.tag, got: best ? best.tag : 'nothing',
    });
  });
}

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '  n/a');
const correct = results.filter((r) => r.ok).length;
console.log(`Accuracy of best guess: ${pct(correct, results.length)} (${correct}/${results.length})\n`);

console.log('Threshold | answered | accurate when answered');
for (const t of [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5]) {
  const answered = results.filter((r) => r.score >= t);
  const good = answered.filter((r) => r.ok).length;
  const mark = t === MIN_SCORE ? '  <- current MIN_SCORE' : '';
  console.log(`   ${t.toFixed(2)}   |  ${pct(answered.length, results.length).padStart(6)} |  ${pct(good, answered.length)}${mark}`);
}
console.log('\n(When the bot is not confident, Solace uses its keyword replies instead.)');

const misses = results.filter((r) => !r.ok);
if (misses.length) {
  console.log(`\nFirst ${Math.min(12, misses.length)} misses:`);
  misses.slice(0, 12).forEach((r) =>
    console.log(`  "${r.pattern}"  expected ${r.expected}, got ${r.got} (${r.score.toFixed(2)})`));
}
