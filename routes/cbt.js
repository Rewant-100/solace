// /api/cbt  -> save and list CBT exercise journal entries (NoSQL)
const express = require('express');
const { journal } = require('../db/nosql');
const { requireAuth } = require('../lib/auth');

const router = express.Router();
router.use(requireAuth);

const EXERCISE_IDS = [
  'thought-record', 'distortions', 'breathing', 'grounding',
  'tiny-wins', 'worry-time', 'three-good-things', 'mood-lift',
];

// Keep only simple values (strings / numbers / booleans), trimmed to a sane size.
function cleanData(data) {
  const out = {};
  if (!data || typeof data !== 'object') return out;
  for (const [key, value] of Object.entries(data).slice(0, 30)) {
    if (typeof value === 'string') out[key.slice(0, 40)] = value.slice(0, 2000);
    else if (typeof value === 'number' && Number.isFinite(value)) out[key.slice(0, 40)] = value;
    else if (typeof value === 'boolean') out[key.slice(0, 40)] = value;
  }
  return out;
}

// POST /api/cbt/journal  { exercise, data: {...any shape...} }
router.post('/journal', async (req, res) => {
  const exercise = String(req.body.exercise || '');
  if (!EXERCISE_IDS.includes(exercise)) return res.status(400).json({ error: 'Unknown exercise.' });

  const doc = await journal.insertAsync({
    userId: req.user.id,
    exercise,
    data: cleanData(req.body.data),
    createdAt: new Date(),
  });
  res.status(201).json(doc);
});

// GET /api/cbt/journal -> latest 30 entries
router.get('/journal', async (req, res) => {
  const docs = await journal.findAsync({ userId: req.user.id }).sort({ createdAt: -1 }).limit(30);
  res.json(docs);
});

// DELETE /api/cbt/journal/:id
router.delete('/journal/:id', async (req, res) => {
  const removed = await journal.removeAsync({ _id: req.params.id, userId: req.user.id }, {});
  if (!removed) return res.status(404).json({ error: 'Entry not found.' });
  res.json({ ok: true });
});

module.exports = router;
