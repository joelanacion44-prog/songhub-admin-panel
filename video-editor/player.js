import { fadeAt, lengthOf, locate, startOf, totalOf } from './timeline.js';

// Plays a list of clips as one video. Only the current and next clip keep a <video> element,
// so the next one is already loaded and in position when the current one ends.
export class Player extends EventTarget {
  constructor(sources) {
    super();
    this.sources = sources;
    this.clips = [];
    this.live = new Map();
    this.time = 0;
    this.index = 0;
    this.playing = false;
    this.audio = null;
    this.wall = 0;
  }

  get duration() { return totalOf(this.clips); }

  emit(type) { this.dispatchEvent(new Event(type)); }

  attach(entry) {
    if (!this.audio || entry.gain) return;
    entry.gain = this.audio.context.createGain();
    entry.node = this.audio.context.createMediaElementSource(entry.el);
    entry.node.connect(entry.gain).connect(this.audio.output);
    entry.gain.gain.value = entry.volume;
  }

  connect(context, output) {
    this.audio = { context, output };
    for (const entry of this.live.values()) this.attach(entry);
  }

  drop(id) {
    const entry = this.live.get(id);
    entry.el.pause();
    entry.el.removeAttribute('src');
    entry.el.load();
    entry.node?.disconnect();
    entry.gain?.disconnect();
    this.live.delete(id);
  }

  ensure(clip) {
    if (!clip || clip.kind === 'image') return null;
    let entry = this.live.get(clip.id);
    if (!entry) {
      const el = document.createElement('video');
      el.playsInline = true;
      el.preload = 'auto';
      el.src = this.sources.get(clip.src).url;
      entry = { el, volume: 1 };
      el.addEventListener('error', () => { if (el.hasAttribute('src')) this.emit('error'); });
      this.live.set(clip.id, entry);
      this.attach(entry);
      this.place(entry, clip.in);
    }
    entry.el.defaultPlaybackRate = clip.speed;
    entry.el.playbackRate = clip.speed;
    entry.volume = clip.volume;
    if (entry.gain && clip !== this.clips[this.index]) entry.gain.gain.value = clip.volume * fadeAt(clip, 0);
    return entry;
  }

  // A tiny offset makes phones decode the first frame before playback starts.
  place(entry, source) { entry.el.currentTime = Math.max(source, 0.001); }

  tidy() {
    const keep = new Set([this.clips[this.index]?.id, this.clips[this.index + 1]?.id]);
    for (const id of [...this.live.keys()]) if (!keep.has(id)) this.drop(id);
    this.ensure(this.clips[this.index]);
    const next = this.ensure(this.clips[this.index + 1]);
    if (next && Math.abs(next.el.currentTime - this.clips[this.index + 1].in) > 0.05) {
      next.el.pause();
      this.place(next, this.clips[this.index + 1].in);
    }
  }

  setClips(clips, time = this.time) {
    this.clips = clips;
    this.seek(time);
  }

  seek(time) {
    if (!this.clips.length) return;
    this.time = Math.min(Math.max(0, time), this.duration);
    const at = locate(this.clips, this.time);
    if (at.index !== this.index) this.live.get(this.clips[this.index]?.id)?.el.pause();
    this.index = at.index;
    this.tidy();
    const entry = this.live.get(this.clips[this.index].id);
    if (entry) {
      this.place(entry, at.source);
      if (this.playing) entry.el.play().catch(() => this.pause());
    }
    this.wall = performance.now();
    this.emit('seeked');
  }

  // Resolves when the current frame can be drawn.
  async ready() {
    const entry = this.live.get(this.clips[this.index]?.id);
    if (!entry) return;
    for (let i = 0; i < 200 && (entry.el.readyState < 2 || entry.el.seeking); i++) {
      await new Promise((r) => { setTimeout(r, 50); });
    }
  }

  async play() {
    if (this.playing || !this.clips.length) return;
    if (this.time >= this.duration - 0.05) this.seek(0);
    await this.ready();
    await this.live.get(this.clips[this.index].id)?.el.play();
    this.playing = true;
    this.wall = performance.now();
    this.emit('play');
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    for (const { el } of this.live.values()) el.pause();
    this.emit('pause');
  }

  // Called once per animation frame; moves the timeline forward and switches clips.
  tick() {
    const now = performance.now();
    const passed = (now - this.wall) / 1000;
    this.wall = now;
    if (!this.playing) return;
    const clip = this.clips[this.index];
    const start = startOf(this.clips, this.index);
    const entry = this.live.get(clip.id);
    if (entry?.gain) entry.gain.gain.value = clip.volume * fadeAt(clip, this.time - start);
    let done;
    if (entry) {
      const { el } = entry;
      if (el.paused && !el.ended) return this.pause(); // the system interrupted playback
      if (!el.seeking) this.time = Math.max(start, start + (el.currentTime - clip.in) / clip.speed);
      done = el.ended || el.currentTime >= clip.out - 0.02;
    } else {
      this.time += passed;
      done = this.time >= start + lengthOf(clip);
    }
    if (!done) return;
    if (this.index === this.clips.length - 1) {
      this.time = this.duration;
      this.pause();
      this.emit('end');
      return;
    }
    entry?.el.pause();
    this.index++;
    this.time = start + lengthOf(clip);
    this.tidy();
    this.live.get(this.clips[this.index].id)?.el.play().catch(() => this.pause());
  }

  // What to draw now, or null while the frame is still loading.
  frame() {
    const clip = this.clips[this.index];
    if (!clip) return null;
    const source = this.sources.get(clip.src);
    const start = startOf(this.clips, this.index);
    const elapsed = this.time - start;
    const shared = {
      clip,
      index: this.index,
      previous: this.clips[this.index - 1]?.id,
      elapsed,
      left: lengthOf(clip) - elapsed,
      first: this.index === 0,
      last: this.index === this.clips.length - 1,
    };
    if (clip.kind === 'image') return { el: source.image, stamp: 0, w: source.w, h: source.h, zoom: clip.still ? 1 : 1 + 0.08 * (elapsed / lengthOf(clip)), ...shared };
    const el = this.live.get(clip.id)?.el;
    return el && el.readyState >= 2 ? { el, stamp: el.currentTime, w: el.videoWidth, h: el.videoHeight, zoom: 1, ...shared } : null;
  }
}
