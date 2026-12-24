// "Utusan ang mga bot": every tool of the Live editor by a sentence. The AI gets the names, this page finds the tools and the clips.
import { KIT, use } from './kit.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

// What each group is called for the AI. Copying a style and music by mood have their own ways.
const GROUPS = {
  Hiwa: 'clip', 'Multi frame': 'frames', 'Green screen': 'key', Background: 'behind', Border: 'border', Boses: 'voice', 'Tatag at linaw': 'repair', Bilis: 'speed', Galaw: 'camera', Effects: 'fx', 'Kulay at likod': 'colour',
  'Text at tunog': 'add', Filter: 'look', Transition: 'join', Hugis: 'shape', 'Galaw ng text': 'textmove', 'Kusang edit': 'auto', 'Pro na kulay at ilaw': 'grade', '3D at istilo': 'three', 'Pro na tunog': 'studio', Graphics: 'graphic',
  'Studio: kulay at liwanag': 'tint', 'Studio: ilaw at lente': 'lamp', 'Studio: sining': 'art', 'Studio: retro at hugis': 'retro', 'Lakas ng studio': 'strength',
};
const NOT = new Set(['replay', 'keyPoint', 'keyOver', 'ownBack']); // these ask for a file or a finger, or change nothing
const tools = new Map(); // 'fx/snow' -> { tool, home }
for (const home of KIT) if (GROUPS[home.name]) for (const tool of home.tools) if (!NOT.has(tool.id) && !tool.files && !tool.point) tools.set(`${GROUPS[home.name]}/${tool.id}`, { tool, home });
export const offered = () => {
  const out = {};
  for (const [key, { tool }] of tools) { const [group, id] = key.split('/'); (out[group] ??= []).push(tool.options ? `${id}(${tool.options.map((o) => o[0]).join(',')})` : id); }
  out.narrate = ['read']; // not a tool: the narrator does it
  return out;
};
// For the page where the owner makes a node: every tool with its name, its group and its choices.
export const toolList = () => [...tools].map(([key, { tool, home }]) => ({ key, name: tool.name, group: home.name, options: tool.options || null }));
export const toolNamed = (key) => { const t = tools.get(key); return t && { key, name: t.tool.name, group: t.home.name, options: t.tool.options || null }; };
const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// Without AI: the tool whose whole name is in the sentence, the longest name first.
export function named(wish) {
  const text = ` ${plain(wish)} `;
  const found = [...tools].filter(([, { tool }]) => plain(tool.name).length > 3 && text.includes(` ${plain(tool.name)} `)).sort((a, b) => b[1].tool.name.length - a[1].tool.name.length)[0];
  return found ? [{ name: found[0], clip: /\b(buong|lahat)\b/.test(text) ? 0 : -1, second: 0, words: '', off: /\b(alisin|tanggalin|walang|huwag)\b/.test(text) }] : [];
}
const TIMED = ['add', 'graphic', 'textmove']; // these go to a moment, the others to a clip
const groupOf = (step) => step.name.split('/')[0];
// Where a step goes: the second in the video, inside the clip that is meant.
export function timeOfStep(ed, step, here) {
  const total = totalOf(ed.clips);
  if (TIMED.includes(groupOf(step)) && step.second > 0) return Math.min(step.second, Math.max(0, total - 1));
  const clip = ed.clips[step.clip - 1];
  return clip ? startOf(ed.clips, step.clip - 1) + (groupOf(step) === 'clip' ? lengthOf(clip) / 2 : 0.02) : Math.min(here, Math.max(0, total - 0.05));
}
// The steps that are there, from the last clip to the first, so that a change of length does not move the others.
const found = (name) => (tools.has(name) ? name : [...tools.keys()].find((k) => k.split('/')[1] === String(name).split('/').pop()) || ''); // right tool, wrong group
export const toolSteps = (ed, steps, here, wish = '') => (steps || []).map((s) => ({ ...s, name: found(String(s.name).trim()) })).filter((s) => s.name).map((s) => ({ ...s, words: String(s.words || '').trim() }))
  .map((s) => { const { options } = tools.get(s.name).tool; return options ? { ...s, words: choiceIn(options, s.words, wish) } : s; })
  .filter((s) => s.clip <= ed.clips.length).sort((a, b) => timeOfStep(ed, b, here) - timeOfStep(ed, a, here));
// The choice of a tool that is meant: what the AI gave, else the one of which a word of its own is in the sentence.
export function choiceIn(options, given, wish) {
  const exact = options.find((o) => String(o[0]).toLowerCase() === given.toLowerCase());
  if (given && exact) return String(exact[0]);
  const names = options.map((o) => plain(String(o[1])).split(' '));
  const own = names.map((words) => words.filter((w) => w.length > 1 && names.filter((other) => other.includes(w)).length === 1));
  for (const text of [given, wish]) { const at = own.findIndex((words) => words.some((w) => ` ${plain(text)} `.includes(` ${w} `))); if (at >= 0) return String(options[at][0]); }
  return '';
}
export const homeOf = (step) => tools.get(step.name);

// Uses one tool. clip 0: every clip; off: take it away; words: a choice of the tool, or what a text says.
export async function useStep(ed, step, more) {
  const { tool } = homeOf(step);
  const time = timeOfStep(ed, step, more.time);
  const whole = ['auto', 'join'].includes(groupOf(step)); // goes through the video by itself, so it is used once
  const all = step.clip === 0 && !whole && !TIMED.includes(groupOf(step)) && groupOf(step) !== 'clip';
  const { index } = locate(ed.clips, time);
  const off = step.off === true;
  if (off && groupOf(step) === 'join') {
    ed.setClips(ed.clips.map((c, i) => (step.clip === 0 || i === (index || 1) ? { ...c, transition: 'none' } : c)));
    return { text: 'Inalis ang transition' };
  }
  const places = all && !tool.values ? ed.clips.map((_, i) => i) : [index]; // what has no switch is done clip by clip
  let done = null;
  for (const i of places.reverse()) {
    let clip = ed.clips[i];
    if (tool.on) {
      const wrong = (c) => Boolean(tool.on(c)) === off; // still to be changed
      if (all && tool.values) clip = ed.clips.find((c) => wrong(c) && (!tool.fits || tool.fits(c))) || clip;
      if (!wrong(clip)) { done ??= { text: off ? `Wala namang ${tool.name}` : `Naroon na ang ${tool.name}` }; continue; }
    }
    const start = startOf(ed.clips, ed.clips.indexOf(clip));
    const at = places.length > 1 || (all && tool.on) ? start + 0.02 : time;
    if (!more.still) ed.player.seek(at);
    const option = tool.options && (tool.options.find((o) => String(o[0]).toLowerCase() === String(step.words).toLowerCase()) || tool.options[0])[0];
    const before = ed.texts.length;
    done = await use(tool, { ed, ...more, put: true, index: ed.clips.indexOf(clip), clip, start, time: at, all: (whole && step.clip === 0) || (all && Boolean(tool.values)) }, option);
    if (step.words && !off && !tool.options && ed.texts.length > before) { const last = ed.texts.length - 1; ed.put({ texts: ed.texts.map((t, k) => (k === last ? { ...t, text: step.words.slice(0, 120) } : t)) }); }
  }
  return { text: `${done.text}${all && ed.clips.length > 1 && !off ? ', sa buong video' : ''}` };
}
