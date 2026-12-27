// What the editing bots of the office really do to the open project. The editor runs out of sight (studio.js); bench is one opened project.
import { freshTrack, MOOD_NAMES } from './music.js';
import { payBroll } from './paid.js';
import { soundOf } from './plan.js';
import { SHORT_LENGTHS } from './shorts.js';
import { makeToon, planScene } from './toon.js';
import { addVoice, voiceWish } from './voiceover.js';

// In the order that works: cuts first, because they move everything that comes after them.
export const EDIT_ORDER = ['caption', 'revise', 'repurpose', 'translate', 'edit', 'broll', 'sfx', 'music'];
export const DOING = {
  caption: 'Ginagawang captions ang boses', revise: 'Binabago ang video', repurpose: 'Gumagawa ng short clip', translate: 'Isinasalin ang captions', edit: 'Naglalagay ng effects at galaw',
  broll: 'Gumagawa ng B-roll', sfx: 'Naglalagay ng sound effects', music: 'Gumagawa ng musika',
};
const CHANGE = /\b(alis\w*|tanggal\w*|burah\w*|hina\w*|lakas\w*|remove|delete|volume|laki\w*|liit\w*|palit\w*|baguhin|kulay|itama|ayusin|posisyon|putul\w*|paikli\w*|bilis\w*|bagal\w*|cut)\b/i;
const MORE = /\b(gawing|mas|dagdag\w*|bawas\w*)\b/i;
const CUTS = /\b(putul\w*|paikli\w*|bilis\w*|bagal\w*|cut)\b/i; // work for the Revise bot, whoever is asked
const REMOVE = /\b(alis\w*|tanggal\w*|burah\w*|remove|delete)\b/i;
const GAPS = [2.5, 1]; // seconds between two sounds; closer only when nothing fits otherwise

export const moodOf = (task) => MOOD_NAMES.find(([id, name]) => [id, name].some((w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, 'iu').test(task)))?.[0] || 'ai';
export const languageOf = (task) => (/\b(english|ingles)\b/i.test(task) ? 'en' : 'tl');
export function secondsOf(task) {
  const wanted = Number(task.match(/\d+/)?.[0]) || 30;
  return SHORT_LENGTHS.reduce((best, n) => (Math.abs(n - wanted) < Math.abs(best - wanted) ? n : best));
}

// Where sounds help: at every cut, and on the lines between them that have none yet. Returns [time, kind].
export function soundSpots(starts, lines, sounds, seconds, gap = GAPS[0]) {
  const taken = sounds.map((s) => s.start);
  const spots = [];
  const add = (time, kind) => {
    if (time < 0 || time > seconds - 0.4 || spots.length >= 20 || taken.some((t) => Math.abs(t - time) < gap)) return;
    taken.push(time);
    spots.push([time, kind]);
  };
  starts.slice(1).forEach((t) => add(Math.max(0, t - 0.1), 'Whoosh'));
  lines.forEach((t) => add(t, spots.length % 2 ? 'Pop' : 'Whoosh'));
  if (!spots.length && !sounds.length) add(0, 'Whoosh');
  return !spots.length && gap > GAPS[1] ? soundSpots(starts, lines, sounds, seconds, GAPS[1]) : spots.sort((a, b) => a[0] - b[0]);
}
const skip = (why) => ({ text: `Nilaktawan: ${why}`, changed: false });
const made = (text) => ({ text, changed: true });
const step = (skipped, text) => (skipped ? skip(skipped) : made(text));

