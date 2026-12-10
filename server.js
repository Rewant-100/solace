// ===============================================================
//  Solace - main server file
//  Run it with:  npm start   then open http://localhost:3000
// ===============================================================

// 1. Load settings from the .env file into process.env
require('dotenv').config();

const path = require('path');
const express = require('express');

// 2. Open the databases (this also creates the tables the first time)
require('./db/sql');   // SQL  (SQLite)  -> users, mood check-ins, tags
require('./db/nosql'); // NoSQL (NeDB)   -> chat messages, CBT journal

const { HELPLINES } = require('./lib/safety');
const ai = require('./lib/ai');

const app = express();

// 3. Middleware: things that run on every request
app.use(express.json({ limit: '100kb' }));                 // read JSON bodies
app.use(express.static(path.join(__dirname, 'public')));   // serve HTML/CSS/JS

// 4. API routes (the "backend endpoints" the frontend calls with fetch)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/mood', require('./routes/mood'));
app.use('/api/cbt', require('./routes/cbt'));
app.use('/api/chat', require('./routes/chat'));
app.get('/api/helplines', (req, res) => res.json(HELPLINES));

// Unknown API path -> 404 in JSON
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// 5. Error handler: anything that throws ends up here
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🌙 Solace is running at http://localhost:${PORT}`);
  console.log(ai.isEnabled()
    ? '   AI companion: Claude is ON'
    : '   AI companion: offline mode (add ANTHROPIC_API_KEY to .env to use Claude)');
  const { stats } = require('./lib/intentBot');
  console.log(`   Offline intents dataset: ${stats.intents} intents, ${stats.patterns} example messages`);
});
