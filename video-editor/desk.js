// The desk of a bot, made to its measure: the head on the chair and the computer beside it, and no more. And what the computer shows:
// each bot has its own work on the screen. Sizes are in units of the office; the canvases have SHARP pixels for each.
export const SHARP = 3;
export const DESK = { w: 122, h: 100 }; // the whole: the desk with its computer. Its left bottom is where it stands.
export const SEAT = { x: 35, y: 45 }; // where the chin is, from the left and above the floor
const LINE = '#17102e';
const SCREEN = { x: 70, y: 13, w: 47, h: 31 };
const TOP = 55; // the edge of the table top
const { sin, cos, abs, floor, min, max, PI } = Math;

const mix = (hex, to, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [a, b] = [p(hex), p(to)]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };
function box(c, x, y, w, h, r, fill, line = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = LINE; c.stroke(); }
}
const down = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

export function drawChair(c, tone) {
  c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  c.clearRect(0, 0, DESK.w, DESK.h);
  box(c, 32, 60, 6, 28, 2, '#3a3658', 2); // the foot, below the table
  for (const x of [2, 63]) box(c, x, 38, 7, 18, 3.5, mix(tone, '#17102e', 0.45), 2); // the arms
  box(c, 5, 1, 60, 62, 19, down(c, 1, 63, mix(tone, '#ffffff', 0.18), mix(tone, '#17102e', 0.42)), 2.4);
  box(c, 11, 7, 48, 50, 14, down(c, 7, 57, mix(tone, '#17102e', 0.12), mix(tone, '#17102e', 0.5)));
  box(c, 17, 4, 36, 4, 2, '#ffffff50');
}
export function drawDesk(c, tone) {
  c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  c.clearRect(0, 0, DESK.w, DESK.h);
  // The computer
  box(c, 89, 46, 9, 9, 1, '#2b2748', 1.6);
  box(c, 81, 52.5, 25, 3.5, 1.7, '#3a3658', 1.6);
  box(c, SCREEN.x - 3.5, SCREEN.y - 3.5, SCREEN.w + 7, SCREEN.h + 8, 5, down(c, 9, 53, '#4a4570', '#221d3d'), 2.2);
  box(c, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 2, '#0a1230');
  box(c, 91.5, SCREEN.y + SCREEN.h + 1.2, 4, 1.5, 0.7, tone);
  // The table
  box(c, 6, TOP + 5, 110, 36, 4, down(c, 60, 96, '#5b567e', '#38335a'), 2.2);
  box(c, 0, TOP, 122, 8.5, 3, down(c, TOP, TOP + 8, '#f0b673', '#b9713a'), 2.2);
  box(c, 3, TOP + 1.4, 116, 1.6, 0.8, '#ffe0ad90');
  for (const y of [67.5, 80]) { box(c, 11, y, 25, 10.5, 2.5, '#726c98', 1.6); box(c, 19, y + 4.2, 9, 2.2, 1, '#e8e4ff'); }
  box(c, 41, 67.5, 70, 23, 5, down(c, 67, 91, mix(tone, '#ffffff', 0.12), mix(tone, '#17102e', 0.35)), 1.8);
  for (const x of [9, 102]) box(c, x, 95.5, 11, 3.5, 1.5, '#221d3d');
  // A cup
  box(c, 57.5, 47.5, 6.5, 8, 1.6, '#ffffff', 1.5);
  c.beginPath(); c.arc(57, 51.3, 2.2, PI * 0.5, PI * 1.5); c.lineWidth = 1.5; c.stroke();
}

/* ---------- what is on the screens ---------- */

