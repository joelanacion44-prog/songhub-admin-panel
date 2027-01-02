// One connection for Claude, pictures, videos and voices: Vercel AI Gateway.
// On Vercel the token arrives with every request, so no extra key has to be saved.
import { taught } from './_teach.js';
import Anthropic from '@anthropic-ai/sdk';
import { mended } from './_mend.js';
import { createGateway } from 'ai';
import { fail, groq } from './_shared.js';

const HOST = process.env.AI_GATEWAY_URL || 'https://ai-gateway.vercel.sh';
const CLAUDE = 'anthropic/claude-opus-5.6';
const tokenOf = (request) => process.env.AI_GATEWAY_API_KEY || request.headers.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN;

// Returns { gateway } or { error: Response }.
export function connect(request) {
  const apiKey = tokenOf(request);
  if (!apiKey) return { error: fail(503, 'Hindi pa nakakonekta ang Vercel AI Gateway sa site na ito.') };
  return { gateway: createGateway({ apiKey, baseURL: `${HOST}/v4/ai` }) };
}

// Why the gateway said no: 'card', 'credit', 'busy' or 'other'.
function reasonOf(error) {
  const status = error?.statusCode ?? error?.status;
  const text = String(error?.message);
  if (/credit card/i.test(text)) return 'card';
  if (status === 402 || (status === 403 && /credit|free tier|paid|purchase/i.test(text))) return 'credit';
  return status === 429 ? 'busy' : 'other';
}

const MESSAGES = {
  card: [402, 'Kailangan munang maglagay ng card sa AI Gateway ng Vercel para magamit ang libreng credit.'],
  credit: [402, 'Ubos o kulang ang credit sa AI Gateway ng Vercel.'],
  busy: [429, 'Naabot ang limit ng AI. Maghintay ng isang minuto at subukan ulit.'],
};

export function explain(error, what) {
  console.error(`${what} failed`, error);
  const reason = reasonOf(error);
  const [status, message] = MESSAGES[reason] || [502, `Hindi nagawa ang ${what}. Subukan ulit, o baguhin ang paglalarawan.`];
  return Response.json({ error: message, reason }, { status });
}

// Which AI keys the site has. Having a key does not prove that it works or has credit.
export const connections = () => ({
  claude: Boolean(process.env.ANTHROPIC_API_KEY),
  groq: Boolean(process.env.GROQ_API_KEY),
});

// Asks Claude, or Groq while the account cannot use Claude yet.
// Returns { by, data, why } or { error: Response }. Without a schema, data is text. A task has one text (user) or a conversation (messages).
const shut = { until: 0, why: '' };
export async function ask(request, given) {
  const task = given.teach ? { ...given, system: given.system + taught(given.teach, { lang: false }).text } : given; // what the user has taught the bots
  const apiKey = process.env.ANTHROPIC_API_KEY || tokenOf(request);
  let why = 'none';
  if (apiKey && Date.now() < shut.until) why = shut.why; // it has just said that it needs a card: that does not change in a minute, and asking costs two seconds
  else if (apiKey) {
    const answer = await askClaude(apiKey, task);
    if (!answer.why) return answer;
    why = answer.why;
    if (['card', 'credit'].includes(why)) Object.assign(shut, { until: Date.now() + 30 * 60000, why });
  }
  const { data, error } = await askGroq(task);
  return error ? { error } : { by: 'Groq', data, why };
}

async function askClaude(apiKey, { system, user, messages, schema }) {
  // Short enough to leave time for Groq before the function itself is stopped.
  const own = Boolean(process.env.ANTHROPIC_API_KEY); // the owner's key goes straight to Claude
  const client = new Anthropic({ apiKey, baseURL: own ? 'https://api.anthropic.com' : HOST, timeout: 38000, maxRetries: 0 });
  try {
    const message = await client.messages.create({
      model: own ? 'claude-opus-5-6' : CLAUDE,
      max_tokens: 16000,
      output_config: { effort: 'low', ...(schema && { format: { type: 'json_schema', schema } }) },
      system,
      messages: messages || [{ role: 'user', content: user }],
    });
    if (message.stop_reason === 'refusal') return { error: fail(422, 'Hindi ito maisulat ni Claude. Baguhin ang paksa.') };
    if (message.stop_reason !== 'end_turn') throw new Error(`Claude stopped: ${message.stop_reason}`);
    const text = message.content.filter((block) => block.type === 'text').map((block) => block.text).join('').trim();
    if (!text) throw new Error('Claude sent no text');
    return { by: 'Claude', data: schema ? JSON.parse(text) : text };
  } catch (error) {
    console.error('Claude unavailable', error?.status, error?.message);
    return { why: reasonOf(error) };
  }
}

// Titles, descriptions and hashtags are short work: the small quick model does them, so that the big one keeps its requests of the day for scripts and editing.
export const POSTS = 'openai/gpt-oss-20b';
async function askGroq({ system, user, messages, schema, temperature = 0.7, limit = 4000, think = 'low', model = 'openai/gpt-oss-120b' }) {
  // The model now and then returns an empty or broken answer; asking again normally works.
  for (let attempt = 1; ; attempt++) {
    const { ok, error, broken } = await groq('chat/completions', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature,
        reasoning_effort: model.startsWith('qwen') ? 'none' : think,
        max_completion_tokens: limit,
        messages: [{ role: 'system', content: system }, ...(messages || [{ role: 'user', content: user }])],
        ...(schema && { response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } } }),
      }),
    });
    const saved = schema && broken ? mended(schema, broken) : undefined;
    if (saved) return { data: saved };
    if (error && (error.status !== 502 || attempt === 3)) return { error };
    try {
      if (ok) {
        const text = (await ok.json()).choices[0].message.content.trim();
        if (!text) throw new Error('empty');
        return { data: schema ? JSON.parse(text) : text };
      }
    } catch (e) {
      console.error('Bad Groq output', e);
      if (attempt === 3) return { error: fail(502, 'Walang naisagot ang AI. Subukan ulit.') };
    }
  }
}
