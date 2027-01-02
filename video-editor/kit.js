// The 823 tools of the live editor. Each one changes the clip under the line, or every clip, and shows itself on the timeline.
// tool: { id, name, bot, run(k) } or { ..., on(clip), values(clip) } for a setting of a clip that can be switched off again.
// files and point: what the tool asks for first (kit-more.js). fits(clip): the setting needs something else first.
// k: { ed, desk, clip, index, start, end, source, time, all, pick }. run returns what was done, in words.
import { KIT_WORK } from './kit-work.js';
import { PLAIN, refine } from './detail.js';
import { copyOnto, keepStyle, keptStyles, PARTS } from './copystyle.js';
import { drawExtra, EXTRA } from './effects.js';
import { ENTER_NAMES, FILTERS, drawSample, maskPath, MASKS_MORE } from './draw.js';
import { GRAPHICS, PLACE, WORDS, drawGraphic } from './graphics.js';
import { KIT_MORE, PEOPLE, voiceTools } from './kit-more.js';
import { KIT_LAB } from './kit-lab.js';
import { kitPro } from './kit-pro.js';
import { LOOKS_3D } from './pro-shader.js';
import { LOOKS_MORE } from './looks.js';
import { lookOf, meanLook } from './mimic.js';
import { MOVES_MORE } from './moves.js';
import { MOOD_NAMES } from './music.js';
import { putSounds, SOUND_MOODS } from './funny.js';
import { soundOf } from './plan.js';
import { designs, palettes, styleOf } from './styles.js';
import { POWERS, steadyClips, steadySay } from './steady.js';
import { lengthOf, RAMP_NAMES, rampClip, splitAt, startOf } from './timeline.js';
import { LATEST, NEWER, NEWEST, TRANSITIONS } from './transitions.js';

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
// Changes the clip under the line, or every clip; to(clip) gives the pieces that take its place.
const cutting = (id, name, to, more) => ({ id, name, many: true, run: ({ ed, clip, all, time }) => {
  const fits = (c) => (all || c.id === clip.id) && lengthOf(c) >= 0.9;
  if (!ed.clips.some(fits)) stop('Masyadong maikli ang clip para rito.');
  ed.setClips(ed.clips.flatMap((c) => (fits(c) ? to(c, ed.newId) : [c])), time);
  return `Nagawa: ${name}`;
}, ...more });
const pieces = (count) => (c, newId) => Array.from({ length: count }, (_, i) => {
  const part = (c.out - c.in) / count;
  return { ...c, id: i ? newId() : c.id, in: c.in + part * i, out: c.in + part * (i + 1), fadeIn: i ? 0 : c.fadeIn || 0, fadeOut: i < count - 1 ? 0 : c.fadeOut || 0, ...(i && { transition: 'none' }) };
});
const EDITS = [
  cutting('half', 'Hatiin sa dalawa', pieces(2)), cutting('third', 'Hatiin sa tatlo', pieces(3)),
  cutting('startOff', 'Bawas 0.5s sa simula', (c) => [{ ...c, in: c.in + 0.5 * c.speed }]), cutting('endOff', 'Bawas 0.5s sa dulo', (c) => [{ ...c, out: c.out - 0.5 * c.speed }]),
  { id: 'shuffle', name: 'Haluin ang ayos', run: ({ ed }) => {
    const { clips } = ed;
    if (clips.length < 2) stop('Kailangan ng dalawa o higit pang clip.');
    const mixed = [...clips.filter((_, i) => i % 2), ...clips.filter((_, i) => i % 2 === 0)];
    ed.setClips(mixed, 0);
    return 'Hinalo ang ayos ng mga clip';
  } },
  setting('mute', 'Walang tunog ang clip', (c) => c.volume === 0, { volume: 0 }, { volume: 1 }, { footage: true, bot: 'sfx' }),
  setting('fades', 'Hina ang tunog sa dulo', (c) => c.fadeIn > 0 && c.fadeOut > 0, { fadeIn: 0.5, fadeOut: 0.5 }, { fadeIn: 0, fadeOut: 0 }, { footage: true, bot: 'sfx' }),
  { id: 'turn', name: 'Ikutin nang 90°', many: true, run: ({ ed, clip, all }) => { ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? { ...c, rotate: ((c.rotate || 0) + 90) % 360 } : c))); return 'Inikot ang clip'; } },
];
// A transition is between two clips, so on the first clip it goes to the cut after it.
const transition = (id) => {
  const [name] = TRANSITIONS[id];
  const place = (clips, index) => (index ? index : 1);
  return { id, name, many: true, run: ({ ed, index, all, put }) => { // put: an order, so a second time does not take it away
    if (ed.clips.length < 2) stop('Kailangan ng dalawang clip. Hatiin muna ang clip sa Hiwa.');
    const at = place(ed.clips, index);
    const off = !all && !put && ed.clips[at].transition === id;
    ed.setClips(ed.clips.map((c, i) => (i && (all || i === at) ? { ...c, transition: off ? 'none' : id } : c)));
    return { text: off ? `Inalis: ${name}` : `Transition: ${name}`, play: off ? undefined : Math.max(0, startOf(ed.clips, at) - 0.8) };
  } };
};
const spanOf = (ed, time, seconds) => { const start = Math.min(time, Math.max(0, ed.player.duration - 1)); return { start, end: Math.min(ed.player.duration, start + seconds) }; };
const NEW_GRAPHICS = GRAPHICS.filter(([id]) => WORDS[id]);
const graphic = ([id, name]) => ({ id, name, words: true, run: ({ ed, time, pick }) => {
  ed.put({ texts: [...ed.texts, { kind: id, text: WORDS[id], ...spanOf(ed, time, 4), x: 50, y: PLACE[id], size: 9, color: '#ffffff' }] });
  pick('graphics', ed.texts.length - 1);
  return `Naglagay ng ${name}. Isulat ang gusto mo sa itaas ng timeline`;
} });
const entrance = ([id, name]) => ({ id, name, many: true, words: true, run: ({ ed, time, all, pick }) => {
  const plain = (t) => !t.kind && (all || (time >= t.start - 0.01 && time < t.end));
  const old = ed.texts.findIndex(plain);
  const { start } = old < 0 ? spanOf(ed, time, 3) : ed.texts[old];
  if (old < 0) ed.put({ texts: [...ed.texts, { text: 'TEXT MO', ...spanOf(ed, time, 3), x: 50, y: 30, size: 12, color: '#ffffff', enter: id }] });
  else ed.put({ texts: ed.texts.map((t) => (plain(t) ? { ...t, enter: id } : t)) });
  pick('graphics', old < 0 ? ed.texts.length - 1 : old);
  return { text: old < 0 ? `Naglagay ng text: ${name}` : `Galaw ng text: ${name}`, play: start };
} });
const SHAPES = [['circle', 'Bilog'], ['square', 'Parisukat'], ['rounded', 'Bilugang kanto'], ['heart', 'Puso'], ['star', 'Bituin'], ['diamond', 'Diyamante'], ['triangle', 'Tatsulok'], ['hexagon', 'Heksagono'], ['wide', 'Malapad'], ['tall', 'Makitid'], ...MASKS_MORE];
const music = ([id, name]) => ({ id, name, slow: true, run: async ({ ed }) => {
  const now = Number(ed.music?.made?.match(new RegExp(`^${id}-(\\d)`))?.[1] ?? -1); // pressing it again gives the next version
  const version = (now + 1) % 5;
  await ed.makeMusic(`${id}-${version}`);
  return { text: `Musika: ${name}, bersiyon ${version + 1}. Pindutin ulit para sa iba`, play: 0 };
} });

