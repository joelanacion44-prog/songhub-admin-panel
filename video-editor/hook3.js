// The 3s hook: the first three seconds that make a viewer stop. A face that is startled, two looks at what is still to come, large words and a question that is left open. Nothing is spoken: the story of the narrator begins as it is.
import { soundOf } from './plan.js';
import { loudOf } from './funny.js';
import { shortHook } from './hook-start.js';
import { teaseOf } from './hook-words.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

export const HOOK3 = 3;
// Words of a line where much is to be seen, in both languages; what the narrator says there tells which moment makes people curious.
const MUCH = [[3, /\b(sunog|nasunog|sumabog|habol|hinabol|nagtakbuhan|sigaw|sumigaw|multo|ahas|kinagat|nahulog|ginto|kayamanan|milyon|fire|burn\w*|explod\w*|chas\w*|scream\w*|ghost|snake|bit|fell|gold|treasure|million|monster|gun|blood|storm)\b/gi], [2, /\b(tumakbo|umiyak|natakot|nagulat|itinulak|sinuntok|ninakaw|lihim|nakita|bumukas|niyakap|yakap|galit|pulis|ran|runs?|cried|cries|crying|scared|shocked|shouts?|shouted|pushed|stole|secret|hidden|hugged|hugs?|angry|police|knock\w*|speed|rain|hospital|jump\w*|alone)\b/gi], [-2, /\b(ay isang|dati|araw-araw|was the|used to|every day|ledger|company)\b/gi]];
export const muchIn = (words) => Math.min(6, MUCH.reduce((n, [points, re]) => n + points * (String(words).match(re) || []).length, 0));
// Two moments of the story itself, the strongest ones, in their own order; never from the end, which stays a secret.
export function peeksIn({ clips, sounds = [], texts = [], captions = [] }, many = 2, long = 1) {
  const total = totalOf(clips); const list = [];
  clips.forEach((c, i) => {
    if (!['video', 'image'].includes(c.kind)) return; const from = startOf(clips, i); const size = lengthOf(c);
    for (let at = 0; at + long + 0.1 <= size; at += 3) { const start = from + at; const part = (start + long / 2) / total; if (start < 3.2 || part < 0.15 || part > 0.84) continue; const near = (x) => x.start >= start && x.start < start + 3; const score = sounds.filter(near).reduce((n, s) => n + (/boom|dun|impact|hit|sigaw|thunder|kulog|sabog|scream/i.test(s.name || '') ? 1.5 : 0.4), 0) + texts.filter(near).length * 0.5 + (c.keys?.length ? 0.3 : 0) + 1 - Math.abs(part - 0.62); const heard = muchIn(captions.flat().filter((c) => near({ start: c.start })).map((c) => c.word).join(' ')); const inside = Math.min(size - long - 0.05, at + 0.35); list.push({ score: score + heard * 0.55, start, src: c.src, kind: c.kind, in: c.kind === 'image' ? 0 : c.in + Math.max(at, inside) * (c.speed || 1) }); }
  });
  const out = []; for (const p of list.sort((a, b) => b.score - a.score)) { if (out.every((o) => Math.abs(o.start - p.start) > 4)) out.push(p); if (out.length === many) break; } return out.sort((a, b) => a.start - b.start);
}
// words: the large words; face: a shot of its own stands in the first second already (first-shot.js), until `until`. Gives what was done, or null when the video is too short. A second time takes the place of the first.
export function putHook3(ed, { words = '', way = 'auto', said = '', english = false, face = false, until = 1.3 } = {}) {
  const total = totalOf(ed.clips); if (total < 8) return null; const mine = (x) => x.by === 'hook' && !(face && x.first); const facts = { captions: ed.captions || [], clips: ed.clips, sounds: ed.sounds.filter((s) => s.by !== 'hook'), texts: ed.texts.filter((t) => t.by !== 'hook') };
  const cuts = face ? [until, 2.1, HOOK3] : [0, 1, 2, HOOK3]; const peeks = peeksIn(facts, cuts.length - 1); const steps = peeks.length ? peeks.map((p, i) => [p, cuts[i], i === peeks.length - 1 && peeks.length === cuts.length - 1 ? HOOK3 : cuts[i + 1]]) : [];
  const overlays = [...steps.map(([p, start, end], i) => ({ id: ed.newId(), src: p.src, kind: p.kind, in: p.in, start, end, x: 50, y: 50, size: 100, tall: 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', by: 'hook', three: true, keys: i % 2 ? [{ t: 0, x: 50, y: 50, size: 122, angle: 0, opacity: 1 }, { t: end - start, x: 50, y: 50, size: 104, angle: 0, opacity: 1, line: true }] : [{ t: 0, x: 50, y: 50, size: 103, angle: 0, opacity: 1 }, { t: end - start, x: 50, y: 50, size: 124, angle: 0, opacity: 1, line: true }] })), ...ed.overlays.filter((o) => !mine(o))]; if (face) for (const o of overlays) if (o.first) o.three = true;
  const sounds = ed.sounds.filter((s) => s.by !== 'hook' || face); const put = (kind, at, loud) => { const s = soundOf(kind, 0, at, loudOf(kind) * loud, ed.newId); if (s) sounds.push({ ...s, by: 'hook' }); }; if (!face) put('Boom', 0.02, 1); for (const [, start] of steps.slice(face ? 1 : 0)) if (start > 0.5) put('Whoosh', start - 0.1, 0.6); put('Pop', 2.02, 0.8);
  const large = shortHook(words); const tease = teaseOf(way, `${words} ${said}`, english); const text = (t, start, end) => ({ text: t, kind: 'kinetic', start, end, x: 50, y: face ? 16 : 22, size: t.length < 14 ? 14 : 12, color: '#ffe04a', by: 'hook' });
  const texts = [...ed.texts.filter((t) => !mine(t) && (t.start >= HOOK3 || t.kind === 'vfx')), ...(large ? [text(large, 0, 1.95)] : []), { ...text(tease, large ? 2 : 0.05, HOOK3 + 0.1), color: '#ffffff' }];
  ed.put({ overlays, texts, sounds: sounds.sort((a, b) => a.start - b.start) });
  return [...(large ? [`malaking salita: ${large}`] : []), `bitin: ${tease}`, ...(steps.length ? [`${steps.length} silip sa darating`] : [])];
}
