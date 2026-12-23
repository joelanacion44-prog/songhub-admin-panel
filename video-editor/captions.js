// Pure caption logic. A caption is a non-empty array of { word, start, end }.

export function groupWords(words, max) {
  const phrases = [];
  let current = [];
  for (const w of words) {
    current.push(w);
    if (/[.?!]$/.test(w.word) || (/,$/.test(w.word) && current.length > 1)) {
      phrases.push(current);
      current = [];
    }
  }
  if (current.length) phrases.push(current);
  // Split long phrases evenly so no caption is left with a single stray word.
  return phrases.flatMap((p) => {
    const n = Math.ceil(p.length / max);
    const size = p.length / n;
    return Array.from({ length: n }, (_, i) => p.slice(Math.round(i * size), Math.round((i + 1) * size)));
  });
}

export function setText(caption, text) {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return caption;
  if (parts.length === caption.length) return caption.map((w, i) => ({ ...w, word: parts[i] }));
  const start = caption[0].start;
  const step = (caption.at(-1).end - start) / parts.length;
  return parts.map((word, i) => ({ word, start: start + i * step, end: start + (i + 1) * step }));
}

export function setRange(caption, start, end) {
  if (!(start >= 0) || !(end > start)) return caption;
  const from = caption[0].start;
  const scale = (end - start) / Math.max(caption.at(-1).end - from, 0.01);
  return caption.map((w) => ({
    ...w,
    start: start + (w.start - from) * scale,
    end: start + (w.end - from) * scale,
  }));
}

export function captionAt(captions, time) {
  for (let i = captions.length - 1; i >= 0; i--) {
    const c = captions[i];
    if (time < c[0].start) continue;
    const end = c.at(-1).end;
    const next = captions[i + 1]?.[0].start ?? Infinity;
    // Bridge short gaps to avoid flicker between captions.
    if (time >= (next - end < 0.35 ? next : end + 0.15)) return null;
    return { index: i, active: c.findLastIndex((w) => time >= w.start) };
  }
  return null;
}

export function encodeWav(samples, rate) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at, s) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return view.buffer;
}

// Cut long audio at the quietest moment near each limit, so words are not split.
export function splitPoints(samples, rate, maxSeconds = 100, searchSeconds = 8) {
  const cuts = [0];
  const window = Math.round(rate * 0.1);
  while (samples.length - cuts.at(-1) > maxSeconds * rate) {
    const limit = cuts.at(-1) + maxSeconds * rate;
    let best = limit;
    let quietest = Infinity;
    for (let at = limit - searchSeconds * rate; at + window <= limit; at += window) {
      let energy = 0;
      for (let i = at; i < at + window; i++) energy += samples[i] ** 2;
      if (energy < quietest) { quietest = energy; best = at + (window >> 1); }
    }
    cuts.push(best);
  }
  return [...cuts, samples.length];
}

// Split a script into pieces the voice model accepts, at sentence ends when possible.
export function splitScript(text, max = 200) {
  const pieces = [];
  let current = '';
  const add = (part) => {
    if (current && current.length + 1 + part.length > max) { pieces.push(current); current = ''; }
    current = current ? `${current} ${part}` : part;
  };
  for (const sentence of text.trim().split(/(?<=[.?!])\s+|\n+/)) {
    const clean = sentence.trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    if (clean.length <= max) { add(clean); continue; }
    for (const word of clean.split(' ')) {
      for (let i = 0; i < word.length; i += max) add(word.slice(i, i + max));
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

export function sentences(words) {
  const out = [[]];
  for (const w of words) {
    out.at(-1).push(w);
    if (/[.?!]$/.test(w.word)) out.push([]);
  }
  return out.filter((s) => s.length);
}

// The same words in another language, for under the captions: pieces of one line, spread over the time of their sentence.
export function beside(parts, lines, most = 30) {
  return parts.flatMap((words, i) => {
    const pieces = [];
    for (const word of (lines[i] || '').trim().split(/\s+/).filter(Boolean)) {
      if (pieces.length && pieces.at(-1).length + 1 + word.length <= most) pieces[pieces.length - 1] += ` ${word}`;
      else pieces.push(word);
    }
    const [from, to] = [words[0].start, words.at(-1).end];
    const all = pieces.reduce((n, p) => n + p.length, 0);
    let at = from;
    return pieces.map((text) => { const start = at; at += ((to - from) * text.length) / all; return { start, end: at, text }; });
  });
}
// Which piece belongs to a moment. Between two pieces the last one stays.
export const besideAt = (lines, time) => lines.findLast((l) => time >= l.start - 0.05 && time < l.end + 0.4);

export const textOf = (words) => words.map((w) => w.word).join(' ');

// Reads an SRT or VTT file. The words of a line share its time evenly. Lines after the end of the video are left out.
export function fromSrt(text, total = Infinity) {
  const seconds = (s) => s.replace(',', '.').split(':').reduce((n, p) => n * 60 + Number(p), 0);
  const out = [];
  for (const block of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/)) {
    const lines = block.split('\n');
    const at = lines.findIndex((l) => l.includes('-->'));
    const times = at >= 0 && lines[at].match(/((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)/);
    const words = at >= 0 ? lines.slice(at + 1).join(' ').replace(/<[^>]*>|\{\\[^}]*\}/g, '').trim() : '';
    if (!times || !words) continue;
    const [start, end] = [seconds(times[1]), Math.min(total, seconds(times[2]))];
    if (end - start > 0.05) out.push(setText([{ word: '', start, end }, { word: '', start: end, end }], words).map((w, i, all) => ({ ...w, start: start + ((end - start) * i) / all.length, end: start + ((end - start) * (i + 1)) / all.length })));
  }
  return out.sort((a, b) => a[0].start - b[0].start);
}
// Changes a word or a phrase everywhere, whatever its capitals. Returns [captions, how many].
export function replaceWords(captions, find, by) {
  const wanted = find.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  if (!wanted) return [captions, 0];
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${wanted}(?![\\p{L}\\p{N}])`, 'giu');
  let n = 0;
  const next = captions.flatMap((c) => {
    const old = textOf(c);
    let here = 0;
    const text = old.replace(pattern, () => { here++; return by.trim(); }).replace(/\s+/g, ' ').trim();
    n += here;
    return !here ? [c] : text ? [setText(c, text)] : [];
  });
  return [next, n];
}

export function toSrt(captions) {
  const stamp = (s) => {
    const ms = Math.round(s * 1000);
    const two = (n) => String(Math.floor(n)).padStart(2, '0');
    return `${two(ms / 3600000)}:${two((ms / 60000) % 60)}:${two((ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
  };
  return captions.map((c, i) => `${i + 1}\n${stamp(c[0].start)} --> ${stamp(c.at(-1).end)}\n${textOf(c)}\n`).join('\n');
}
