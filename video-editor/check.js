// Looks for mistakes in the edit before it is exported, and corrects them.
// A fault: { id, bad (a mistake, or only advice), text, time, fix, name, ask }. ask: it takes something out of the video, so only the owner decides.
import { isCover } from './cover.js';
import { drawText } from './draw.js';
import { DUCKED, dropRange, gapsOf, lengthOf, soundRanges, startOf, timeOf, totalOf } from './timeline.js';

// The parts of an upright video that the app puts its own buttons and words on, in percent of the picture. About right: it differs with the phone and the length of the caption.
export const APPS = {
  tiktok: { name: 'TikTok', top: 8, bottom: 21, right: 13 },
  reels: { name: 'Reels', top: 8, bottom: 20, right: 12 },
  shorts: { name: 'Shorts', top: 8, bottom: 21, right: 13 },
};
const TOP = 8;
const LOW = 79; // below this words are covered
const TARGET = -20; // how loud speech should be, in dB
const BIG = 250e6; // the whole file has to be in memory to read its sound
const RATE = 16000;

export const isUpright = ({ width, height }) => height / width > 1.6;
const db = (v) => 20 * Math.log10(v + 1e-6);

// How loud the loud parts are, in dB; null when there is nothing to hear.
export function loudness(samples, rate = RATE) {
  const size = Math.round(rate * 0.05);
  const levels = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += samples[j] ** 2;
    levels.push(sum / size);
  }
  if (!levels.length) return null;
  const loud = 10 * Math.log10(levels.sort((a, b) => a - b)[Math.floor(levels.length * 0.9)] + 1e-10);
  return loud < -60 ? null : loud;
}

// The box around the captions between two times, in percent: [top, bottom], or null when none are shown.
export function captionBand({ captions, position, size, look = {}, second, width, height }, from, to) {
  const shown = captions.filter((c) => c[0].start < to && c.at(-1).end > from);
  if (!shown.length) return null;
  const letter = (Math.min(width, height) * size * (look.scale || 1)) / 100;
  const longest = Math.max(...shown.map((c) => c.reduce((n, w) => n + w.word.length + 0.5, 0)));
  const lines = look.enter === 'single' ? 1 : Math.max(1, Math.ceil((longest * letter * 0.52) / (width * 0.86)));
  const one = (letter / height) * 100;
  const under = second?.length ? one * 0.62 * 1.5 : 0;
  return [position - under - (lines - 1) * one * 1.2 - one, position + one * 0.25];
}

// Where a text has to go so that all of it can be read: a new { x, y }, or null when it is fine or does not fit.
export function better({ x, y, wide, high }, band, upright) {
  const [top, low] = upright ? [TOP, LOW] : [2, 98];
  const wrong = y - high / 2 < top - 1.5 || y + high / 2 > low + 1.5 || x - wide / 2 < -1 || x + wide / 2 > 101;
  const over = band && Math.min(y + high / 2, band[1]) - Math.max(y - high / 2, band[0]) > Math.min(2, high / 4);
  if (!wrong && !over) return null;
  const clamp = (v, half, from, to) => (half * 2 > to - from ? (from + to) / 2 : Math.min(to - half, Math.max(from + half, v)));
  const next = { x: clamp(x, wide / 2, 2, 98), y: clamp(y, high / 2, top, low) };
  const hits = (at) => band && at + high / 2 > band[0] + 0.5 && at - high / 2 < band[1] - 0.5;
  if (hits(next.y)) next.y = [band[0] - high / 2 - 1.5, band[1] + high / 2 + 1.5].find((at) => at - high / 2 >= top - 0.5 && at + high / 2 <= low + 0.5) ?? null;
  return { why: wrong ? 'edge' : 'captions', at: next.y === null ? null : next };
}

