// The brand of the owner: logo, name, colours, font, and what stands at the beginning and the end. It is kept in this browser and put on a video in one step.
import { captionBand } from './check.js';
import { isCover } from './cover.js';
import { drawText } from './draw.js';
import * as store from './store.js';
import { fontOf, loadFont } from './styles.js';
import { lengthOf, totalOf } from './timeline.js';

const NOTHING = { auto: true, name: '', color: '#ffd23f', back: '#1d1a20', font: '', corner: 'top-left', size: 18, logo: null, intro: '', introFile: null, outro: 'card', outroFile: null, line: 'I-follow para sa susunod!' };
export const readBrand = async () => { const kept = await store.read('brand').catch(() => null); return kept && { ...NOTHING, ...kept }; };
export const newBrand = () => ({ ...NOTHING });
export const saveBrand = (brand) => store.write('brand', brand);
export const dropBrand = () => store.erase('brand');

/* ---------- colours ---------- */

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function lightness(hex) {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const inkOn = (hex) => (lightness(hex) > 0.3 ? '#1d1a20' : '#ffffff');
// Words stand on any footage, and often have a dark edge or dark letters: a dark brand colour is made lighter, and stays the same colour.
export function readable(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const wide = most - least;
  const hue = !wide ? 0 : most === r ? ((g - b) / wide + 6) % 6 : most === g ? (b - r) / wide + 2 : (r - g) / wide + 4;
  let light = (most + least) / 2;
  const strong = !wide ? 0 : wide / (1 - Math.abs(2 * light - 1));
  let made = hex;
  while (lightness(made) < 0.3 && light < 1) {
    light = Math.min(1, light + 0.02);
    const part = strong * Math.min(light, 1 - light);
    made = `#${[0, 8, 4].map((n) => { const k = (n + hue * 2) % 12; return Math.round((light - part * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0'); }).join('')}`;
  }
  return made;
}
const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

/* ---------- the card ---------- */

const SIDE = 1920; // square: every shape of video shows the middle of it, at least 1080 wide and high
const ROOM = 860;
// Not with fetch: the security rules of the site do not allow it for such addresses.
export const fromText = (data) => { const [head, body] = data.split(';base64,'); return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type: head.slice(5) }); };
async function pictureOf(blob) {
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  try { await image.decode(); } finally { URL.revokeObjectURL(image.src); }
  return image;
}
function linesOf(ctx, text, wide) {
  const lines = [''];
  for (const word of text.trim().split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (lines.at(-1) && ctx.measureText(next).width > wide) lines.push(word); else lines[lines.length - 1] = next;
  }
  return lines;
}
export async function drawCard(brand, line = '') {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
  const ctx = canvas.getContext('2d');
  const font = brand.font || 'Archivo';
  await loadFont(font);
  ctx.fillStyle = brand.back;
  ctx.fillRect(0, 0, SIDE, SIDE);
  const parts = []; // { high, draw(y) }, one under the other
  if (brand.logo) {
    const image = await pictureOf(brand.logo);
    const scale = Math.min(620 / image.naturalWidth, 400 / image.naturalHeight);
    const [w, h] = [image.naturalWidth * scale, image.naturalHeight * scale];
    parts.push({ high: h, draw: (y) => ctx.drawImage(image, (SIDE - w) / 2, y, w, h) });
  }
  const words = (text, size, color, most) => {
    let fit = size;
    let lines;
    for (; fit > 30; fit -= 6) {
      ctx.font = fontOf(font, fit);
      lines = linesOf(ctx, text, ROOM);
      if (lines.length <= most && lines.every((l) => ctx.measureText(l).width <= ROOM)) break;
    }
    const at = ctx.font;
    parts.push({ high: lines.length * fit * 1.15, draw(y) { ctx.font = at; ctx.fillStyle = color; lines.forEach((l, i) => ctx.fillText(l, SIDE / 2, y + fit * (0.92 + i * 1.15))); } });
  };
  const ink = inkOn(brand.back);
  const shown = apart(brand.color, brand.back) > 110 ? brand.color : ink;
  if (brand.name.trim()) words(brand.name, brand.logo ? 110 : 170, ink, 2);
  if (line.trim()) {
    parts.push({ high: 14, draw(y) { ctx.fillStyle = shown; ctx.fillRect(SIDE / 2 - 90, y, 180, 14); } });
    words(line, 76, shown, 3);
  }
  ctx.textAlign = 'center';
  const gap = 46;
  let y = (SIDE - parts.reduce((n, p) => n + p.high, 0) - gap * (parts.length - 1)) / 2;
  for (const part of parts) { part.draw(y); y += part.high + gap; }
  return canvas;
}
const fileOf = (canvas, name) => new Promise((resolve) => { canvas.toBlob((blob) => resolve(new File([blob], name, { type: 'image/png' })), 'image/png'); });

