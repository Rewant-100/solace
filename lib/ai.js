// ===============================================================
//  The AI companion.
//  - If Claude is configured (.env), replies come from Claude.
//  - Otherwise (or if the API call fails) we use offline replies.
// ===============================================================
const Anthropic = require('@anthropic-ai/sdk');
const { fallbackReply } = require('./fallbackBot');
const { CRISIS_REPLY } = require('./safety');

const MODEL = 'claude-opus-5-5';
const enabled = Boolean(process.env.ANTHROPIC_API_KEY) || process.env.USE_CLAUDE === 'true';

// new Anthropic() reads ANTHROPIC_API_KEY (or an `ant auth login` profile) automatically.
const client = enabled ? new Anthropic() : null;

const SYSTEM_PROMPT = `You are Solace, a warm, empathetic wellbeing companion inside a self-help app for college students dealing with stress, anxiety, loneliness and burnout.

How to respond:
- Lead with empathy: reflect what the student is feeling in your own words before offering anything else.
- Keep replies short and conversational: 2-5 sentences of plain text. No headings, bullet lists or markdown.
- Use CBT ideas gently: help them notice thinking traps (catastrophizing, all-or-nothing thinking, mind reading), look at the evidence, and find a more balanced thought. Ask at most one open question per reply.
- When it fits, suggest one tool from the app by name: Thought Record, Spot the Thinking Trap, Box Breathing, 5-4-3-2-1 Grounding, Tiny Wins, Worry Sorting, Three Good Things, or the 5-minute Mood Lift.
- Be encouraging and hopeful without toxic positivity. Never dismiss or rush past pain.
- Remember student life: exams, deadlines, grades, roommates, homesickness, money, sleep and career pressure.

Boundaries:
- You are not a therapist or doctor. Do not diagnose, and do not give medication advice. For struggles that last for weeks, encourage campus counselling or a mental health professional.
- If someone mentions suicide, self-harm, abuse or being in danger, respond with care, take it seriously, ask whether they are safe right now, and urge them to contact a crisis line, emergency services or someone they trust immediately. The app shows helpline numbers on screen.`;

function isEnabled() {
  return enabled;
}

// Turn stored chat docs into the alternating user/assistant list the API expects.
function toApiMessages(history) {
  const messages = [];
  for (const m of history) {
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    if (messages.length === 0 && role === 'assistant') continue; // must start with user
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content += `\n\n${m.text}`;
    else messages.push({ role, content: m.text });
  }
  return messages;
}

async function getReply({ history, crisis, latestMood }) {
  const lastUserText = history.filter((m) => m.role === 'user').pop()?.text || '';
  const offline = () => ({
    reply: crisis ? CRISIS_REPLY : fallbackReply(lastUserText, latestMood),
    source: 'offline',
  });

  if (!client) return offline();

  const messages = toApiMessages(history);

  // Extra context for this turn, sent as a system message after the latest user message.
  const context = [];
  if (latestMood) {
    context.push(`The student's latest mood check-in: ${latestMood.mood}/10` +
      (latestMood.tags ? ` with tags: ${latestMood.tags}` : '') + ` (at ${latestMood.created_at}).`);
  }
  if (crisis) {
    context.push('Safety filter: the latest message may indicate suicide or self-harm risk. Respond with warmth, take it seriously, ask if they are safe right now, and encourage them to contact a crisis line or emergency services now. Helpline numbers are already shown on screen.');
  }
  if (context.length) messages.push({ role: 'system', content: context.join('\n') });

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default', // if the model declines, Anthropic retries on a fallback model
      output_config: { effort: 'low' }, // short chat replies: fast and inexpensive
      system: SYSTEM_PROMPT,
      messages,
    });

    if (response.stop_reason === 'refusal') return offline();

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();
    return text ? { reply: text, source: 'claude' } : offline();
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      console.error('[AI] Claude rejected the credentials. Check ANTHROPIC_API_KEY in .env.');
    } else if (err instanceof Anthropic.RateLimitError) {
      console.error('[AI] Rate limited by the Claude API. Using offline replies for now.');
    } else if (err instanceof Anthropic.APIError) {
      console.error('[AI] Claude API error:', err.status, err.message);
    } else {
      console.error('[AI] Could not reach Claude:', err.message);
    }
    return offline();
  }
}

module.exports = { getReply, isEnabled };
