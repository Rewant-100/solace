// Cleans the Kaggle "Mental Health Conversational Data" intents.json for Solace.
// Usage: node scripts/clean-kaggle-intents.js
// Reads:  datasets/kaggle-original/intents.json   (the untouched download, not loaded by the bot)
// Writes: datasets/intents/kaggle-mental-health.json (loaded by the offline chatbot)
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'datasets', 'kaggle-original', 'intents.json');
const out = path.join(root, 'datasets', 'intents', 'kaggle-mental-health.json');

// Tags that don't fit Solace: the original bot's identity ("Pandora"), an empty pattern,
// and steps of one scripted conversation that make no sense out of context.
const DROP_TAGS = new Set([
  'about', 'creation', 'name', 'location', 'pandora-useful', 'no-response',
  'no-approach', 'learn-more', 'user-agree'
]);
// Patterns that would give a cheerful reply to a neutral "I'm fine", etc.
const DROP_PATTERNS = { happy: ['I\'m fine', 'I feel ok'] };
// Replies that could hurt a struggling student.
const DROP_RESPONSES = {
  jokes: ['mental health is not a joke.'],
  casual: ['Come Come elucidate your thoughts']
};

function fixText(s) {
  return s
    .replace(/Ã¢â‚¬â„¢|â€™/g, "'")       // broken apostrophes from bad encoding
    .replace(/\bPandora\b/g, 'Solace')
    .replace(/\bgeat\b/g, 'great')
    .replace(/That seem awful/g, 'That sounds awful')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const byTag = Object.fromEntries(data.intents.map((i) => [i.tag, i]));

// fact-10 ("What causes mental illness?") was copy-pasted from fact-9; use the matching answer from fact-27.
if (byTag['fact-10'] && byTag['fact-27']) byTag['fact-10'].responses = byTag['fact-27'].responses.slice();

const intents = [];
for (const intent of data.intents) {
  if (DROP_TAGS.has(intent.tag)) continue;
  const dropP = new Set(DROP_PATTERNS[intent.tag] || []);
  const dropR = new Set(DROP_RESPONSES[intent.tag] || []);
  const patterns = intent.patterns.map(fixText).filter((p) => p && !dropP.has(p));
  const responses = intent.responses.map(fixText).filter((r) => r && !dropR.has(r));
  if (!patterns.length) continue;
  // A tag with no replies left (e.g. jokes) still adds example messages; Solace's own file supplies the replies.
  intents.push({ tag: intent.tag, patterns, responses });
}

fs.writeFileSync(out, JSON.stringify({
  source: 'Kaggle: Mental Health Conversational Data by elvis23 (license: Data files (c) Original Authors). Cleaned by scripts/clean-kaggle-intents.js.',
  intents
}, null, 2) + '\n');
console.log(`Kept ${intents.length} of ${data.intents.length} intents -> ${path.relative(root, out)}`);