// Small pictures for the buttons. ctx already has the picture that is shown now.
const preview = {
  look: (ctx, id, from) => { ctx.filter = FILTERS[id]; ctx.drawImage(from, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.filter = 'none'; },
  transition: (ctx, id) => {
    const { width, height } = ctx.canvas;
    const other = (paint) => { const c = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d'); paint(c); return c.canvas; };
    const a = other((c) => c.drawImage(ctx.canvas, 0, 0));
    const b = other((c) => { const g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, '#ff7352'); g.addColorStop(1, '#ffd968'); c.fillStyle = g; c.fillRect(0, 0, width, height); });
    ctx.clearRect(0, 0, width, height);
    TRANSITIONS[id][1](ctx, a, b, ['heart', 'star'].includes(id) ? 0.24 : ['cross', 'corners', 'tv', 'flip', 'flipUp', 'eye', 'spinZoom', 'tilesFlip', 'cards'].includes(id) ? 0.33 : 0.45, width, height);
  },
  shape: (ctx, id) => {
    const { width, height } = ctx.canvas;
    ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.translate(width / 2, height / 2); maskPath(ctx, id, width, height, 0.8); ctx.restore();
    ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#0c0a0d'; ctx.fillRect(0, 0, width, height); ctx.globalCompositeOperation = 'source-over';
  },
  graphic: (ctx, id) => {
    ctx.fillStyle = 'rgba(12,8,18,.45)'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    drawGraphic(ctx, { time: 1.9, font: 'Archivo', highlight: '#ffd968' }, { kind: id, text: WORDS[id], start: 0, end: 4, x: 50, y: 50, size: 11, color: '#ffffff' });
  },
};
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
    press('beat', 'I-cut sa beat', 'beatCut'), ...EDITS,
  ] },
  { name: 'Bilis', bot: 'cut', lane: 'clips', tools: [
    speed('slow', 'Mabagal 0.5x', 0.5), speed('quick', 'Mabilis 2x', 2), ramp('hero', 'Hero ramp'), ramp('bullet', 'Bullet time'),
    press('freeze', 'I-freeze', 'freeze'), press('reverse', 'Pabaliktad', 'reverse'),
    speed('slowest', 'Napakabagal 0.25x', 0.25), speed('lazy', 'Bahagyang bagal 0.75x', 0.75), speed('brisk', 'Bahagyang bilis 1.5x', 1.5), speed('triple', 'Mabilis 3x', 3), speed('rush', 'Timelapse 4x', 4),
    ...RAMP_NAMES.map(([id, name]) => ramp(id, name)),
  ] },
  { name: 'Galaw', bot: 'camera', lane: 'camera', tools: [
    move('zoomIn', 'Zoom in'), move('zoomOut', 'Zoom out'), move('pulse', 'Pintig'), move('spinIn', 'Ikot papasok'),
    setting('flip', 'Baligtarin', (c) => Boolean(c.flip), { flip: true }, { flip: false }),
    press('follow', 'Sundan ang tao', 'followPerson'),
    ...Object.entries(MOVES_MORE).map(([id, [name]]) => move(id, name)),
  ] },
  { name: 'Effects', bot: 'colour', lane: 'effects', picture: (ctx, id) => drawExtra(ctx, id, 1.3), tools: EXTRA.filter(([id]) => !LOOKS_3D.some(([own]) => own === id)).map(([id, name]) => setting(id, name, (c) => c.fx === id, { fx: id }, { fx: '' }, { watch: true })) },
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
    ...PEOPLE,
  ] },
  { name: 'Text at tunog', bot: 'motion', lane: 'graphics', tools: [
    { id: 'title', name: 'Malaking text', words: true, run: ({ ed, time, pick }) => {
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
    { id: 'funny', name: 'Kusang sound effects', bot: 'sfx', lane: 'sounds', options: SOUND_MOODS, run: ({ ed }, mood) => { const made = putSounds(ed, { mood }); if (!made.length) stop('Walang nakitang lugar para sa tunog. Mas marami itong makikita kapag may captions o hiwa ang video.'); return { text: `Naglagay ng ${made.length} sound effect`, play: Math.max(0, made[0].start - 0.5) }; } },
    press('clean', 'Linisin ang boses', 'cleanSound', { bot: 'sfx', lane: 'sounds' }),
    press('bleep', 'Takpan ang mura', 'bleep', { bot: 'sfx', lane: 'sounds' }),
  ] },
  { name: 'Filter', bot: 'colour', lane: 'clips', picture: preview.look, tools: LOOKS_MORE.map(([id, name]) => setting(id, name, (c) => c.look === id, { look: id }, { look: 'none' })) },
  { name: 'Transition', bot: 'cut', lane: 'clips', picture: preview.transition, tools: [...NEWER, ...Object.keys(NEWEST), ...Object.keys(LATEST)].map(transition) },
  { name: 'Hugis', bot: 'back', lane: 'clips', picture: preview.shape, tools: SHAPES.map(([id, name]) => setting(id, name, (c) => c.mask === id, { mask: id, maskSize: 80 }, { mask: 'none' })) },
  { name: 'Galaw ng text', bot: 'motion', lane: 'graphics', tools: ENTER_NAMES.map(entrance) },
  { name: 'Graphics', bot: 'motion', lane: 'graphics', picture: preview.graphic, tools: NEW_GRAPHICS.map(graphic) },
  { name: 'Musika', bot: 'sfx', lane: 'music', tools: MOOD_NAMES.map(music) },
];
// Shaking, sharpness, noise and light (steady.js, detail.js).
const FIXES = {
  sharp: ['Patalasin', { sharp: 45 }], sharpest: ['Sobrang talas', { sharp: 90 }], grainless: ['Linisin ang butil', { clean: 45 }], silk: ['Makinis na balat', { clean: 80, sharp: 15 }],
  lift: ['Liwanagan ang dilim', { shade: 55 }], rescue: ['Ibalik ang sobrang puti', { shine: -65 }], hdr: ['HDR', { shade: 45, shine: -45, sharp: 40, vivid: 35 }], night: ['Ayusin ang kuha sa gabi', { shade: 75, clean: 55, vivid: 20 }],
  lively: ['Buhay na kulay', { vivid: 60 }], quiet: ['Mahinahong kulay', { vivid: -45 }], glowing: ['Malambot na ilaw', { shine: 45, clean: 35 }], deep: ['Malalim na anino', { shade: -55 }], lessGreen: ['Bawasan ang berde', { tint: 55 }], lessPink: ['Bawasan ang rosas', { tint: -55 }],
};
const fixing = (c, values) => Object.entries({ ...PLAIN, ...values }).every(([key, value]) => (c[key] || 0) === value);
KIT.splice(1, 0, { name: 'Tatag at linaw', bot: 'colour', lane: 'clips', picture(ctx, id) {
  const { canvas } = ctx;
  if (FIXES[id]) ctx.drawImage(refine(canvas, { clip: FIXES[id][1], w: canvas.width, h: canvas.height }, canvas), 0, 0, canvas.width, canvas.height);
}, tools: [
  { id: 'steady', name: 'Patatagin ang maalog', bot: 'camera', stops: true, watch: true, many: true, options: [...POWERS.slice(1), ['off', 'Alisin']], run: async ({ ed, clip, all, signal, tell }, power) => {
    const how = power === 'off' ? '' : power;
    return steadySay(await steadyClips(ed, all ? ed.clips.map((c) => c.id) : [clip.id], how, { signal, tell }), how);
  } },
  ...Object.entries(FIXES).map(([id, [name, values]]) => setting(id, name, (c) => fixing(c, values), { ...PLAIN, ...values }, PLAIN)),
] });
// The way another video is edited, put on this one (copystyle.js).
const EVERY = new Set(PARTS.map(([id]) => id));
const wear = async ({ ed, render, tell, signal }, recipe, parts) => {
  const did = await copyOnto(ed, recipe.style, parts, { render, tell, signal });
  if (!did.length) stop(parts.has('words') ? (ed.captions.length ? 'Walang nabasang captions sa ginagaya. Kopyahin ulit ito nang may password ng editor.' : 'Gumawa muna ng captions sa video mo.') : parts.has('music') ? 'May musika na ang video mo, o walang malinaw na beat ang ginagaya.' : 'Walang nagbago.');
  return { text: `${recipe.name}: ${did.join(', ')}`, play: 0 };
};
KIT.splice(1, 0, ...KIT_MORE, { name: 'Copy style', bot: 'plan', lane: 'clips', tools: [
  { id: 'styleNew', name: 'Pumili ng video na gagayahin', files: 1, only: 'video/*', stops: true, many: true, run: async (k) => {
    const { recipe } = await k.study(k.files[0], (part) => k.tell(`Pinapanood ang gagayahin: ${Math.round(part * 100)}%`), k.signal);
    keepStyle(recipe);
    return wear(k, recipe, EVERY);
  } },
  ...[['All', 'Ulitin ang huling kinopya', EVERY], ...PARTS.filter(([id]) => !['effects', 'sounds'].includes(id)).map(([id, name]) => [id, `${name} lang`, new Set([id])])].map(([id, name, parts]) => ({ id: `style${id}`, name, stops: true, many: true, run: (k) => {
    const [last] = keptStyles();
    if (!last) stop('Pumili muna ng video na gagayahin, ang unang gamit dito.');
    return wear(k, last, parts);
  } })),
] });
KIT.splice(1, 0, KIT_WORK, ...kitPro(setting, voiceTools));
// The look of the captions, in twenty designs, each in every colour of the catalogue.
KIT.splice(KIT.findIndex((g) => g.name === 'Text at tunog'), 0, { name: 'Estilo ng captions', bot: 'caption', lane: 'captions', picture: (ctx, id) => drawSample(ctx, styleOf(`${id}-0`), { words: ['Ganito', 'ang', 'dating'], time: 1.5 }), tools: designs.filter(([id]) => !['komiks', 'isa'].includes(id)).map(([id, name]) => ({ id, name: `Captions: ${name}`, options: palettes, run: ({ ed }, palette) => {
  if (!ed.captions.length) stop('Gumawa muna ng captions sa tab na Text.');
  ed.chooseStyle(`${id}-${palette}`);
  return { text: `Captions: ${name}, ${palettes.find(([p]) => p === palette)[1]}`, play: Math.max(0, ed.captions[0][0].start - 0.2) };
} })) });
KIT.splice(3, 0, ...KIT_LAB);
export const TOOLS = KIT.flatMap((g) => g.tools);

// Uses a tool. Returns { text, watch }: what was done and whether it is worth playing.
export async function use(tool, k, option) {
  const { ed, clip, all } = k;
  const chosen = (c) => all || c.id === clip.id;
  const asks = typeof tool.person === 'function' ? ed.clips.some((c) => chosen(c) && tool.person(c)) && !tool.on?.(clip) : tool.person;
  if (asks) await ed.loadPerson().catch(() => stop('Hindi mabuksan ang AI na humahanap ng tao. I-check ang internet at subukan ulit.'));
  if (!tool.values) { const done = await tool.run(k, option); return { text: done.text ?? done, play: done.play, watch: tool.watch }; }
  if (tool.footage && !all) video(k);
  if (tool.fits && !tool.fits(clip)) stop(tool.without);
  const off = tool.on(clip);
  const next = off ? tool.off : tool.values;
  ed.setClips(ed.clips.map((c) => (chosen(c) && !(tool.footage && c.kind === 'image') && !(tool.fits && !tool.fits(c)) ? { ...c, ...(typeof next === 'function' ? next(c) : next) } : c)));
  return { text: off ? `Inalis: ${tool.name}` : tool.name, watch: tool.watch && !off };
}
