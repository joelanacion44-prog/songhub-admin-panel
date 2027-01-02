// The light of the Editor: a frame of light around the preview, the sound as it is heard now, and how loud each lane is. It draws only while the video plays, thirty times a second, and less on a slow phone.
import { next as nextPicture } from './pace.js';

const make = (tag, className = '') => Object.assign(document.createElement(tag), { className });
const CHANNELS = { clips: 0, voice: 1, music: 2, sounds: 3 }; const TONES = ['#39e0ff', '#5ff5dc', '#ff6fd2', '#7dff9c']; const MANY = 72;

// The levels of the last moments, newest last. Pure, for the tests.
export function roll(history, now, many = MANY) { history.push(now); while (history.length > many) history.shift(); return history; }

export function createHolo({ ed, lanes }) {
  const { canvas } = ed; const stage = canvas.parentElement; const frame = make('div', 'holo'); frame.setAttribute('aria-hidden', 'true'); frame.append(...['a', 'b', 'c', 'd'].map((k) => make('i', `c-${k}`)), make('b', 'beam'), make('u', 'base')); stage.append(frame);
  const live = make('canvas', 'live-wave'); live.setAttribute('aria-hidden', 'true'); Object.assign(live, { width: 720, height: 52 }); stage.querySelector('.transport').before(live); const x = live.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)'); const history = []; let last = 0;
  // The frame lies exactly on the picture, whatever its shape.
  const fit = () => { const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = canvas; frame.hidden = !w; Object.assign(frame.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` }); frame.style.setProperty('--tall-beam', `${h}px`); };
  const watch = new ResizeObserver(fit); watch.observe(canvas); watch.observe(stage);
  function draw() {
    const { width: w, height: h } = live; x.clearRect(0, 0, w, h); const step = w / MANY; x.globalCompositeOperation = 'lighter';
    TONES.forEach((tone, c) => { x.fillStyle = tone; x.globalAlpha = 0.75; history.forEach((levels, i) => { const v = Math.min(1, Math.sqrt(levels[c] || 0)); if (v < 0.03) return; const high = v * h * 0.46 * (0.72 + 0.28 * Math.sin(i * 1.9 + c * 2)); const at = (MANY - history.length + i) * step; x.fillRect(at + step * 0.22, h / 2 - high, step * 0.5, high * 2); }); });
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.5; x.fillStyle = '#39cfff'; x.fillRect(0, h / 2 - 0.5, w, 1); x.globalAlpha = 1;
  }
  const show = (levels) => { for (const [lane, c] of Object.entries(CHANNELS)) lanes.get(lane)?.parentElement.style.setProperty('--loud', levels ? Math.min(1, Math.sqrt(levels[c] || 0)).toFixed(2) : 0); };
  let going = false;
  function tick(stamp) {
    if (!ed.player.playing) { going = false; document.body.classList.remove('sounding'); show(null); return; } nextPicture(tick, 33, live); if (stamp - last < 30) return; last = stamp; const levels = ed.meters(); if (!levels) return; roll(history, levels); draw(); show(levels);
  }
  draw(); fit();
  return { run() { if (going) return; going = true; history.length = 0; document.body.classList.add('sounding'); if (calm.matches) { going = false; return; } requestAnimationFrame(tick); } };
}
