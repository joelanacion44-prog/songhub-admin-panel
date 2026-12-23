// What a bot can do with a picture that it gets in the chat. The server offers this list to the AI; the browser checks every step again and carries it out on the device.
export const PICTURE_ACTIONS = {
  light: { min: 40, max: 180, help: 'brightness, 100 is as it is' },
  contrast: { min: 50, max: 180, help: '100 is as it is' },
  color: { min: 0, max: 220, help: 'strength of the colours, 100 is as it is, 0 is black and white' },
  warm: { min: -100, max: 100, help: 'above 0 warmer, below 0 cooler' },
  sharp: { min: 0, max: 100, help: 'sharpness' },
  filter: { list: ['none', 'vivid', 'cinema', 'warm', 'cool', 'mono', 'noir', 'sepia', 'faded', 'dream', 'sunset', 'night', 'punch'], help: 'a colour filter, name in text' },
  background: { list: ['clear', 'white', 'color', 'blur'], help: 'removes what is behind the person: clear is transparent, white, one colour (in color) or blurred, word in text' },
  shape: { list: ['9:16', '4:5', '1:1', '16:9', '3:4', '4:3'], help: 'crops to this shape from the middle, in text' },
  turn: { list: ['left', 'right', 'half'], help: 'turns the picture a quarter or half, in text' },
  mirror: { help: 'mirrors left and right' },
  addText: { words: true, min: 5, max: 95, help: 'writes text on it; number is the height, 10 top, 50 middle, 88 bottom; color of the letters' },
  size: { min: 25, max: 200, help: 'percent of the present size' },
};
const COLOR = /^#[0-9a-f]{6}$/i;
// Only the steps that can be done, at most 12: [{ action, text, number, color }].
export function checkPicture(steps) {
  return (Array.isArray(steps) ? steps : []).flatMap((s) => {
    const kind = Object.hasOwn(PICTURE_ACTIONS, s?.action) && PICTURE_ACTIONS[s.action];
    if (!kind) return [];
    const text = typeof s.text === 'string' ? s.text.trim().slice(0, 200) : '';
    if ((kind.list && !kind.list.includes(text)) || (kind.words && !text)) return [];
    const usual = kind.words ? 88 : 100;
    const number = kind.max === undefined ? 0 : Math.min(kind.max, Math.max(kind.min, Number.isFinite(s.number) ? s.number : usual));
    return [{ action: s.action, text, number, color: COLOR.test(s.color) ? s.color : '' }];
  }).slice(0, 12);
}

const NAMES = { light: 'liwanag', contrast: 'contrast', color: 'kulay', warm: 'init ng kulay', sharp: 'linaw', filter: 'filter', background: 'likod', shape: 'hugis', turn: 'ikot', mirror: 'baligtad', addText: 'text', size: 'laki' };
export const namesOf = (steps) => [...new Set(steps.map((s) => NAMES[s.action]))].join(', ');

const MOST = 4096;
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) });
function drawn(el, width, height, paint) {
  const canvas = canvasOf(width, height);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  paint(ctx, canvas.width, canvas.height);
  return canvas;
}
// Returns { blob, name, skipped }: the picture after the steps. skipped: what was not possible, in words.
export async function changePicture(file, steps) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Hindi mabuksan ang larawan. JPG, PNG o WebP ang ipadala.'); });
  const k = Math.min(1, MOST / Math.max(bitmap.width, bitmap.height));
  let picture = drawn(bitmap, bitmap.width * k, bitmap.height * k, (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h));
  bitmap.close();
  const skipped = [];
  let clear = file.type === 'image/png' || file.type === 'image/webp';
  const { drawPhoto, fresh } = await import('./photo-draw.js');
  const clip = {};
  const words = [];
  let behind = null;
  for (const s of steps) {
    const { width: w, height: h } = picture;
    if (['light', 'contrast', 'color', 'warm', 'sharp'].includes(s.action)) clip[s.action] = s.number;
    else if (s.action === 'filter') clip.look = s.text;
    else if (s.action === 'addText') words.push(s);
    else if (s.action === 'background') behind = s;
    else if (s.action === 'shape') {
      const [a, b] = s.text.split(':').map(Number);
      const [cw, ch] = w / h > a / b ? [h * a / b, h] : [w, w * b / a];
      const from = picture;
      picture = drawn(from, cw, ch, (ctx, nw, nh) => ctx.drawImage(from, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, nw, nh));
    } else if (s.action === 'turn') {
      const from = picture;
      const quarter = { left: 3, right: 1, half: 2 }[s.text];
      picture = drawn(from, quarter % 2 ? h : w, quarter % 2 ? w : h, (ctx, nw, nh) => { ctx.translate(nw / 2, nh / 2); ctx.rotate(quarter * Math.PI / 2); ctx.drawImage(from, -w / 2, -h / 2); });
    } else if (s.action === 'mirror') {
      const from = picture;
      picture = drawn(from, w, h, (ctx) => { ctx.translate(w, 0); ctx.scale(-1, 1); ctx.drawImage(from, 0, 0); });
    } else if (s.action === 'size') {
      const from = picture;
      const times = Math.min(s.number / 100, MOST / Math.max(w, h));
      picture = drawn(from, w * times, h * times, (ctx, nw, nh) => ctx.drawImage(from, 0, 0, nw, nh));
    }
  }
  if (behind) {
    try {
      const { cutOut, loadPerson } = await import('./cutout.js');
      await loadPerson();
      const cut = cutOut({ el: picture, w: picture.width, h: picture.height, stamp: `chat-${Date.now()}`, clip: { id: 'chat-picture', cut: 'person' } });
      const from = picture;
      picture = drawn(from, from.width, from.height, (ctx, w, h) => {
        if (behind.text === 'white' || behind.text === 'color') { ctx.fillStyle = behind.text === 'white' ? '#ffffff' : behind.color || '#ff7352'; ctx.fillRect(0, 0, w, h); }
        if (behind.text === 'blur') { ctx.filter = `blur(${Math.round(Math.max(w, h) * 0.018)}px)`; ctx.drawImage(from, 0, 0); ctx.filter = 'none'; }
        ctx.drawImage(cut, 0, 0, w, h);
      });
      clear = behind.text === 'clear' || (clear && behind.text === 'blur');
    } catch (error) { console.warn(error); skipped.push('Hindi natanggal ang likod: hindi ma-load ang AI para rito'); }
  }
  const doc = { ...fresh('photo'), layers: words.map((s, i) => ({ id: `t${i}`, type: 'text', text: s.text, size: 11, font: 'Poppins', color: s.color || '#ffffff', x: 50, y: s.number, angle: 0, line: 14, lineColor: s.color && parseInt(s.color.slice(1, 3), 16) < 90 ? '#ffffff' : '#140a20', shadow: true })) };
  Object.assign(doc.clip, clip);
  if (words.length) await document.fonts.load('700 40px Poppins').catch(() => {});
  const out = canvasOf(picture.width, picture.height);
  drawPhoto(out.getContext('2d'), doc, (id) => (id === 'photo' ? { el: picture, w: picture.width, h: picture.height, stamp: `chat-${Date.now()}`, image: picture } : null));
  const type = clear ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((resolve, reject) => { out.toBlob((b) => (b ? resolve(b) : reject(new Error('Hindi nagawa ang larawan.'))), type, 0.93); });
  return { blob, name: `${file.name.replace(/(-ayos)?\.\w+$/, '')}-ayos.${clear ? 'png' : 'jpg'}`, skipped };
}
