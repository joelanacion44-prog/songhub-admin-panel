// Kinds of sound effect in 10 variations each, computed on the device from oscillators, noise and a small voice (a buzz through the resonances of a mouth).
export const RATE = 44100;

// A layer is a tone (T) or filtered noise (N) that glides from one frequency to another.
const T = (from, to, d, gain = 1, o = {}) => ({ from, to, d, gain, wave: 'sine', shape: 'hit', at: 0, ...o });
const N = (from, to, d, gain = 1, o = {}) => ({ from, to, d, gain, wave: 'noise', shape: 'hit', at: 0, ...o });
const swell = { shape: 'swell' };
const rise = { shape: 'rise' };
const notes = (list, step, d, o = {}) => list.map((f, i) => T(f, f, d, 0.8, { ...o, at: i * step }));

// Where the mouth resonates for a vowel; a voice glides through a list of them.
const [A, E, I, O, U] = [[800, 1200, 2500], [500, 1800, 2550], [300, 2250, 3000], [500, 900, 2500], [320, 800, 2300]];
const V = (from, to, d, form, gain = 1, o = {}) => ({ ...T(from, to, d, gain, o), wave: 'voice', shape: 'flat', form, ...o });
const crowd = (r, n, from, to, d, form, o = {}) => Array.from({ length: n }, () => { const k = 0.6 + r() * 1.1; return V(from * k, to * k, d * (0.8 + r() * 0.3), form, 0.5, { at: r() * 0.18, vibrato: 0.02 + r() * 0.03, speed: 4 + r() * 3, ...swell, ...o }); });
const many = (r, n, long, one) => Array.from({ length: n }, (_, i) => one((i / n) * long + r() * (long / n), i));