// One bot at the open project. ask: { shots(video), picture(words, shape) }. onSay(text, picture) shows what is being made. Returns { text, changed }: what was done, in words.
export async function workOn(bot, task, bench, ask, onSay, signal) {
  const { ed } = bench;
  const wish = task.trim();
  const revise = async () => made(await bench.revise({ wish }));
  const captions = async () => { if (!ed.captions.length) await bench.captions(); return ed.captions.length; };
  bench.fresh();
  const spoken = bot !== 'translate' && bot !== 'repurpose' && bot !== 'broll' && voiceWish(wish);
  if (spoken) {
    const { text, script } = await addVoice(ed, spoken, onSay, signal);
    const rest = spoken.rest && await bench.revise({ wish: spoken.rest });
    return { text: [text, rest].filter(Boolean).join('; '), changed: !script || Boolean(rest), script };
  }
  if (bot === 'revise') {
    if (!wish) throw new Error('Isulat kung ano ang gusto mong baguhin.');
    return revise();
  }
  if (bot === 'caption') {
    const had = ed.captions.length;
    if (!await captions()) return skip('walang narinig na nagsasalita');
    if (CHANGE.test(wish) || MORE.test(wish)) return revise();
    return had ? skip(`may ${had} caption na ang video`) : made(`${ed.captions.length} caption ang nagawa`);
  }
  if (bot === 'translate') {
    if (!await captions()) return skip('walang captions na isasalin');
    const to = languageOf(wish);
    await bench.translate({ to });
    return made(`Naisalin ang captions sa ${to === 'en' ? 'English' : 'Tagalog'}`);
  }
  if (bot === 'repurpose') return step(await bench.short({ seconds: String(secondsOf(wish)), rank: '1' }), 'Nagawa ang short clip');
  if (bot === 'edit') {
    if (CUTS.test(wish)) return revise();
    if (!await captions()) return skip('walang nagsasalita kaya hindi alam kung saan bagay ang effects');
    if (ed.passed.effects === 'done' && (CHANGE.test(wish) || MORE.test(wish))) return revise();
    return step(await bench.effects({ look: /\bmasigla\b/i.test(wish) ? 'masigla' : /\b(malinis|simple)\b/i.test(wish) ? 'malinis' : /\b(kuwento|kwento)\b/i.test(wish) ? 'kuwento' : '' }), 'Nailagay ang effects, galaw at tunog');
  }
  if (bot === 'music') {
    const mood = moodOf(wish);
    if (!ed.music) return step(await bench.music({ track: mood }), 'Nalagyan ng musika');
    if (CHANGE.test(wish)) return revise();
    if (mood === 'ai') return skip('may musika na. Isulat kung anong klase ang gusto mo');
    await ed.makeMusic(freshTrack(mood));
    return made('Napalitan ang musika');
  }
  if (bot === 'sfx') {
    if (REMOVE.test(wish)) return revise();
    let time = 0;
    const starts = ed.clips.map((c) => { const start = time; time += (c.out - c.in) / c.speed; return start; });
    const added = soundSpots(starts, ed.captions.map((c) => c[0].start), ed.sounds, ed.player.duration).flatMap(([start, kind], i) => soundOf(kind, i, start, 60, ed.newId) || []);
    if (!added.length) return skip('may mga tunog na ang bawat bahagi');
    ed.put({ sounds: [...ed.sounds, ...added] });
    return made(`${added.length} sound effect ang nailagay`);
  }
  // B-roll: pictures for what is said, drawn here when there is no free AI for pictures.
  if (!await captions()) return skip('walang nagsasalita kaya hindi alam kung ano ang ipapakita');
  const { shots, freePictures } = await ask.shots(ed.captions.map((c) => `${c[0].start.toFixed(1)} ${c.map((w) => w.word).join(' ')}`).join('\n').slice(0, 7000));
  const full = ed.overlays.filter((o) => o.tall).map(({ start, end }) => ({ start, end }));
  const good = [];
  for (const s of shots) {
    const shot = { ...s, seconds: Math.min(4, Math.max(1.5, s.seconds)) };
    const end = shot.start + shot.seconds;
    if (good.length === 5 || !(shot.start >= 1) || end > ed.player.duration || full.some((o) => shot.start < o.end && end > o.start)) continue;
    full.push({ start: shot.start, end });
    good.push(shot);
  }
  const { width, height } = ed.canvas;
  const shape = width > height ? '16:9' : width === height ? '1:1' : '9:16';
  // A file of the editor's own window, because it checks what kind of thing it gets.
  const { File: Own } = ed.canvas.ownerDocument.defaultView;
  for (const [i, shot] of good.entries()) {
    const words = `B-roll ${i + 1} sa ${good.length}: ${shot.why}`;
    onSay(words);
    const blob = ((freePictures || payBroll()) && await ask.picture(shot.picture, shape).catch(() => null))
      || await makeToon(planScene({ say: shot.why, picture: `${shot.picture} ${shot.find}` }, i + 1, good.length + 2), shape, shot.seconds + 0.1, (picture) => onSay(words, picture), () => signal.aborted, true);
    if (!blob) throw Object.assign(new Error('Itinigil ang edit.'), { stopped: true });
    const before = ed.overlays.length;
    ed.placeShot(new Own([blob], `B-roll ${shot.find}`, { type: blob.type || 'video/mp4' }), shot);
    await bench.until(() => ed.overlays.length > before);
  }
  return good.length ? made(`${good.length} B-roll ang nailagay: ${good.map((s) => s.why).join('; ')}`) : skip('walang bagay na lugar para sa B-roll');
}
