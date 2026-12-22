// The forty tools of the live editor. Each one changes the clip under the line, or every clip, and shows itself on the timeline.
// tool: { id, name, bot, run(k) } or { ..., on(clip), values(clip) } for a setting of a clip that can be switched off again.
// k: { ed, desk, clip, index, start, end, source, time, all, pick }. run returns what was done, in words.
import { EXTRA } from './effects.js';
import { lookOf, meanLook } from './mimic.js';
import { soundOf } from './plan.js';
import { lengthOf, rampClip, splitAt, startOf } from './timeline.js';

const stop = (text) => { throw new Error(text); };
const swap = (list, index, ...now) => [...list.slice(0, index), ...now, ...list.slice(index + 1)];
const video = (k) => { if (k.clip.kind === 'image') stop('Para sa video lang ito. Larawan ang nasa linya.'); };

// Puts a clip setting on, or takes it off when it is already on.
const setting = (id, name, on, values, off, more = {}) => ({ id, name, on, values, off, ...more });
const move = (id, name) => ({ id, name, many: true, watch: true, run: ({ ed, clip, all }) => {
  ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? { ...c, keys: ed.moveKeys(c, id) } : c)));
  return `Galaw: ${name}`;
} });
const press = (id, name, button, more = {}) => ({ id, name, slow: true, run: ({ desk }) => desk.press(button), ...more });
const ramp = (id, name) => ({ id, name, many: true, watch: true, run: ({ ed, clip, all }) => {
  const fits = (c) => (all || c.id === clip.id) && c.kind !== 'image' && c.out - c.in >= 1;
  if (!ed.clips.some(fits)) stop('Kailangan ng video na 1 segundo o higit pa.');
  ed.setClips(ed.clips.flatMap((c) => (fits(c) ? rampClip(c, id, ed.newId) : [c])));
  return `Bilis: ${name}`;
} });
const speed = (id, name, value) => setting(id, name, (c) => c.speed === value, { speed: value }, { speed: 1 }, { footage: true });

// The changes that bring a dark, pale or yellow picture back to normal. Small differences stay as they are.
export function balance({ light, contrast, colour, warm }) {
  const near = (value, low, high) => Math.round(Math.max(low, Math.min(high, value)));
  return {
    look: 'none',
    light: light > 95 && light < 145 ? 100 : near((118 / Math.max(20, light)) * 100, 80, 145),
    contrast: contrast > 44 && contrast < 72 ? 100 : near(100 + (56 - contrast) * 0.9, 85, 130),
    color: colour < 9 || (colour > 30 && colour < 75) ? 100 : near(100 + (45 - colour) * 0.8, 80, 130), // black and white stays so
    warm: Math.abs(warm - 10) < 18 ? 0 : near((10 - warm) * 0.7, -40, 30),
  };
}
const TONES = { look: 'none', light: 100, contrast: 100, color: 100, warm: 0 };

