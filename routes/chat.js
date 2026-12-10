// /api/chat  -> empathetic AI companion. Messages are stored in NoSQL.
const express = require('express');
const db = require('../db/sql');
const { chats } = require('../db/nosql');
const { requireAuth } = require('../lib/auth');
const { detectCrisis } = require('../lib/safety');
const { isCrisisIntent } = require('../lib/intentBot');
const ai = require('../lib/ai');

const router = express.Router();
router.use(requireAuth);

router.get('/status', (req, res) => res.json({ ai: ai.isEnabled() }));

// GET /api/chat -> last 50 messages, oldest first
router.get('/', async (req, res) => {
  const docs = await chats.findAsync({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
  res.json(docs.reverse().map((m) => ({ role: m.role, text: m.text, createdAt: m.createdAt })));
});

// POST /api/chat { message } -> { reply, crisis, source }
router.post('/', async (req, res) => {
  const text = String(req.body.message || '').trim().slice(0, 2000);
  if (!text) return res.status(400).json({ error: 'Message is empty.' });

  const userId = req.user.id;
  // Crisis if the keyword check OR the intents dataset flags it
  const crisis = detectCrisis(text) || isCrisisIntent(text);
  const userTime = new Date();
  await chats.insertAsync({ userId, role: 'user', text, createdAt: userTime });

  // Recent conversation (NoSQL) + latest mood check-in (SQL) give the AI context.
  const history = (await chats.findAsync({ userId }).sort({ createdAt: -1 }).limit(20)).reverse();
  const latestMood = db.prepare(`
    SELECT e.mood, e.created_at, GROUP_CONCAT(t.name, ', ') AS tags
    FROM mood_entries e
    LEFT JOIN entry_tags et ON et.entry_id = e.id
    LEFT JOIN tags t        ON t.id = et.tag_id
    WHERE e.user_id = ?
    GROUP BY e.id
    ORDER BY e.created_at DESC
    LIMIT 1`).get(userId);

  const { reply, source } = await ai.getReply({ history, crisis, latestMood });

  await chats.insertAsync({
    userId, role: 'assistant', text: reply,
    createdAt: new Date(Math.max(Date.now(), userTime.getTime() + 1)),
  });
  res.json({ reply, crisis, source });
});

// DELETE /api/chat -> clear conversation
router.delete('/', async (req, res) => {
  await chats.removeAsync({ userId: req.user.id }, { multi: true });
  res.json({ ok: true });
});

module.exports = router;
