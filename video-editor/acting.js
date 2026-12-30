// How the people of a scene act: when the mouth goes, when the feeling comes into the face, and the little jump that goes with it. No page and no 3D, so it can be tested.
const { max, min, sin, exp, abs, floor } = Math;
export const RATE = 20; // measurements of the voice in a second
// How open a mouth is at each moment of a recording: 0 to 1.
export function levelsOf(samples, rate) {
  const step = floor(rate / RATE); const out = []; for (let at = 0; at < samples.length; at += step) { let sum = 0; const end = min(samples.length, at + step); for (let i = at; i < end; i += 4) sum += samples[i] * samples[i]; out.push(Math.sqrt(sum / max(1, (end - at) / 4))); }
  const loud = [...out].sort((a, b) => a - b)[floor(out.length * 0.92)] || 0; if (loud < 1e-4) return out.map(() => 0); return out.map((v) => { const x = min(1, v / loud); return x < 0.12 ? 0 : Math.round(x ** 0.8 * 100) / 100; });
}
const SELF = /\b(ako|akin|aking|ko|namin|kami|kong|akong|i|i'm|my|me|we|our)\b/i;
// Parts of a line, as [from, to] of its length, that a person of the scene says aloud. all: the whole line is told by that person; none: a narrator tells it.
export function spokenIn(say) {
  const text = String(say || ''); const long = text.length || 1; const parts = [...text.matchAll(/["“«]([^"”»]+)["”»]/g)].map((m) => [m.index / long, (m.index + m[0].length) / long]); if (parts.length) return parts; return SELF.test(text) ? [[0, 1]] : [];
}
// Of two people, whether the second one says the words in quotes: "…" iyak niya, sabi ng bata; not with: sabi ko.
export function secondSpeaks(say) {
  const text = String(say || ''); if (!/["“«]/.test(text)) return false; const rest = text.replace(/["“«][^"”»]*["”»]/g, ' ');
  if (/\b(ko|i)\b/i.test(rest)) return false; return /\b(niya|nito|he|she|they)\b/i.test(rest) || /\b(sabi|iyak|tanong|sigaw|bulong|sagot|wika|ani|said|asked|cried|whispered|shouted)\s+(ng|ni|the)\b/i.test(rest);
}
// Gives (t) => { on, open }: whether the person speaks now, and how open the mouth is. levels: from levelsOf, or null without a voice; long: how long the line is spoken.
export function speechOf({ say = '', levels = null, long = 0, seconds = 5, both = false }) {
  const span = long || min(seconds, String(say).split(/\s+/).filter(Boolean).length / 2.4 + 0.2); const parts = both && !/["“«]/.test(say) ? [[0, 1]] : spokenIn(say);
  return (t) => { const p = t / span; const on = p < 1 && parts.some(([a, b]) => p >= a - 0.01 && p <= b + 0.01); if (!on) return { on: false, open: 0 }; const open = levels ? levels[min(levels.length - 1, floor(t * RATE))] || 0 : max(0, sin(t * 9.4) * 0.6 + sin(t * 14.3) * 0.4); return { on, open: max(0, min(1, open)) }; };
}
// The moment at which the feeling comes; who is sad is sad from the start. Before it the face is still the one of a moment ago: that is what makes it a surprise.
export const TURN = { shock: 0.42, happy: 0.32, angry: 0.4 };
export const feelAt = (feel, t) => (t < (TURN[feel] ?? 0) ? (feel === 'shock' ? 'doubt' : 'plain') : feel);
export const actAt = (act, t) => (['surprised', 'cheer'].includes(act) && t < { surprised: TURN.shock, cheer: TURN.happy }[act] ? 'talk' : act);
// Pressed together before and stretched with it: { wide, tall, up } for the body.
export function springAt(feel, t) {
  const at = TURN[feel]; if (!at) return { wide: 1, tall: 1, up: 0 }; const before = t - (at - 0.16); if (before < 0) return { wide: 1, tall: 1, up: 0 }; if (t < at) { const k = before / 0.16; return { wide: 1 + 0.07 * k, tall: 1 - 0.09 * k, up: 0 }; }
  const s = t - at; const ring = exp(-s * 6.5) * Math.cos(s * 21); return { wide: 1 - 0.08 * ring, tall: 1 + 0.12 * ring, up: max(0, sin(min(1, s / 0.28) * Math.PI)) * (feel === 'shock' ? 0.2 : 0.14) };
}
// A flame, a bulb: never quite still.
export const flicker = (t, n = 0) => 0.86 + 0.14 * sin(t * 11 + n) * sin(t * 6.7 + n * 2) - (abs(sin(t * 1.9 + n)) > 0.985 ? 0.2 : 0);
