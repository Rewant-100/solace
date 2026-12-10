// Simple token-based login.
// After login the browser stores a random token and sends it as
//   Authorization: Bearer <token>
// on every request. We look the token up in the sessions table.
const crypto = require('crypto');
const db = require('../db/sql');

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)')
    .run(token, userId, new Date().toISOString());
  return token;
}

// Express "middleware": runs before a route and blocks it if not logged in.
function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in.' });

  const user = db.prepare(`
    SELECT u.id, u.username
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ?`).get(token);
  if (!user) return res.status(401).json({ error: 'Your session expired. Please log in again.' });

  req.user = user;
  req.token = token;
  next();
}

module.exports = { createSession, requireAuth };
