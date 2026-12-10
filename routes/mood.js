// /api/mood  -> daily check-ins, tags and insights (SQL)
const express = require('express');
const db = require('../db/sql');
const { requireAuth } = require('../lib/auth');
const { buildBooster } = require('../lib/support');

const router = express.Router();
router.use(requireAuth);

// GET /api/mood/tags -> built-in tags + this user's own tags
router.get('/tags', (req, res) => {
  const tags = db.prepare(`
    SELECT id, name, kind, mood_group AS "group"
    FROM tags
    WHERE user_id IS NULL OR user_id = ?
    ORDER BY id`).all(req.user.id);
  res.json(tags);
});

// POST /api/mood/tags  { name } -> create a personal tag
router.post('/tags', (req, res) => {
  const name = String(req.body.name || '').replace(/[|,]/g, ' ').trim().slice(0, 30);
  if (!name) return res.status(400).json({ error: 'Tag name is required.' });

  const existing = db.prepare(`
    SELECT id, name, kind, mood_group AS "group" FROM tags
    WHERE name = ? COLLATE NOCASE AND (user_id IS NULL OR user_id = ?)`).get(name, req.user.id);
  if (existing) return res.json(existing);

  const r = db.prepare(`INSERT INTO tags (name, kind, mood_group, user_id) VALUES (?, 'feeling', 'custom', ?)`)
    .run(name, req.user.id);
  res.status(201).json({ id: Number(r.lastInsertRowid), name, kind: 'feeling', group: 'custom' });
});

// POST /api/mood  { mood: 1-10, note, tagIds: [] } -> save a check-in
router.post('/', (req, res) => {
  const mood = Number(req.body.mood);
  if (!Number.isInteger(mood) || mood < 1 || mood > 10) {
    return res.status(400).json({ error: 'Mood must be a whole number from 1 to 10.' });
  }
  const note = String(req.body.note || '').trim().slice(0, 1000);
  const tagIds = Array.isArray(req.body.tagIds)
    ? [...new Set(req.body.tagIds.map(Number).filter(Number.isInteger))].slice(0, 20)
    : [];

  const createdAt = new Date().toISOString();
  const allowedTag = db.prepare('SELECT id FROM tags WHERE id = ? AND (user_id IS NULL OR user_id = ?)');
  const linkTag = db.prepare('INSERT OR IGNORE INTO entry_tags (entry_id, tag_id) VALUES (?, ?)');

  // A transaction: either everything is saved, or nothing is.
  let entryId;
  db.exec('BEGIN');
  try {
    const r = db.prepare('INSERT INTO mood_entries (user_id, mood, note, created_at) VALUES (?, ?, ?, ?)')
      .run(req.user.id, mood, note, createdAt);
    entryId = Number(r.lastInsertRowid);
    for (const tagId of tagIds) {
      if (allowedTag.get(tagId, req.user.id)) linkTag.run(entryId, tagId);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const tags = db.prepare(`
    SELECT t.name FROM entry_tags et JOIN tags t ON t.id = et.tag_id
    WHERE et.entry_id = ?`).all(entryId).map((t) => t.name);

  res.status(201).json({
    entry: { id: entryId, mood, note, created_at: createdAt, tags },
    booster: buildBooster(mood, tags),
  });
});

// GET /api/mood?days=30 -> check-ins with their tags (newest first)
router.get('/', (req, res) => {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 366);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const rows = db.prepare(`
    SELECT e.id, e.mood, e.note, e.created_at,
           GROUP_CONCAT(t.name, '|') AS tags
    FROM mood_entries e
    LEFT JOIN entry_tags et ON et.entry_id = e.id
    LEFT JOIN tags t        ON t.id = et.tag_id
    WHERE e.user_id = ? AND e.created_at >= ?
    GROUP BY e.id
    ORDER BY e.created_at DESC`).all(req.user.id, since);

  res.json(rows.map((r) => ({ ...r, tags: r.tags ? r.tags.split('|') : [] })));
});

// GET /api/mood/insights -> which tags show up on low vs good days
router.get('/insights', (req, res) => {
  const topTags = db.prepare(`
    SELECT t.name, COUNT(*) AS count
    FROM mood_entries e
    JOIN entry_tags et ON et.entry_id = e.id
    JOIN tags t        ON t.id = et.tag_id
    WHERE e.user_id = ? AND e.mood BETWEEN ? AND ?
    GROUP BY t.id
    ORDER BY count DESC
    LIMIT 6`);
  res.json({
    low: topTags.all(req.user.id, 1, 4),
    high: topTags.all(req.user.id, 7, 10),
  });
});

// DELETE /api/mood/:id
router.delete('/:id', (req, res) => {
  const r = db.prepare('DELETE FROM mood_entries WHERE id = ? AND user_id = ?')
    .run(Number(req.params.id), req.user.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Check-in not found.' });
  res.json({ ok: true });
});

module.exports = router;
