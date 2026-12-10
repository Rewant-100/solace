// ===============================================================
//  Safety: crisis detection + helplines.
//  IMPORTANT: verify these numbers for your country/campus before
//  sharing the app, and add your college counselling centre.
// ===============================================================

const CRISIS_PATTERNS = [
  /suicid/i,
  /\bkill(ing)?\s*my\s*self\b/i,
  /\bend(ing)?\s+(my\s+life|it\s+all)\b/i,
  /\bwant(ed)?\s+to\s+die\b/i,
  /\b(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+alive|exist)\b/i,
  /\bself[-\s]?harm/i,
  /\b(hurt|hurting|cut|cutting|harm|harming)\s+my\s*self\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bnot\s+worth\s+living\b/i,
  /\bcan'?t\s+go\s+on\b/i,
  /\boverdose\b/i,
];

function detectCrisis(text) {
  return CRISIS_PATTERNS.some((re) => re.test(text));
}

const HELPLINES = [
  { region: 'Emergency', name: 'If you are in immediate danger, call your local emergency number', phone: '112 (India / EU) · 911 (US)' },
  { region: 'India', name: 'Tele-MANAS — Govt. of India mental health helpline (24/7, free)', phone: '14416', alt: '1-800-891-4416' },
  { region: 'India', name: 'iCall (TISS) — free counselling by phone', phone: '9152987821' },
  { region: 'USA', name: '988 Suicide & Crisis Lifeline (24/7, call or text)', phone: '988' },
  { region: 'UK & Ireland', name: 'Samaritans (24/7)', phone: '116 123' },
  { region: 'Anywhere', name: 'Find a free helpline in your country', url: 'https://findahelpline.com' },
  { region: 'Your campus', name: 'Your college counselling centre — ask your student office for the number' },
];

const CRISIS_REPLY =
  "I'm really glad you told me, and I'm so sorry you're carrying this much pain right now. " +
  "What you're feeling matters, and you don't have to face it alone. " +
  'Please reach out to a crisis line or someone you trust right now — the helpline numbers are shown at the top of this chat. ' +
  "If you're in immediate danger, call your local emergency number. Are you safe at this moment?";

module.exports = { detectCrisis, HELPLINES, CRISIS_REPLY };
