// The characters that the owner made: who it is, and how he or she looks. Kept on this device. A node carries the whole character as one line of text, so that the cloud can draw it too. No page here.
import { TTS_VOICES } from './tts-voices.js';
import { cleanLook, LOOKS, WORN } from './scene-words.js';

export const PERSONS = { man: 'Lalaki', woman: 'Babae', boy: 'Batang lalaki', girl: 'Batang babae', grandfather: 'Lolo', grandmother: 'Lola' };
export const PANTS = { navy: '#34405f', brown: '#5b4636', grey: '#6d7285', black: '#2b2a36', green: '#47603f', red: '#8d3a3f' };
export const MOST = 24; const KEY = 'my-characters';
const nameOf = (name) => String(name || '').replace(/[|\n\r<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24);
const idOf = (id) => (/^[a-z0-9]{4,20}$/.test(id) ? id : '');

// Only what is known. Null when it is no character.
export function cleanCharacter(c) {
  if (!c || typeof c !== 'object' || !idOf(c.id) || !Object.hasOwn(PERSONS, c.who)) return null;
  return { id: c.id, name: nameOf(c.name) || PERSONS[c.who], who: c.who, look: cleanLook({ ...c.look, wear: Array.isArray(c.look?.wear) ? c.look.wear : [] }, c.who), pants: Object.hasOwn(PANTS, c.pants) ? c.pants : 'navy', ...(TTS_VOICES.some(([v]) => v === c.voice) && { voice: c.voice }) };
}
export const pack = (c) => { const { id, name, who, look: l, pants } = cleanCharacter(c); return [id, who, l.skin, l.hair, l.hair_colour, l.clothes, l.colour, pants, l.wear.join('+'), name].join('|'); };
export function unpack(text) {
  if (typeof text !== 'string' || text.length > 260) return null; const p = text.split('|'); if (p.length !== 10) return null; const [id, who, skin, hair, hair_colour, clothes, colour, pants, wear, name] = p;
  return cleanCharacter({ id, who, name, pants, look: { skin, hair, hair_colour, clothes, colour, wear: wear ? wear.split('+') : [] } });
}
export const tidy = (text) => { const c = unpack(text); return c ? pack(c) : ''; };

const read = () => { try { const all = JSON.parse(globalThis.localStorage?.getItem(KEY) || '[]'); return Array.isArray(all) ? all : []; } catch { return []; } };
const face = (v) => (typeof v === 'string' && v.length < 60000 && /^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(v) ? v : '');
export const characters = () => read().map((c) => { const ok = cleanCharacter(c); return ok && { ...ok, face: face(c.face) }; }).filter(Boolean).slice(0, MOST);
const write = (all) => localStorage.setItem(KEY, JSON.stringify(all));
export function keepCharacter(c) { // a new one comes first, a known one stays where it is
  const ok = { ...cleanCharacter(c), face: face(c.face) }; const all = characters(); const at = all.findIndex((x) => x.id === ok.id); if (at >= 0) all[at] = ok; else { if (all.length >= MOST) throw new Error(`Hanggang ${MOST} tauhan lang. Magbura muna ng isa.`); all.unshift(ok); }
  try { write(all); } catch { throw new Error('Puno na ang storage ng browser. Magbura ng ibang tauhan.'); } return ok;
}
export const dropCharacter = (id) => write(characters().filter((c) => c.id !== id));
export const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Who of them a story is about: the one whose name stands in its first two lines.
export function namedIn(says, all = characters()) {
  const words = ` ${plain(says.slice(0, 2).join(' ')).replace(/[^\p{L}\p{N}]+/gu, ' ')} `; let best = null; let at = Infinity;
  for (const c of all) { const name = plain(c.name).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (name.length < 2 || Object.values(PERSONS).some((p) => plain(p) === name)) continue; const i = words.indexOf(` ${name} `); if (i >= 0 && i < at) { best = c; at = i; } }
  return best;
}
const asNow = (text, all) => { const c = unpack(text); return c && { ...(all.find((x) => x.id === c.id) || c) }; };
const spoken = (c) => plain(c.name).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The people of an Animation node as text, one on a line. First the lead: who was chosen, as he looks now, or who is named in the story, or what stands in "Tauhan". Then the second one that was chosen, with a * before it, and everybody of the library who is named further on.
export function heroOf(values, scenes = []) {
  const all = characters(); const says = scenes.map((s) => s?.say || ''); const lead = asNow(values.mine, all) || (values.who ? null : namedIn(says, all)); const mate = asNow(values.mate, all);
  const words = ` ${plain(says.join(' ')).replace(/[^\p{L}\p{N}]+/gu, ' ')} `; const more = all.filter((c) => c.id !== lead?.id && c.id !== mate?.id && spoken(c).length > 1 && !Object.values(PERSONS).some((p) => plain(p) === spoken(c)) && words.includes(` ${spoken(c)} `)).slice(0, 6);
  return [lead ? pack(lead) : values.who || '', ...(mate && mate.id !== lead?.id ? [`*${pack(mate)}`] : []), ...more.map(pack)].join('\n').trimEnd();
}
// The same text read again: { lead, mate, all, who }; who: what is no character of the owner.
export function peopleIn(text) {
  const [one = '', ...rest] = String(text || '').split('\n'); const lead = unpack(one); const mate = rest.filter((t) => t[0] === '*').map((t) => unpack(t.slice(1))).find(Boolean) || null; return { lead, mate, all: [mate, ...rest.filter((t) => t[0] !== '*').map(unpack)].filter(Boolean), who: lead ? '' : one };
}
const SHE = ['woman', 'girl', 'grandmother', 'teacher']; const YOUNG = ['boy', 'girl', 'student'];
// Who of them the other one of a line is: who is called by name there, or the second one that was chosen when the line means somebody like that.
export function otherOf({ mate, all }, say, cast) {
  const words = ` ${plain(say).replace(/[^\p{L}\p{N}]+/gu, ' ')} `; const named = all.find((c) => spoken(c).length > 1 && words.includes(` ${spoken(c)} `)); if (named) return { one: named, named: true };
  if (mate && cast?.other && !(cast.word && /^\p{Lu}/u.test(cast.word)) && SHE.includes(cast.other) === SHE.includes(mate.who) && YOUNG.includes(cast.other) === YOUNG.includes(mate.who) && cast.other.startsWith('grand') === mate.who.startsWith('grand')) return { one: mate, named: false }; return null;
}
// "Pinagalitan ni Ana si Ben": a line about two others, without the lead. [who does it, whom], or null.
export function duoOf({ lead, all }, say) {
  const t = ` ${plain(say).replace(/[^\p{L}\p{N}]+/gu, ' ')} `; if (lead && t.includes(` ${spoken(lead)} `)) return null; const a = all.find((c) => t.includes(` ni ${spoken(c)} `)); const b = a && all.find((c) => c !== a && t.includes(` si ${spoken(c)} `)); return b ? [a, b] : null;
}
// What the AI that writes the script has to know about them.
export const toldOf = (values) => { const all = characters(); const [a, b] = [asNow(values.mine, all), asNow(values.mate, all)]; const say = (c) => `${c.name} (${{ man: 'a man', woman: 'a woman', boy: 'a little boy', girl: 'a little girl', grandfather: 'an old man', grandmother: 'an old woman' }[c.who]})`; return [a && `The story is about ${say(a)}. Name ${a.name} in the first line.`, b && `The other person of the story is ${say(b)}; use the name ${b.name}.`].filter(Boolean).join(' '); };
// The voices of those who have one of their own: { name in the script: voice }.
export const voicesOf = (names) => { const all = characters().filter((c) => c.voice); return Object.fromEntries(names.map((n) => [n, all.find((c) => spoken(c) === plain(n).trim())?.voice]).filter(([, v]) => v)); };
export const childNamed = (name) => characters().some((c) => ['boy', 'girl'].includes(c.who) && spoken(c) === plain(name).trim());
// Everybody as text, to be carried to another device, and back. Pictures are drawn again there.
export const asText = () => ['Eksena tauhan', ...characters().map((c) => `${pack(c)}|${c.voice || ''}`)].join('\n');
export function fromText(text) { return String(text || '').slice(0, 20000).split(/\n+/).map((t) => t.trim().split('|')).filter((p) => p.length === 11).map((p) => cleanCharacter({ ...unpack(p.slice(0, 10).join('|')), voice: p[10] })).filter(Boolean).slice(0, MOST); }
const any = (list) => list[Math.floor(Math.random() * list.length)];
export function surprise(who = any(Object.keys(PERSONS))) {
  const she = ['woman', 'girl', 'grandmother'].includes(who); const old = who.startsWith('grand');
  const hair = she ? ['long', 'wavy', 'bob', 'ponytail', 'pigtails', 'bun', 'curly'] : ['short', 'side', 'spiky', 'curly', 'bald']; const clothes = LOOKS.clothes.filter((c) => she || !['dress', 'duster'].includes(c));
  const wear = [any(['', '', 'glasses']), any(['', 'cap', 'headphones', 'straw_hat', 'crown', ...(she ? ['bow', 'headscarf'] : [])]), ...(she ? [any(['', 'earrings'])] : ['boy'].includes(who) ? [] : [any(['', '', 'beard', 'moustache'])])].filter((x) => WORN.includes(x));
  return { who, look: cleanLook({ skin: any(LOOKS.skin), hair: any(hair), hair_colour: old ? any(['grey', 'white']) : any(LOOKS.hair_colour.filter((c) => !['grey', 'white'].includes(c))), clothes: any(clothes), colour: any(LOOKS.colour), wear }, who), pants: any(Object.keys(PANTS)) };
}
