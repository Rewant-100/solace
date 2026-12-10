// ===============================================================
//  "Mood booster": motivation, tips and exercise suggestions that
//  depend on the mood score and the tags the student picked.
// ===============================================================

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const BAND_CONTENT = {
  low: {
    emoji: '🫂',
    headlines: ["Thank you for checking in", "You're not alone in this", 'One small step at a time'],
    messages: [
      "It's okay to not be okay. Showing up and naming how you feel takes real strength.",
      "Hard days don't erase your progress. Let's do one small thing together to take the edge off.",
      "You've made it through 100% of your hardest days so far. This one doesn't get to write your whole story.",
      "Your feelings are valid. You don't have to fix everything today — just the next five minutes.",
    ],
  },
  mid: {
    emoji: '🌤️',
    headlines: ['A steady day counts', "Let's give today a lift", 'Middle ground is still ground'],
    messages: [
      "A 'meh' day is still a day you showed up for. Want to give it a little boost?",
      'Small sparks add up. One tiny win could turn this into a good day.',
      "You're doing better than you think. Let's nudge the needle up a notch.",
    ],
  },
  high: {
    emoji: '🎉',
    headlines: ['Love this energy!', "You're glowing today", 'Soak it in'],
    messages: [
      'Notice what helped today — that\'s your personal recipe for good days.',
      "Celebrate this! Write down what went right so future-you can come back to it.",
      "Good days are worth savouring. Share the vibe with a friend who might need it.",
    ],
  },
};

const AFFIRMATIONS = [
  'I am more than my grades.',
  'Progress, not perfection.',
  'I can do hard things — one step at a time.',
  'Rest is productive too.',
  'My worth is not measured by my productivity.',
  "It's okay to ask for help. Strong people do it all the time.",
  'This feeling is temporary. I have handled hard moments before.',
  'I am learning, and learning is messy.',
];

// Tag -> a practical tip for a college student
const TAG_TIPS = {
  'Exam stress': 'Try one 25-minute focus block, then a 5-minute break. Progress beats perfection.',
  Exams: 'Turn the syllabus into a checklist — ticking boxes calms the "too much" feeling.',
  'Deadline panic': 'Asking a professor for an extension early is a skill, not a weakness.',
  Anxious: 'Name 5 things you can see. Anxiety lives in the future; your senses bring you back to now.',
  Overwhelmed: 'Brain-dump everything on paper, then circle only the very next tiny step.',
  Lonely: 'Send one low-effort message to someone — even a meme counts as connection.',
  Homesick: 'Schedule a 10-minute call home and create one cozy ritual in your room here.',
  Exhausted: 'A 20-minute nap or a glass of water and fresh air can reset more than you expect.',
  'Burnt out': 'Rest is productive. Pick one thing you can drop or postpone today.',
  "Can't sleep": 'Phone across the room 30 minutes before bed, then try box breathing in the dark.',
  Sad: "Let yourself feel it — then do one kind thing for yourself, like you would for a friend.",
  Angry: 'Move the energy: a brisk walk or 20 jumping jacks before you reply to anyone.',
  Hopeless: 'Hopeless thoughts feel like facts but they are feelings. Please talk to someone you trust today.',
  Unmotivated: "Motivation follows action. Start with just 2 minutes — you're allowed to stop after.",
  Distracted: 'Put your phone in another room for one study block. Out of sight, out of mind.',
  Money: 'Most colleges have emergency funds or fee waivers — your student office can point you to them.',
  Sleep: 'Try a fixed wake-up time this week, even on weekends. Your body clock loves routine.',
  'Social media': 'Try a 1-hour scroll-free window and notice how you feel after.',
  Grateful: 'Capture it in Three Good Things so you can reread it on a tough day.',
  Proud: 'Tell someone about it — celebrating wins makes them stick.',
};

// Tag -> CBT exercise ids (see public/js/cbt.js for the exercises)
const TAG_EXERCISES = {
  'Exam stress': ['breathing', 'worry-time', 'thought-record'],
  'Deadline panic': ['breathing', 'tiny-wins'],
  Anxious: ['grounding', 'breathing', 'worry-time'],
  Overwhelmed: ['tiny-wins', 'thought-record'],
  'Burnt out': ['tiny-wins', 'three-good-things'],
  Lonely: ['tiny-wins', 'thought-record'],
  Homesick: ['three-good-things', 'tiny-wins'],
  Sad: ['tiny-wins', 'thought-record'],
  Hopeless: ['thought-record', 'tiny-wins'],
  "Can't sleep": ['breathing', 'worry-time'],
  Exhausted: ['breathing', 'tiny-wins'],
  Angry: ['breathing', 'thought-record'],
  Unmotivated: ['tiny-wins'],
  Distracted: ['grounding'],
  Restless: ['breathing', 'grounding'],
  Grateful: ['three-good-things'],
  Happy: ['three-good-things'],
};

const BAND_EXERCISES = {
  low: ['breathing', 'thought-record', 'tiny-wins'],
  mid: ['tiny-wins', 'grounding', 'distortions'],
  high: ['three-good-things', 'distortions'],
};

function moodBand(mood) {
  if (mood <= 4) return 'low';
  if (mood <= 6) return 'mid';
  return 'high';
}

function buildBooster(mood, tagNames = []) {
  const band = moodBand(mood);
  const content = BAND_CONTENT[band];

  const tips = tagNames.filter((t) => TAG_TIPS[t]).slice(0, 3).map((t) => ({ tag: t, tip: TAG_TIPS[t] }));

  const exercises = [];
  for (const id of [...tagNames.flatMap((t) => TAG_EXERCISES[t] || []), ...BAND_EXERCISES[band]]) {
    if (!exercises.includes(id)) exercises.push(id);
  }

  return {
    band,
    emoji: content.emoji,
    headline: pick(content.headlines),
    message: pick(content.messages),
    affirmation: pick(AFFIRMATIONS),
    tips,
    exercises: exercises.slice(0, 3),
    suggestLift: mood <= 6,
    showHelp: mood <= 2 || tagNames.includes('Hopeless'),
  };
}

module.exports = { buildBooster, moodBand };
