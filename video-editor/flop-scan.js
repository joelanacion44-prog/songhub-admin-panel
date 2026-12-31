// The node Fix my flop, after the Live editor and before the Manager check: it watches the finished film for what makes people leave, mends what it can in the project behind it, and says honestly what is left.
import { factsFor, wakeUp } from './hook-start.js';
import { reviveAll } from './viral-fix.js';
import { eventsOf, scoreOf } from './viral-score.js';

const W = 32; const H = 18; const MOST = 96; // pictures looked at
const say1 = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// looks: [{ t, light, most, move }], move is how much the picture changed since the one before. Pure, for the tests.
export function stillParts(looks, least = 3) {
  const out = { frozen: [], black: [] }; let from = null; let dark = null;
  const close = (t) => { if (from !== null && t - from >= least) out.frozen.push({ from, to: t }); from = null; };
  looks.forEach((l, i) => {
    if (i && l.move < 0.55) from ??= looks[i - 1].t; else if (i) close(looks[i - 1].t);
    if (l.most < 26) dark ??= l.t; else { if (dark !== null) out.black.push({ from: dark, to: l.t }); dark = null; }
  });
  const end = looks.at(-1)?.t ?? 0; close(end); if (dark !== null) out.black.push({ from: dark, to: end }); return out;
}
// levels: how loud every tenth of a second is, 0 to 1.
export function quietParts(levels, least = 1.6, step = 0.1) {
  const out = []; let from = null; const close = (i) => { if (from !== null && (i - from) * step >= least) out.push({ from: from * step, to: i * step }); from = null; };
  levels.forEach((v, i) => { if (v < 0.004) from ??= i; else close(i); }); close(levels.length); return out;
}
async function loudness(blob) {
  if (blob.size > 160e6) return null;
  try {
    const sound = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await blob.arrayBuffer()); const all = sound.getChannelData(0); const size = Math.round(sound.sampleRate / 10); const out = [];
    for (let i = 0; i + size <= all.length; i += size) { let sum = 0; for (let j = i; j < i + size; j += 2) sum += all[j] ** 2; out.push(Math.sqrt(sum / (size / 2))); } return out;
  } catch { return null; } // a film without sound
}
// Watches the finished film itself, not the plan of it. Null when it cannot be opened.
export async function watchFilm(blob, { tell = () => {}, signal } = {}) {
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(blob) });
  const once = (name, ms) => new Promise((ok) => { const end = (v) => { clearTimeout(timer); video.removeEventListener(name, yes); video.removeEventListener('error', no); ok(v); }; const yes = () => end(true); const no = () => end(false); const timer = setTimeout(no, ms); video.addEventListener(name, yes); video.addEventListener('error', no); });
  try {
    if (!await once('loadeddata', 15000) || !Number.isFinite(video.duration)) return null;
    const seconds = video.duration; const n = Math.min(MOST, Math.max(4, Math.floor(seconds / 0.5))); const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }); const looks = []; let last = null;
    for (let i = 0; i < n; i++) {
      signal?.throwIfAborted(); const t = Math.min(seconds - 0.05, (i * seconds) / n); const there = once('seeked', 4000); video.currentTime = t; if (!await there && i) continue;
      g.drawImage(video, 0, 0, W, H); const { data } = g.getImageData(0, 0, W, H); const grey = new Uint8Array(W * H); let sum = 0; let most = 0; let move = 0;
      for (let k = 0; k < grey.length; k++) { const v = data[k * 4] * 0.3 + data[k * 4 + 1] * 0.59 + data[k * 4 + 2] * 0.11; grey[k] = v; sum += v; if (v > most) most = v; if (last) move += Math.abs(v - last[k]); }
      looks.push({ t, light: sum / grey.length, most, move: last ? move / grey.length : 99 }); last = grey; if (i % 8 === 0) tell(`Sinisiyasat ang video: ${Math.round((i / n) * 100)}%`, i / n);
    }
    tell('Pinakikinggan kung may biglang tahimik', 1); const levels = await loudness(blob);
    return { seconds, ...stillParts(looks), quiet: levels ? quietParts(levels) : [], heard: Boolean(levels) };
  } finally { URL.revokeObjectURL(video.src); video.removeAttribute('src'); video.load(); }
}
// Where the viewers of this channel usually leave, and whether something new happens there.
export function cliffIn(facts, rules, total) {
  if (!rules?.measured || !rules.cliff) return null; const [from, to] = rules.cliff; if (total < to + 2) return null;
  return { from, to, weak: !eventsOf(facts).some(([t, strong, what]) => what !== 'tunog' && strong >= 0.6 && t >= from - 0.5 && t <= to) };
}
// Everything that is wrong, the worst first: [{ id, text, from?, to? }]
export function findingsOf(score, film, cliff) {
  const list = []; const at = (p) => `${say1(p.from)} hanggang ${say1(p.to)}`; const mark = (id) => score.marks.find((m) => m.id === id);
  for (const p of film?.black.filter((x) => x.to - x.from >= 0.4) || []) list.push({ id: 'black', ...p, text: `Itim ang larawan, ${at(p)}` });
  if (mark('hook')?.value < 75) list.push({ id: 'hook', from: 0, to: 5, text: `Mahina ang simula. ${mark('hook').say}` });
  if (cliff?.weak) list.push({ id: 'cliff', from: cliff.from, to: cliff.to, text: `Dito madalas umalis ang nanonood ng channel mo, ${at(cliff)}, at walang bagong nangyayari` });
  for (const p of film?.frozen || []) list.push({ id: 'frozen', ...p, text: `Nakatigil ang larawan, ${at(p)}` });
  for (const p of score.weak) list.push({ id: 'weak', from: p.from, to: p.to, text: `Matamlay, ${at(p)}: ${p.why}` });
  for (const p of film?.quiet || []) list.push({ id: 'quiet', ...p, text: `Walang tunog, ${at(p)}` });
  for (const id of ['words', 'sound', 'end', 'length']) if (mark(id)?.value < (id === 'length' ? 50 : 55)) list.push({ id, text: `${mark(id).name}: ${mark(id).say}` });
  return list;
}
// ed, bench: the project behind the film. Returns { did, from, to, found, left, bins, before, cliff }; changes nothing when fix is false.
export async function fixFlop(ed, bench, { film, rules = null, fix = true, cut = 0, hook = '', ask, bare, tell = () => {}, signal }) {
  const facts = () => factsFor(ed); const long = () => ed.player.duration; const first = scoreOf(facts()); const cliff = cliffIn(facts(), rules, long()); const found = findingsOf(first, film, cliff); const out = { did: [], from: first.score, to: first.score, found, left: found, before: first.bins, bins: first.bins, cliff: cliff && { from: cliff.from, to: cliff.to } };
  if (!fix || long() < 5 || (!found.length && !(cut && long() > cut + 3))) return out;
  // What was seen in the film comes first: the times belong to the film as it is now, before anything gets shorter.
  const spots = found.filter((f) => ['frozen', 'cliff'].includes(f.id) && !first.weak.some((w) => w.from < f.to && w.to > f.from)).slice(0, 6); const did = [];
  if (spots.length) { tell('Ginagalaw ang nakatigil na bahagi'); for (const f of [...spots].sort((a, b) => b.from - a.from)) wakeUp(ed, f); const still = spots.filter((f) => f.id === 'frozen').length; if (still) did.push(`${still} nakatigil na bahagi ang pinagalaw`); if (spots.length > still) did.push('may bago na sa segundong madalas nilang iwan'); }
  const { did: more } = await reviveAll(ed, bench, { ask, bare, hook, cut, tell, signal, listen: false }); did.push(...more);
  const last = scoreOf(facts()); const after = findingsOf(last, null, cliffIn(facts(), rules, long()));
  // Black pictures and silence are in the film itself; nothing here takes them away, so they are still told.
  return { ...out, did, to: last.score, bins: last.bins, left: [...found.filter((f) => ['black', 'quiet'].includes(f.id)), ...after] };
}