export const KIT = [
  { name: 'Hiwa', bot: 'cut', lane: 'clips', tools: [
    ...[['before', 'Alisin ang nauna', 0], ['after', 'Alisin ang kasunod', 1]].map(([id, name, side]) => ({ id, name, run: ({ ed, index, start, time }) => {
      const next = splitAt(ed.clips, time, ed.newId());
      if (next === ed.clips) stop('Ilipat muna ang linya sa gitna ng clip.');
      ed.setClips(next.filter((_, i) => i !== index + side), side ? Math.max(0, time - 0.03) : start + 0.001);
      return side ? 'Inalis ang kasunod sa clip' : 'Inalis ang nauna sa clip';
    } })),
    { id: 'copy', name: 'Kopyahin', run: ({ ed, index, clip, end }) => { ed.setClips(swap(ed.clips, index, clip, { ...clip, id: ed.newId() }), end + 0.001); return 'Kinopya ang clip'; } },
    ...[['left', 'Iusog pakaliwa', -1], ['right', 'Iusog pakanan', 1]].map(([id, name, step]) => ({ id, name, run: ({ ed, index }) => {
      const to = index + step;
      if (to < 0 || to >= ed.clips.length) stop(step < 0 ? 'Nasa unahan na ang clip.' : 'Nasa dulo na ang clip.');
      const next = [...ed.clips];
      const [moved] = next.splice(index, 1);
      next.splice(to, 0, moved);
      ed.setClips(next, startOf(next, to) + 0.001);
      return 'Naiusog ang clip';
    } })),
    { id: 'replay', name: 'Replay na mabagal', watch: true, run: (k) => {
      video(k);
      const { ed, clip, index, source, time } = k;
      const from = Math.max(clip.in, source - 1.5 * clip.speed);
      if (source - from < 0.4) stop('Ilipat ang linya pagkatapos ng eksenang uulitin.');
      const again = { ...clip, id: ed.newId(), in: from, out: source, speed: 0.5, transition: 'none', fadeIn: 0, fadeOut: 0 };
      const cut = splitAt(ed.clips, time, ed.newId());
      ed.setClips([...cut.slice(0, index + 1), again, ...cut.slice(index + 1).map((c, i) => (i || cut === ed.clips ? c : { ...c, transition: 'none' }))], time + 0.001);
      return 'Inulit nang mabagal ang eksena';
    } },
    press('beat', 'I-cut sa beat', 'beatCut'),
  ] },
  { name: 'Bilis', bot: 'cut', lane: 'clips', tools: [
    speed('slow', 'Mabagal 0.5x', 0.5), speed('quick', 'Mabilis 2x', 2), ramp('hero', 'Hero ramp'), ramp('bullet', 'Bullet time'),
    press('freeze', 'I-freeze', 'freeze'), press('reverse', 'Pabaliktad', 'reverse'),
  ] },
  { name: 'Galaw', bot: 'camera', lane: 'camera', tools: [
    move('zoomIn', 'Zoom in'), move('zoomOut', 'Zoom out'), move('shake', 'Yugyog'), move('pulse', 'Pintig'), move('spinIn', 'Ikot papasok'),
    setting('flip', 'Baligtarin', (c) => Boolean(c.flip), { flip: true }, { flip: false }),
    press('follow', 'Sundan ang tao', 'followPerson'),
  ] },
  { name: 'Effects', bot: 'colour', lane: 'effects', pictures: true, tools: EXTRA.map(([id, name]) => setting(id, name, (c) => c.fx === id, { fx: id }, { fx: '' }, { watch: true })) },
  { name: 'Kulay at likod', bot: 'back', lane: 'clips', tools: [
    { id: 'auto', name: 'Ayusin ang kulay', many: true, slow: true, run: async ({ ed, clip, all }) => {
      const found = new Map();
      await ed.withPictures(async (mediaAt) => {
        for (const c of ed.clips.filter((x) => all || x.id === clip.id)) {
          const from = startOf(ed.clips, ed.clips.findIndex((x) => x.id === c.id));
          const looks = [];
          for (const part of [0.2, 0.5, 0.8]) {
            const m = await mediaAt(from + lengthOf(c) * part);
            const ctx = Object.assign(document.createElement('canvas'), { width: 48, height: Math.max(1, Math.round((48 * m.h) / m.w)) }).getContext('2d', { willReadFrequently: true });
            ctx.drawImage(m.el, 0, 0, ctx.canvas.width, ctx.canvas.height);
            looks.push(lookOf(ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)));
          }
          found.set(c.id, balance(meanLook(looks)));
        }
      });
      const changed = [...found.values()].some((v) => Object.entries(TONES).some(([key, usual]) => v[key] !== usual));
      if (!changed) return 'Maayos na ang kulay, kaya walang binago';
      ed.setClips(ed.clips.map((c) => (found.has(c.id) ? { ...c, ...found.get(c.id) } : c)));
      return 'Inayos ang liwanag at kulay';
    } },
    setting('mono', 'Itim at puti', (c) => c.look === 'mono', { look: 'mono' }, { look: 'none' }),
    setting('blur', 'Malabong likod', (c) => c.cut === 'person' && !c.rim && !c.clones, { cut: 'person', fill: 'blur', rim: '', clones: 0 }, { cut: 'none', fill: '' }, { person: true }),
    setting('paper', 'Gawing sticker', (c) => c.cut === 'person' && Boolean(c.rim), { cut: 'person', fill: 'color', fillColor: '#ff7352', rim: '#ffffff', clones: 0 }, { cut: 'none', fill: '', rim: '' }, { person: true }),
    setting('three', 'Tatlong kopya', (c) => c.cut === 'person' && Boolean(c.clones), { cut: 'person', fill: 'blur', rim: '', clones: 2 }, { cut: 'none', fill: '', clones: 0 }, { person: true }),
  ] },
  { name: 'Text at tunog', bot: 'motion', lane: 'graphics', tools: [
    { id: 'title', name: 'Malaking text', run: ({ ed, time, pick }) => {
      const start = Math.min(time, Math.max(0, ed.player.duration - 1));
      ed.put({ texts: [...ed.texts, { kind: 'big', text: 'TEXT MO', start, end: Math.min(ed.player.duration, start + 2.5), x: 50, y: 28, size: 17, color: '#ffffff' }] });
      pick('graphics', ed.texts.length - 1);
      return 'Naglagay ng text. Isulat ang gusto mo sa itaas ng timeline';
    } },
    { id: 'emoji', name: 'Emoji', options: ['😂', '😍', '🔥', '💯', '❤️', '👍', '😱', '😭', '🎉', '💰', '👀', '👇'].map((e) => [e, e]), slow: true, run: async ({ desk }, emoji) => { await desk.sticker(emoji); return `Naglagay ng ${emoji}`; } },
    { id: 'sound', name: 'Sound effect', bot: 'sfx', lane: 'sounds', options: ['Whoosh', 'Boom', 'Pop', 'Ding', 'Suntok', 'Barya', 'Boing', 'Tama', 'Mali', 'Kilabot', 'Shutter', 'Womp womp'].map((s) => [s, s]), run: ({ ed, time }, name) => {
      const sound = soundOf(name, ed.sounds.length, Math.min(time, Math.max(0, ed.player.duration - 0.1)), 1, ed.newId);
      ed.put({ sounds: [...ed.sounds, sound] });
      ed.hear(sound.key).catch(() => {});
      return `Tunog: ${name}`;
    } },
    press('clean', 'Linisin ang boses', 'cleanSound', { bot: 'sfx', lane: 'sounds' }),
    press('bleep', 'Takpan ang mura', 'bleep', { bot: 'sfx', lane: 'sounds' }),
  ] },
];
export const TOOLS = KIT.flatMap((g) => g.tools);

// Uses a tool. Returns { text, watch }: what was done and whether it is worth playing.
export async function use(tool, k, option) {
  const { ed, clip, all } = k;
  if (!tool.values) return { text: await tool.run(k, option), watch: tool.watch };
  if (tool.footage && !all) video(k);
  if (tool.person) await ed.loadPerson().catch(() => stop('Hindi mabuksan ang AI na humahanap ng tao. I-check ang internet at subukan ulit.'));
  const off = tool.on(clip);
  ed.setClips(ed.clips.map((c) => ((all || c.id === clip.id) && !(tool.footage && c.kind === 'image') ? { ...c, ...(off ? tool.off : tool.values) } : c)));
  return { text: off ? `Inalis: ${tool.name}` : tool.name, watch: tool.watch && !off };
}
