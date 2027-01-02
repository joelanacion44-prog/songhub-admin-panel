// Which character a video has, in which language it speaks, and which words belong on its thumbnail. For the Live editor, which gets only the finished film.
import { heroOf } from './characters.js';
import { cutTitle, titleScore } from './yt-judge.js';
import * as store from './store.js';

// 'tl' or 'en', by the small words that no sentence goes without.
export function tongueOf(text) { const all = String(text || '').toLowerCase().match(/[\p{L}'’]+/gu) || []; const n = (r) => all.filter((w) => r.test(w)).length; const tl = n(/^(ang|ng|mga|sa|siya|niya|sila|nila|hindi|ako|ko|mo|ka|na|at|ay|si|ni|kay|para|kung|pero|may|wala|ito|iyon|yung|nang|bakit|paano|huwag|naman|lang|din|rin|po)$/); const en = n(/^(the|a|an|of|to|and|is|was|he|she|his|her|him|they|it|in|on|that|with|for|but|not|you|your|has|had|are|were|from|this|what|who|then|when)$/); return en > tl ? 'en' : 'tl'; }
// Short words that stop the thumb. list: what the AI or the owner thought of, the first one first.
export function bestWords(list) {
  const seen = [...new Set(list.map((t) => cutTitle(String(t || ''))[0].replace(/["“”#]/g, '').trim()).filter((t) => t.length > 2))]; const worth = (t) => { const n = t.split(/\s+/).length; const odd = /[a-z]+-[a-z]+/i.test(t) && /^(nag|mag|ni|i)-/i.test(t.split(/\s+/).at(-1)) ? -3 : 0; return titleScore(t) + (n >= 2 && n <= 4 ? 3 : n === 5 ? 1 : -2) + (/\b(siya|he|she|who|sino|huwag|don['’]t|never|hindi|not|behind|likod|nasaan|where)\b/i.test(t) ? 1 : 0) + odd; }; return seen.map((t, i) => ({ t, s: worth(t) - i * 0.4 })).sort((a, b) => b.s - a.s).map((x) => x.t);
}
const plain = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
// The scenes behind this film, when it was made in Nodes in this browser: { style, actor, cast, draw } or null. said: the captions.
export async function castOf(said) {
  const noted = notedCast(said); if (noted) return noted;
  try {
    const results = await store.read('nodes'); const graph = JSON.parse(localStorage.getItem('editor-nodes') || 'null'); if (!results || !graph?.nodes) return null; const mine = plain(said); if (mine.length < 12) return null;
    for (const node of graph.nodes.filter((n) => n.type === 'toon' && !n.values.show)) { const clips = results[node.id]?.clips; if (!clips?.length) continue; const hits = clips.filter((c) => { const words = plain(c.say).split(' ').slice(0, 6).join(' '); return words.length > 8 && mine.includes(words); }).length; if (hits < Math.max(1, clips.length * 0.4)) continue; const lead = clips.find((c) => c.draw?.place)?.draw || {}; return { style: ['komiks', 'bloke', 'piksel', 'roblox'].includes(node.values.style) ? node.values.style : 'komiks', actor: heroOf(node.values, clips), cast: clips.some((c) => c.picture) ? clips.map((c) => c.picture).join(' ') : clips.map((c) => c.say).join(' '), draw: lead }; }
  } catch (error) { console.warn(error); } return null;
}
/* ---------- the same person in a film that nobody wrote down ---------- */

// The big white head with a dark line around it that the Komiks style has, and the colours right above and right below it: hat or hair, and shirt. null when there is no such head.
export function headIn({ data, width: W, height: H }) {
  const at = (x, y) => (y * W + x) * 4; const white = (i) => Math.min(data[i], data[i + 1], data[i + 2]) > 158 && Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) < 40 && data[i + 3] > 200; const black = (i) => data[i] + data[i + 1] + data[i + 2] < 175; const seen = new Uint8Array(W * H); let best = null;
  for (let sy = 0; sy < H; sy += 2) for (let sx = 0; sx < W; sx += 2) {
    if (seen[sy * W + sx] || !white(at(sx, sy))) continue; const todo = [[sx, sy]]; seen[sy * W + sx] = 1; let [n, x0, x1, y0, y1, rim, dark] = [0, sx, sx, sy, sy, 0, 0];
    while (todo.length) { const [x, y] = todo.pop(); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (a < 0 || b < 0 || a >= W || b >= H) continue; const i = at(a, b); if (white(i)) { if (!seen[b * W + a]) { seen[b * W + a] = 1; todo.push([a, b]); } } else { rim++; const [c, d] = [Math.min(W - 1, Math.max(0, a + (a - x) * 2)), Math.min(H - 1, Math.max(0, b + (b - y) * 2))]; if (black(i) || black(at(c, d)) || black(at((a + c) >> 1, (b + d) >> 1))) dark++; } } }
    const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]; if (n > W * H * 0.008 && dark / rim > 0.5 && w / h > 0.7 && w / h < 2.8 && n / (w * h) > 0.33 && (!best || n > best.n)) best = { n, x0, x1, y0, y1, w, h };
  }
  if (!best) return null; const { x0, w, h, y0, y1 } = best; const mean = (from, to) => { const count = new Map(); for (let y = Math.max(0, Math.round(from)); y < Math.min(H, to); y++) for (let x = Math.round(x0 + w * 0.3); x < x0 + w * 0.7; x++) { const i = at(x, y); if (data[i + 3] < 200 || black(i)) continue; const k = `${data[i] >> 5},${data[i + 1] >> 5},${data[i + 2] >> 5}`; const c = count.get(k) || [0, 0, 0, 0]; c[0] += data[i]; c[1] += data[i + 1]; c[2] += data[i + 2]; c[3]++; count.set(k, c); } const top = [...count.values()].sort((a, b) => b[3] - a[3])[0]; return top && top[3] > 3 ? top.slice(0, 3).map((v) => v / top[3]) : [25, 22, 30]; };
  return { hat: mean(y0 - h * 0.42, y0 - h * 0.06), shirt: mean(y1 + h * 0.16, y1 + h * 0.55), size: best.n / (W * H), whole: x0 > 1 && best.x1 < W - 2 };
}
// How unlike two colours are, 0 to 1; the kind of colour counts more than how light it is, because the film has its own light.
export function unlike(a, b) { const kind = (c) => { const m = Math.max(...c, 1); return c.map((v) => v / m); }; const [p, q] = [kind(a), kind(b)]; const tint = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 1.4; const light = Math.abs(Math.max(...a) - Math.max(...b)) / 255; return Math.min(1, tint * 0.75 + light * 0.45); }
// frames: small canvases of the film. make(cast, who): that face as a canvas. Returns { style, cast, who } or null.
export async function lookAlike(frames, make) {
  const heads = frames.map((c) => headIn(c.getContext('2d').getImageData(0, 0, c.width, c.height))).filter((h) => h && h.whole && unlike(h.hat, h.shirt) > 0.18).sort((a, b) => b.whole - a.whole || b.size - a.size); if (!heads.length) return null; const [head] = heads; const small = Object.assign(document.createElement('canvas'), { width: 100, height: 100 }).getContext('2d', { willReadFrequently: true }); let best = null;
  for (const who of ['man', 'woman']) for (let k = 0; k < 120; k++) { const cast = `tauhan ${k * 7 + 1}`; const canvas = await make(cast, who); if (!canvas) continue; small.fillStyle = '#6a8f7a'; small.fillRect(0, 0, 100, 100); const s = Math.min(100 / canvas.width, 100 / canvas.height); small.drawImage(canvas, 0, 0, canvas.width * s, canvas.height * s); const mine = headIn(small.getImageData(0, 0, 100, 100)); if (!mine) continue; const far = unlike(mine.hat, head.hat) + unlike(mine.shirt, head.shirt); if (!best || far < best.far) best = { style: 'komiks', cast, who, far }; if (best.far < 0.12) return best; }
  return best && best.far < 0.5 ? best : null;
}

/* ---------- written down ---------- */

const NOTES = 'film-casts';
// Nodes writes down who is in a film, so that the Live editor knows it later too. clips: the scenes.
export function noteCast(clips, { style, who }) { try { const list = JSON.parse(localStorage.getItem(NOTES) || '[]'); const words = plain(clips.slice(0, 3).map((c) => c.say).join(' ')).slice(0, 160); if (words.length < 12) return; const lead = clips.find((c) => c.draw?.place)?.draw || {}; localStorage.setItem(NOTES, JSON.stringify([{ words, style, actor: who || '', cast: (clips.some((c) => c.picture) ? clips.map((c) => c.picture).join(' ') : clips.map((c) => c.say).join(' ')).slice(0, 6000), draw: { place: lead.place, who: lead.who } }, ...list.filter((n) => n.words !== words)].slice(0, 25))); } catch (error) { console.warn(error); } }
export const notedCast = (said) => { try { const mine = plain(said); const found = JSON.parse(localStorage.getItem(NOTES) || '[]').find((n) => { const bits = n.words.split(' '); let hits = 0; let all = 0; for (let i = 0; i + 4 <= bits.length; i += 4) { all++; if (mine.includes(bits.slice(i, i + 4).join(' '))) hits++; } return all && hits / all >= 0.5; }); return found ? { style: ['komiks', 'bloke', 'piksel', 'roblox'].includes(found.style) ? found.style : 'komiks', actor: found.actor, cast: found.cast, draw: found.draw || {} } : null; } catch { return null; } };