const KINDS = [
  ['Transition', 'Whoosh', () => [N(300, 2500, 0.6, 1, swell)]],
  ['Transition', 'Swoosh', () => [N(1500, 6000, 0.35, 1, swell)]],
  ['Transition', 'Latigo', () => [N(800, 7000, 0.18, 1, swell), N(3200, 2600, 0.05, 0.8, { at: 0.16 })]],
  ['Transition', 'Paakyat', () => [T(110, 880, 1.6, 0.5, { wave: 'saw', ...rise }), N(400, 6000, 1.6, 0.6, rise)]],
  ['Transition', 'Pababa', () => [T(700, 60, 1.3, 0.5, { wave: 'saw', shape: 'flat' }), N(4000, 200, 1.3, 0.4, { shape: 'flat' })]],
  ['Transition', 'Baligtad', () => [N(5000, 800, 1, 0.8, rise), T(220, 220, 1, 0.4, rise)]],
  ['Transition', 'Tape stop', () => [T(330, 30, 0.9, 0.6, { wave: 'square', shape: 'flat' }), T(495, 45, 0.9, 0.4, { wave: 'saw', shape: 'flat' })]],
  ['Transition', 'Dumaan', () => [N(700, 260, 0.9, 1, swell), T(420, 210, 0.9, 0.35, { wave: 'saw', ...swell })]],
  ['Impact', 'Boom', () => [T(90, 35, 1.4), N(240, 80, 0.5, 0.5)]],
  ['Impact', 'Suntok', () => [T(160, 50, 0.2), N(1200, 300, 0.12, 0.8)]],
  ['Impact', 'Hampas', () => [T(120, 45, 0.5), N(2400, 200, 0.4, 0.9), N(5000, 3000, 0.06, 0.6)]],
  ['Impact', 'Kalabog', () => [T(110, 60, 0.28), N(300, 150, 0.12, 0.4)]],
  ['Impact', 'Sub drop', () => [T(130, 28, 1.8)]],
  ['Impact', 'Pagsabog', () => [N(900, 80, 1.8), T(70, 30, 1.2, 0.8)]],
  ['Impact', 'Tambol', () => [N(2600, 1800, 0.22, 0.7), T(190, 150, 0.14)]],
  ['Impact', 'Bakal', () => [523, 1187, 1763, 2491, 3307].map((f, i) => T(f, f, 1 - i * 0.12, 0.6 / (i + 1)))],
  ['Pindot', 'Click', () => [N(3000, 3000, 0.02), T(1800, 1200, 0.025, 0.6)]],
  ['Pindot', 'Pop', () => [T(300, 900, 0.09)]],
  ['Pindot', 'Bula', () => [T(400, 1400, 0.13), T(600, 1900, 0.11, 0.7, { at: 0.12 })]],
  ['Pindot', 'Tik', () => [T(2400, 2300, 0.035)]],
  ['Pindot', 'Switch', () => [N(2200, 2200, 0.025), N(3400, 3400, 0.03, 0.8, { at: 0.08 })]],
  ['Pindot', 'Keyboard', (r) => Array.from({ length: 6 }, (_, i) => N(1800 + r() * 2200, 1500, 0.03, 0.6 + r() * 0.4, { at: i * 0.1 + r() * 0.05 }))],
  ['Pindot', 'Shutter', () => [N(4200, 2500, 0.05), N(2600, 4200, 0.07, 0.8, { at: 0.1 })]],
  ['Paalala', 'Notification', () => notes([880, 1319], 0.12, 0.35)],
  ['Paalala', 'Ding', () => [T(1568, 1568, 1.3), T(3136, 3136, 0.7, 0.35), T(4704, 4704, 0.35, 0.15)]],
  ['Paalala', 'Tama', () => notes([523, 659, 784, 1047], 0.08, 0.4)],
  ['Paalala', 'Mali', () => [T(165, 155, 0.18, 0.7, { wave: 'square', shape: 'flat' }), T(165, 150, 0.3, 0.7, { wave: 'square', shape: 'flat', at: 0.22 })]],
  ['Laro', 'Barya', () => [T(988, 988, 0.08, 0.6, { wave: 'square' }), T(1319, 1319, 0.4, 0.6, { wave: 'square', at: 0.07 })]],
  ['Laro', 'Talon', () => [T(220, 660, 0.22, 0.7, { wave: 'square' })]],
  ['Laro', 'Laser', () => [T(1800, 180, 0.28, 0.7, { wave: 'saw' })]],
  ['Laro', 'Power up', () => notes([262, 330, 392, 523, 659, 784], 0.06, 0.16, { wave: 'square' })],
  ['Laro', 'Game over', () => notes([523, 415, 349, 262], 0.2, 0.32, { wave: 'square' })],
  ['Laro', 'Tinamaan', () => [N(1500, 300, 0.2, 0.8), T(400, 90, 0.2, 0.7, { wave: 'square' })]],
  ['Nakakatawa', 'Boing', () => [T(170, 330, 0.8, 1, { vibrato: 0.35, speed: 14 })]],
  ['Nakakatawa', 'Pito', () => [T(500, 1700, 0.65, 0.8, { shape: 'flat', vibrato: 0.02, speed: 7 })]],
  ['Nakakatawa', 'Womp womp', () => [311, 294, 277, 233].map((f, i) => T(f, f * 0.96, i === 3 ? 0.9 : 0.3, 0.6, { wave: 'saw', shape: 'flat', at: i * 0.34, vibrato: i === 3 ? 0.04 : 0, speed: 6 }))],
  ['Nakakatawa', 'Langitngit', () => [T(1200, 1900, 0.13, 0.8, swell), T(1700, 1300, 0.12, 0.7, { ...swell, at: 0.17 })]],
  ['Suspense', 'Tibok ng puso', () => [0, 0.28, 1, 1.28].map((at, i) => T(75, 40, 0.24, i % 2 ? 0.7 : 1, { at }))],
  ['Suspense', 'Kilabot', () => [220, 233, 311, 330, 466].map((f) => T(f, f * 1.03, 1.6, 0.35, { wave: 'saw', shape: 'flat', vibrato: 0.02, speed: 9 }))],
  ['Suspense', 'Orasan', () => [0, 0.5, 1, 1.5].map((at, i) => N(i % 2 ? 2300 : 3100, 2000, 0.035, 1, { at }))],
  // from here on: people, animals, jokes, the house and the street. New kinds go to the end, because the number of a kind is saved in projects.
  ['Tao', 'Tawa', (r) => [0, 1, 2, 3, 4, 5].flatMap((i) => [N(1500, 1100, 0.05, 0.35, { at: i * 0.18 }), V(235 - i * 9 + r() * 12, 190 - i * 8, 0.12, [A], 1 - i * 0.09, { at: 0.03 + i * 0.18 })])],
  ['Tao', 'Halakhak', (r) => Array.from({ length: 10 }, (_, i) => i).flatMap((i) => [N(1700, 1000, 0.045, 0.5, { at: i * 0.145 }), V(300 + r() * 70 - i * 8, 220 - i * 6, 0.1, [i % 3 ? A : E], 1, { at: 0.03 + i * 0.145, rough: 0.25 })])],
  ['Tao', 'Hagikgik', (r) => Array.from({ length: 8 }, (_, i) => V(470 + r() * 90 - i * 10, 400 - i * 8, 0.07, [i % 2 ? I : E], 0.9, { at: i * 0.105 }))],
  ['Tao', 'Iyak', () => [0, 1].map((i) => V(430 + i * 30, 500, 0.72, [E, A, A, E], 1, { at: i * 0.95, vibrato: 0.045, speed: 7, rough: 0.2 }))],
  ['Tao', 'Aray', () => [V(290, 170, 0.62, [A, A, E, I], 1, { rough: 0.12 })]],
  ['Tao', 'Uh-oh', () => [V(285, 270, 0.15, [A]), V(205, 180, 0.34, [O], 1, { at: 0.27 })]],
  ['Tao', 'Wow', () => [V(170, 230, 0.95, [U, A, A, U], 1, { vibrato: 0.02, speed: 5 })]],
  ['Tao', 'Ha?', () => [N(1400, 1500, 0.05, 0.4), V(165, 330, 0.36, [A], 1, { at: 0.03 })]],
  ['Tao', 'Sigaw', () => [V(420, 640, 0.95, [A, A, E], 1, { vibrato: 0.03, speed: 8, rough: 0.35 })]],
  ['Tao', 'Hilik', () => [N(190, 330, 1.1, 1, { ...swell, trem: [0.85, 27] }), T(950, 520, 0.8, 0.22, { ...swell, at: 1.15 })]],
  ['Tao', 'Dighay', () => [V(105, 72, 0.65, [O, A, O], 1, { rough: 0.8, trem: [0.4, 31] })]],
  ['Tao', 'Utot', () => [T(105, 62, 0.5, 0.8, { wave: 'saw', shape: 'flat', vibrato: 0.32, speed: 21, trem: [0.5, 34] }), N(420, 260, 0.5, 0.35, { shape: 'flat' })]],
  ['Tao', 'Utot na mahaba', () => [T(88, 150, 1.5, 0.8, { wave: 'saw', shape: 'flat', vibrato: 0.4, speed: 13, trem: [0.7, 24] }), T(300, 520, 0.3, 0.4, { wave: 'saw', shape: 'flat', at: 1.5, vibrato: 0.2, speed: 30 })]],
  ['Tao', 'Bahing', () => [V(240, 420, 0.42, [A, E, I], 0.7, rise), N(4200, 1300, 0.3, 1, { at: 0.46 }), V(380, 190, 0.2, [U], 0.6, { at: 0.46 })]],
  ['Tao', 'Lunok', () => [T(520, 170, 0.1), T(230, 640, 0.09, 0.8, { at: 0.12 })]],
  ['Tao', 'Halik', () => [N(2400, 5200, 0.07, 0.9, swell), T(1100, 2700, 0.08, 0.6, { at: 0.03 })]],
  ['Tao', 'Palakpakan', (r) => many(r, 95, 2.1, (at) => N(900 + r() * 1700, 800, 0.028, 0.35 + r() * 0.6, { at }))],
  ['Tao', 'Yehey', (r) => [...crowd(r, 8, 290, 340, 1.4, [E, E, I]), N(1500, 2300, 1.5, 0.4, swell)]],
  ['Tao', 'Ooooh', (r) => crowd(r, 8, 170, 250, 1.6, [O, O, U])],
  ['Tao', 'Boo', (r) => crowd(r, 8, 175, 140, 1.5, [U, O, U])],
  ['Hayop', 'Kahol ng aso', () => [0, 0.3].flatMap((at) => [V(330, 150, 0.13, [A, O], 1, { at, rough: 0.6 }), N(900, 500, 0.08, 0.5, { at })])],
  ['Hayop', 'Ngiyaw ng pusa', () => [V(480, 660, 0.34, [I, E, A], 1, { vibrato: 0.02, speed: 6 }), V(650, 370, 0.44, [A, O, U], 1, { at: 0.32, vibrato: 0.03, speed: 6 })]],
  ['Hayop', 'Unga ng kalabaw', () => [V(128, 104, 1.35, [U, O, O, U], 1, { rough: 0.35, vibrato: 0.02, speed: 5 })]],
  ['Hayop', 'Kambing', () => [V(345, 300, 0.95, [E, A, E], 1, { trem: [0.6, 10], vibrato: 0.06, speed: 10, rough: 0.2 })]],
  ['Hayop', 'Pato', () => [0, 0.21, 0.42].map((at) => V(255, 190, 0.15, [[720, 1500, 2700]], 1, { at, rough: 0.7 }))],
  ['Hayop', 'Putak ng manok', (r) => [0, 0.17, 0.34, 0.55].map((at, i) => V(i === 3 ? 480 : 340 + r() * 40, i === 3 ? 720 : 300, i === 3 ? 0.3 : 0.08, [[850, 1700, 2900]], 1, { at, rough: 0.3 }))],
  ['Hayop', 'Tilaok', () => [[420, 520, 0.18], [560, 640, 0.2], [700, 860, 0.32], [880, 420, 0.85]].reduce((list, [a, b, d]) => { const at = list.length ? list.at(-1).at + list.at(-1).d + 0.02 : 0; return [...list, V(a, b, d, [O, A], 1, { at, rough: 0.25, vibrato: 0.015, speed: 9 })]; }, [])],
  ['Hayop', 'Baboy', () => [0, 0.26].flatMap((at) => [V(190, 120, 0.2, [[520, 1100, 2300]], 0.9, { at, rough: 0.9, trem: [0.6, 38] }), N(700, 400, 0.16, 0.6, { at })])],
  ['Hayop', 'Unggoy', () => [0, 1, 2, 3, 4, 5].map((i) => V(380 + i * 75, 520 + i * 90, 0.12, [i % 2 ? A : U], 1, { at: i * 0.17, rough: 0.2 }))],
  ['Hayop', 'Kabayo', () => [V(980, 380, 1.2, [I, E, A], 1, { vibrato: 0.13, speed: 12, rough: 0.3 })]],
  ['Hayop', 'Palaka', () => [0, 0.45].map((at) => V(118, 150, 0.28, [O, A], 1, { at, trem: [0.9, 33], rough: 0.4 }))],
  ['Hayop', 'Huni ng ibon', (r) => Array.from({ length: 6 }, (_, i) => T(2600 + r() * 900, 3900 + r() * 700, 0.08, 0.7, { ...swell, at: i * 0.13 }))],
  ['Hayop', 'Kuliglig', () => [0, 0.55, 1.1].map((at) => T(4350, 4300, 0.38, 0.6, { ...swell, at, trem: [1, 38] }))],
  ['Meme', 'Ba dum tss', () => [N(2400, 1700, 0.12, 0.8), T(200, 150, 0.12), N(2400, 1700, 0.12, 0.8, { at: 0.17 }), T(150, 105, 0.16, 1, { at: 0.17 }), N(6200, 5600, 0.9, 0.8, { at: 0.5 }), T(80, 50, 0.16, 0.9, { at: 0.5 })]],
  ['Meme', 'Dun dun dun', () => [[196, 0], [185, 0.42], [139, 0.84]].flatMap(([f, at], i) => [1, 1.19, 1.5, 2].map((k) => T(f * k, f * k, i === 2 ? 1.6 : 0.36, 0.5, { wave: 'saw', shape: 'flat', at, vibrato: i === 2 ? 0.012 : 0, speed: 6 })))],
  ['Meme', 'Tadaan', () => [[392, 0, 0.12], [392, 0.14, 0.12], [523, 0.3, 1.1]].flatMap(([f, at, d]) => [1, 1.26, 1.5].map((k) => T(f * k, f * k, d, 0.5, { wave: 'saw', shape: 'flat', at, vibrato: 0.006, speed: 6 })))],
  ['Meme', 'Scratch ng plaka', () => [N(900, 5200, 0.11, 1, swell), N(5200, 700, 0.16, 1, { ...swell, at: 0.11 }), T(900, 160, 0.2, 0.5, { wave: 'saw', at: 0.12 })]],
  ['Meme', 'Air horn', () => [0, 0.22, 0.44].flatMap((at, i) => [466, 587, 698].map((f) => T(f, f * 0.985, i === 2 ? 0.95 : 0.16, 0.5, { wave: 'saw', shape: 'flat', at })))],
  ['Meme', 'Buzzer', () => [98, 147, 196].map((f) => T(f, f * 0.98, 0.95, 0.6, { wave: 'square', shape: 'flat' }))],
  ['Meme', 'Drumroll', (r) => many(r, 52, 1.7, (at, i) => N(2300, 1600, 0.04, 0.25 + i / 75, { at }))],
  ['Meme', 'Gong', () => [110, 163, 221, 297, 402].map((f, i) => T(f, f * 0.985, 2.6 - i * 0.3, 0.8 / (i + 1), { vibrato: 0.004, speed: 5 }))],
  ['Meme', 'Bida na', () => [[165, 0], [165, 0.2], [165, 0.4], [220, 0.6], [196, 0.95], [247, 1.15]].flatMap(([f, at], i) => [1, 1.5, 2].map((k) => T(f * k, f * k, i > 2 ? 0.34 : 0.15, 0.55, { wave: 'saw', shape: 'flat', at })))],
  ['Nakakatawa', 'Slide pataas', () => [T(330, 1900, 0.75, 0.8, { shape: 'flat', vibrato: 0.012, speed: 8 })]],
  ['Nakakatawa', 'Slide pababa', () => [T(1900, 260, 0.95, 0.8, { shape: 'flat', vibrato: 0.012, speed: 8 })]],
  ['Nakakatawa', 'Takbong cartoon', () => Array.from({ length: 16 }, (_, i) => T(i % 2 ? 520 : 390, i % 2 ? 430 : 330, 0.06, 0.9, { at: i * 0.062 + (i > 3 ? 0 : i * 0.02) }))],
  ['Nakakatawa', 'Nadulas', () => [T(520, 2100, 0.34, 0.8, { shape: 'flat' }), N(1800, 4200, 0.2, 0.3, swell), T(120, 48, 0.3, 1, { at: 0.62 }), N(700, 200, 0.2, 0.9, { at: 0.62 })]],
  ['Nakakatawa', 'Kawali', () => [710, 1130, 1790, 2570].map((f, i) => T(f, f * 0.995, 0.9 - i * 0.15, 0.9 / (i + 1), { vibrato: 0.003, speed: 9 })).concat(N(2600, 1200, 0.03, 0.9))],
  ['Nakakatawa', 'Laruang goma', () => [T(900, 1500, 0.1, 0.9, { ...swell, vibrato: 0.05, speed: 40 }), T(1500, 820, 0.16, 0.9, { ...swell, at: 0.11, vibrato: 0.05, speed: 40 })]],
  ['Nakakatawa', 'Spring', () => [T(210, 520, 1.3, 1, { vibrato: 0.5, speed: 19 }), T(420, 900, 0.9, 0.3, { vibrato: 0.5, speed: 19 })]],
  ['Nakakatawa', 'Ikot ng ulo', () => Array.from({ length: 5 }, (_, i) => T(1100 - i * 60, 1700 - i * 60, 0.15, 0.6, { ...swell, at: i * 0.16 }))],
  ['Nakakatawa', 'Kuku ng orasan', () => [0, 0.75].flatMap((at) => [T(784, 780, 0.24, 0.9, { shape: 'flat', at }), T(622, 618, 0.36, 0.9, { shape: 'flat', at: at + 0.28 })])],
  ['Nakakatawa', 'Plok', () => [T(1300, 300, 0.07), T(420, 980, 0.07, 0.7, { at: 0.07 })]],
  ['Nakakatawa', 'Magic', (r) => Array.from({ length: 16 }, (_, i) => T(1200 * 2 ** (i / 9), 1200 * 2 ** (i / 9), 0.5, 0.4 + r() * 0.3, { at: i * 0.055 }))],
  ['Bahay at kalye', 'Busina', () => [0, 0.26].flatMap((at) => [392, 494].map((f) => T(f, f, at ? 0.5 : 0.16, 0.7, { wave: 'square', shape: 'flat', at })))],
  ['Bahay at kalye', 'Tricycle', () => [T(46, 92, 1.7, 0.8, { wave: 'saw', shape: 'flat', trem: [0.8, 30], vibrato: 0.05, speed: 5 }), N(320, 640, 1.7, 0.5, { shape: 'flat', trem: [0.8, 30] })]],
  ['Bahay at kalye', 'Sirena', () => [T(620, 1250, 0.7, 0.7, { wave: 'saw', shape: 'flat' }), T(1250, 620, 0.7, 0.7, { wave: 'saw', shape: 'flat', at: 0.7 })]],
  ['Bahay at kalye', 'Doorbell', () => [T(659, 659, 0.9), T(523, 523, 1.2, 1, { at: 0.42 })]],
  ['Bahay at kalye', 'Ring ng phone', () => [0, 0.85].flatMap((at) => [T(1320, 1320, 0.6, 0.7, { shape: 'flat', at, trem: [0.95, 22] }), T(1060, 1060, 0.6, 0.5, { shape: 'flat', at, trem: [0.95, 22] })])],
  ['Bahay at kalye', 'Katok', () => [0, 0.2, 0.4].flatMap((at) => [T(210, 130, 0.09, 1, { at }), N(900, 500, 0.05, 0.6, { at })])],
  ['Bahay at kalye', 'Basag na salamin', (r) => [N(5200, 3200, 0.22, 1), ...many(r, 22, 0.75, (at) => T(2300 + r() * 4200, 2200 + r() * 3800, 0.12, 0.25 + r() * 0.4, { at: 0.03 + at }))]],
  ['Bahay at kalye', 'Zipper', (r) => many(r, 46, 0.55, (at, i) => N(1600 + i * 60, 1600 + i * 60, 0.012, 0.8, { at }))],
  ['Bahay at kalye', 'Prito', (r) => [N(5200, 4800, 1.8, 0.5, { shape: 'flat' }), ...many(r, 60, 1.7, (at) => N(3000 + r() * 4000, 2600, 0.012, 0.6 + r() * 0.7, { at }))]],
  // New kinds only at the end: the number of a kind is part of the name of a saved sound.
  ['Suspense', 'Yabag', () => [0, 0.55, 1.1].flatMap((at) => [T(120, 55, 0.11, 0.9, { at }), N(900, 260, 0.08, 0.5, { at }), N(2400, 1500, 0.04, 0.2, { at: at + 0.09 })])],
  ['Suspense', 'Bulong', (r) => many(r, 9, 1.3, (at) => N(2600 + r() * 2600, 1700 + r() * 1800, 0.13, 0.35 + r() * 0.35, { at, ...swell }))],
  ['Suspense', 'Hingal', () => [0, 0.95].flatMap((at) => [N(700, 1900, 0.42, 0.7, { at, ...swell }), N(1700, 500, 0.46, 0.55, { at: at + 0.45, ...swell })])],
  ['Suspense', 'Pinto sumara', () => [N(420, 700, 0.3, 0.3, swell), T(130, 42, 0.5, 1, { at: 0.28 }), N(1500, 180, 0.2, 0.9, { at: 0.28 }), N(2600, 2200, 0.05, 0.5, { at: 0.36 })]],
  ['Suspense', 'Kandado', () => [0, 0.16, 0.42].flatMap((at) => [N(3600, 2600, 0.03, 0.8, { at }), T(1900, 1500, 0.05, 0.4, { at })])],
  ['Suspense', 'Radyo static', (r) => [N(3200, 2800, 1.3, 0.5, { shape: 'flat', trem: [0.6, 11] }), ...many(r, 14, 1.2, (at) => T(500 + r() * 1900, 400 + r() * 2200, 0.05, 0.25, { at, wave: 'square' }))]],
  ['Suspense', 'Stinger', () => [220, 233, 311, 466].flatMap((f) => [T(f, f * 1.01, 1.1, 0.5, { wave: 'saw' })]).concat([N(5000, 700, 0.25, 0.8), T(70, 36, 0.9, 0.9)])],
  ['Suspense', 'Riser', () => [T(90, 760, 2.2, 0.45, { wave: 'saw', ...rise, vibrato: 0.02, speed: 7 }), N(300, 7500, 2.2, 0.6, rise)]],
  ['Bahay at kalye', 'Kulog', (r) => [N(2200, 300, 0.3, 0.8), N(260, 70, 2.4, 1), ...many(r, 5, 1.6, (at) => N(180, 60, 0.6, 0.5, { at: 0.2 + at }))]],
  ['Bahay at kalye', 'Kampana', () => [392, 588, 784, 1176].map((f, i) => T(f, f, 2.4 - i * 0.4, 0.55 / (i + 1)))],
  ['Bahay at kalye', 'Tubig', () => [N(900, 2600, 0.5, 0.7, swell), ...[0.1, 0.22, 0.31, 0.46].map((at) => T(500 + at * 900, 1500, 0.09, 0.5, { at }))]],
  ['Bahay at kalye', 'Papel', () => [0, 0.17].map((at) => N(3800, 6200, 0.16, 0.6, { at, ...swell }))],
  ['Bahay at kalye', 'Kiskisan ng gulong', () => [T(980, 620, 0.9, 0.5, { wave: 'saw', shape: 'flat', vibrato: 0.03, speed: 21 }), N(2300, 1500, 0.9, 0.6, { shape: 'flat' })]],
  ['Bahay at kalye', 'Kubyertos', (r) => many(r, 6, 0.8, (at) => T(2300 + r() * 1800, 2200 + r() * 1600, 0.16, 0.4, { at }))],
  // Forty more. New ones only come after these: the number of a kind is a part of its name in saved projects.
  ['Hacker at robot', 'Type ng hacker', (r) => many(r, 17, 1.5, (at) => N(2600 + r() * 1700, 1900, 0.022, 0.5 + r() * 0.5, { at })).concat(many(r, 5, 1.5, (at) => T(1700 + r() * 900, 1500, 0.03, 0.16, { at, wave: 'square' })))],
  ['Hacker at robot', 'Daloy ng data', (r) => many(r, 22, 1.2, (at) => { const f = [880, 1175, 1480, 1760, 2349][Math.floor(r() * 5)]; return T(f, f, 0.04, 0.35, { at, wave: 'square' }); })],
  ['Hacker at robot', 'Access granted', () => [T(660, 660, 0.09, 0.6, { wave: 'square' }), T(990, 990, 0.09, 0.6, { at: 0.11, wave: 'square' }), T(1320, 1320, 0.34, 0.7, { at: 0.22 }), T(1980, 1980, 0.34, 0.25, { at: 0.22 })]],
  ['Hacker at robot', 'Access denied', () => [T(210, 205, 0.18, 0.7, { wave: 'saw', shape: 'flat' }), T(160, 150, 0.36, 0.8, { at: 0.24, wave: 'saw', shape: 'flat' })]],
  ['Hacker at robot', 'Scanner', () => [T(420, 1650, 0.75, 0.5, { shape: 'swell', trem: [0.7, 26] }), T(1650, 420, 0.75, 0.5, { at: 0.75, shape: 'swell', trem: [0.7, 26] })]],
  ['Hacker at robot', 'Radar ping', () => [T(1420, 1380, 0.55, 0.9), T(1420, 1380, 0.45, 0.3, { at: 0.34 }), T(1420, 1380, 0.4, 0.12, { at: 0.68 })]],
  ['Hacker at robot', 'Glitch', (r) => many(r, 9, 0.6, (at) => (r() < 0.5 ? N(900 + r() * 5000, 500 + r() * 5000, 0.05, 0.8, { at, shape: 'flat' }) : T(120 + r() * 2200, 90 + r() * 2200, 0.05, 0.5, { at, wave: 'square', shape: 'flat' })))],
  ['Hacker at robot', 'Robot', (r) => [0, 0.16, 0.34, 0.47].map((at) => V(130 + r() * 90, 110 + r() * 90, 0.13, [E, O], 0.8, { at, rough: 0.2, trem: [0.8, 60] }))],
  ['Hacker at robot', 'Buhay ang makina', () => [T(55, 330, 1.2, 0.6, { wave: 'saw', shape: 'rise' }), N(300, 2600, 1.2, 0.25, rise), T(660, 660, 0.3, 0.5, { at: 1.18 })]],
  ['Hacker at robot', 'Namatay ang makina', () => [T(420, 38, 1.4, 0.7, { wave: 'saw', shape: 'flat' }), N(2200, 180, 1.4, 0.25, { shape: 'flat' })]],
  ['Galaw ng tao', 'Yakap', () => [N(900, 420, 0.4, 0.8, swell), T(105, 80, 0.16, 0.5, { at: 0.2 }), N(1500, 700, 0.3, 0.35, { at: 0.38, ...swell })]],
  ['Galaw ng tao', 'Damit', (r) => many(r, 4, 0.5, (at) => N(1700 + r() * 1500, 900 + r() * 800, 0.16, 0.7, { at, ...swell }))],
  ['Galaw ng tao', 'Dinampot', () => [N(1400, 2600, 0.12, 0.6, swell), N(2400, 1200, 0.03, 0.9, { at: 0.12 }), T(420, 700, 0.07, 0.4, { at: 0.12 })]],
  ['Galaw ng tao', 'Inilapag', () => [T(190, 95, 0.13, 1), N(1500, 500, 0.05, 0.7), N(700, 400, 0.08, 0.25, { at: 0.09 })]],
  ['Galaw ng tao', 'Nahulog ang gamit', (r) => [[0, 1], [0.32, 0.55], [0.52, 0.3], [0.64, 0.16]].flatMap(([at, k]) => [T(230 + r() * 60, 110, 0.12, k, { at }), N(2200, 900, 0.05, 0.7 * k, { at })])],
  ['Galaw ng tao', 'Mabilis na takbo', () => Array.from({ length: 7 }, (_, i) => [N(700, 260, 0.07, 0.8 - i * 0.05, { at: i * 0.17 }), T(110, 70, 0.07, 0.6, { at: i * 0.17 })]).flat()],
  ['Galaw ng tao', 'Yabag sa kahoy', (r) => [0, 0.62, 1.24].flatMap((at) => [T(150, 85, 0.13, 0.9, { at }), T(330 + r() * 120, 520 + r() * 160, 0.26, 0.16, { at: at + 0.09, wave: 'saw', shape: 'swell', vibrato: 0.06, speed: 17 })])],
  ['Galaw ng tao', 'Tulak at hila', () => [N(480, 260, 0.85, 0.9, { shape: 'swell', trem: [0.6, 9] }), T(90, 70, 0.85, 0.3, { shape: 'swell', wave: 'saw', trem: [0.7, 9] })]],
  ['Kalikasan', 'Buhos ng ulan', (r) => [N(2600, 2400, 2.2, 0.8, { shape: 'swell' }), ...many(r, 20, 2, (at) => T(1300 + r() * 1500, 700, 0.03, 0.18, { at }))]],
  ['Kalikasan', 'Malakas na hangin', () => [N(260, 720, 1.2, 1, swell), N(620, 300, 1.4, 0.9, { at: 0.8, ...swell })]],
  ['Kalikasan', 'Alon sa dagat', () => [N(420, 1500, 1.2, 0.8, { shape: 'rise' }), N(2600, 500, 1.5, 0.9, { at: 1.15 })]],
  ['Kalikasan', 'Apoy', (r) => [N(320, 280, 1.9, 0.7, { shape: 'swell' }), ...many(r, 16, 1.8, (at) => N(2600 + r() * 2600, 1800, 0.022, 0.5 + r() * 0.6, { at }))]],
  ['Kalikasan', 'Kidlat', () => [N(6000, 1100, 0.2, 1), N(1700, 200, 0.7, 0.8, { at: 0.05 }), T(62, 34, 1.7, 0.8, { at: 0.12 }), N(180, 90, 1.7, 1, { at: 0.12 })]],
  ['Kalikasan', 'Kaluskos ng dahon', (r) => many(r, 9, 1, (at) => N(3400 + r() * 2200, 2500, 0.09, 0.4 + r() * 0.5, { at, ...swell }))],
  ['Sasakyan', 'Umandar na kotse', () => [...[0, 0.13, 0.26, 0.39].map((at) => T(75, 62, 0.1, 0.6, { at, wave: 'saw' })), T(48, 105, 1.2, 0.8, { at: 0.55, wave: 'saw', shape: 'flat', trem: [0.4, 24] }), N(200, 320, 1.2, 0.4, { at: 0.55, shape: 'flat' })]],
  ['Sasakyan', 'Dumaang motor', () => [T(120, 205, 0.7, 0.8, { wave: 'saw', shape: 'rise', trem: [0.35, 38] }), T(170, 85, 0.95, 0.8, { at: 0.68, wave: 'saw', trem: [0.35, 30] }), N(700, 300, 1.5, 0.35, { at: 0.2, ...swell })]],
  ['Sasakyan', 'Eroplano', () => [N(340, 900, 1.5, 0.9, { shape: 'rise' }), N(900, 240, 1.7, 0.9, { at: 1.45 }), T(210, 120, 2.8, 0.25, { wave: 'saw', shape: 'swell' })]],
  ['Sasakyan', 'Bell ng bisikleta', () => [0, 0.09, 0.3, 0.39].map((at) => T(2350, 2340, 0.34, 0.6, { at })).concat([0, 0.3].map((at) => T(3760, 3750, 0.24, 0.3, { at })))],
  ['Loob ng bahay', 'Bumukas na pinto', () => [N(1900, 900, 0.03, 0.9), T(170, 110, 0.08, 0.6), T(250, 610, 0.95, 0.42, { at: 0.12, wave: 'saw', shape: 'swell', vibrato: 0.09, speed: 13, trem: [0.6, 19] })]],
  ['Loob ng bahay', 'Switch ng ilaw', () => [N(3300, 2100, 0.02, 1), T(900, 500, 0.02, 0.5), N(2500, 1500, 0.02, 0.5, { at: 0.07 })]],
  ['Loob ng bahay', 'Ibinuhos na kape', (r) => many(r, 24, 1.3, (at, i) => T(430 + i * 16 + r() * 160, 640 + i * 22, 0.06, 0.4, { at })).concat([N(1100, 1700, 1.35, 0.25, { shape: 'flat' })])],
  ['Loob ng bahay', 'Nguya', (r) => [0, 0.34, 0.68, 1.02].flatMap((at) => many(r, 5, 0.12, (t) => N(1500 + r() * 2400, 900, 0.026, 0.8, { at: at + t })))],
  ['Loob ng bahay', 'Susi', (r) => many(r, 8, 0.75, (at) => T(3200 + r() * 2600, 3100 + r() * 2400, 0.09, 0.5, { at }))],
  ['Loob ng bahay', 'Bintana', () => [N(700, 1300, 0.5, 0.6, { shape: 'rise', trem: [0.5, 22] }), T(210, 120, 0.12, 1, { at: 0.5 }), N(1600, 700, 0.05, 0.8, { at: 0.5 })]],
  ['Kilabot pa', 'Malayong sigaw', () => [V(520, 830, 0.3, [A, E], 0.35, { rough: 0.3 }), V(830, 430, 1.2, [E, A, O], 0.5, { at: 0.28, vibrato: 0.05, speed: 7, rough: 0.3 }), N(1200, 500, 1.5, 0.12, swell)]],
  ['Kilabot pa', 'Kadena', (r) => many(r, 13, 1.3, (at) => T(1500 + r() * 1900, 1350 + r() * 1700, 0.13, 0.45, { at })).concat(many(r, 6, 1.3, (at) => N(3000, 1800, 0.03, 0.5, { at })))],
  ['Kilabot pa', 'Music box', (r) => [0, 3, 7, 10, 7, 3].map((n, i) => T(1047 * 2 ** (n / 12), 1047 * 2 ** (n / 12) * (0.997 + r() * 0.004), 0.7, 0.55, { at: i * 0.27 }))],
  ['Kilabot pa', 'Multo', () => [V(300, 520, 1, [U, O], 0.7, { vibrato: 0.05, speed: 5, ...swell }), V(520, 250, 1.3, [O, U], 0.7, { at: 0.85, vibrato: 0.06, speed: 5, ...swell })]],
  ['Kilabot pa', 'Mabigat na hinga', () => [N(700, 1300, 0.8, 0.8, swell), N(1000, 420, 1, 1, { at: 0.95, ...swell })]],
  ['Kilabot pa', 'Kalmot', () => [0, 0.05, 0.1].map((at) => N(3600, 1700, 0.42, 0.7, { at, shape: 'flat', trem: [0.7, 47] })).concat([T(1300, 760, 0.45, 0.16, { wave: 'saw', shape: 'flat', vibrato: 0.12, speed: 31 })])],
];