async function soundFaults(ed, faults) {
  const off = ed.rig.off || {};
  const talk = ed.captions.length > 0 && ed.captionsFrom !== 'voice' && !off.clips;
  if (!talk) return;
  const heard = new Map(); // src -> { level, volume, time }
  const gaps = [];
  for (const [i, clip] of ed.clips.entries()) {
    if (clip.brand || clip.kind !== 'video' || !clip.volume || ed.sources.get(clip.src).file.size > BIG) continue;
    const mono = await ed.monoOf(clip.src);
    if (!mono) continue;
    const part = mono.subarray(Math.round(clip.in * RATE), Math.round(clip.out * RATE));
    const level = loudness(part);
    const entry = heard.get(clip.src) || { parts: [], time: startOf(ed.clips, i) };
    if (level !== null) entry.parts.push([level + db(clip.volume), lengthOf(clip)]);
    heard.set(clip.src, entry);
    if (ed.voice) continue; // its timing must stay
    const start = startOf(ed.clips, i);
    for (const [from, to] of gapsOf(clip, soundRanges(part, RATE, 1, 0.15) || [[0, clip.out - clip.in]])) {
      const time = start + (from - clip.in) / clip.speed;
      if ((to - from) / clip.speed >= (time < 0.1 ? 0.8 : 2)) gaps.push({ src: clip.src, from, to, speed: clip.speed, time });
    }
  }
  const files = [...heard].filter(([, { parts }]) => parts.length).map(([src, { parts, time }]) => ({
    src, time, level: parts.reduce((n, [level, long]) => n + level * long, 0) / parts.reduce((n, [, long]) => n + long, 0),
  }));
  if (gaps.length) {
    const seconds = gaps.reduce((n, g) => n + (g.to - g.from) / g.speed, 0);
    faults.push({ id: 'gaps', time: gaps[0].time, ask: true, text: gaps.length === 1 && gaps[0].time < 0.1 ? `Tahimik ang unang ${seconds.toFixed(1)} segundo. Madalas dito umaalis ang nanonood` : `May ${gaps.length} mahabang patlang na walang nagsasalita, ${seconds.toFixed(1)} segundo lahat`, name: 'Putulin', fix() {
      let next = ed.clips;
      for (const { src, from, to, speed } of gaps) {
        const at = timeOf(next, src, from);
        if (at !== null) next = dropRange(next, at, at + (to - from) / speed, ed.newId);
      }
      ed.setClips(next, 0);
    } });
  }
  if (!files.length) return;
  const loudest = Math.max(...files.map((f) => f.level));
  const weak = files.filter((f) => loudest - f.level > 7);
  if (weak.length) {
    faults.push({ id: 'uneven', bad: true, time: weak[0].time, text: `Hindi pantay ang lakas ng boses: mas mahina ang ${weak.length} video`, name: 'Pantayin', fix() {
      const times = new Map(weak.map((f) => [f.src, 10 ** ((loudest - f.level) / 20)]));
      ed.setClips(ed.clips.map((c) => (times.has(c.src) ? { ...c, volume: Math.min(2, Math.round(c.volume * times.get(c.src) * 20) / 20) } : c)));
    } });
  }
  const volume = Number(ed.value('volume'));
  if (!volume) return;
  const now = loudest + db(volume / 100);
  const louder = Math.min(300, Math.round((volume * 10 ** ((TARGET - now) / 20)) / 5) * 5);
  if (now < TARGET - 8 && louder > volume) faults.push({ id: 'quiet', bad: true, time: 0, text: 'Mahina ang boses sa video', name: 'Lakasan', fix: () => ed.set({ volume: louder }) });
  if (!ed.music || off.music) return;
  const { buffer } = ed.music;
  const song = loudness(buffer.getChannelData(0).subarray(0, buffer.sampleRate * 60), buffer.sampleRate);
  const music = Number(ed.value('musicVolume'));
  const voice = Math.max(now, Math.min(TARGET - 8, now + db(louder / volume))); // after it is made louder
  const over = song === null || !music ? -99 : song + db((music / 100) * (ed.value('duck') ? DUCKED : 1)) - (voice - 10);
  if (over > 1) faults.push({ id: 'music', bad: true, time: ed.captions[0][0].start, text: 'Natatabunan ng musika ang nagsasalita', name: 'Hinaan ang musika', fix: () => ed.set({ musicVolume: Math.max(2, Math.round(music * 10 ** (-over / 20))) }) });
}