const text = (c, t, x, y, size, fill) => { c.font = `800 ${size}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(t, x, y); };
const bar = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
const dot = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };
const HUES = ['#ff5a8a', '#ffd05e', '#5cf0a0', '#62d8ff', '#b78bff'];
const land = (c, w, h, t, x = 0, y = 0) => { // hills that pass by
  bar(c, x, y, w, h, '#4fb4ff');
  dot(c, x + w * 0.8, y + h * 0.25, h * 0.12, '#fff2a8');
  for (const [k, color, up] of [[0.5, '#7a5bd0', 0.35], [1, '#3fbf6a', 0.6]]) { c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 12; i++) c.lineTo(x + (i / 12) * w, y + h * up + sin(i * 0.9 + t * k * 2) * h * 0.13); c.lineTo(x + w, y + h); c.fillStyle = color; c.fill(); }
};
// Each works in a field of 47 by 31.
const WORK = {
  cut(c, t, tone) { // editing: the picture above, the timeline that runs below
    land(c, 47, 17, t);
    bar(c, 0, 17, 47, 14, '#141033');
    for (let r = 0; r < 3; r++) for (let i = -1; i < 6; i++) bar(c, ((i * 11 - t * 7 + r * 4) % 66 + 66) % 66 - 11, 19 + r * 4, 9 - r, 3, HUES[(i + r + 5) % 5]);
    bar(c, 22, 17, 1, 14, '#ffffff');
    dot(c, 22.5, 17.5, 1.6, tone);
  },
  wave(c, t) {
    bar(c, 0, 0, 47, 31, '#0a1a2c');
    for (let i = 0; i < 15; i++) { const h = 3 + abs(sin(i * 1.7 + t * 5) * cos(i * 0.6 - t * 3)) * 24; bar(c, 1.5 + i * 3, 15.5 - h / 2, 2, h, HUES[(i + floor(t * 3)) % 5]); }
  },
  paint(c, t) { // a picture that appears square by square
    land(c, 47, 31, 1);
    const on = (t * 26) % 90;
    for (let i = 0; i < 60; i++) if ((i * 37) % 60 > on) bar(c, (i % 10) * 4.7, floor(i / 10) * 5.2, 4.8, 5.3, (i + floor(t * 6)) % 3 ? '#1b1546' : '#33287a');
    const p = (t * 1.6) % (PI * 2);
    dot(c, 23 + cos(p) * 17, 15 + sin(p * 2) * 9, 1.8, '#ffffff');
  },
  words(c, t, tone) { // lines that are typed
    bar(c, 0, 0, 47, 31, '#101b3f');
    const n = (t * 14) % 100;
    for (let i = 0; i < 5; i++) { const long = min([36, 27, 39, 22, 33][i], max(0, n - i * 16) * 2.4); bar(c, 4, 4 + i * 5.2, long, 2.6, i % 2 ? '#7f9ae8' : tone); if (long > 0 && n < (i + 1) * 16) bar(c, 5 + long, 3.4 + i * 5.2, 1.2, 3.8, '#ffffff'); }
  },
  talk(c, t, tone) { // a chat
    bar(c, 0, 0, 47, 31, '#0d2036');
    const s = (t * 7) % 12;
    for (let i = 0; i < 5; i++) { const y = 28 - i * 8 - s + 6; const left = (i + floor((t * 7) / 12)) % 2; box(c, left ? 4 : 17, y, 26, 5.5, 2.5, left ? '#ffffff' : tone); }
    for (let i = 0; i < 3; i++) dot(c, 20 + i * 3.5, 28 + sin(t * 8 + i) * 0.8, 1, '#ffd05e');
  },
  chart(c, t) {
    bar(c, 0, 0, 47, 31, '#0b1f33');
    for (let i = 0; i < 6; i++) { const h = 6 + i * 2.6 + sin(t * 2.4 + i) * 3; bar(c, 4 + i * 7, 28 - h, 4.5, h, HUES[i % 5]); }
    c.beginPath();
    for (let i = 0; i <= 10; i++) c.lineTo(3 + i * 4.1, 19 - i * 1.3 + sin(t * 3 + i) * 2);
    Object.assign(c, { strokeStyle: '#ffffff', lineWidth: 1.3 });
    c.stroke();
  },
  guard(c, t, tone) { // a shield and the ring that searches
    bar(c, 0, 0, 47, 31, '#04172a');
    c.save();
    c.translate(23.5, 15.5);
    for (const r of [6, 10, 14]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.strokeStyle = '#2f9bff60'; c.lineWidth = 0.7; c.stroke(); }
    c.rotate(t * 2.6); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 14, 0, 0.9); c.fillStyle = '#5cf0a070'; c.fill();
    c.restore();
    c.beginPath(); c.moveTo(23.5, 8); c.lineTo(30, 10.5); c.quadraticCurveTo(30, 19, 23.5, 23.5); c.quadraticCurveTo(17, 19, 17, 10.5); c.closePath(); c.fillStyle = tone; c.fill();
    text(c, '✓', 23.5, 15.5, 9, '#ffffff');
  },
  days(c, t, tone) { // a calendar that is filled in
    bar(c, 0, 0, 47, 31, '#f4f1ff');
    bar(c, 0, 0, 47, 6, tone);
    const n = floor(t * 3) % 24;
    for (let i = 0; i < 21; i++) bar(c, 2.5 + (i % 7) * 6.2, 8.5 + floor(i / 7) * 7.3, 5, 5.8, i < n ? HUES[i % 5] : '#d5cfec');
  },
  code(c, t) {
    bar(c, 0, 0, 47, 31, '#050d10');
    const s = floor(t * 5);
    for (let i = 0; i < 7; i++) { const k = i + s; bar(c, 3 + (k % 3) * 3, 2.5 + i * 4.1, 8 + ((k * 13) % 20), 2, HUES[k % 5]); bar(c, 15 + ((k * 13) % 20) + (k % 3) * 3, 2.5 + i * 4.1, 5, 2, '#4a6f80'); }
  },
  find(c, t, tone) { // a glass over pages
    bar(c, 0, 0, 47, 31, '#16224a');
    for (let i = 0; i < 6; i++) box(c, 3 + (i % 3) * 14.5, 3 + floor(i / 3) * 13.5, 12, 11, 1.5, i === floor(t * 1.5) % 6 ? tone : '#3d5496');
    const i = floor(t * 1.5) % 6;
    const [x, y] = [9 + (i % 3) * 14.5, 8.5 + floor(i / 3) * 13.5];
    c.beginPath(); c.arc(x, y, 5, 0, 7); c.moveTo(x + 3.6, y + 3.6); c.lineTo(x + 8, y + 8); Object.assign(c, { strokeStyle: '#ffffff', lineWidth: 1.8 }); c.stroke();
  },
  send(c, t, tone) { // posts that go out, with hearts
    bar(c, 0, 0, 47, 31, '#1a1244');
    const y = (t * 12) % 40;
    box(c, 12, 32 - y, 22, 18, 2.5, '#ffffff'); land(c, 18, 10, t, 14, 34 - y);
    for (let i = 0; i < 4; i++) { const p = (t * 0.7 + i * 0.25) % 1; text(c, '♥', 6 + i * 11.5 + sin(p * 9) * 2, 31 - p * 34, 6, i % 2 ? '#ff5a8a' : tone); }
  },
  night(c, t) {
    bar(c, 0, 0, 47, 31, '#0a0f35');
    for (let i = 0; i < 16; i++) dot(c, (i * 17) % 47, (i * 11) % 24, 0.4 + abs(sin(t * 2 + i)) * 0.7, '#ffffff');
    dot(c, 35, 9, 5, '#ffe9a0'); dot(c, 32.8, 8, 4.5, '#0a0f35');
    bar(c, 5, 25, 37, 2.5, '#2c3578'); bar(c, 5, 25, ((t * 0.16) % 1) * 37, 2.5, '#5cf0a0');
  },
  board(c, t, tone) { // cards that move from one side to the other
    bar(c, 0, 0, 47, 31, '#1b2550');
    for (let k = 0; k < 3; k++) bar(c, 2 + k * 14.7, 2, 13, 27, '#2c3a78');
    for (let i = 0; i < 6; i++) { const p = (t * 0.35 + i / 6) % 1; box(c, 3.5 + p * 30, 4 + (i % 4) * 6.3, 10, 4.8, 1.2, i % 3 ? HUES[i % 5] : tone); }
  },
};
const KIND = { broll: 'cut', editor: 'cut', export: 'cut', edit: 'cut', music: 'wave', sfx: 'wave', gen: 'paint', repurpose: 'paint', caption: 'words', translate: 'words', revise: 'words', comment: 'talk', dm: 'talk', analysis: 'chart', ads: 'chart', seo: 'find', research: 'find', security: 'guard', schedule: 'days', it: 'code', posting: 'send', night: 'night', manager: 'board', admin: 'board' };

function eyes(c, t, color) { // the computer looks around and blinks
  const shut = t % 3.7 < 0.16;
  const x = sin(t * 0.8) * 3;
  Object.assign(c, { strokeStyle: color, lineWidth: 2.6, lineCap: 'round' });
  for (const e of [16, 31]) { c.beginPath(); if (shut) { c.moveTo(e - 3.5 + x, 16); c.lineTo(e + 3.5 + x, 16); } else c.arc(e + x, 17.5, 4, PI * 1.08, PI * 1.92); c.stroke(); }
}
// s: { state: 'off' | 'ready' | 'busy', since: seconds in this state, done: seconds since it finished, picture }
export function drawLive(c, id, tone, s, t) {
  c.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  c.clearRect(0, 0, DESK.w, DESK.h);
  const { x, y, w, h } = SCREEN;
  const busy = s.state === 'busy';
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 2);
  c.clip();
  c.translate(x, y);
  if (s.done < 1.8) { // finished: a green flash with a tick
    bar(c, 0, 0, w, h, '#0c5a35');
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(23.5, 15.5, ((s.done * 22 + i * 9) % 30), 0, 7); Object.assign(c, { strokeStyle: '#5cf0a080', lineWidth: 1.5 }); c.stroke(); }
    text(c, '✓', 23.5, 16, 22, '#ffffff');
  } else if (s.picture) {
    bar(c, 0, 0, w, h, '#05080f');
    const k = min(w / s.picture.width, h / s.picture.height);
    c.drawImage(s.picture, (w - s.picture.width * k) / 2, (h - s.picture.height * k) / 2, s.picture.width * k, s.picture.height * k);
  } else if (busy) WORK[KIND[id] || 'words'](c, t, tone);
  else if (s.state === 'ready') {
    bar(c, 0, 0, w, h, mix(tone, '#0a1230', 0.62));
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(23.5, 34, 9 + ((t * 7 + i * 9) % 36), PI, PI * 2); Object.assign(c, { strokeStyle: '#ffffff18', lineWidth: 2 }); c.stroke(); }
    eyes(c, t, '#ffffff');
  } else { // nobody is there: the colours of its owner float by
    bar(c, 0, 0, w, h, '#0a1030');
    for (let i = 0; i < 3; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 15); g.addColorStop(0, `${[tone, '#2f9bff', '#b06cff'][i]}90`); g.addColorStop(1, `${[tone, '#2f9bff', '#b06cff'][i]}00`); c.save(); c.translate(23.5 + sin(t * 0.5 + i * 2.1) * 17, 15.5 + cos(t * 0.62 + i * 2.6) * 10); c.fillStyle = g; c.fillRect(-15, -15, 30, 30); c.restore(); }
    eyes(c, t * 0.6, '#b9c8ff');
  }
  if (s.since < 0.5) { // it is switched on: a line that opens
    const k = s.since / 0.5;
    bar(c, 0, 0, w, h / 2 - (h / 2) * k * k, '#02040c');
    bar(c, 0, h / 2 + (h / 2) * k * k, w, h / 2, '#02040c');
    bar(c, 0, h / 2 - 0.8, w, 1.6, `rgba(255,255,255,${1 - k})`);
  }
  // The shine of the glass, and a line of light that passes.
  c.fillStyle = '#ffffff1c';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(17, 0); c.lineTo(5, h); c.lineTo(0, h); c.fill();
  const sweep = (t * 16) % 110;
  if (sweep < 66) { c.fillStyle = '#ffffff24'; c.beginPath(); c.moveTo(sweep, 0); c.lineTo(sweep + 6, 0); c.lineTo(sweep - 6, h); c.lineTo(sweep - 12, h); c.fill(); }
  c.restore();
  // The keys light up, and so does the sign on the front.
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const lit = busy && sin(i * 7.3 + r * 3 + floor(t * 9) * 2.1) > 0.45; bar(c, 19 + i * 3.5, TOP + 1.6 + r * 2.7, 2.7, 1.9, lit ? HUES[(i + floor(t * 5)) % 5] : s.state === 'off' ? '#4a4570' : mix(tone, '#ffffff', 0.35)); }
  c.save();
  if (s.state !== 'off') Object.assign(c, { shadowColor: '#ffffff', shadowBlur: (busy ? 10 + sin(t * 6) * 6 : 5) });
  Object.assign(c, { strokeStyle: s.state === 'off' ? '#ffffffb0' : '#ffffff', lineWidth: 2, lineCap: 'round' });
  c.beginPath(); c.roundRect(65, 71.5, 22, 15, 5); c.stroke();
  for (const e of [71.5, 80.5]) { c.beginPath(); c.arc(e, 80.5, 2.3, PI * 1.05, PI * 1.95); c.stroke(); }
  c.restore();
  if (s.state !== 'off') for (let i = 0; i < 27; i++) bar(c, 7 + i * 4, 92.6, 3.4, 1.8, busy ? `hsl(${(i * 13 + t * 160) % 360} 95% 62%)` : `${tone}${sin(t * 2 + i * 0.4) > 0 ? 'ff' : '90'}`); // the light under the table
}
