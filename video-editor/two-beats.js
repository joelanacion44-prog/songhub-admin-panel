// A scene of two sentences is seen as two deeds: first the fish slips out of the net, then the boy whispers, each while the narrator says it. No page here.
import { RATE } from './acting.js';

const MANY = 3; // words that a sentence needs to be seen by itself
const words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
// A line in two parts at the end of a sentence, as even as can be, or null. Words in quotes stay with who says them.
export function halves(say) {
  const text = String(say || '').trim(); const ends = [...text.matchAll(/[.!?…]+["”’']?\s+(?=["“‘'¿¡]?\p{Lu})/gu)].map((m) => m.index + m[0].length).filter((at) => { const open = (text.slice(0, at).match(/[“"]/g) || []).length; const shut = (text.slice(0, at).match(/[”"]/g) || []).length; return /"/.test(text) ? (text.slice(0, at).match(/"/g) || []).length % 2 === 0 : open <= shut; });
  const good = ends.map((at) => [text.slice(0, at).trim(), text.slice(at).trim()]).filter(([a, b]) => words(a) >= MANY && words(b) >= MANY); if (!good.length) return null; const off = ([a, b]) => Math.abs(a.length - b.length); return good.reduce((x, y) => (off(y) < off(x) ? y : x));
}
// What the AI listed for a scene that is no thing to hold or to see: faces, people, hands, arrows, weather, buildings.
const NOTHING = /[\u{1F600}-\u{1F64F}\u{1F910}-\u{1F93A}\u{1F970}-\u{1F97A}\u{1F9D0}-\u{1F9DF}\u{1F440}-\u{1F450}\u{1F464}-\u{1F478}\u{1F481}-\u{1F487}\u{1F590}\u{1F595}\u{1F596}\u{1F4A5}-\u{1F4AB}\u{1F30A}\u{1F30C}\u{1F311}-\u{1F320}\u{1F6B6}\u{1F3C3}\u{1F5E3}\u{1F463}\u{1F55B}-\u{1F567}\u{1F51D}-\u{1F53D}\u{2194}-\u{21AA}\u{2B05}-\u{2B07}\u{27A1}\u{2728}\u{2757}\u{2753}\u{2B50}\u{2705}\u{274C}\u{1F18E}-\u{1F251}]|^[\d#*]/u;
export const sensible = (show, say = '') => show.filter((e) => !NOTHING.test(e) && !/[\u{1F6A3}\u{26F5}\u{1F6A4}\u{1F6F6}\u{1F6A2}\u{26F4}]/u.test(e) && !(/💡/u.test(e) && !/\b(?:ilaw|bombilya|lamp|bulb|light)\b/i.test(say)) && !(/🔥/u.test(e) && !/\b(?:apoy|sunog|nasusunog|siga|fire|flames?|burn\w*)\b/i.test(say)));
const LEAST = 1.5; // seconds
// The scene at time t: [what is drawn, its own time, its own length]. plan.then is the second half; the voice says where it begins.
export function beatOf(plan, t, seconds) { const all = halvesOf(plan, seconds); return all.length < 2 || t < all[1][1] ? [all[0][0], t, all[0][2]] : [all[1][0], t - all[1][1], all[1][2]]; }
export function halvesOf(plan, seconds) {
  const { then } = plan; if (!then || seconds < 2 * LEAST + 0.4) return [[plan, 0, seconds]];
  if (!plan.cut || plan.cutFor !== seconds) { // once: both halves get their part of the voice, of the camera and of the end
    const voice = plan.voice ??= { spoken: plan.spoken || 0, levels: plan.levels || null, tail: plan.tail || 0 }; const long = voice.spoken || Math.min(seconds, words(`${plan.say} ${then.say}`) / 2.4 + 0.2); const cut = Math.min(seconds - LEAST, Math.max(LEAST, long * (plan.say.length / (plan.say.length + then.say.length)) + 0.08)); const at = Math.round(cut * RATE);
    Object.assign(plan, { cut, cutFor: seconds, spoken: Math.min(cut, long), levels: voice.levels?.slice(0, at) || null, tail: 0, speech: null }); Object.assign(then, { spoken: Math.max(0.4, long - cut), levels: voice.levels?.slice(at) || null, tail: voice.tail, angle: then.angle ?? plan.angle, speech: null });
  }
  return [[plan, 0, plan.cut], [then, plan.cut, seconds - plan.cut]];
}
