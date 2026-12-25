// Removes the background of a picture: people with an on-device AI model, or one colour (green screen).
import { keyOut } from './keyer.js';

const LIBRARY = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0';
const SIZE = 256; // input size of the model

let loading = null;
let segmenter = null;

export function loadPerson() {
  loading ??= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import(`${LIBRARY}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${LIBRARY}/wasm`);
    const make = (delegate) => ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: new URL('vendor/selfie_segmenter.tflite', import.meta.url).href, delegate },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
    segmenter = await make('GPU').catch(() => make('CPU'));
  })().catch((error) => { loading = null; throw error; });
  return loading;
}

const surface = () => {
  const canvas = document.createElement('canvas');
  return canvas.getContext('2d', { willReadFrequently: true });
};
const smooth = (low, high, x) => {
  const t = Math.min(1, Math.max(0, (x - low) / (high - low)));
  return t * t * (3 - 2 * t);
};
let input = null;
let mask = null;

function personMask(el) {
  input ??= surface();
  mask ??= surface();
  input.canvas.width = input.canvas.height = SIZE;
  input.drawImage(el, 0, 0, SIZE, SIZE);
  const result = segmenter.segment(input.canvas);
  const found = result.confidenceMasks[0];
  const { width, height } = found;
  const values = found.getAsFloat32Array();
  mask.canvas.width = width;
  mask.canvas.height = height;
  const image = mask.createImageData(width, height);
  for (let i = 0; i < values.length; i++) image.data[i * 4 + 3] = 255 * smooth(0.35, 0.75, values[i]);
  mask.putImageData(image, 0, 0);
  result.close();
}

function colorMask(el, w, h, color, range) {
  input ??= surface();
  mask ??= surface();
  const scale = Math.min(1, 480 / Math.max(w, h));
  const width = Math.max(1, Math.round(w * scale));
  const height = Math.max(1, Math.round(h * scale));
  input.canvas.width = mask.canvas.width = width;
  input.canvas.height = mask.canvas.height = height;
  input.drawImage(el, 0, 0, width, height);
  const image = input.getImageData(0, 0, width, height);
  const { data } = image;
  // Compare only the colour, not the brightness, so shadows on the screen are removed too.
  const cb = (r, g, b) => -0.169 * r - 0.331 * g + 0.5 * b;
  const cr = (r, g, b) => 0.5 * r - 0.419 * g - 0.081 * b;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const [kb, kr] = [cb(r, g, b), cr(r, g, b)];
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.hypot(cb(data[i], data[i + 1], data[i + 2]) - kb, cr(data[i], data[i + 1], data[i + 2]) - kr);
    data[i + 3] = 255 * smooth(range, range + 30, distance);
  }
  mask.putImageData(image, 0, 0);
}

const done = new Map(); // clip id -> { ctx, key }: the last result of each clip

// Returns a canvas without the background, or the picture itself while the model is loading.
export function cutOut(m) {
  if (m.person) return m.person; // already cut out
  const { clip } = m;
  if (clip.cut === 'person' && !segmenter) { loadPerson().catch(() => {}); return m.el; }
  let entry = done.get(clip.id);
  if (!entry) {
    if (done.size > 3) done.delete(done.keys().next().value);
    done.set(clip.id, entry = { ctx: document.createElement('canvas').getContext('2d') });
  }
  const key = [m.stamp, m.w, clip.cut, clip.keyColor, clip.keyRange, clip.keySoft, clip.keyTrim, clip.keySpill].join();
  if (entry.key === key) return entry.ctx.canvas;
  const { ctx } = entry;
  const scale = Math.min(1, 1920 / Math.max(m.w, m.h));
  ctx.canvas.width = Math.round(m.w * scale);
  ctx.canvas.height = Math.round(m.h * scale);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(m.el, 0, 0, ctx.canvas.width, ctx.canvas.height);
  const clean = clip.cut !== 'person' && keyOut(ctx.canvas, ctx.canvas.width, ctx.canvas.height, clip);
  if (clean) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(clean, 0, 0);
    entry.key = key;
    return ctx.canvas;
  }
  if (clip.cut === 'person') personMask(m.el); else colorMask(m.el, m.w, m.h, clip.keyColor || '#00ff00', clip.keyRange ?? 60);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(mask.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.globalCompositeOperation = 'source-over';
  entry.key = key;
  return ctx.canvas;
}

// Where the person is in a picture, as { x, y } from 0 to 1 after turning it by rotate degrees, or null. y is near the head. loadPerson() comes first.
export function findPerson(el, rotate = 0) {
  input ??= surface();
  input.canvas.width = input.canvas.height = SIZE;
  input.save();
  input.translate(SIZE / 2, SIZE / 2);
  input.rotate((rotate * Math.PI) / 180);
  input.drawImage(el, -SIZE / 2, -SIZE / 2, SIZE, SIZE);
  input.restore();
  const result = segmenter.segment(input.canvas);
  const found = result.confidenceMasks[0];
  const { width, height } = found;
  const values = found.getAsFloat32Array();
  const columns = new Float64Array(width);
  const rows = new Float64Array(height);
  let all = 0;
  for (let i = 0; i < values.length; i++) if (values[i] > 0.6) { columns[i % width]++; rows[Math.floor(i / width)]++; all++; }
  result.close();
  if (all < values.length * 0.012) return null;
  // Of several people the widest group counts: columns next to each other with somebody in them.
  let best = { sum: 0, at: 0 };
  let group = { sum: 0, at: 0 };
  for (let i = 0; i < width; i++) {
    if (columns[i] < height * 0.02) { group = { sum: 0, at: 0 }; continue; }
    group.sum += columns[i];
    group.at += columns[i] * (i + 0.5);
    if (group.sum > best.sum) best = { ...group };
  }
  if (!best.sum) return null;
  let above = 0;
  const top = rows.findIndex((n) => { above += n; return above > all * 0.12; }); // about the face
  return { x: best.at / best.sum / width, y: top / height };
}

// One picture with only its person, for a thumbnail; null when nobody large enough is on it. loadPerson() comes first.
export function cutPicture(el) {
  if (!segmenter) return null;
  personMask(el);
  const { width, height } = mask.canvas; const seen = mask.getImageData(0, 0, width, height).data; let sum = 0; for (let i = 3; i < seen.length; i += 4) sum += seen[i] / 255;
  const part = sum / (width * height); if (part < 0.07 || part > 0.8) return null;
  const out = surface(); out.canvas.width = el.width; out.canvas.height = el.height; out.drawImage(el, 0, 0); out.globalCompositeOperation = 'destination-in'; out.imageSmoothingQuality = 'high'; out.drawImage(mask.canvas, 0, 0, el.width, el.height); return out.canvas;
}
