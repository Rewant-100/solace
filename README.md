# 🌙 Solace — Mental Health Companion for College Students

A full-stack web app that helps students handle **stress, anxiety and burnout** with:

| Feature | What it does |
|---|---|
| ☀️ **Daily check-in** | Emoji **mood slider (1–10)**. The feeling **tags change with your mood** (low → "Anxious, Lonely, Exam stress…", high → "Grateful, Proud…"). You can pick several, add "what's it about" tags, add your own tags, and write a note. |
| 💪 **Mood booster** | After every check-in: a motivation message, an affirmation, tips matched to your tags, and suggested CBT exercises. |
| 🚀 **Mood Lift** | A 5-step guided journey to "pump up" your mood: breathe → move → flip the script → plan a tiny win → re-rate. It shows how much your mood went up. |
| 🧠 **CBT toolkit** | Thought Record, Spot the Thinking Trap (quiz), Box Breathing (animated), 5-4-3-2-1 Grounding, Tiny Wins (behavioural activation), Worry Sorting, Three Good Things. All saved to your journal. |
| 💬 **AI companion** | An empathetic, CBT-informed chatbot (Claude). It works offline with built-in replies if no API key is set. It detects crisis messages and shows helplines. |
| 📈 **Mood tracker** | Mood-over-time chart with hover details, average, streak, weekly trend, and which tags show up on your low vs. good days. |

---

## 🧱 Tech stack

```
Browser (HTML + CSS + JavaScript)
        │  fetch('/api/...')  JSON
        ▼
Node.js + Express  (server.js, routes/)
        │
        ├──► SQL database (SQLite)  → users, sessions, mood_entries, tags, entry_tags
        │                             (structured data with relationships + reports)
        │
        └──► NoSQL database (NeDB)  → chat messages, CBT journal entries
                                      (flexible documents, each exercise has its own shape)
```

**Why two databases?**
- **SQL** suits data with a fixed shape and relationships. One check-in has many tags and one tag belongs to many check-ins (a *many-to-many* relationship through the `entry_tags` table). SQL can `JOIN` them and answer questions like *"which tags appear most on my low days?"* (see `routes/mood.js` → `/insights`).
- **NoSQL** suits data whose shape varies. A Thought Record has `situation / evidence / balanced thought`, while a breathing session has only `rounds`. Each is stored as its own JSON document, with no table changes needed.

Both databases are files inside the `data/` folder, so **you don't need to install any database server**.
NeDB uses the same query syntax as **MongoDB**, so you can switch to MongoDB later with very few changes.

---

## 🚀 How to run it (step by step)

### 1. Install Node.js (one time)
Download the **LTS** version from https://nodejs.org and install it with the default options.
Or, in PowerShell: `winget install OpenJS.NodeJS.LTS`

Close and reopen your terminal, then check that it worked:
```
node --version     (should print v22.13 or newer, e.g. v24.x)
npm --version
```

### 2. Open the project
In VS Code: **File → Open Folder → `Desktop\mindmate-app`**, then open a terminal (**Terminal → New Terminal**).

### 3. Install the packages
```
npm install
```

### 4. (Optional) Turn on the Claude AI companion
1. Copy `.env.example` and rename the copy to `.env`
2. Get an API key at https://console.anthropic.com → **API Keys**, and paste it:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```
   (Already signed in with `ant auth login`? Set `USE_CLAUDE=true` instead.)
3. Never share or upload your `.env` file. It is already listed in `.gitignore`.

Without a key, the companion still works in **offline mode** with built-in empathetic replies.

### 5. Start the app
```
npm start
```
Open **http://localhost:3000** in your browser and create an account. 🎉

While you are editing code, use `npm run dev` instead. It restarts the server automatically when you save a file.
Stop the server with **Ctrl + C**.

---

## 📁 Project structure

