// How the camera goes through a shot, the way a crew does it: on rails, round the person, down from a crane, or nearer while the lens opens. Always smooth; it never shakes. No page and no 3D, so it can be tested.
const { min, max, sin, cos, atan2, hypot, tan, atan, PI } = Math;
const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
export const PATHS = { push: 'Palapit', pull: 'Palayo', arc: 'Paikot sa tao', crane: 'Pababa mula sa itaas', rise: 'Pataas', slide: 'Dulas sa gilid', vertigo: 'Lapit habang lumalayo ang likuran', snap: 'Mabilis na lapit, tapos hinto', orbit: 'Malaking ikot sa tao', swoop: 'Lipad pababa papunta sa tao', glide: 'Pahilis na lapit' };
const USUAL = { wide: ['swoop', 'orbit', 'crane', 'slide', 'arc'], full: ['orbit', 'glide', 'slide', 'arc'], mid: ['glide', 'arc', 'push', 'slide'], side: ['push', 'slide', 'arc'], low: ['rise', 'orbit', 'push'], high: ['swoop', 'crane', 'arc', 'pull'], back: ['push', 'slide'], insert: ['arc', 'push', 'rise'], two: ['arc', 'slide', 'push'], them: ['push', 'arc'], face: ['push', 'arc'] };
const GOING = { wide: 'orbit', full: 'arc', mid: 'pull', low: 'rise', high: 'crane', side: 'slide', back: 'push', face: 'pull' };
// Which one a shot gets: by what is felt, by whether somebody goes, and otherwise another one each time.
export function pathFor({ view, n = 0, feel = 'plain', goes = false, last = false }) {
  if (view === 'face' || view === 'them') { if (feel === 'shock') return n % 2 ? 'snap' : 'vertigo'; if (feel === 'angry') return 'snap'; if (feel === 'sad') return last ? 'pull' : 'push'; }
  if (goes && GOING[view]) return GOING[view]; if (last && ['wide', 'full', 'high'].includes(view)) return 'rise'; const list = USUAL[view] || USUAL.mid; return list[n % list.length];
}
// How far each view may go: a face is near already.
const REACH = { face: 0.5, them: 0.5, back: 0.55, insert: 0.6, low: 0.75, mid: 0.85, side: 0.8 };
// spot: { eye, see } as in shots.js; run: 0 to 1 through the shot; since: seconds. fov in degrees. Gives { eye, see, fov }.
export function along(path, { eye, see }, { view = 'mid', run = 0, since = 0, side = 1, fov = 46 } = {}) {
  const k = REACH[view] ?? 1; const u = min(1, max(0, run)); const e = 0.4 * u + 0.6 * ease(u); // it goes on until the cut: a camera that stops looks like a photo
  const [dx, dy, dz] = [eye[0] - see[0], eye[1] - see[1], eye[2] - see[2]]; let far = 1; let turn = 0; let up = 0; let aside = 0; let lens = fov; const r = hypot(dx, dz);
  if (path === 'push') far = 1 + (0.15 - 0.3 * e) * k; else if (path === 'pull') far = 1 + (-0.13 + 0.28 * e) * k;
  else if (path === 'arc') { turn = side * (0.3 - 0.6 * e) * k; far = 1.03 - 0.06 * e; } else if (path === 'crane') { up = r * 0.2 * (1 - e) * k; far = 1.06 - 0.1 * e; } else if (path === 'rise') { up = r * 0.17 * e * k; far = 0.97 + 0.1 * e * k; }
  else if (path === 'orbit') { const p = 0.8 * u + 0.2 * ease(u); turn = side * (0.46 - 0.92 * p) * k; far = 1.04 - 0.06 * p; up = r * 0.05 * (1 - e); } else if (path === 'swoop') { const p = 0.45 * u + 0.55 * ease(u); up = r * 0.32 * (1 - p) * k; far = 1.13 - 0.2 * p; turn = side * 0.16 * (1 - p); } else if (path === 'glide') { aside = side * (0.55 - e) * r * 0.17 * k; far = 1.09 - 0.22 * e * k; up = r * 0.035 * (1 - e); }
  else if (path === 'slide') { aside = side * (0.5 - e) * r * 0.24 * k; far = 1.02 - 0.05 * e; }
  else if (path === 'vertigo') { const p = ease((since - 0.1) / 0.9); far = 1.24 - 0.44 * p - 0.03 * u; const same = 1.02 - 0.05 * u; lens = (2 * atan((tan((fov * PI) / 360) * same) / far) * 180) / PI; } else if (path === 'snap') far = 1.17 - 0.24 * ease(since / 0.5) - 0.05 * u;
  const a = atan2(dx, dz) + turn; const d = r * far; const [ax, az] = [cos(atan2(dx, dz)) * aside, -sin(atan2(dx, dz)) * aside];
  return { eye: [see[0] + sin(a) * d + ax, see[1] + dy * (path === 'vertigo' ? 1 : far) + up, see[2] + cos(a) * d + az], see: [see[0] + ax * 0.45, see[1], see[2] + az * 0.45], fov: lens };
}
