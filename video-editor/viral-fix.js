// The Viral node: measures where people would leave a video, mends those places, and measures again. What cannot be measured, the story itself, it leaves alone.
import { freshTrack } from './music.js';
import { KINDS } from './content.js';
import { factsOf } from './director.js';
import { factsFor, wakeAll } from './hook-start.js';
import { openStrong } from './live-finish.js';
import { calmDown, shorten } from './shorten.js';
import { guessKind } from './smart-look.js';
import { putCta } from './style-edit.js';
import { totalOf } from './timeline.js';
import { scoreOf } from './viral-score.js';

// ask(path, values, signal): the AI, only used to shorten. Returns { did: [words], from, to } with the score before and after.
export async function reviveAll(ed, bench, { ask, bare, hook = '', cut = 0, cta = '', listen = true, tell = () => {}, signal }) {
  const did = []; const now = () => scoreOf(factsFor(ed)); const mark = (id) => now().marks.find((m) => m.id === id)?.value ?? 100;
  const careful = async (work) => { try { await work(); } catch (error) { if (signal?.aborted) throw error; console.warn(error); } };
  if (listen && !ed.captions.length && !ed.voice) await careful(async () => { tell('Nakikinig muna para sa captions'); await bench.captions({}); bench.fresh(); if (ed.captions.length) did.push('captions'); });
  const from = now().score; const long = totalOf(ed.clips);
  if (long < 5) return { did, from, to: from, short: true };
  if (cut && long > cut + 3) await careful(async () => { tell('Pinapaikli ang video'); const got = await shorten(ed, cut, { ask, bare, tell, signal }); did.push(`${Math.round(got.before)}s, naging ${Math.round(got.after)}s`); });
  if (mark('hook') < 75) await careful(async () => { tell('Pinapalakas ang simula'); if (await openStrong(ed, { hook, tell, signal })) did.push('mas malakas na simula'); });
  tell('Ginigising ang matatamlay na bahagi');
  const much = () => /^Sobra/.test(now().marks.find((m) => m.id === 'pace').say); let woken = 0;
  if (much()) did.push(...calmDown(ed));
  for (let turn = 0; turn < 3; turn++) { const before = now(); if (!before.weak.length) break; const { mended, weak } = wakeAll(ed, 12); woken += Math.max(0, before.weak.length - weak.length); signal?.throwIfAborted(); if (!mended || weak.length >= before.weak.length) break; }
  if (woken) did.push(`${woken} matamlay na bahagi ang ginising`);
  if (much()) did.push(...calmDown(ed));
  if (!ed.music) await careful(async () => { const k = KINDS[guessKind(factsOf(ed).said)] || KINDS.vlog; if (k.music === 'none') return; tell('Gumagawa ng musika'); await ed.makeMusic(freshTrack(k.music || 'masaya')); ed.set({ musicVolume: ed.captions.length || ed.voice ? 10 : 55 }); did.push('musika'); });
  if (cta && mark('end') < 100) { putCta(ed, cta, 'dulo'); did.push('tawag sa manonood sa dulo'); }
  ed.commit(); return { did, from, to: now().score };
}