/* ---------- on the video ---------- */

const SET = ['handle', 'highlight', 'barColor', 'font', 'logoCorner', 'logoSize'];
export const isBranded = (ed) => Boolean(ed.rig.brand) || ed.clips.some((c) => c.brand);
const leadOf = (clips) => { const i = clips.findIndex((c) => !c.brand); return totalOf(i < 0 ? clips : clips.slice(0, i)); };

// Other clips, and everything that does not follow the clips by itself moves along: the narrator, his captions, the music and the time of the thumbnail.
function putClips(ed, next, loud = false) {
  const by = leadOf(next) - leadOf(ed.clips);
  const { captions, captionsFrom, voice, plan } = ed;
  const song = ed.rig.song;
  ed.setClips(next, 0);
  if (Math.abs(by) < 0.001) return;
  if (captionsFrom === 'voice') ed.put({ captions: captions.map((c) => c.map((w) => ({ ...w, start: w.start + by, end: w.end + by }))) });
  if (captionsFrom === 'voice' && ed.rig.second) ed.tune({ second: { ...ed.rig.second, lines: ed.rig.second.lines.map((l) => ({ ...l, start: l.start + by, end: l.end + by })) } });
  if (voice) ed.moveVoice(Math.max(0, voice.start + by));
  if (ed.music && (song?.start > 0 || loud)) ed.tune({ song: { ...song, start: Math.max(0, (song?.start || 0) + by) } });
  if (plan?.thumbnail?.time >= 0) ed.plan = { ...plan, thumbnail: { ...plan.thumbnail, time: Math.max(0, plan.thumbnail.time + by) } };
}
export function removeEnds(ed) {
  const own = ed.clips.filter((c) => !c.brand);
  if (own.length && own.length < ed.clips.length) putClips(ed, own);
}
async function endOf(ed, brand, which) {
  const kind = brand[which];
  const card = kind === 'card' && (brand.logo || brand.name.trim() || (which === 'outro' && brand.line.trim()));
  const file = card ? await fileOf(await drawCard(brand, which === 'outro' ? brand.line : ''), `${which}.png`) : kind === 'file' ? brand[`${which}File`] : null;
  if (!file) return null;
  const { src, kind: type, source } = await ed.openFile(file);
  const out = type === 'image' ? (which === 'intro' ? 1.5 : 2.5) : source.duration;
  const pose = { zoom: 1, x: 0, y: 0, angle: 0, opacity: 1 };
  return { id: ed.newId(), src, kind: type, in: 0, out, speed: 1, volume: 1, brand: which, fit: card ? 'cover' : 'blur', ...(card && { keys: [{ ...pose, t: 0, zoom: 1.1 }, { ...pose, t: out }] }) };
}
// Texts that stand where the logo or the name comes go under it, and become smaller when there is no room above the captions.
function makeWay(ed) {
  const { width, height } = ed.canvas;
  const scene = ed.sceneAt(0);
  const base = Math.min(width, height);
  const taken = []; // [left, top, right, bottom], in percent
  if (scene.logo?.corner.includes('top')) {
    const wide = (((base * scene.logo.size) / 100) / width) * 100;
    const high = ((((base * scene.logo.size) / 100) * scene.logo.image.naturalHeight) / scene.logo.image.naturalWidth / height) * 100;
    const [x, y] = [(base * 4.5) / width, (base * 4.5) / height];
    taken.push(scene.logo.corner.includes('left') ? [0, 0, x + wide, y + high] : [100 - x - wide, 0, 100, y + high]);
  }
  const ctx = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
  if (scene.handle.trim()) {
    ctx.font = `600 ${base * 0.034}px Archivo, sans-serif`;
    taken.push([95 - (Math.min(width * 0.8, ctx.measureText(scene.handle.trim()).width) / width) * 100, 0, 100, 7]);
  }
  if (!taken.length) return;
  const placeOf = (t) => {
    const spots = [];
    drawText(ctx, { ...ed.sceneAt((t.start + t.end) / 2), spots }, t);
    const [s] = spots;
    return s?.wide > 0 ? [(s.x - s.wide / 2) / width * 100, (s.y - s.high / 2) / height * 100, (s.x + s.wide / 2) / width * 100, (s.y + s.high / 2) / height * 100] : null;
  };
  const texts = ed.texts.map((t) => {
    if (isCover(t) || t.behind || t.keys?.length || !t.text?.trim()) return t;
    const now = placeOf(t);
    const hits = (box) => taken.filter(([l, top, r, b]) => box[0] < r && box[2] > l && box[1] < b && box[3] > top);
    if (!now || !hits(now).length) return t;
    const floor = captionBand({ ...scene, width, height }, t.start, t.end)?.[0] ?? 80;
    let best = null;
    for (const size of [1, 0.85, 0.7, 0.55]) {
      let moved = { ...t, size: t.size * size, before: { y: t.y, size: t.size } };
      for (let i = 0; i < 3; i++) { // under one there may be another
        const box = placeOf(moved);
        const over = box ? hits(box) : [];
        if (!over.length) break;
        moved = { ...moved, y: moved.y + Math.max(...over.map((o) => o[3])) + 1.5 - box[1] };
      }
      best = moved;
      if ((placeOf(moved)?.[3] ?? 0) < floor - 1) break;
    }
    return best;
  });
  if (texts.some((t, i) => t !== ed.texts[i])) ed.put({ texts });
}
const putBack = (ed) => { if (ed.texts.some((t) => t.before)) ed.put({ texts: ed.texts.map(({ before, ...t }) => (before ? { ...t, ...before } : t)) }); };

