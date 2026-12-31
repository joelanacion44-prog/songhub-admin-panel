// The sounds of the node Sound effects: every kind can be heard here, and those that are marked come first when the node chooses.
import { RATE, SOUNDS, SOUND_KINDS, synth } from './sfx.js';

const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }); const MOST = 12;
export const readPicks = (value) => [...new Set(String(value || '').split(',').map((s) => s.trim()).filter((s) => SOUND_KINDS.includes(s)))].slice(0, MOST);
const groupOf = new Map(SOUNDS.map((s) => [s.name.replace(/ \d+$/, ''), s.group])); export const GROUPS = [...new Set(groupOf.values())];
let ctx = null; let playing = null; const turn = new Map();
function hear(kind) { // another version at every press
  const k = SOUND_KINDS.indexOf(kind); if (k < 0) return 0; const v = turn.get(kind) ?? 4; turn.set(kind, (v + 3) % 10); ctx ??= new AudioContext(); ctx.resume().catch(() => {}); playing?.stop(); const samples = synth(`${k}-${v}`); const buffer = new AudioBuffer({ length: samples.length, sampleRate: RATE }); buffer.copyToChannel(samples, 0); const s = Object.assign(ctx.createBufferSource(), { buffer }); s.connect(ctx.destination); s.start(); playing = s; return v + 1;
}
let group = GROUPS.at(-6) || GROUPS[0]; let asked = '';
// value: the marked kinds; change(value) keeps them; busy: while a video is made nothing can be changed.
export function soundPicker({ value, change, busy }) {
  const box = make('section', 'sound-pick'); let picks = readPicks(value); const top = make('div', 'sound-top'); const title = make('strong', '', `${SOUNDS.length.toLocaleString('en')} sound effects`); const say = make('p'); say.setAttribute('role', 'status'); const find = Object.assign(make('input'), { type: 'search', value: asked, placeholder: 'Hal. hacker, pinto, ulan' }); find.setAttribute('aria-label', 'Maghanap ng tunog'); const tabs = make('div', 'sound-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Uri ng tunog'); const list = make('ul'); top.append(title, say);
  const count = () => { say.textContent = picks.length ? `Uunahin: ${picks.join(', ')}` : 'Pindutin ang pangalan para marinig. Lagyan ng ✓ ang gusto mong unahin.'; };
  function draw() {
    const q = asked.trim().toLowerCase(); for (const t of tabs.children) t.setAttribute('aria-pressed', String(!q && t.dataset.group === group)); const kinds = SOUND_KINDS.filter((k) => (q ? `${k} ${groupOf.get(k)}`.toLowerCase().includes(q) : groupOf.get(k) === group)); count();
    list.replaceChildren(...(kinds.length ? kinds.map((kind) => { const li = make('li', picks.includes(kind) ? 'on' : ''); const b = make('button', 'sound-hear', kind); b.type = 'button'; b.setAttribute('aria-label', `Pakinggan ang ${kind}`); b.addEventListener('click', () => { const v = hear(kind); b.dataset.v = `${v}/10`; }); const c = make('button', 'sound-mark', picks.includes(kind) ? '✓' : '+'); c.type = 'button'; c.disabled = busy; c.setAttribute('aria-pressed', String(picks.includes(kind))); c.setAttribute('aria-label', `Unahin ang ${kind}`); c.addEventListener('click', () => { if (picks.includes(kind)) picks = picks.filter((p) => p !== kind); else if (picks.length >= MOST) { say.textContent = `Hanggang ${MOST} lang ang puwedeng unahin.`; return; } else picks = [...picks, kind]; change(picks.join(',')); draw(); list.querySelector(`[aria-label="Unahin ang ${kind}"]`)?.focus({ preventScroll: true }); }); li.append(b, c); return li; }) : [make('li', 'none', 'Walang tunog na ganyan ang pangalan.')]));
  }
  tabs.append(...GROUPS.map((g) => { const b = make('button', '', g); b.type = 'button'; b.dataset.group = g; b.addEventListener('click', () => { group = g; asked = ''; find.value = ''; draw(); }); return b; })); find.addEventListener('input', () => { asked = find.value; draw(); }); draw(); box.append(top, find, tabs, list); return box;
}