function wordFaults(ed, faults, silent) {
  const { width, height } = ed.canvas;
  const upright = isUpright(ed.canvas);
  const total = totalOf(ed.clips);
  const off = ed.rig.off || {};
  const scene = ed.sceneAt(0);
  const position = Number(ed.value('position'));
  const place = upright && scene.captions.length && position > LOW ? 76 : position; // where the captions will be
  if (place !== position) faults.push({ id: 'captions', bad: true, time: ed.captions[0][0].start, text: 'Natatakpan ng TikTok at Reels ang captions: masyadong mababa', name: 'Itaas', fix: () => ed.set({ position: place }) });
  if (!silent && !ed.captions.length && ed.clips.some((c) => c.kind === 'video' && c.volume)) faults.push({ id: 'none', time: 0, text: 'Walang captions. Marami ang nanonood nang walang tunog', ask: true, name: 'Gumawa ng captions', make: 'captions' });
  if (off.graphics) return;
  const ctx = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
  const moves = new Map();
  const longer = new Map();
  let stuck = null;
  let [edge, over] = [0, 0];
  for (const t of ed.texts) {
    if (isCover(t) || t.behind || !t.text?.trim()) continue;
    const spots = [];
    const time = (t.start + Math.min(t.end, total)) / 2;
    drawText(ctx, { ...ed.sceneAt(time), spots }, t);
    const [spot] = spots;
    if (!spot || !(spot.wide > 0)) continue;
    const box = { x: (spot.x / width) * 100, y: (spot.y / height) * 100, wide: (spot.wide / width) * 100, high: (spot.high / height) * 100 };
    const found = better(box, captionBand({ ...scene, position: place, width, height }, t.start, t.end), upright);
    const same = found?.at && Math.hypot(found.at.x - box.x, found.at.y - box.y) < 0.6; // as good as it gets: too large to fit, so moving it again would change nothing
    if (found?.at && !same && !t.keys?.length) { if (found.why === 'edge') edge++; else over++; moves.set(t, { x: (t.x ?? 50) + found.at.x - box.x, y: t.y + found.at.y - box.y }); } else if (found) stuck ??= t;
    const need = t.text.trim().split(/\s+/).length * 0.27 + 0.4;
    const end = Math.min(total, t.start + need);
    if (t.end - t.start < need - 0.25 && end > t.end + 0.2) longer.set(t, end);
  }
  const change = (map, how) => () => ed.put({ texts: ed.texts.map((t) => (map.has(t) ? { ...t, ...how(map.get(t)) } : t)) });
  if (moves.size) faults.push({ id: 'texts', bad: true, time: [...moves.keys()][0].start, text: [edge && `${edge} text ang putol o matatakpan ng app`, over && `${over} text ang nakapatong sa captions`].filter(Boolean).join(', '), name: 'Ilipat', fix: change(moves, (at) => at) });
  if (stuck) faults.push({ id: 'stuck', time: stuck.start, text: 'May text na sumasabay sa captions o lampas sa gilid. Paliitin o ilipat ito' });
  if (longer.size) faults.push({ id: 'fast', time: [...longer.keys()][0].start, text: `${longer.size} text ang nawawala bago mabasa`, name: 'Patagalin', fix: change(longer, (end) => ({ end })) });
}

async function pictureFaults(ed, faults) {
  const total = totalOf(ed.clips);
  const times = [0.05, 0.4, 0.8, 1.3, ...Array.from({ length: 10 }, (_, i) => ((i + 1) / 11) * total)].filter((t) => t < total - 0.05).sort((a, b) => a - b);
  const ctx = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }).getContext('2d', { willReadFrequently: true });
  const seen = [];
  await ed.withPictures(async (mediaAt) => {
    for (const time of times) {
      const { el } = await mediaAt(time);
      ctx.drawImage(el, 0, 0, 32, 32);
      const { data } = ctx.getImageData(0, 0, 32, 32);
      let [sum, most] = [0, 0];
      for (let i = 0; i < data.length; i += 4) { const v = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11; sum += v; if (v > most) most = v; }
      seen.push({ time, light: sum / 1024, black: most < 28 });
    }
  });
  const light = seen.find((s) => !s.black);
  if (!ed.clips[0].brand && light && light !== seen[0] && light.time < 1.5 && !ed.voice) {
    const { src } = ed.clips[0];
    faults.push({ id: 'black', time: 0, ask: true, text: 'Itim ang simula ng video', name: 'Putulin', fix: () => { if (ed.clips[0].src === src) ed.setClips(dropRange(ed.clips, 0, light.time, ed.newId), 0); } });
  }
  const levels = seen.filter((s) => !s.black).map((s) => s.light).sort((a, b) => a - b);
  const middle = levels[levels.length >> 1];
  if (levels.length > 2 && middle < 42 && Number(ed.value('brightness')) <= 105 && !ed.clips.some((c) => c.light > 105)) faults.push({ id: 'dark', time: total / 2, text: 'Madilim ang video', name: 'Paliwanagin', fix: () => ed.set({ brightness: middle < 28 ? 145 : 130 }) });
}

