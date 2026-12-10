// ===============================================================
//  SQL database (SQLite) - for STRUCTURED, RELATED data
//
//  Why SQL here? Users, mood check-ins and tags have a fixed shape
//  and clear relationships:
//     users 1 --- * mood_entries * --- * tags
//  SQL lets us JOIN them and run reports like
//  "which tags appear most on my low-mood days?".
//
//  We use node:sqlite, which is built into Node.js (no install needed).
//  The data lives in the file  data/mindmate.sqlite
// ===============================================================
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'mindmate.sqlite'));

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT    NOT NULL,
    created_at    TEXT    NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT    NOT NULL
  );

  CREATE TABLE IF NOT EXISTS mood_entries (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mood       INTEGER NOT NULL CHECK (mood BETWEEN 1 AND 10),
    note       TEXT,
    created_at TEXT    NOT NULL
  );

  -- kind:       'feeling' (how you feel) or 'context' (what it's about)
  -- mood_group: which part of the slider shows this tag: low / mid / high / any / custom
  -- user_id:    NULL for built-in tags, otherwise the user who created it
  CREATE TABLE IF NOT EXISTS tags (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    kind       TEXT    NOT NULL,
    mood_group TEXT    NOT NULL,
    user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE
  );

  -- Many-to-many link table: one check-in can have many tags
  CREATE TABLE IF NOT EXISTS entry_tags (
    entry_id INTEGER NOT NULL REFERENCES mood_entries(id) ON DELETE CASCADE,
    tag_id   INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (entry_id, tag_id)
  );

  CREATE INDEX IF NOT EXISTS idx_entries_user_date ON mood_entries(user_id, created_at);
`);

// ---- Seed the built-in tags the first time the app runs ----
const BUILT_IN_TAGS = {
  feeling: {
    low:  ['Sad', 'Anxious', 'Exam stress', 'Overwhelmed', 'Lonely', 'Homesick', 'Exhausted', 'Burnt out', "Can't sleep", 'Deadline panic', 'Angry', 'Hopeless'],
    mid:  ['Okay', 'Tired', 'Bored', 'Distracted', 'Unmotivated', 'Restless', 'Meh'],
    high: ['Happy', 'Grateful', 'Productive', 'Energized', 'Calm', 'Proud', 'Hopeful', 'Loved', 'Confident'],
  },
  context: {
    any: ['Classes', 'Exams', 'Assignments', 'Friends', 'Family', 'Relationship', 'Roommates', 'Money', 'Sleep', 'Health', 'Career', 'Social media', 'Exercise'],
  },
};

const tagCount = db.prepare('SELECT COUNT(*) AS n FROM tags WHERE user_id IS NULL').get().n;
if (tagCount === 0) {
  const insert = db.prepare('INSERT INTO tags (name, kind, mood_group, user_id) VALUES (?, ?, ?, NULL)');
  db.exec('BEGIN');
  for (const [kind, groups] of Object.entries(BUILT_IN_TAGS)) {
    for (const [group, names] of Object.entries(groups)) {
      for (const name of names) insert.run(name, kind, group);
    }
  }
  db.exec('COMMIT');
}

module.exports = db;
