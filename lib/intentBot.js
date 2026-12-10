// ===============================================================
//  Intent-matching chatbot (works offline, no training step)
//
//  Same idea as the Kaggle "Chatbot for Mental Health Conversations"
//  notebook: a dataset of intents, each with example user messages
//  (patterns) and replies (responses):
//
//    { "intents": [ { "tag": "sad",
//                     "patterns":  ["I feel down", "I'm so sad"],
//                     "responses": ["I'm sorry you're feeling low..."] } ] }
//
//  We turn every pattern into a TF-IDF vector. When a message comes in,
//  we find the most similar pattern (cosine similarity) and reply with
//  one of that intent's responses.
//
//  Every .json file in datasets/intents/ is loaded and merged by tag,
//  so you can add the Kaggle intents.json next to our starter file.
// ===============================================================
const fs = require('fs');
const path = require('path');

const INTENTS_DIR = path.join(__dirname, '..', 'datasets', 'intents');
// Below this similarity we say "no confident match" and use the keyword replies.
// Chosen with `npm run eval-bot` - re-run it after adding new data.
const MIN_SCORE = 0.4;
// Crisis matching is deliberately more sensitive: a false alarm only shows helplines.
const CRISIS_MIN_SCORE = 0.35;

// Tags in third-party datasets that describe *their* bot (its name,
// creator, location), not Solace. These are skipped.
const SKIP_TAGS = new Set(['name', 'creation', 'about', 'location', 'pandora-useful']);
// If a message matches one of these, treat it as a possible crisis.
const CRISIS_TAGS = new Set(['suicide', 'self-harm']);

// Very common words that carry little meaning. Kept short on purpose:
// words like "you", "who", "what" matter for questions such as "Who are you?"
const STOPWORDS = new Set('a an the is am to of and or it its this that so just really very i im me my about'.split(' '));

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Very small "stemmer": stressed -> stress, exams -> exam, studying -> study
function stem(word) {
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function tokenize(text) {
  return String(text).toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w))
    .map(stem);
}

// Features = whole words + 3-letter chunks of each word ("character trigrams").
// Trigrams let "goodbye" match "bye" and "helpful" match "help", and they
// tolerate typos like "anxeity".
function features(text) {
  const out = [];
  for (const word of tokenize(text)) {
    out.push(`w:${word}`);
    const padded = `#${word}#`;
    for (let i = 0; i + 3 <= padded.length; i += 1) out.push(`c:${padded.slice(i, i + 3)}`);
  }
  return out;
}

// Read every .json file in the folder and merge intents with the same tag.
function loadIntents(dir = INTENTS_DIR) {
  const byTag = new Map();
  if (!fs.existsSync(dir)) return [];

  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    let json;
    try {
      json = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    } catch (err) {
      console.warn(`[intents] Skipping ${file}: ${err.message}`);
      continue;
    }
    const list = Array.isArray(json) ? json : json.intents;
    if (!Array.isArray(list)) {
      console.warn(`[intents] Skipping ${file}: expected { "intents": [...] }`);
      continue;
    }
    for (const item of list) {
      const tag = String(item.tag || '').trim().toLowerCase();
      if (!tag || SKIP_TAGS.has(tag)) continue;
      if (!byTag.has(tag)) byTag.set(tag, { tag, patterns: new Set(), responses: new Set() });
      const entry = byTag.get(tag);
      (item.patterns || []).forEach((p) => typeof p === 'string' && p.trim() && entry.patterns.add(p.trim()));
      (item.responses || []).forEach((r) => typeof r === 'string' && r.trim() && entry.responses.add(r.trim()));
    }
  }

  return [...byTag.values()]
    .map((e) => ({ tag: e.tag, patterns: [...e.patterns], responses: [...e.responses] }))
    .filter((e) => e.patterns.length && e.responses.length);
}

// Build the TF-IDF index from a list of intents.
function buildIndex(intents) {
  const docs = [];
  for (const intent of intents) {
    for (const pattern of intent.patterns) {
      const tokens = features(pattern);
      if (tokens.length) docs.push({ tag: intent.tag, tokens });
    }
  }

  // idf = how rare a word is across all patterns (rare words matter more)
  const df = new Map();
  for (const d of docs) new Set(d.tokens).forEach((t) => df.set(t, (df.get(t) || 0) + 1));
  const idf = (t) => Math.log((docs.length + 1) / ((df.get(t) || 0) + 1)) + 1;

  const vectorize = (tokens) => {
    const v = new Map();
    tokens.forEach((t) => v.set(t, (v.get(t) || 0) + 1));
    let norm = 0;
    for (const [t, tf] of v) { const w = tf * idf(t); v.set(t, w); norm += w * w; }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of v) v.set(t, w / norm);
    return v;
  };
  docs.forEach((d) => { d.vec = vectorize(d.tokens); });

  // One combined "average" vector per intent (its centroid).
  const centroids = new Map();
  for (const d of docs) {
    if (!centroids.has(d.tag)) centroids.set(d.tag, new Map());
    const c = centroids.get(d.tag);
    for (const [t, w] of d.vec) c.set(t, (c.get(t) || 0) + w);
  }
  for (const c of centroids.values()) {
    const norm = Math.sqrt([...c.values()].reduce((s, w) => s + w * w, 0)) || 1;
    for (const [t, w] of c) c.set(t, w / norm);
  }
  const dot = (a, b) => {
    let s = 0;
    for (const [t, w] of a) s += w * (b.get(t) || 0);
    return s;
  };

  const responses = new Map(intents.map((i) => [i.tag, i.responses]));

  return {
    intentCount: intents.length,
    patternCount: docs.length,
    // Best matching tag and its similarity (0..1), or null.
    // Score = average of (closest single example) and (the intent as a whole).
    best(text) {
      const q = vectorize(features(text));
      if (!q.size) return null;
      const closest = new Map();
      for (const d of docs) closest.set(d.tag, Math.max(closest.get(d.tag) || 0, dot(q, d.vec)));
      let best = null;
      for (const [tag, c] of centroids) {
        const score = 0.5 * closest.get(tag) + 0.5 * dot(q, c);
        if (!best || score > best.score) best = { tag, score };
      }
      return best;
    },
    responses: (tag) => responses.get(tag) || [],
  };
}

const index = buildIndex(loadIntents());

// Word matching ignores "not", so "I'm not feeling good" looks like "I'm feeling good".
// Never answer a negated message with a cheerful intent.
const POSITIVE_TAGS = new Set(['happy', 'thanks']);
const NEGATION = /\b(not|no|never|nothing|hardly)\b|n['’]?t\b/i;

// Returns { tag, score, reply } when confident, otherwise null.
function matchIntent(text) {
  const best = index.best(text);
  if (!best || best.score < MIN_SCORE || CRISIS_TAGS.has(best.tag)) return null;
  if (POSITIVE_TAGS.has(best.tag) && NEGATION.test(text)) return null;
  return { ...best, reply: pick(index.responses(best.tag)) };
}

function isCrisisIntent(text) {
  const best = index.best(text);
  return Boolean(best && best.score >= CRISIS_MIN_SCORE && CRISIS_TAGS.has(best.tag));
}

module.exports = {
  matchIntent,
  isCrisisIntent,
  stats: { intents: index.intentCount, patterns: index.patternCount },
  // exported for scripts/evaluate-intents.js
  loadIntents, buildIndex, tokenize, MIN_SCORE, CRISIS_TAGS,
};
