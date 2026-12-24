// Makes music and looks for its beat beside the page, so that the page keeps moving. The caller is away() in music.js.
import { findBeat } from './beats.js';
import { compose } from './music.js';

self.onmessage = async ({ data: { id, track, samples, rate } }) => {
  try {
    const made = track ? await compose(track) : findBeat(samples, rate);
    self.postMessage({ id, made }, track ? [made.buffer] : []);
  } catch (error) { self.postMessage({ id, error: error.message }); }
};
