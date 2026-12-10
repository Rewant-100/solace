// /api/auth  -> sign up, log in, log out, who am I
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/sql');
const { createSession, requireAuth } = require('../lib/auth');

const router = express.Router();

function readCredentials(body) {
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
    return { error: 'Username must be 3–30 characters: letters, numbers, _ . -' };
  }
  if (password.length < 6) return { error: 'Password must be at least 6 characters.' };
  return { username, password };
}

router.post('/register', async (req, res) => {
  const { username, password, error } = readCredentials(req.body);
  if (error) return res.status(400).json({ error });

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) return res.status(409).json({ error: 'That username is taken.' });

  // Never store plain passwords - store a slow, salted hash instead.
  const hash = await bcrypt.hash(password, 10);
  const result = db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
    .run(username, hash, new Date().toISOString());

  const token = createSession(Number(result.lastInsertRowid));
  res.status(201).json({ token, username });
});

router.post('/login', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Wrong username or password.' });
  }
  res.json({ token: createSession(user.id), username: user.username });
});

router.post('/logout', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(req.token);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ username: req.user.username });
});

module.exports = router;