function shapeFaults(ed, faults) {
  const total = totalOf(ed.clips);
  const short = ed.clips.findIndex((c, i) => lengthOf(c) < 0.12 && i < ed.clips.length - 1);
  if (short >= 0) faults.push({ id: 'blink', time: startOf(ed.clips, short), ask: true, text: 'May clip na kumikislap lang dahil sobrang ikli', name: 'Alisin', fix: () => ed.setClips(ed.clips.filter((c) => lengthOf(c) >= 0.12), 0) });
  // The same piece of film shown again. A short replay is a choice; a third of the video is filler that viewers and platforms take for a copy.
  const twice = ed.clips.filter((c, i) => !c.brand && c.kind === 'video' && lengthOf(c) > 1 && ed.clips.slice(0, i).some((b) => b.src === c.src && Math.min(b.out, c.out) - Math.max(b.in, c.in) > 0.7 * (c.out - c.in))); const again = twice.reduce((n, c) => n + lengthOf(c), 0);
  if (again > total * 0.33) faults.push({ id: 'repeat', bad: true, ask: true, time: startOf(ed.clips, ed.clips.indexOf(twice[0])), text: `Paulit-ulit ang kuha: ${Math.round(again)} sa ${Math.round(total)} segundo ay naipakita na`, name: 'Alisin ang ulit', fix: () => ed.setClips(ed.clips.filter((c) => !twice.includes(c)), 0) });
  const small = ed.clips.findIndex((c) => { const s = ed.sources.get(c.src); return c.kind === 'video' && Math.min(s.w, s.h) < 480; });
  if (small >= 0) faults.push({ id: 'small', time: startOf(ed.clips, small), text: 'Mababa ang linaw ng isang video, kaya malabo ito. Gamitin ang orihinal na file kung meron' });
  if (isUpright(ed.canvas) && total > 180) faults.push({ id: 'long', time: 180, text: 'Lampas 3 minuto: hindi ito lalabas bilang Short sa YouTube' });
}

const RANK = ['captions', 'texts', 'fast', 'uneven', 'quiet', 'music', 'dark', 'blink', 'gaps', 'black']; // what changes the times comes last
// Returns the faults, the mistakes first. A part that cannot be read is left out and named in `missed`.
// silent: nobody talks in it.
export async function review(ed, silent = false) {
  const faults = [];
  const missed = [];
  for (const [name, look] of [['text', wordFaults], ['tunog', soundFaults], ['larawan', pictureFaults], ['hugis', shapeFaults]]) {
    try { await look(ed, faults, silent); } catch (error) { if (error.name === 'AbortError') throw error; console.warn(error); missed.push(name); }
  }
  return { missed, faults: faults.sort((a, b) => Number(Boolean(b.bad)) - Number(Boolean(a.bad)) || a.time - b.time) };
}
// Corrects several at once and returns what was done.
export function correct(faults) {
  const able = faults.filter((f) => f.fix).sort((a, b) => RANK.indexOf(a.id) - RANK.indexOf(b.id));
  for (const { fix } of able) fix();
  return able;
}

// Shows on the preview what the app covers; never in the export.
export function createGuide({ canvas, home }) {
  const el = Object.assign(document.createElement('div'), { className: 'app-guide', hidden: true });
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><i></i><i></i><span></span>';
  home.append(el);
  let app = null;
  let was = '';
  return {
    choose(id) {
      app = APPS[id];
      el.hidden = !app;
      was = '';
      if (!app) return;
      const [top, bottom, right, name] = el.children;
      top.style.cssText = `inset:0 0 auto;height:${app.top}%`;
      bottom.style.cssText = `inset:auto 0 0;height:${app.bottom}%`;
      right.style.cssText = `inset:45% 0 ${app.bottom}% auto;width:${app.right}%`;
      name.textContent = `Natatakpan ng ${app.name}`;
      name.style.bottom = `${app.bottom / 2}%`;
    },
    follow() {
      if (!app) return;
      const upright = isUpright(canvas);
      el.hidden = !upright;
      if (!upright) return;
      const [r, h] = [canvas.getBoundingClientRect(), home.getBoundingClientRect()];
      const fit = Math.min(r.width / canvas.width, r.height / canvas.height);
      const [w, tall] = [canvas.width * fit, canvas.height * fit];
      const css = `left:${r.left - h.left + (r.width - w) / 2}px;top:${r.top - h.top + (r.height - tall) / 2}px;width:${w}px;height:${tall}px`;
      if (css !== was) el.style.cssText = was = css;
    },
  };
}
