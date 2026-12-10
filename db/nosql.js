// ===============================================================
//  NoSQL database (NeDB) - for FLEXIBLE, DOCUMENT-shaped data
//
//  Why NoSQL here?
//   - Chat messages are a simple stream of documents.
//   - CBT journal entries all have DIFFERENT shapes: a Thought Record
//     has "situation / evidence / balanced thought", a breathing session
//     has "rounds", a Mood Lift has "before / after". A document database
//     stores each one as-is, with no table changes needed.
//
//  NeDB uses the same query style as MongoDB, e.g.
//     journal.findAsync({ userId: 1 }).sort({ createdAt: -1 })
//  so moving to MongoDB later is easy. Data lives in data/*.db files.
// ===============================================================
const path = require('path');
const Datastore = require('@seald-io/nedb');

const dataDir = path.join(__dirname, '..', 'data');

const chats = new Datastore({ filename: path.join(dataDir, 'chats.db'), autoload: true });
const journal = new Datastore({ filename: path.join(dataDir, 'journal.db'), autoload: true });

chats.ensureIndexAsync({ fieldName: 'userId' });
journal.ensureIndexAsync({ fieldName: 'userId' });

module.exports = { chats, journal };
