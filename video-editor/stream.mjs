// Streams text from a model through Vercel AI Gateway to the terminal: AI_GATEWAY_API_KEY=... npm run stream -- "What to write"
import { streamText } from 'ai';
import { connect } from './api/_gateway.js';

const MODEL = 'openai/gpt-6-astra';
const prompt = process.argv.slice(2).join(' ').trim() || 'In three short sentences, explain why streaming text feels faster to a reader.';

const { gateway, error: missing } = connect(new Request('http://localhost'));
if (missing) { console.error('AI_GATEWAY_API_KEY is not set.'); process.exit(1); }

// Errors do not throw while text is streamed; they arrive here.
let failed = null;
const result = streamText({ model: gateway(MODEL), prompt, maxOutputTokens: 2000, onError({ error }) { failed = error; } });
const began = performance.now(); let first = 0; let parts = 0;
for await (const part of result.textStream) { first ||= performance.now(); parts += 1; process.stdout.write(part); }
process.stdout.write('\n');

if (failed) { console.error(`${failed.name || 'Error'} ${failed.statusCode ?? ''}: ${failed.message}`); process.exit(1); }
const usage = await result.usage;
console.error(`\n${MODEL}: ${parts} parts, first after ${Math.round(first - began)} ms, ${usage.inputTokens} tokens in, ${usage.outputTokens} out, finish: ${await result.finishReason}`);
