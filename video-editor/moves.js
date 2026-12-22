// Thirty more camera moves. Each returns points [part of the clip, pose]; the editor eases between them.
const wave = (seconds, each, pose) => {
  const count = Math.min(120, Math.max(5, Math.round(seconds / each) + 1));
  return Array.from({ length: count }, (_, i) => [i / (count - 1), pose(i, i / (count - 1))]);
};
const early = (seconds, at) => Math.min(0.9, at / seconds);
const enter = (from, at = 0.4) => (seconds) => [[0, from], [early(seconds, at), {}]];
const leave = (to, at = 0.4) => (seconds) => [[0, {}], [Math.max(0.1, 1 - at / seconds), {}], [1, to]];
const mess = (i, k) => ((i * k) % 100) * 2 - 100;

export const MOVES_MORE = {
  slowIn: ['Dahan-dahang palapit', () => [[0, {}], [1, { zoom: 1.14 }]]],
  slowOut: ['Dahan-dahang palayo', () => [[0, { zoom: 1.14 }], [1, {}]]],
  crash: ['Biglang palapit', (s) => [[0, {}], [early(s, 0.18), { zoom: 1.6 }], [1, { zoom: 1.66 }]]],
  punch2: ['Dalawang suntok', (s) => [[0, {}], [early(s, 0.12), { zoom: 1.2 }], [early(s, 0.45), { zoom: 1.2 }], [early(s, 0.57), { zoom: 1.45 }], [1, { zoom: 1.45 }]]],
  punch3: ['Tatlong hakbang na zoom', () => [[0, {}], [0.3, {}], [0.33, { zoom: 1.2 }], [0.63, { zoom: 1.2 }], [0.66, { zoom: 1.45 }], [1, { zoom: 1.45 }]]],
  inOut: ['Palapit tapos palayo', () => [[0, {}], [0.5, { zoom: 1.4 }], [1, {}]]],
  outIn: ['Palayo tapos palapit', () => [[0, { zoom: 1.4 }], [0.5, {}], [1, { zoom: 1.4 }]]],
  tiltUp: ['Tingin pataas', () => [[0, { zoom: 1.35, y: -100 }], [1, { zoom: 1.35, y: 100 }]]],
  tiltDown: ['Tingin pababa', () => [[0, { zoom: 1.35, y: 100 }], [1, { zoom: 1.35, y: -100 }]]],
  diagonal: ['Pahilis', () => [[0, { zoom: 1.4, x: 100, y: 100 }], [1, { zoom: 1.4, x: -100, y: -100 }]]],
  corners: ['Libot sa apat na sulok', () => [[0, 1, 1], [0.25, -1, 1], [0.5, -1, -1], [0.75, 1, -1], [1, 1, 1]].map(([p, x, y]) => [p, { zoom: 1.45, x: x * 90, y: y * 90 }])],
  scanLeft: ['Pan pakaliwa', () => [[0, { zoom: 1.3, x: -100 }], [1, { zoom: 1.3, x: 100 }]]],
  scanRight: ['Pan pakanan', () => [[0, { zoom: 1.3, x: 100 }], [1, { zoom: 1.3, x: -100 }]]],
  handheld: ['Hawak-kamay', (s) => wave(s, 0.55, (i) => ({ zoom: 1.08, x: mess(i, 37) * 0.7, y: mess(i, 61) * 0.7, angle: mess(i, 23) / 130 }))],
  quake: ['Lindol', (s) => wave(s, 0.05, (i) => ({ zoom: 1.2, x: mess(i, 47), y: mess(i, 71), angle: mess(i, 29) / 45 }))],
  hit: ['Tama ng suntok', (s) => [[0, {}], ...Array.from({ length: 7 }, (_, i) => [early(s, 0.05 + i * 0.05), { zoom: 1.26 - i * 0.03, x: mess(i + 1, 47) / (i + 1), y: mess(i + 1, 71) / (i + 1) }]), [early(s, 0.5), {}]]],
  sway: ['Duyan', (s) => wave(s, 1, (i) => ({ zoom: 1.12, angle: i % 2 ? 3 : -3 }))],
  boat: ['Alon ng bangka', (s) => wave(s, 0.9, (i) => ({ zoom: 1.16, y: i % 2 ? 70 : -70, angle: [0, 2.5, 0, -2.5][i % 4] }))],
  dance: ['Indak', (s) => wave(s, 0.25, (i) => ({ zoom: i % 2 ? 1.16 : 1.08, x: [-60, 0, 60, 0][i % 4], angle: [-2, 0, 2, 0][i % 4] }))],
  heartbeat: ['Tibok ng puso', (s) => wave(s, 0.2, (i) => ({ zoom: [1, 1.13, 1.02, 1.1, 1][i % 5] }))],
  bounceIn: ['Talbog papasok', (s) => [[0, { zoom: 0.4, opacity: 0 }], [early(s, 0.22), { zoom: 1.16 }], [early(s, 0.36), { zoom: 0.94 }], [early(s, 0.5), { zoom: 1.03 }], [early(s, 0.62), {}]]],
  dropIn: ['Lagapak', enter({ zoom: 2.6, opacity: 0 }, 0.25)],
  swingIn: ['Ugoy papasok', (s) => [[0, { zoom: 1.3, angle: 24, opacity: 0 }], [early(s, 0.3), { zoom: 1.2, angle: -9 }], [early(s, 0.55), { zoom: 1.12, angle: 5 }], [early(s, 0.8), {}]]],
  fadeIn: ['Lumilitaw', enter({ opacity: 0 }, 0.8)],
  spinOut: ['Ikot palabas', leave({ zoom: 0.2, angle: 200, opacity: 0 }, 0.5)],
  shrinkOut: ['Liit palabas', leave({ zoom: 0.2, opacity: 0 })],
  flyOut: ['Lapit palabas', leave({ zoom: 3, opacity: 0 }, 0.35)],
  fullTurn: ['Isang buong ikot', () => [[0, {}], [0.5, { zoom: 1.5, angle: 180 }], [1, { angle: 360 }]]],
  dutch: ['Tabinging kamera', () => [[0, { zoom: 1.22, angle: -7 }], [1, { zoom: 1.3, angle: -4 }]]],
  blink: ['Kurap', (s) => wave(s, 0.35, (i) => ({ opacity: i % 3 === 1 ? 0.15 : 1 }))],
};