```
mindmate-app/
├── server.js            ← starts Express, connects everything
├── package.json         ← project info + list of packages
├── .env.example         ← settings template (copy to .env)
├── datasets/intents/    ← chatbot training data (add more .json files here)
├── scripts/
│   ├── evaluate-intents.js  ← npm run eval-bot: measures chatbot accuracy
│   └── clean-kaggle-intents.js ← cleans the Kaggle dataset for the bot
├── db/
│   ├── sql.js           ← SQLite: creates tables + built-in tags
│   └── nosql.js         ← NeDB: chats + journal collections
├── routes/              ← the API (backend endpoints)
│   ├── auth.js          ← /api/auth   sign up, log in, log out
│   ├── mood.js          ← /api/mood   check-ins, tags, insights
│   ├── cbt.js           ← /api/cbt    exercise journal
│   └── chat.js          ← /api/chat   AI companion
├── lib/
│   ├── auth.js          ← login tokens + "requireAuth" middleware
│   ├── ai.js            ← talks to Claude (with offline fallback)
│   ├── intentBot.js     ← offline intent-matching chatbot (TF-IDF)
│   ├── fallbackBot.js   ← offline replies: intents first, then keyword rules
│   ├── safety.js        ← crisis detection + helpline numbers
│   └── support.js       ← motivation messages, tips, exercise picks
└── public/              ← the frontend (what the browser loads)
    ├── index.html
    ├── css/style.css
    └── js/
        ├── common.js    ← shared helpers, mood slider, breathing animation
        ├── checkin.js   ← daily check-in + mood booster
        ├── tracker.js   ← stats + SVG chart
        ├── cbt.js       ← CBT exercises
        ├── lift.js      ← Mood Lift journey
        ├── chat.js      ← chat screen
        └── app.js       ← login + navigation (loads last)
```

## 🔌 API reference

| Method | URL | Purpose | Database |
|---|---|---|---|
| POST | `/api/auth/register` | Create account | SQL |
| POST | `/api/auth/login` | Log in → token | SQL |
| GET | `/api/mood/tags` | All tags | SQL |
| POST | `/api/mood` | Save check-in → returns mood booster | SQL |
| GET | `/api/mood?days=30` | Check-ins with tags | SQL (JOIN) |
| GET | `/api/mood/insights` | Top tags on low/good days | SQL (GROUP BY) |
| POST | `/api/cbt/journal` | Save exercise result | NoSQL |
| GET | `/api/cbt/journal` | Journal history | NoSQL |
| POST | `/api/chat` | Send message → AI reply | NoSQL + SQL |
| GET | `/api/helplines` | Crisis helplines | — |

Every endpoint except helplines and log in / sign up needs the header `Authorization: Bearer <token>`.

---

## 🤖 Chatbot dataset (offline mode)

When Claude is not configured, the companion answers from an **intents dataset**: example messages ("patterns") grouped by topic ("tag"), each with replies ("responses").

- Every `.json` file in `datasets/intents/` is loaded and **merged by tag**. Three files are included:
  - `college-students.json` (26 intents written for students)
  - `general-support.json` (35 intents: everyday chat, feelings, and mental-health questions)
  - `kaggle-mental-health.json` (71 intents, a cleaned copy of the Kaggle set below)
- **Kaggle "Mental Health Conversational Data"** (by elvis23). The original download is kept in `datasets/kaggle-original/intents.json`, which the bot does **not** load. `node scripts/clean-kaggle-intents.js` makes the cleaned copy. It removes the old bot's identity ("Pandora"), a scripted conversation and an unkind joke reply, fixes broken characters and a copy-paste error, and stops "I'm fine" from getting a cheerful reply.
  - **License: "Data files © Original Authors".** This is not an open license. Using it on your own computer for a college project is fine, but it is not re-shared, so `.gitignore` keeps both Kaggle files out of GitHub. To use them after cloning: download `intents.json` from Kaggle, put it in `datasets/kaggle-original/`, and run `node scripts/clean-kaggle-intents.js`.
- Measure how well the bot works: `npm run eval-bot`. It runs a leave-one-out accuracy test and shows a table of thresholds. Choose `MIN_SCORE` in `lib/intentBot.js` from that table.
- How it works: TF-IDF over words plus 3-letter word chunks, scored by cosine similarity against each intent. No training step and no Python.
- Safety always comes first. Crisis messages are caught by `lib/safety.js` and the `suicide` intent *before* any dataset reply is used. Negated messages ("not good") are never given cheerful replies.

Order of replies: **Claude** (if configured) → **intents dataset** (if confident) → **keyword rules** → general supportive reply.

## 🛟 Safety notes (please read)
- Solace is a **self-help tool, not therapy**, and the app says so to users.
- `lib/safety.js` checks every chat message for crisis words (suicide, self-harm…) and shows helplines when it finds one. **Check the helpline numbers for your country and add your own college counselling centre** before sharing the app with anyone.
- Passwords are hashed with bcrypt. User-written text is escaped before it is shown, which protects against XSS.
- Before putting this on the internet for real students: use HTTPS, add rate limiting, write a privacy policy, and talk to your campus counselling service.

## 💡 Ideas to build next (good learning projects)
1. Move NoSQL from NeDB to **MongoDB Atlas** (free tier) with the `mongodb` package. The queries look almost the same.
2. Move SQL from SQLite to **PostgreSQL** or **MySQL**.
3. Daily reminder notifications for check-ins.
4. Export your mood history as CSV.
5. Dark mode (all colours are CSS variables at the top of `style.css`).
