// The plan of the 3D office: which bot sits where, what stands in the way, and how to walk around it. Pure: no page and no 3D.
export const GROUPS = [
  { id: 'utos', name: 'Utos at bantay', color: '#8b6cff', bots: ['manager', 'admin', 'security', 'it'] },
  { id: 'salita', name: 'Ideya at teksto', color: '#35d3a4', bots: ['research', 'seo', 'translate', 'revise'] },
  { id: 'video', name: 'Video', color: '#4c9dff', bots: ['editor', 'edit', 'caption', 'broll'] },
  { id: 'likha', name: 'AI at tunog', color: '#2fd4ff', bots: ['gen', 'music', 'sfx', 'export'] },
  { id: 'post', name: 'Pag-post', color: '#ffb340', bots: ['posting', 'schedule', 'repurpose', 'night'] },
  { id: 'tao', name: 'Mga manonood', color: '#ff6fa8', bots: ['analysis', 'comment', 'dm', 'ads'] },
];
export const ROOM = { l: -11.6, r: 11.6, b: -8.8, f: 12.2 };
export const CORE = { x: 0, z: -1.7, r: 2.35, ring: 3.45 };
export const TABLE = { w: 4.7, d: 1.6, h: 0.74 };
export const TABLES = [[-7.3, -5], [7.3, -5], [-7.6, 0.9], [7.6, 0.9], [-3.6, 6.3], [3.6, 6.3]].map(([x, z], i) => ({ x, z, group: [0, 1, 2, 3, 4, 5][i] }));
// The first two of a group sit behind the table and look at the owner.
export const SEATS = new Map(TABLES.flatMap((t) => GROUPS[t.group].bots.map((id, i) => { const back = i < 2; return [id, { x: t.x + (i % 2 ? 1.12 : -1.12), z: t.z + (back ? -1.28 : 1.28), yaw: back ? 0 : Math.PI, back, table: t, group: GROUPS[t.group] }]; })));
// Places where something can be done. act: what the bot does there.
export const SPOTS = [
  { id: 'kape', x: -10.6, z: 4.6, yaw: -Math.PI / 2, act: 'drink' }, { id: 'kape2', x: -10.6, z: 5.7, yaw: -Math.PI / 2, act: 'drink' },
  { id: 'core1', x: -2.2, z: 1, yaw: Math.PI * 0.79, act: 'touch' }, { id: 'core2', x: 2.2, z: 1, yaw: -Math.PI * 0.79, act: 'touch' }, { id: 'core3', x: -3.3, z: -3, yaw: Math.PI * 0.37, act: 'touch' }, { id: 'core4', x: 3.3, z: -3, yaw: -Math.PI * 0.37, act: 'touch' },
  { id: 'bintana1', x: 10.8, z: -2, yaw: Math.PI / 2, act: 'look' }, { id: 'bintana2', x: 10.8, z: 4.2, yaw: Math.PI / 2, act: 'look' }, { id: 'bintana3', x: 10.8, z: 5.4, yaw: Math.PI / 2, act: 'look' },
  { id: 'board1', x: -1.3, z: -7.7, yaw: Math.PI, act: 'write' }, { id: 'board2', x: 1.3, z: -7.7, yaw: Math.PI, act: 'write' },
  { id: 'halaman1', x: -10.3, z: 9.6, yaw: -Math.PI * 0.75, act: 'water' }, { id: 'halaman2', x: 10.3, z: 9.6, yaw: Math.PI * 0.75, act: 'water' },
];
// Whoever steps into one comes out of the other.
export const PORTALS = [{ x: -3.95, z: -7.9 }, { x: 3.95, z: -7.9 }]; SPOTS.push(...PORTALS.map((p, i) => ({ id: `portal${i}`, x: p.x, z: p.z, yaw: Math.PI, act: 'portal', to: PORTALS[1 - i] })));
export const THINGS = { coffee: [-11.2, 5.1, 0.7, 2.2], board: [0, -8.5, 4.6, 0.5], plants: [[-11, 10.4], [11, 10.4], [-11, -8.1], [11, -8.1]] };
// Where they stand when the owner calls: rows before the first tables.
export const frontOf = (i, n) => { const row = Math.floor(i / 12); const here = Math.min(12, n - row * 12); return { x: ((i % 12) - (here - 1) / 2) * Math.min(1.35, 17 / Math.max(1, here)), z: 9.2 + row * 1.25, yaw: 0 }; };

