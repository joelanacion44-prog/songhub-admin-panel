// The tab "Sound FX" of the Live editor: sounds that find their own place from what is said, jokes in one tap (a sound and a move of the picture), and a board
// with every sound. Everything is made on this device; no AI request is used.
import { GAGS, HOW_MANY, loudOf, putSounds, SOUND_MOODS } from './funny.js';
import { use, TOOLS } from './kit.js';
import { soundOf } from './plan.js';
import { SOUNDS } from './sfx.js';
import { locate, splitAt, startOf, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, className = '') => Object.assign(make('button', className, text), { type: 'button' });
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const KINDS = new Map(); // name -> { group, ids }
for (const s of SOUNDS) { const kind = s.name.replace(/ \d+$/, ''); if (!KINDS.has(kind)) KINDS.set(kind, { group: s.group, ids: [] }); KINDS.get(kind).ids.push(s.id); }
const FIRST = ['Nakakatawa', 'Meme', 'Tao', 'Hayop'];
const GROUPS = [...new Set(['Lahat', ...FIRST, ...[...KINDS.values()].map((k) => k.group)])];

// Cuts the part [from, to) of the clip under the line loose, so that a move is only there. Returns its number.
export function loosen(ed, from, to) {
  let clips = ed.clips; const total = totalOf(clips);
  for (const at of [Math.min(to, total), from]) {
    if (at < 0.12 || at > total - 0.12) continue;
    const { index } = locate(clips, at); const start = startOf(clips, index);
    if (at - start < 0.12 || startOf(clips, index + 1) - at < 0.12) continue; // a cut is there already
    clips = splitAt(clips, at, ed.newId());
  }
  ed.setClips(clips);
  return locate(clips, Math.min(from + 0.02, total - 0.01)).index;
}
// The joke, at the second `at`. Returns what was done, in words.
export async function doGag(ed, gag, at, more = {}) {
  const total = totalOf(ed.clips); const from = Math.min(Math.max(0, at), Math.max(0, total - 0.4));
  if (gag.tool === 'freeze') { ed.player.seek(from); const { index } = locate(ed.clips, from); await use(TOOLS.find((t) => t.id === 'freeze'), { ed, ...more, put: true, index, clip: ed.clips[index], start: startOf(ed.clips, index), time: from, all: false }); } else if (gag.tool) {
    const index = loosen(ed, from, from + gag.part); const tool = TOOLS.find((t) => t.id === gag.tool); const clip = ed.clips[index];
    if (!tool.on?.(clip)) await use(tool, { ed, ...more, put: true, index, clip, start: startOf(ed.clips, index), time: from + 0.02, all: false });
  }
  const put = [soundOf(gag.sound, ed.sounds.length, from, loudOf(gag.sound) + 0.15, ed.newId)];
  if (gag.then) put.push(soundOf(gag.then, ed.sounds.length, Math.min(total - 0.1, from + (gag.sound === 'Yehey' ? 0.5 : 1.1)), loudOf(gag.then), ed.newId));
  ed.put({ sounds: [...ed.sounds, ...put].sort((a, b) => a.start - b.start) });
  return `${gag.name} sa ${clock(from)}.`;
}

