// The studio effects of the Live editor: the shader effects of the photo editor on video, up to four over each other on a clip (clip.lab), and how their strength moves.
import { drawLab, LAB, labStep } from './photo-lab.js';
import { BODY as PRO } from './pro-shader.js';

const MOST = 4;
const stop = (text) => { throw new Error(text); };
// What the group "Pro na kulay at ilaw" has already is left out.
export const LAB_VIDEO = LAB.filter(({ id }) => !Object.hasOwn(PRO, id));
const has = (clip, id) => clip.lab?.some((s) => s.id === id);
const put = (clip, id, k = 0) => { const rest = (clip.lab || []).filter((s) => s.id !== id); return { ...clip, lab: [...rest.slice(-(MOST - 1)), { ...labStep(id), k, grow: rest[0]?.grow || '' }] }; };
const off = (clip, id) => { const lab = (clip.lab || []).filter((s) => s.id !== id); return { ...clip, lab: lab.length ? lab : undefined }; };
const each = ({ ed, clip, all }, change) => ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? change(c) : c)));

// An effect is a switch; one with choices takes the choice.
const NAMED = { golden: 'Araw na palubog', cyberpunk: 'Lungsod na neon', tritone: 'Tinta ng dapithapon', filmburn: 'Natutunaw na film' }; // these names are taken here
const tool = ({ id, name: usual, k }) => maker(id, NAMED[id] || usual, k);
const maker = (id, name, k) => (k
  ? { id, name, many: true, watch: true, options: [...k.map((text, i) => [String(i), text]), ['off', 'Alisin']], run: (kit, choice) => { each(kit, (c) => (choice === 'off' ? off(c, id) : put(c, id, Number(choice)))); return choice === 'off' ? `Inalis: ${name}` : `${name}: ${k[Number(choice)]}`; } }
  : { id, name, on: (c) => Boolean(has(c, id)), values: (c) => ({ lab: put(c, id).lab }), off: (c) => ({ lab: off(c, id).lab }), watch: true });
const group = (name, wanted, more) => ({ name, bot: 'colour', lane: 'effects', picture: (ctx, id) => drawLab(ctx, [labStep(id)], 1.3), tools: LAB_VIDEO.filter((l) => wanted.includes(l.group)).map(tool), ...more });

// How strong a step is at a moment. since and left: seconds from the beginning and to the end of the clip.
export function strength({ power, grow }, since, left) {
  const long = since + left;
  if (grow === 'in') return power * Math.min(1, since / Math.max(0.4, long * 0.85));
  if (grow === 'out') return power * Math.min(1, left / Math.max(0.4, long * 0.85));
  if (grow === 'pulse') return power * (0.35 + 0.65 * (0.5 + 0.5 * Math.cos(since * Math.PI * 2)));
  if (grow === 'start') return power * Math.max(0, 1 - since / 0.9);
  if (grow === 'end') return power * Math.max(0, 1 - left / 0.9);
  return power;
}
export function drawClipLab(ctx, m, time) {
  const steps = m.clip.lab.map((s) => ({ ...s, power: strength(s, m.elapsed, m.left) })).filter((s) => s.power > 0.5);
  if (!steps.length) return;
  drawLab(ctx, steps, time % 600, 1920);
  ctx.save(); // some shapes leave empty corners; a video has no see-through parts
  Object.assign(ctx, { globalCompositeOperation: 'destination-over', globalAlpha: 1, fillStyle: '#000' });
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

const needs = (clip) => { if (!clip.lab?.length) stop('Maglagay muna ng studio effect sa clip na ito.'); };
const moving = (id, name, grow) => ({ id, name, many: true, watch: true, run: (kit) => {
  needs(kit.all ? kit.ed.clips.find((c) => c.lab?.length) || {} : kit.clip);
  each(kit, (c) => (c.lab ? { ...c, lab: c.lab.map((s) => ({ ...s, grow })) } : c));
  return { text: name, play: kit.start };
} });
export const KIT_LAB = [
  group('Studio: kulay at liwanag', ['light', 'colour', 'skin']), group('Studio: ilaw at lente', ['lamp', 'lens']), group('Studio: sining', ['art']), group('Studio: retro at hugis', ['old', 'shape']),
  { name: 'Lakas ng studio', bot: 'colour', lane: 'effects', tools: [
    { id: 'labPower', name: 'Gaano kalakas', many: true, options: [['30', 'Banayad'], ['60', 'Katamtaman'], ['85', 'Malakas'], ['100', 'Todo']], run: (kit, power) => { needs(kit.all ? kit.ed.clips.find((c) => c.lab?.length) || {} : kit.clip); each(kit, (c) => (c.lab ? { ...c, lab: c.lab.map((s) => ({ ...s, power: Number(power) })) } : c)); return `Lakas ng studio effect: ${power}%`; } },
    moving('labIn', 'Unti-unting lumalakas', 'in'), moving('labOut', 'Unti-unting nawawala', 'out'), moving('labPulse', 'Pumipintig ang epekto', 'pulse'), moving('labStart', 'Sa simula lang ng clip', 'start'), moving('labEnd', 'Sa dulo lang ng clip', 'end'),
    { id: 'labEvery', name: 'Kopyahin sa lahat ng clip', run: ({ ed, clip }) => { needs(clip); ed.setClips(ed.clips.map((c) => ({ ...c, lab: clip.lab }))); return 'Pareho na ang studio effect ng bawat clip'; } },
    { id: 'labClear', name: 'Alisin ang studio effects', many: true, run: (kit) => { each(kit, (c) => ({ ...c, lab: undefined })); return 'Inalis ang mga studio effect'; } },
  ] },
];
