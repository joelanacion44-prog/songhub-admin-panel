// The tab Skills of the Editor: nine AI cursors, each with its own kind of skills, 80 together. One press puts a skill where the line is; "I-edit ng 9 cursor" lets all nine work
// through the video by what is said in it. Everything is made on this device; no AI request is used.
import { next as nextPicture } from './pace.js';
import { SOUNDS } from './sfx.js';
import { drawSkill } from './skill-draw.js';
import { CURSORS, hasWords, skillOf, skillPlan, SKILLS, skillText, soundKey } from './skills.js';
import { totalOf } from './timeline.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', act); return b; };
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
const arrow = (tone) => { const s = make('i', 'ai-arrow'); s.style.setProperty('--tone', tone); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 3l15 7.600-6.300 1.900-3.100 6.200z"/></svg>'; return s; };
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

// ed: window.studio. home: the panel. stage: the box around the preview. busy(): the page is making something.
export function createSkills({ ed, status, busy, home, stage }) {
  let group = CURSORS[0][0]; let back = null; let running = null; let drawn = false;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  /* ---------- the nine cursors over the preview ---------- */
  const floor = make('div', 'ai-cursors'); floor.setAttribute('aria-hidden', 'true'); const pointers = new Map();
  for (const [id, name, tone] of CURSORS) { const p = arrow(tone); p.classList.add('ai-pointer'); p.append(make('b', '', name)); floor.append(p); pointers.set(id, p); } stage.append(floor);
  const put = (p, x, y) => { const v = ed.canvas.getBoundingClientRect(); const s = stage.getBoundingClientRect(); const px = v.left - s.left + (v.width * x) / 100; p.classList.toggle('left', px > s.width - 130); p.style.setProperty('transform', `translate(${px}px,${v.top - s.top + (v.height * y) / 100}px)`); };
  const rest = (i, p) => put(p, 8 + (i % 3) * 42, 14 + Math.floor(i / 3) * 36);
  async function point(id, x, y, say) { const p = pointers.get(id); p.querySelector('b').textContent = say; p.classList.add('on'); put(p, x, y); await pause(calm.matches ? 60 : 420); p.classList.remove('press'); void p.offsetWidth; p.classList.add('press'); await pause(calm.matches ? 20 : 130); }
  const gone = (id, name) => { const p = pointers.get(id); p.classList.remove('on', 'press'); p.querySelector('b').textContent = name; };

  /* ---------- putting a skill ---------- */
  const words = Object.assign(make('textarea'), { rows: 2, maxLength: 400, placeholder: 'Walang laman: ang karaniwang salita ng skill' }); const long = make('select'); long.append(new Option('Maikli', '0.65'), new Option('Karaniwan', '1', true, true), new Option('Matagal', '1.7')); const heard = Object.assign(make('input'), { type: 'checkbox', checked: true });
  const much = make('select'); much.append(new Option('Kaunti', '0'), new Option('Katamtaman', '1', true, true), new Option('Marami', '2'));
  const keep = () => { const { texts, sounds } = ed; back = () => ed.put({ texts, sounds }); undo.hidden = false; };
  // Only short sounds, and none in the last scene.
  const sounded = (list) => { const total = totalOf(ed.clips); const out = []; for (const t of list) { const kind = skillOf(t.fx)[6]; if (!heard.checked || !kind || t.start > total - 3 && total > 6) continue; const s = soundKey(SOUNDS, kind, out.length + ed.sounds.length); if (s) out.push({ id: ed.newId(), key: s.id, name: s.name, start: t.start, end: t.start + 0.05, volume: 0.5 }); } return out; };
  const add = (list) => { const sounds = sounded(list); ed.put({ texts: [...ed.texts, ...list.map(({ by, ...t }) => t)], ...(sounds.length && { sounds: [...ed.sounds, ...sounds] }) }); };
  const may = () => { if (running || busy()) { status('Tapusin muna ang ginagawa.'); return false; } if (!ed.clips.length) { status('Magdagdag muna ng video.', true); return false; } return true; };
  async function one(id) { if (!may()) return; running = new AbortController(); ed.player.pause(); const total = totalOf(ed.clips); const t = skillText(id, ed.player.time, total, { words: words.value, long: Number(long.value) }); const [, by, name] = skillOf(id);
    try { await point(by, t.x, t.y, name); keep(); add([t]); ed.player.seek(Math.min(total - 0.05, t.start + (t.end - t.start) * 0.5)); status(`${name}: nailagay sa ${clock(t.start)}. Hilahin sa preview, o baguhin ang salita sa tab na Text.`); await pause(350); } finally { gone(by, CURSORS.find(([c]) => c === by)[1]); running = null; } }
  async function all() {
    if (running) { running.abort(); return; } if (!may()) return; const total = totalOf(ed.clips); const plan = skillPlan(ed.captions, total, { much: Number(much.value) }); if (!plan.length) { status('Masyadong maikli ang video para sa mga skill.', true); return; }
    running = new AbortController(); const { signal } = running; ed.player.pause(); keep(); go.textContent = 'Itigil'; go.classList.add('stop'); let did = 0; [...pointers.values()].forEach((p, i) => { p.classList.add('on'); rest(i, p); }); report.replaceChildren();
    try { await ed.together(async () => { for (const [i, t] of plan.entries()) { if (signal.aborted) break; const [, by, name] = skillOf(t.fx); status(`${i + 1} sa ${plan.length}: ${name}`); ed.player.seek(Math.min(total - 0.05, t.start + (t.end - t.start) * 0.5)); await point(by, t.x, t.y, name); add([t]); did += 1; const li = make('li'); const b = key('', () => ed.watch(Math.max(0, t.start - 0.2), t.end - t.start + 0.4)); b.append(arrow(CURSORS.find(([c]) => c === by)[2]), make('span', '', name), make('small', '', clock(t.start))); li.append(b); report.append(li); await pause(calm.matches ? 10 : 110); } }); } catch (error) { console.warn(error); status(error.message, true); }
    CURSORS.forEach(([id, name]) => gone(id, name)); go.textContent = 'I-edit ng 9 cursor'; go.classList.remove('stop'); running = null; ed.player.seek(0); status(`${did} skill ang nailagay.${ed.captions.length ? '' : ' Gumawa ng captions para sumunod ang mga skill sa sinasabi.'} I-play para makita.`);
  }

  /* ---------- the panel ---------- */
  const tiles = make('div', 'skill-tiles'); const chips = make('div', 'skill-crew'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Mga AI cursor'); const go = key('I-edit ng 9 cursor', all, 'primary'); const report = make('ol', 'skill-did'); const about = make('p', 'hint');
  const undo = key('Ibalik ang dati', () => { if (running || !back) return; back(); back = null; undo.hidden = true; report.replaceChildren(); status('Naibalik ang dati.'); }); undo.hidden = true;
  const label = (text, el) => { const l = make('label', '', `${text} `); l.append(el); return l; }; const check = make('label', 'check'); check.append(heard, ' May kasamang tunog');
  function choose(id) { group = id; for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.by === id)); const mine = SKILLS.filter((s) => s[1] === id); about.textContent = `${CURSORS.find(([c]) => c === id)[3]}. Pindutin ang skill para ilagay kung nasaan ang linya.`;
    tiles.replaceChildren(...mine.map(([fx, , name]) => { const b = key('', () => one(fx)); b.dataset.fx = fx; b.append(Object.assign(make('canvas'), { width: 108, height: 148 }), make('span', '', name)); return b; })); snap(); for (const b of tiles.children) paint(b, 0.45); }
  const still = Object.assign(document.createElement('canvas'), { width: 108, height: 148 });
  function snap() { const x = still.getContext('2d'); const v = ed.canvas; x.fillStyle = '#27425f'; x.fillRect(0, 0, 108, 148); if (!v.width) return; const k = Math.max(108 / v.width, 148 / v.height); x.drawImage(v, (108 - v.width * k) / 2, (148 - v.height * k) / 2, v.width * k, v.height * k); }
  function paint(b, part) { const x = b.firstChild.getContext('2d'); x.drawImage(still, 0, 0); const t = skillText(b.dataset.fx, 0, 99); drawSkill(x, { ...t, text: hasWords(b.dataset.fx) ? words.value.trim() || t.text : t.text }, t.end * part); }
  let turn = 0; let before = 0; function loop(now) { nextPicture(loop, 75, tiles); if (home.hidden || calm.matches || running || ed.player.playing || busy() || now - before < 60 || !tiles.childElementCount) return; before = now; for (let i = 0; i < 2; i++) { const b = tiles.children[turn++ % tiles.childElementCount]; const s = skillOf(b.dataset.fx)[4] + 0.5; paint(b, Math.min(0.985, (now / 1000 % s) / (s - 0.5))); } }
  function build() {
    drawn = true; chips.append(...CURSORS.map(([id, name, tone]) => { const b = key('', () => choose(id)); b.dataset.by = id; b.append(arrow(tone), make('strong', '', name)); return b; }));
    const auto = make('section'); const row = make('div', 'row'); row.append(label('Gaano karami', much)); const acts = make('div', 'actions'); acts.append(go, undo); auto.append(make('h2', '', '9 AI cursor, 80 skill'), make('p', 'hint', 'Lalakad ang siyam sa video mo at ilalagay ang bagay na skill sa bawat sinasabi.'), row, check, acts, report);
    const pick = make('section'); const row2 = make('div', 'row'); row2.append(label('Salita', words), label('Haba', long)); pick.append(make('h2', '', 'Pumili ng skill'), chips, about, tiles, row2); home.append(auto, pick); words.addEventListener('change', () => { for (const b of tiles.children) paint(b, 0.45); }); choose(group); requestAnimationFrame(loop);
  }
  return { open() { if (!drawn) build(); else { snap(); for (const b of tiles.children) paint(b, 0.45); } }, busy: () => Boolean(running) };
}
