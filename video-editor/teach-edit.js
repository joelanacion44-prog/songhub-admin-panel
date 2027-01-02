// What the Instructions say about editing, as work: which of the nine AI cursors join, how much each brings, its colour, what it never uses; and the style of the whole video. Used by the Editor and the Live editor. No AI is asked.
import { CUSTOM, customStyle, EDITS } from './edits.js';
import { CURSORS, skillOf, skillPlan } from './skills.js';
import { readTeach, taughtSkills } from './teach.js';
import { totalOf } from './timeline.js';

// The choices for the whole video that can be taught: [key, name, choices]. '' leaves it as it is.
const LEAVE = [['', 'Huwag baguhin']];
export const EDIT_CHOICES = [
  ['style', 'Istilo ng edit', [...LEAVE, ...Object.entries(EDITS).map(([id, e]) => [id, e.name])]],
  ...['camera', 'join', 'design', 'tint', 'words', 'spot', 'look', 'music', 'hit', 'gaps'].map((key) => { const [, name, list] = CUSTOM.find(([id]) => id === key); return [key, name, [...LEAVE, ...list.filter(([id]) => id)]]; }), // in hit and gaps "none" is its own word below
];
for (const key of ['hit', 'gaps']) EDIT_CHOICES.find(([id]) => id === key)[2].splice(1, 0, ['off', 'Wala']);
export const fitsEdit = (key, value) => Boolean(value) && EDIT_CHOICES.some(([id, , list]) => id === key && list.some(([v]) => v === value));
const PART = { camera: 'camera', join: 'joins', design: 'captions', tint: 'captions', words: 'captions', spot: 'captions', look: 'look', music: 'music', hit: 'sounds', gaps: 'gaps' };

// The style and its parts for style-edit.js, or null when nothing was taught about it. Pure.
export function taughtEdit(t = readTeach()) {
  const own = Object.fromEntries(Object.entries(t.edit).filter(([k, v]) => fitsEdit(k, v))); if (!Object.keys(own).length) return null; const base = EDITS[own.style]; const { style: _, ...more } = own; const made = customStyle({ ...more, ...(more.tint && !more.design && { design: 'clean' }), hit: more.hit === 'off' ? '' : more.hit, gaps: more.gaps === 'off' ? '' : more.gaps });
  const from = { camera: ['camera'], join: ['join'], design: ['caption', 'exact'], tint: ['caption', 'exact'], words: ['words'], spot: ['y'], look: ['grade'], music: ['music', 'level'], hit: ['hit', 'loud'], gaps: ['gaps'] }; const style = { ...(base || { ...made, effect: 'none', bar: 'none' }), name: 'Instructions mo' }; for (const k of Object.keys(more)) for (const f of from[k]) style[f] = made[f];
  if (base && more.tint && !more.design) Object.assign(style, { caption: [base.caption?.[0] || 'clean', more.tint], exact: undefined });
  const parts = new Set(base ? ['gaps', 'camera', 'joins', 'captions', 'look', 'music', 'sounds'] : Object.keys(more).map((k) => PART[k])); if (more.gaps === 'off') parts.delete('gaps'); if (more.music === 'none') parts.delete('music'); return { style, parts };
}
export const teamOn = (t = readTeach()) => CURSORS.map(([id]) => id).filter((id) => t.team[id]?.on !== 0);
export const hasTeam = (t = readTeach()) => Object.keys(t.team).length > 0 || t.skills.length > 0;
// What the cursors bring, by the Instructions. options: as for skillPlan.
export function taughtPlan(captions, total, options = {}, t = readTeach()) {
  const who = (options.who || CURSORS.map(([id]) => id)).filter((id) => t.team[id]?.on !== 0); if (!who.length) return []; return skillPlan(captions, total, { ...options, who, own: taughtSkills(captions, t).filter((s) => !s.part), team: t.team }).map((o) => { const tint = t.team[o.by]?.tint; return tint ? { ...o, tint } : o; });
}
// For the Live editor, after its own nine: the style of the owner and the skills of the cursors. Gives what was done.
export async function followTeach(ed, { tell = () => {}, signal } = {}) {
  const t = readTeach(); const did = []; const edit = taughtEdit(t); if (edit) { tell('Sinusunod ang Instructions mo'); const { applyEdit } = await import('./style-edit.js'); did.push(...await applyEdit(ed, edit.style, { parts: edit.parts, tell, signal })); }
  if (ed.captions.length) { const { obey, saidNow } = await import('./skill-obey.js'); const list = saidNow(ed, t); if (list.length) { const { did: made, missed } = await obey(ed, list, { tell, signal }); did.push(...made, ...missed); } } // what was ordered in the video itself
  if (hasTeam(t) && ed.captions.length) { const there = ed.texts; const list = taughtPlan(ed.captions, totalOf(ed.clips), {}, t).filter((o) => !there.some((x) => x.start < o.end && x.end > o.start)).map(({ by, ...x }) => x); if (list.length) { ed.put({ texts: [...there, ...list] }); did.push(`${list.length} skill`); } } return did;
}
export const nameOfSkill = (id) => skillOf(id)?.[2] || id;
