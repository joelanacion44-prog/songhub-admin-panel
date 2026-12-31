// Finds the lines of a script in what was really said, so that every line gets its own sound and anything else that was said is thrown away:
// a voice of an AI sometimes reads its instructions aloud. Pure, so it can be tested.
const plain = (word) => word.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
const alike = (a, b) => (a === b ? 1 : a.length < 3 || b.length < 3 ? 0 : Math.max(0, 1 - distance(a, b) / Math.max(a.length, b.length)));
const SKIP = 0.45;

// words: [{ word, start, end }] as they were heard; lines: the script. Gives [{ from, to, after }] in seconds for each line (after: where the word before it began, or 0),
// `lead`: how many words were said before the script, and `share`: how much of the script was heard. Null when the script is not in there.
export function alignLines(words, lines) {
  const heard = words.map((w) => ({ ...w, key: plain(w.word) })).filter((w) => w.key);
  const script = lines.flatMap((line, i) => line.split(/\s+/).map(plain).filter(Boolean).map((key) => ({ key, line: i })));
  const [n, m] = [script.length, heard.length];
  if (!n || !m) return null;
  // best[i][j]: the best match of the first i words of the script that ends at the j-th heard word. What is heard before and after the script costs nothing.
  const best = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
  const way = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) {
    best[i][0] = -SKIP * i;
    way[i][0] = 1;
    for (let j = 1; j <= m; j++) {
      const same = alike(script[i - 1].key, heard[j - 1].key);
      const both = best[i - 1][j - 1] + (same > 0.55 ? same * (0.6 + Math.min(6, script[i - 1].key.length) / 10) : -0.7);
      const less = best[i - 1][j] - SKIP;
      const more = best[i][j - 1] - SKIP;
      const top = Math.max(both, less, more);
      best[i][j] = top; // stored less exactly than it was reckoned, so the way is chosen from the number itself
      way[i][j] = top === both ? 0 : top === less ? 1 : 2;
    }
  }
  let j = 0;
  for (let k = 1; k <= m; k++) if (best[n][k] > best[n][j]) j = k;
  const at = Array(n).fill(-1); // which heard word each word of the script is
  for (let i = n; i > 0;) {
    if (j > 0 && way[i][j] === 0) { if (alike(script[i - 1].key, heard[j - 1].key) > 0.55) at[i - 1] = j - 1; i--; j--; } else if (j === 0 || way[i][j] === 1) i--; else j--;
  }
  const share = at.filter((k) => k >= 0).length / n;
  if (share < 0.4) return null;
  const out = lines.map((_, line) => {
    const own = script.flatMap((s, i) => (s.line === line ? [i] : []));
    const known = own.filter((i) => at[i] >= 0);
    if (!known.length) return null;
    // Words at the edges that were heard differently still belong to the line.
    const before = script.slice(0, known[0]).findLastIndex((_s, i) => at[i] >= 0);
    const after = script.findIndex((_s, i) => i > known.at(-1) && at[i] >= 0);
    const first = Math.max(at[known[0]] - (known[0] - own[0]), before >= 0 ? at[before] + 1 : 0);
    const last = Math.min(at[known.at(-1)] + (own.at(-1) - known.at(-1)), after >= 0 ? at[after] - 1 : m - 1);
    return { first: Math.min(first, at[known[0]]), last: Math.max(last, at[known.at(-1)]) };
  });
  // What was heard between two lines and written otherwise ("Alas-dose" is heard as "alas dose"): the longest rest there says to which line each word belongs, so that no word is cut in two.
  for (let i = 0; i < lines.length - 1; i++) {
    const a = script.findLastIndex((s, k) => s.line === i && at[k] >= 0); const b = script.findIndex((s, k) => s.line === i + 1 && at[k] >= 0); if (a < 0 || b < 0) continue;
    const loose = at[b] - at[a] - 1; const missed = b - a - 1; if (!loose || !missed || loose > missed * 2 + 1) continue; // more than that was not in the script
    let cut = -1; let wide = 0.12; for (let k = at[a]; k < at[b]; k++) { const rest = heard[k + 1].start - heard[k].end; if (rest > wide) { wide = rest; cut = k; } }
    if (cut < 0) { if (out[i + 1].first - out[i].last < 2) continue; cut = script[a + 1].line === i ? out[i + 1].first - 1 : out[i].last; } // read without a rest
    out[i].last = cut; out[i + 1].first = cut + 1;
  }
  // A line of which nothing was recognised is what was heard between its neighbours.
  for (const [i, o] of out.entries()) {
    if (o) continue;
    const first = i ? out[i - 1]?.last + 1 : NaN;
    const later = out.slice(i + 1).find(Boolean);
    const last = i === out.length - 1 ? m - 1 : out[i + 1] ? later.first - 1 : NaN;
    if (!(last >= first)) return null;
    out[i] = { first, last };
  }
  const spans = out.map(({ first, last }) => ({ from: heard[first].start, to: heard[last].end, after: first ? heard[first - 1].start : 0, before: heard[last + 1]?.end ?? Infinity }));
  return Object.assign(spans, { lead: out[0].first, share });
}
// The samples of each line: cut where it is quietest between two words, without the silence at the ends.
export function cutSpans(sound, rate, spans) {
  const step = Math.round(rate * 0.01);
  const loud = Array.from({ length: Math.ceil(sound.length / step) }, (_, i) => { let s = 0; const end = Math.min(sound.length, (i + 1) * step); for (let k = i * step; k < end; k++) s += sound[k] ** 2; return Math.sqrt(s / Math.max(1, end - i * step)); });
  const limit = ([...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.92)] || 0) * 0.06;
  const quietest = (from, to) => { // the middle of the longest rest there, else the softest moment
    const [a, b] = [Math.max(0, Math.floor(from * 100)), Math.min(loud.length, Math.ceil(to * 100))];
    let rest = [0, 0];
    for (let i = a; i < b;) { if (loud[i] > limit) { i++; continue; } let end = i; while (end < b && loud[end] <= limit) end++; if (end - i > rest[1] - rest[0]) rest = [i, end]; i = end; }
    if (rest[1] - rest[0] >= 3) return (rest[0] + rest[1]) / 2;
    let at = a;
    for (let i = a; i < b; i++) if (loud[i] < loud[at]) at = i;
    return at;
  };
  // The times of the words are about right: a rest is looked for a little to both sides.
  const starts = spans.map((s, i) => (i || s.after > 0 ? quietest(Math.max(s.after + 0.1, (i ? spans[i - 1].to : s.from) - 0.35), Math.max(s.from + 0.12, s.after + 0.2)) : 0));
  return spans.map((s, i) => {
    let a = Math.round(starts[i]);
    let b = Math.round(i < spans.length - 1 ? starts[i + 1] : Number.isFinite(s.before) ? quietest(s.to - 0.1, Math.min(s.before, s.to + 0.8)) : loud.length);
    while (a < b && loud[a] <= limit) a++;
    while (b > a && loud[b - 1] <= limit) b--;
    return sound.slice(Math.max(0, a - 5) * step, Math.min(sound.length, (b + 7) * step));
  });
}