// editor(); tools(): what the tools of the kit need; work(text, job): one job at a time; tell(text); snapshot(): the way back; signal(): the job that runs; changed(); seek(time).
export function createBoard({ editor, tools, work, tell, snapshot, signal, changed, seek }) {
  let back = null; let version = 0; let group = GROUPS[1]; let drawn = false;
  const undo = key('Ibalik ang dati'); undo.id = 'boardBack'; undo.hidden = true;
  undo.addEventListener('click', () => { if (signal() || !back) return; back(); back = null; undo.hidden = true; found.replaceChildren(); tell('Naibalik ang dati.'); changed(); });
  const keep = (way) => { back = way; undo.hidden = false; changed(); };

  /* ---------- sounds that find their own place ---------- */
  const auto = make('form', 'smart-card'); auto.id = 'boardAuto';
  const pick = (name, label, options, usual) => { const l = make('label', '', `${label} `); const s = make('select'); s.name = name; s.append(...options.map(([v, n]) => new Option(n, v))); s.value = usual; l.append(s); return l; };
  const picks = make('div', 'scene-picks'); picks.append(pick('mood', 'Dating', SOUND_MOODS, 'nakakatawa'), pick('much', 'Gaano karami', HOW_MANY, '1'));
  const found = make('ol', 'board-found');
  auto.append(make('h3', '', 'Kusang lagyan ng tunog'), make('p', '', 'Binabasa ang captions, hiwa at tahimik na sandali, tapos inilalagay ang bagay na tunog: tawa sa biro, kahol kapag nabanggit ang aso, kuliglig kapag walang nagsalita.'), picks, Object.assign(make('button', 'primary', 'Ilagay ang mga tunog'), { type: 'submit' }), found);
  auto.addEventListener('submit', (e) => {
    e.preventDefault(); if (signal()) return;
    const ed = editor(); const way = snapshot(); const made = putSounds(ed, Object.fromEntries(new FormData(auto)));
    if (!made.length) { found.replaceChildren(); tell(ed.captions.length || ed.clips.length > 1 ? 'Walang bagong lugar para sa tunog. Baka may tunog na roon.' : 'Gumawa muna ng captions sa tab na Text, o hatiin ang video, para may mapaglagyan ng tunog.'); return; }
    keep(way); tell(`Naglagay ng ${made.length} sound effect. I-play para marinig.`);
    found.replaceChildren(...made.map((m) => {
      const li = make('li'); const go = key(''); go.append(make('b', '', clock(m.start)), ` ${m.kind}`, make('small', '', m.why)); go.addEventListener('click', () => { seek(Math.max(0, m.start - 0.4)); editor().hear(m.key).catch(() => {}); });
      const drop = key('×', 'drop'); drop.setAttribute('aria-label', `Alisin ang ${m.kind}`); drop.addEventListener('click', () => { if (signal()) return; const now = editor(); now.put({ sounds: now.sounds.filter((s) => s.id !== m.id) }); li.remove(); changed(); });
      li.append(go, drop); return li;
    }));
  });

  /* ---------- jokes ---------- */
  const gags = make('section', 'smart-card'); gags.id = 'boardGags';
  const jokes = make('div', 'board-gags');
  jokes.append(...GAGS.map((g) => { const b = key(''); b.dataset.gag = g.id; b.append(make('strong', '', g.name), make('small', '', g.about)); b.addEventListener('click', () => {
    if (signal()) return; const ed = editor(); const at = ed.player.time;
    work(g.name, async () => { ed.player.pause(); const way = snapshot(); const said = await doGag(ed, g, at, tools()); keep(way); seek(Math.max(0, at - 0.6)); tell(`${said} I-play para makita.`); });
  }); return b; }));
  gags.append(make('h3', '', 'Isang pindot na biro'), make('p', '', 'Tunog at galaw ng larawan nang sabay. Lalabas kung nasaan ang linya.'), jokes);

  /* ---------- the board ---------- */
  const board = make('section', 'smart-card'); board.id = 'boardAll';
  const search = Object.assign(make('input'), { type: 'search', placeholder: 'Hal. tawa, aso, busina', autocomplete: 'off' }); search.setAttribute('aria-label', 'Maghanap ng tunog');
  const tabs = make('div', 'board-groups'); const pads = make('div', 'board-pads'); const none = make('p', 'line', 'Walang ganitong tunog.');
  const steps = make('div', 'board-version'); const now = make('output'); const less = key('−'); const more = key('+'); less.setAttribute('aria-label', 'Naunang bersyon'); more.setAttribute('aria-label', 'Susunod na bersyon'); steps.append(make('span', '', 'Bersyon'), less, now, more);
  const turn = (by) => { version = (version + by + 10) % 10; now.textContent = `${version + 1} ng 10`; }; less.addEventListener('click', () => turn(-1)); more.addEventListener('click', () => turn(1)); turn(0);
  function draw() {
    const wish = search.value.trim().toLowerCase();
    for (const b of tabs.children) b.setAttribute('aria-pressed', !wish && (window.asWritten?.(b) ?? b.textContent) === group);
    const list = [...KINDS].filter(([name, k]) => (wish ? `${name} ${k.group}`.toLowerCase().includes(wish) : group === 'Lahat' || k.group === group));
    none.hidden = list.length > 0;
    pads.replaceChildren(...list.map(([name, k]) => {
      const pad = make('div', 'pad'); pad.dataset.group = k.group; const play = key(name, 'hear'); play.setAttribute('aria-label', `Pakinggan: ${name}`);
      play.addEventListener('click', () => { pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); editor().hear(k.ids[version]).catch(() => {}); });
      const add = key('+', 'put'); add.setAttribute('aria-label', `Ilagay: ${name}`); add.title = 'Ilagay kung nasaan ang linya';
      add.addEventListener('click', () => { if (signal()) return; const ed = editor(); const way = snapshot(); const start = Math.min(ed.player.time, Math.max(0, totalOf(ed.clips) - 0.1)); ed.put({ sounds: [...ed.sounds, { id: ed.newId(), key: k.ids[version], name: `${name} ${version + 1}`, start, end: start + 0.05, volume: loudOf(name) }].sort((a, b) => a.start - b.start) }); ed.hear(k.ids[version]).catch(() => {}); keep(way); tell(`Inilagay ang ${name} sa ${clock(start)}.`); });
      pad.append(play, add); return pad;
    }));
  }
  tabs.append(...GROUPS.map((g) => { const b = key(g); b.addEventListener('click', () => { group = g; search.value = ''; draw(); }); return b; }));
  search.addEventListener('input', draw);
  const top = make('div', 'board-top'); top.append(search, steps);
  board.append(make('h3', '', `${SOUNDS.length.toLocaleString('en')} sound effects`), make('p', '', 'Pindutin ang pangalan para marinig, at ang + para ilagay kung nasaan ang linya. Iba-iba ang dating ng bawat bersyon.'), top, tabs, pads, none);
  $('board').replaceChildren(undo, auto, gags, board);
  $('toBoard').addEventListener('click', () => { if (!drawn) { drawn = true; draw(); } });
}