// gentle: a logo or a name that is on the video already stays.
export async function applyBrand(ed, desk, brand, gentle = false) {
  ed.player.pause();
  const given = gentle && !ed.rig.brand ? { logo: Boolean(ed.sceneAt(0).logo), handle: ed.value('handle').trim() !== '' } : {};
  const before = ed.rig.brand?.before || Object.fromEntries(SET.map((id) => [id, ed.value(id)]));
  const ends = [await endOf(ed, brand, 'intro'), await endOf(ed, brand, 'outro')]; // first, so that a file that does not open changes nothing
  removeEnds(ed);
  putBack(ed);
  const color = readable(brand.color);
  ed.set({
    ...before, barColor: color, ...(!given.handle && { handle: brand.name.trim() }), ...(!given.logo && { logoCorner: brand.corner, logoSize: brand.size }),
    ...(apart(color, ed.value('color')) >= 130 && { highlight: color }), ...(brand.font && { font: brand.font }),
  });
  const logo = brand.logo && !given.logo;
  if (logo) await desk.give('logoFile', new File([brand.logo], 'tatak.png', { type: 'image/png' }));
  const [intro, outro] = ends;
  if (intro || outro) putClips(ed, [intro, ...ed.clips, outro].filter(Boolean), intro?.kind === 'video');
  if (brand.font) await loadFont(brand.font);
  makeWay(ed);
  ed.tune({ brand: { before, logo: Boolean(logo) } });
  ed.player.seek(0);
}
export function removeBrand(ed, desk) {
  ed.player.pause();
  const { before, logo } = ed.rig.brand || {};
  removeEnds(ed);
  putBack(ed);
  if (before) ed.set(before);
  if (logo) desk.$('removeLogo').click();
  ed.tune({ brand: undefined });
}