/* ---------- the way ---------- */

const CELL = 0.35; const W = Math.round((ROOM.r - ROOM.l) / CELL); const H = Math.round((ROOM.f - ROOM.b) / CELL);
const at = (x, z) => [Math.min(W - 1, Math.max(0, Math.floor((x - ROOM.l) / CELL))), Math.min(H - 1, Math.max(0, Math.floor((z - ROOM.b) / CELL)))];
const mid = (i, k) => [ROOM.l + (i + 0.5) * CELL, ROOM.b + (k + 0.5) * CELL];
const inBox = (x, z, [cx, cz, w, d], more) => Math.abs(x - cx) < w / 2 + more && Math.abs(z - cz) < d / 2 + more;
// 0: free, 1: a chair stands there (only when it must be), 9: closed.
export function costAt(x, z) {
  if (x < ROOM.l + 0.3 || x > ROOM.r - 0.3 || z < ROOM.b + 0.3 || z > ROOM.f - 0.3) return 9;
  if (Math.hypot(x - CORE.x, z - CORE.z) < CORE.r + 0.3) return 9; for (const t of TABLES) if (inBox(x, z, [t.x, t.z, TABLE.w, TABLE.d], 0.26)) return 9;
  if (inBox(x, z, THINGS.coffee, 0.2) || inBox(x, z, THINGS.board, 0.2) || THINGS.plants.some(([a, b]) => Math.hypot(x - a, z - b) < 0.75)) return 9;
  for (const s of SEATS.values()) if (Math.hypot(x - s.x, z - s.z) < 0.5) return 1; return 0;
}
const GRID = new Uint8Array(W * H); for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const [x, z] = mid(i, k); const m = CELL * 0.45; GRID[k * W + i] = Math.max(costAt(x, z), ...[[m, 0], [-m, 0], [0, m], [0, -m]].map(([a, b]) => (costAt(x + a, z + b) === 9 ? 9 : 0))); }
const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let i = 1; i < n; i++) if (costAt(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
function nearestFree(i, k) { for (let r = 0; r < 12; r++) for (let dk = -r; dk <= r; dk++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dk)) !== r) continue; const [a, b] = [i + di, k + dk]; if (a >= 0 && b >= 0 && a < W && b < H && GRID[b * W + a] < 9) return [a, b]; } return [i, k]; }
// A*: [[x, z], …] from one place to another, without the start; corners are cut where nothing stands.
export function pathTo(from, to) {
  if (clear(from, to)) return [to]; const [si, sk] = nearestFree(...at(...from)); const [ei, ek] = nearestFree(...at(...to)); const start = sk * W + si; const end = ek * W + ei;
  const cost = new Float32Array(W * H).fill(Infinity); const back = new Int32Array(W * H).fill(-1); const heap = [[0, start]]; cost[start] = 0;
  const push = (x) => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [, n] = pop(); if (n === end) break; const i = n % W; const k = (n - i) / W;
    for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
      if (!di && !dk) continue; const [a, b] = [i + di, k + dk]; if (a < 0 || b < 0 || a >= W || b >= H) continue; const m = b * W + a; if (GRID[m] === 9 || (di && dk && (GRID[k * W + a] === 9 || GRID[b * W + i] === 9))) continue;
      const c = cost[n] + (di && dk ? 1.414 : 1) + GRID[m] * 7; if (c < cost[m] - 1e-4) { cost[m] = c; back[m] = n; push([c + Math.hypot(a - ei, b - ek), m]); }
    }
  }
  if (back[end] < 0) return [to]; const cells = []; for (let n = end; n !== start && n >= 0; n = back[n]) cells.push(mid(n % W, Math.floor(n / W))); cells.reverse(); cells.push(to);
  const out = []; let here = from; for (let i = 0; i < cells.length;) { let j = Math.min(cells.length - 1, i + 24); while (j > i && !clear(here, cells[j])) j--; out.push(cells[j]); here = cells[j]; i = j + 1; } return out;
}