export const SOUNDS = KINDS.flatMap(([group, name], k) => Array.from({ length: 10 }, (_, v) => ({ id: `${k}-${v}`, group, name: `${name} ${v + 1}` })));
export const SOUND_KINDS = KINDS.map(([, name]) => name);
export const soundName = (id) => SOUNDS.find((s) => s.id === id)?.name;

function random(seed) { // small seeded generator, so a sound is the same every time
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function level(shape, x, seconds, d) {
  if (shape === 'swell') return Math.sin(Math.PI * x) ** 2;
  if (shape === 'rise') return x ** 2 * Math.min(1, (d - seconds) / Math.min(0.14, d * 0.16)); // it falls away, never a hole in the sound
  const attack = Math.min(1, seconds / 0.003);
  if (shape === 'flat') return attack * Math.min(1, (d - seconds) / (d > 0.7 ? 0.3 : 0.04));
  return attack * Math.exp(-5 * x);
}

// Returns the samples of one sound (mono, at RATE).
export function synth(id) {
  const [k, v] = id.split('-').map(Number);
  const r = random(k * 100 + v + 1);
  const pitch = 2 ** ((v - 4.5) / 7);
  const stretch = 0.75 + (((v * 3) % 10) / 9) * 0.6;
  const echo = v % 3 === 2 ? 0.16 : 0;
  const layers = KINDS[k][2](r);
  const end = Math.max(...layers.map((l) => (l.at + l.d) * stretch)) + (echo ? 0.4 : 0.02);
  const out = new Float32Array(Math.ceil(end * RATE));
  for (const l of layers) {
    const d = l.d * stretch;
    const from = Math.round(l.at * stretch * RATE);
    let phase = 0;
    let low = 0;
    let band = 0;
    const mouth = l.form && [0, 1, 2].map(() => ({ a: 0, b: 0, g: 0, y1: 0, y2: 0 }));
    let jitter = 0;
    const small = 1 + (v - 4.5) * 0.022; // a higher voice has a smaller mouth
    for (let i = 0; i < d * RATE; i++) {
      const s = i / RATE;
      const x = s / d;
      let f = l.from * (l.to / l.from) ** x * pitch;
      if (l.vibrato) f *= 1 + l.vibrato * Math.sin(2 * Math.PI * l.speed * s) * (l.shape === 'hit' ? 1 - x : 1);
      let y;
      if (l.wave === 'noise') { // state variable band-pass filter
        const g = 2 * Math.sin((Math.PI * Math.min(f, RATE / 7)) / RATE);
        low += g * band;
        band += g * (r() * 2 - 1 - low - 0.7 * band);
        y = band;
      } else if (mouth) {
        if (i % 48 === 0) { // the resonances glide from vowel to vowel
          const p = x * (l.form.length - 1); const n = Math.min(l.form.length - 1, Math.floor(p)); const [m0, m1] = [l.form[n], l.form[Math.min(l.form.length - 1, n + 1)]];
          jitter = l.rough ? (r() - 0.5) * l.rough * 0.16 : 0;
          mouth.forEach((m, q) => { const hz = (m0[q] + (m1[q] - m0[q]) * (p - n)) * small; const wide = [80, 110, 170][q]; const e = Math.exp((-Math.PI * wide) / RATE); Object.assign(m, { a: 2 * e * Math.cos((2 * Math.PI * hz) / RATE), b: -e * e, g: (1 - e) * [1, 0.75, 0.45][q] }); });
        }
        phase = (phase + (f * (1 + jitter)) / RATE) % 1;
        const buzz = (phase < 0.55 ? Math.sin((Math.PI * phase) / 0.55) ** 2 : 0) - 0.27 + (r() - 0.5) * (0.05 + (l.rough || 0) * 0.35);
        y = 0;
        for (const m of mouth) { const next = buzz * m.g + m.a * m.y1 + m.b * m.y2; m.y2 = m.y1; m.y1 = next; y += next; }
        y *= 9;
      } else {
        phase = (phase + f / RATE) % 1;
        if (l.wave === 'sine') y = Math.sin(2 * Math.PI * phase);
        else if (l.wave === 'square') y = phase < 0.5 ? 0.6 : -0.6;
        else y = 1.4 * phase - 0.7;
      }
      if (l.trem) y *= 1 - l.trem[0] * (0.5 + 0.5 * Math.sin(2 * Math.PI * l.trem[1] * s));
      out[from + i] += y * l.gain * level(l.shape, x, s, d);
    }
  }
  if (echo) for (let i = Math.round(echo * RATE); i < out.length; i++) out[i] += out[i - Math.round(echo * RATE)] * 0.35;
  const peak = out.reduce((m, y) => Math.max(m, Math.abs(y)), 0) || 1;
  const tail = Math.min(out.length, 400);
  for (let i = 0; i < out.length; i++) out[i] *= (0.8 / peak) * Math.min(1, (out.length - i) / tail);
  return out;
}
