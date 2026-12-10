// ===============================================================
//  Offline companion: a simple rule-based, empathetic responder.
//  Used when Claude isn't configured or can't be reached.
//  Each rule = keywords to look for + possible replies.
// ===============================================================

const { matchIntent } = require('./intentBot');

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const RULES = [
  {
    match: /\b(exams?|tests?|midterms?|finals?|quiz(zes)?|grades?|gpa|marks?|study|studying)\b/i,
    replies: [
      "Exam pressure is so real, and it makes sense you're feeling it. Sometimes our brain jumps from 'this exam is hard' to 'my whole future depends on it'. What's the very next topic you could spend 25 minutes on? Box Breathing first might help settle your nerves.",
      "It sounds like this exam is weighing on you. One grade is one data point, not a verdict on who you are. Want to try a Thought Record on the worry that's loudest right now?",
    ],
  },
  {
    match: /\b(deadlines?|assignments?|due|projects?|essays?|homework)\b/i,
    replies: [
      "Deadlines piling up can make everything feel urgent at once. Let's shrink it: what's one piece you could finish in the next 30 minutes? Tiny Wins is great for exactly this.",
      "That sounds like a lot on your plate. Would it help to list everything, then pick just the one task that matters most today? Asking for an extension early is also completely okay.",
    ],
  },
  {
    match: /\b(anxious|anxiety|panic|nervous|worried|worry|scared|overthink|stress)/i,
    replies: [
      "Anxiety can make everything feel urgent and scary. Let's slow down together: try breathing in for 4, holding for 4, and out for 4. What's the worry that keeps looping right now?",
      "That anxious feeling is your body trying to protect you, even if it's overdoing it. The 5-4-3-2-1 Grounding exercise can bring you back to the present. What do you think is fuelling the worry most?",
    ],
  },
  {
    match: /\b(lonely|alone|isolated|no friends|left out|homesick|miss (home|my family))\b/i,
    replies: [
      "Feeling lonely at college is far more common than it looks from the outside — everyone's highlight reel hides it. Is there one person you could send a quick message to today, even just a meme?",
      "Missing home and feeling disconnected hurts. You deserve connection. Would a small step like joining one club event or calling home for 10 minutes feel doable this week?",
    ],
  },
  {
    match: /\b(burn(t|ed)? ?out|exhausted|drained|tired|no energy|can'?t focus|unmotivated)\b/i,
    replies: [
      "It sounds like you've been running on empty. Burnout isn't laziness — it's a sign you've been carrying too much for too long. What's one thing you could drop or postpone today?",
      "Being this drained is tough. Rest is productive too. Could you give yourself a 20-minute guilt-free break, then try one tiny task from the Tiny Wins exercise?",
    ],
  },
  {
    match: /\b(sleep|insomnia|awake|can'?t sleep)\b/i,
    replies: [
      "Sleep troubles make everything feel heavier. Try putting your phone across the room and doing a few rounds of Box Breathing. Is something specific keeping your mind busy at night?",
    ],
  },
  {
    match: /\b(sad|down|depressed|cry|crying|upset|hurt|heartbroken|breakup)\b/i,
    replies: [
      "I'm really sorry you're feeling this way. It's okay to feel sad — you don't have to hide it here. Do you want to tell me a bit more about what happened?",
      "That sounds really painful. Be gentle with yourself today, the way you would be with a close friend. If you'd like, the 5-minute Mood Lift can help you take one small step up.",
    ],
  },
  {
    match: /\b(stupid|failure|useless|worthless|not good enough|hate myself)\b/i,
    replies: [
      "That sounds like a really harsh inner critic talking. Would you say that to a friend who was struggling? Let's try a Thought Record — look at the evidence for and against that thought.",
    ],
  },
  {
    match: /\b(happy|great|good|excited|proud|better|amazing)\b/i,
    unless: /\bnot\b|n't|\bnever\b/i, // "not good" is not a happy message
    replies: [
      "I love hearing that! What do you think helped today? Noticing it means you can come back to it on tougher days. Three Good Things is a nice way to lock it in.",
      "That's wonderful — soak it in! Celebrating good moments helps your brain remember them.",
    ],
  },
  {
    match: /\b(thank|thanks|thx)\b/i,
    replies: ["You're so welcome. I'm here whenever you want to talk. 💜"],
  },
];

const GENERIC = [
  "Thank you for sharing that with me. How has it been making you feel?",
  "I'm here and I'm listening. What feels hardest about it right now?",
  "That sounds like a lot to handle. What would feel even a little bit helpful right now?",
  "It makes sense that you feel this way. Want to tell me more, or try a quick exercise together?",
];

function fallbackReply(text, latestMood) {
  // 1. Best: a confident match from the intents dataset (datasets/intents/*.json)
  const intent = matchIntent(text);
  if (intent) return intent.reply;

  // 2. Otherwise: simple keyword rules
  for (const rule of RULES) {
    if (rule.match.test(text) && !(rule.unless && rule.unless.test(text))) return pick(rule.replies);
  }
  if (latestMood && latestMood.mood <= 4) {
    return "I noticed your last check-in was a tough one. I'm glad you're here. What's been weighing on you the most?";
  }
  return pick(GENERIC);
}

module.exports = { fallbackReply };
