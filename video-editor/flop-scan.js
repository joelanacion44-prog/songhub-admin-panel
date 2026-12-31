// The node Fix my flop, after the Live editor and before the Manager check: it watches the finished film for what makes people leave, mends what it can in the project behind it, and says honestly what is left.
import { scanView } from './flop-view.js';
import { factsFor, wakeUp } from './hook-start.js';
import { keepParts } from './shorten.js';
import { reviveAll } from './viral-fix.js';
import { eventsOf, scoreOf } from './viral-score.js';

const W = 32; const H = 18; const MOST = 150; // pictures looked at
const say1 = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// looks: [{ t, light, most, move }], move is how much the picture changed since the one before. Pure, for the tests.
export function stillParts(looks, least = 2.5) {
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
// The sound as a whole: soft when nobody would hear it on a telephone, cut when it stops in the middle of something.
export function soundFaults(levels, step = 0.1) {
  const out = []; const heard = levels.filter((v) => v >= 0.004).sort((a, b) => a - b); if (!heard.length) return levels.length ? [{ id: 'mute' }] : []; const loud = heard[Math.floor(heard.length * 0.8)]; if (loud < 0.02) out.push({ id: 'soft' });
  const end = levels.slice(-2); const n = Math.round(4 / step); const before = levels.slice(-n - 2, -2); const mean = before.reduce((a, b) => a + b, 0) / Math.max(1, before.length); if (before.length > 10 && mean > 0.03 && Math.min(...end) > mean * 1.15) out.push({ id: 'cutoff' }); return out;
}
// What must not be posted: nobody could mean it, or a video with it cannot hold anybody.
export const GRAVE = { black: 0.7, frozen: 4, mute: 0, unseen: 0 };
export const graveIn = (list) => list.filter((f) => Object.hasOwn(GRAVE, f.id) && (f.to === undefined || f.to - f.from >= GRAVE[f.id]));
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
    const seconds = video.duration; const n = Math.min(MOST, Math.max(4, Math.floor(seconds / 0.5))); const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }); const looks = []; let last = null; const seen = scanView(video);
    for (let i = 0; i < n; i++) {
      signal?.throwIfAborted(); const t = Math.min(seconds - 0.05, (i * seconds) / n); const there = once('seeked', 4000); video.currentTime = t; if (!await there && i) continue;
      g.drawImage(video, 0, 0, W, H); const { data } = g.getImageData(0, 0, W, H); const grey = new Uint8Array(W * H); let sum = 0; let most = 0; let move = 0;
      for (let k = 0; k < grey.length; k++) { const v = data[k * 4] * 0.3 + data[k * 4 + 1] * 0.59 + data[k * 4 + 2] * 0.11; grey[k] = v; sum += v; if (v > most) most = v; if (last) move += Math.abs(v - last[k]); }
      looks.push({ t, light: sum / grey.length, most, move: last ? move / grey.length : 99 }); last = grey; if (i % 2 === 0) tell(`Sinisiyasat ang video: ${Math.round((i / n) * 100)}%`, i / n, seen(seconds, looks));
    }
    // The exact edges of a black part, so that nothing of it stays behind when it is cut out.
    const parts = stillParts(looks); const step = seconds / n; const isDark = async (t) => { const there = once('seeked', 4000); video.currentTime = Math.max(0, Math.min(seconds - 0.01, t)); await there; g.drawImage(video, 0, 0, W, H); const { data } = g.getImageData(0, 0, W, H); for (let k = 0; k < W * H; k++) if (data[k * 4] * 0.3 + data[k * 4 + 1] * 0.59 + data[k * 4 + 2] * 0.11 >= 26) return false; return true; };
    for (const p of parts.black.slice(0, 6)) {
      signal?.throwIfAborted(); if (p.from > 0) { let [light, dark] = [Math.max(0, p.from - step), p.from]; for (let k = 0; k < 5; k++) { const mid = (light + dark) / 2; if (await isDark(mid)) dark = mid; else light = mid; } p.from = Math.max(0, light); }
      if (p.to >= looks.at(-1).t - 0.01 && await isDark(seconds - 0.03)) p.to = seconds; else { let [dark, light] = [Math.max(p.from, p.to - step), p.to]; for (let k = 0; k < 5; k++) { const mid = (light + dark) / 2; if (await isDark(mid)) dark = mid; else light = mid; } p.to = light; }
    }
    tell('Pinakikinggan kung may biglang tahimik', 1); const levels = await loudness(blob);
    return { seconds, looked: looks.length, ...parts, quiet: levels ? quietParts(levels) : [], sound: levels ? soundFaults(levels) : [], heard: Boolean(levels) };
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
  for (const { id } of film?.sound || []) list.push({ id, text: { mute: 'Walang tunog ang buong video', soft: 'Mahina ang tunog ng buong video', cutoff: 'Biglang napuputol ang tunog sa dulo' }[id] });
  for (const id of ['words', 'sound', 'end', 'length']) if (mark(id)?.value < (id === 'length' ? 50 : 55)) list.push({ id, text: `${mark(id).name}: ${mark(id).say}` });
  return list;
}
// ed, bench: the project behind the film. Returns { did, from, to, found, left, bins, before, cliff }; changes nothing when fix is false.
export async function fixFlop(ed, bench, { film, rules = null, fix = true, cut = 0, hook = '', ask, bare, tell = () => {}, signal }) {
  const facts = () => factsFor(ed); const long = () => ed.player.duration; const first = scoreOf(facts()); const cliff = cliffIn(facts(), rules, long()); const found = findingsOf(first, film, cliff); const out = { did: [], from: first.score, to: first.score, found, left: found, before: first.bins, bins: first.bins, cliff: cliff && { from: cliff.from, to: cliff.to } };
  if (!fix || long() < 5 || (!found.length && !(cut && long() > cut + 3))) return out;
  // Black pictures are cut out, unless somebody is speaking there.
  const dark = film?.black.filter((p) => p.to - p.from >= 0.4 && !ed.captions.flat().some((w) => w.end > p.from + 0.05 && w.start < p.to - 0.05)) || []; const dark_ = dark.reduce((n, p) => n + p.to - p.from, 0);
  if (dark.length && long() - dark_ > 5) { tell('Inaalis ang itim na bahagi'); const total = long(); let at = 0; const keep = []; for (const p of dark) { keep.push([at, p.from]); at = p.to; } keep.push([at, total]); try { await keepParts(ed, keep); out.did.push(`${dark.length} itim na bahagi ang inalis`); } catch (error) { console.warn(error); } }
  const later = (t) => (out.did.length ? t - dark.filter((p) => p.to <= t).reduce((n, p) => n + p.to - p.from, 0) : t);
  // What was seen in the film comes first: the times belong to the film as it is now, before anything gets shorter.
  const spots = found.filter((f) => ['frozen', 'cliff'].includes(f.id) && !first.weak.some((w) => w.from < f.to && w.to > f.from)).slice(0, 6).map((f) => ({ ...f, from: later(f.from), to: later(f.to) })); const did = [...out.did];
  if (spots.length) { tell('Ginagalaw ang nakatigil na bahagi'); for (const f of [...spots].sort((a, b) => b.from - a.from)) wakeUp(ed, f); const still = spots.filter((f) => f.id === 'frozen').length; if (still) did.push(`${still} nakatigil na bahagi ang pinagalaw`); if (spots.length > still) did.push('may bago na sa segundong madalas nilang iwan'); }
  const { did: more } = await reviveAll(ed, bench, { ask, bare, hook, cut, tell, signal, listen: false }); did.push(...more);
  const last = scoreOf(facts()); const after = findingsOf(last, null, cliffIn(facts(), rules, long()));
  // Silence is in the film itself; nothing here takes it away, so it is still told. The new film is looked at again afterwards (nodes.js).
  return { ...out, did, to: last.score, bins: last.bins, left: [...found.filter((f) => ['black', 'quiet', 'mute', 'soft', 'cutoff'].includes(f.id) && !(f.id === 'black' && out.did.length)), ...after] };
}
