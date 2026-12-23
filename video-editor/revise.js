// The changes the Revise bot may make. The server offers this list to the AI; the browser checks every step again.
import { EXTRA } from './effects.js';
import { NEWEST } from './effects-new.js';
import { LOOKS_MORE } from './looks.js';
import { DESIGN_IDS, PALETTE_NAMES, TRANSITION_IDS } from './plan.js';
import { MOOD_NAMES } from './music.js';
import { TEMPLATES } from './templates.js';

export const FILTER_IDS = ['none', 'vivid', 'cinema', 'warm', 'cool', 'mono', 'noir', 'sepia', 'faded', 'dream', 'sunset', 'night', 'punch', 'negative', ...LOOKS_MORE.map(([id]) => id)];
const MOODS = MOOD_NAMES.map(([id]) => id);
// What each action needs: text from a list, a number between limits, or a stretch of time.
export const ACTIONS = {
  template: { list: TEMPLATES.map((t) => t.id), help: 'apply a complete look; use only when the user wants a new overall style' },
  captionStyle: { list: DESIGN_IDS, help: `caption design in text, colour in find, one of: ${PALETTE_NAMES.join(', ')}` },
  captionSize: { min: 4, max: 13, help: 'absolute caption size in number' },
  captionPosition: { min: 10, max: 95, help: 'caption height in number: 20 is near the top, 50 the middle, 77 the usual place' },
  fixCaption: { find: true, help: 'replace the exact words in find by text in all captions' },
  removeCaptions: { help: 'remove all captions' },
  filter: { list: FILTER_IDS, help: 'colour filter' },
  effect: { list: ['none', 'vignette', 'cinema', 'scan', 'grain', 'light', 'glitch', 'vhs', 'echo', ...EXTRA.map(([id]) => id).filter((id) => !NEWEST.some(([n]) => n === id))], help: 'cinema = black bars, scan = old TV, grain = film grain, vhs = old tape, echo = trails behind movement, speed = anime lines, comic = ink dots, rec = camera screen' },
  brightness: { min: 50, max: 150, help: '100 is normal' },
  contrast: { min: 50, max: 150, help: '100 is normal' },
  saturate: { min: 0, max: 200, help: '100 is normal' },
  transition: { list: ['none', ...TRANSITION_IDS], help: 'transition between all clips' },
  bar: { list: ['none', 'top', 'bottom'], help: 'progress bar' },
  aspect: { list: ['original', '9:16', '4:5', '1:1', '16:9'], help: 'shape of the video' },
  music: { list: ['none', ...MOODS], help: 'background music by mood' },
  musicVolume: { min: 0, max: 100, help: '15 is usual' },
  clipVolume: { min: 0, max: 300, help: 'volume of the footage, 100 is normal' },
  speed: { min: 0.5, max: 2, help: 'speed of the whole video, 1 is normal' },
  cut: { range: true, help: 'remove the footage between from and to' },
  cutSilence: { help: 'remove the silent parts' },
  addText: { range: true, words: true, help: 'show text between from and to; number is its height, 0 top to 100 bottom' },
  intro: { words: true, help: 'title in the first seconds, empty text removes it' },
  outro: { words: true, help: 'text at the end, empty text removes it' },
  removeTexts: { help: 'remove all added texts' },
  removeSounds: { help: 'remove all sound effects' },
};

// Returns the steps that can be carried out, in an order that keeps their times right: the length of the video changes last.
export function checkSteps(steps, duration) {
  const last = { cut: 1, cutSilence: 2, speed: 3 };
  const good = steps.flatMap((step) => {
    const rule = Object.hasOwn(ACTIONS, step.action) && ACTIONS[step.action];
    if (!rule || (rule.list && !rule.list.includes(step.text)) || (rule.find && !step.find.trim())) return [];
    if (rule.min !== undefined && !Number.isFinite(step.number)) return [];
    const next = { ...step };
    if (rule.min !== undefined) next.number = Math.min(rule.max, Math.max(rule.min, step.number));
    if (rule.range) {
      next.from = Math.max(0, step.from);
      next.to = Math.min(duration, step.to);
      if (!(next.to - next.from >= 0.2) || (step.action === 'addText' && !step.text.trim())) return [];
    }
    return [next];
  });
  const order = (s) => last[s.action] || 0;
  // Later cuts first, so the times of the earlier ones stay right. Overlapping cuts become one.
  const cuts = [];
  for (const c of good.filter((s) => s.action === 'cut').sort((a, b) => a.from - b.from)) {
    const before = cuts.at(-1);
    if (before && c.from <= before.to) before.to = Math.max(before.to, c.to); else cuts.push({ ...c });
  }
  const left = duration - cuts.reduce((n, c) => n + c.to - c.from, 0);
  const rest = good.filter((s) => s.action !== 'cut').sort((a, b) => order(a) - order(b));
  const at = rest.findIndex((s) => order(s) > 1);
  rest.splice(at < 0 ? rest.length : at, 0, ...(left >= 0.5 ? cuts.reverse() : []));
  return rest;
}

// Replaces words in the captions and keeps their timing. Returns the new captions and how often it happened.
export function fixWords(captions, find, text) {
  const plain = (w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const wanted = find.trim().split(/\s+/).map(plain).filter(Boolean);
  const now = text.trim().split(/\s+/).filter(Boolean);
  let count = 0;
  if (!wanted.length) return { captions, count };
  const next = captions.map((caption) => {
    const out = [];
    for (let i = 0; i < caption.length; i++) {
      if (!wanted.every((w, k) => caption[i + k] && plain(caption[i + k].word) === w)) { out.push(caption[i]); continue; }
      count++;
      const from = caption[i].start;
      const end = caption[i + wanted.length - 1].end;
      const tail = caption[i + wanted.length - 1].word.match(/[.,!?…]+$/)?.[0] || '';
      now.forEach((word, k) => out.push({
        word: k === now.length - 1 && !/[.,!?…]$/.test(word) ? word + tail : word,
        start: from + ((end - from) * k) / now.length,
        end: from + ((end - from) * (k + 1)) / now.length,
      }));
      i += wanted.length - 1;
    }
    return out;
  }).filter((c) => c.length);
  return { captions: next, count };
}
