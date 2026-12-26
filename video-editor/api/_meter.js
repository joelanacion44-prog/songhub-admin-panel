// What the free AI has left. Groq tells it with every answer, so knowing it costs nothing: the numbers travel back to the page in one header.
import { AsyncLocalStorage } from 'node:async_hooks';

const desk = new AsyncLocalStorage(); // one list for each request, also when one server answers several at once
// "15h21m36s", "14m24s", "690ms" -> seconds
export function secondsOf(text) {
  let sum = 0; for (const [, n, unit] of String(text || '').matchAll(/([\d.]+)(ms|h|m|s)/g)) sum += Number(n) * { ms: 0.001, s: 1, m: 60, h: 3600 }[unit];
  return Math.round(sum);
}
const modelOf = (body) => { try { return String((typeof body === 'string' ? JSON.parse(body) : body).model ?? body.get('model') ?? ''); } catch { try { return String(body.get('model') || ''); } catch { return ''; } } };
// headers: of the answer of Groq; detail: the text of a refusal.
export function countCall(body, headers, detail = '') {
  const list = desk.getStore(); const m = modelOf(body); if (!list || !m) return;
  const old = list.get(m) || { m, n: 0 }; old.n++; const [left, limit] = ['remaining', 'limit'].map((k) => Number(headers.get(`x-ratelimit-${k}-requests`) ?? NaN));
  if (left >= 0 && limit > 0) Object.assign(old, { left, limit });
  if (/per day/.test(detail)) { old.out = secondsOf((detail.match(/try again in ([\dhms.]+)/) || [])[1]) || 600; if (/tokens per day/i.test(detail)) old.words = 1; } else delete old.out;
  list.set(m, old);
}
// Around the function of a page's request: puts what was used on the answer.
export const metered = (run) => (request) => desk.run(new Map(), async () => {
  const answer = await run(request); const used = [...desk.getStore().values()]; if (!used.length) return answer;
  const text = JSON.stringify(used).slice(0, 2000); try { answer.headers.set('x-ai-used', text); return answer; } catch { const headers = new Headers(answer.headers); headers.set('x-ai-used', text); return new Response(answer.body, { status: answer.status, headers }); }
});
