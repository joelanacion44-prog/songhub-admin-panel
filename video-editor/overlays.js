// Pictures and videos on top of the timeline: { id, src, kind, start, end, in, x, y, size, angle, opacity, shape, border, enter, volume, cut }.
// A cell of a split screen also has `tall`, its height in percent, and `main`, the place left for the timeline.
// x and y are the centre and size is the width, all in percent of the picture.

import { moved } from './glide.js';

// Shapes that show the middle of the picture, as high as wide.
export const SQUARE = new Set(['circle', 'square', 'heart', 'star', 'hexagon', 'diamond']);
export const isOn = (o, time) => time >= o.start && time < o.end;

// Keeps a <video> for every overlay that is on screen or about to be, in step with the timeline.
export class OverlayPlayer {
  constructor(sources) {
    this.sources = sources;
    this.live = new Map();
  }

  drop(id) {
    const { el, node, gain } = this.live.get(id);
    el.pause();
    el.removeAttribute('src');
    el.load();
    node?.disconnect();
    gain?.disconnect();
    this.live.delete(id);
  }

  // Returns what to draw at this moment. Called once per animation frame.
  update(overlays, time, playing, audio) {
    const shown = [];
    const wanted = new Set();
    for (const o of overlays) {
      const source = this.sources.get(o.src);
      if (!source || time < o.start - 1.5 || time >= o.end) continue;
      const on = isOn(o, time);
      if (o.kind === 'image') {
        if (on) shown.push({ ...moved(o, time), el: source.image, w: source.w, h: source.h, stamp: 0 });
        continue;
      }
      wanted.add(o.id);
      let entry = this.live.get(o.id);
      if (!entry || entry.src !== o.src) {
        const el = document.createElement('video');
        el.playsInline = true;
        el.preload = 'auto';
        el.src = source.url;
        this.live.set(o.id, entry = { el, src: o.src });
      }
      const { el } = entry;
      if (audio && !entry.gain) {
        entry.gain = audio.context.createGain();
        entry.node = audio.context.createMediaElementSource(el);
        entry.node.connect(entry.gain).connect(audio.output);
      }
      el.muted = !audio || !o.volume;
      if (entry.gain) entry.gain.gain.value = o.volume;
      const at = Math.max(0.001, o.in + Math.max(0, time - o.start));
      const run = playing && on;
      if (!el.seeking && Math.abs(el.currentTime - at) > (run ? 0.2 : 0.03) && !(el.ended && at >= el.duration - 0.05)) el.currentTime = at;
      if (run && el.paused && !el.ended) el.play().catch(() => {});
      if (!run && !el.paused) el.pause();
      if (on && el.readyState >= 2) shown.push({ ...moved(o, time), el, w: el.videoWidth, h: el.videoHeight, stamp: el.currentTime });
    }
    for (const id of [...this.live.keys()]) if (!wanted.has(id)) this.drop(id);
    return shown;
  }
}

// Corners of an overlay on a canvas of this size, before turning it.
export function boxOf(o, width, height, w, h) {
  const bw = (width * o.size) / 100;
  const bh = o.tall ? (height * o.tall) / 100 : SQUARE.has(o.shape) ? bw : (bw * h) / w;
  return { cx: (width * o.x) / 100, cy: (height * o.y) / 100, bw, bh };
}

// The overlay under a point, topmost first.
export function hit(shown, x, y, width, height) {
  return shown.findLast((o) => {
    const { cx, cy, bw, bh } = boxOf(o, width, height, o.w, o.h);
    const a = (-o.angle * Math.PI) / 180;
    const [dx, dy] = [x - cx, y - cy];
    const pad = width * 0.02;
    return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= bw / 2 + pad && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= bh / 2 + pad;
  });
}
