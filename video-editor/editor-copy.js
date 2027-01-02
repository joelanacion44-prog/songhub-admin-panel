// The tab Copy style of the Editor: watches another video on this device, shows how it was edited, and edits the open video the same way: cuts, camera, transitions, colours, captions, music, and titles at the same moments.
import { copyOnto, forgetStyle, keepStyle, keptStyles, MOVE_NAMES } from './copystyle.js';
import { readWords } from './kit-editor.js';
import { bareOf } from './kit-panel.js';
import { studyVideo } from './mimic.js';
import { skillPlan } from './skills.js';
import { totalOf } from './timeline.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', act); return b; };
export const COPY_PARTS = [['cuts', 'Bilis ng cut'], ['moves', 'Galaw ng kamera'], ['joins', 'Transition'], ['look', 'Kulay at ilaw'], ['words', 'Estilo ng captions'], ['graphics', 'Mga title at graphics'], ['effects', 'Epekto sa buong video'], ['music', 'Musika']];
const JOINS = { fade: 'dahan-dahang dilim', flash: 'puting flash', dissolve: 'paghahalo', slide: 'pagdulas' };
const TONES = { still: '#4b6a86', in: '#3cc9ff', out: '#3cc9ff', left: '#57e39a', right: '#57e39a', up: '#57e39a', down: '#57e39a', punch: '#f2b84b', shake: '#f2b84b' };

// The moments and places at which something came into the other picture, for a video of this length.
export function momentsFor(style, total) {
  const long = style.seconds || style.shots.reduce((n, s) => n + s.seconds, 0) || 1; const out = [];
  for (let turn = 0; turn * long < total && turn < 60; turn++) for (const p of style.pops || []) { const at = turn * long + p.at; if (at > total - 1.4) break; out.push({ ...p, at }); } return out;
}
// Titles and graphics from what is said, put where and when the other video has its own. captions: the lines of the open video.
export function graphicsFor(style, captions, total) {
  const wishes = momentsFor(style, total); if (!wishes.length) return []; const free = skillPlan(captions, total, { much: 2, look: 'pro' }); const out = [];
  for (const w of wishes) {
    const near = free.filter((t) => !out.some((o) => o.was === t)).sort((a, b) => Math.abs(a.start - w.at) - Math.abs(b.start - w.at))[0]; if (!near || Math.abs(near.start - w.at) > 4.5) continue; const long = near.end - near.start; const start = captions.length ? near.start : w.at; if (out.some((o) => start < o.t.end + 0.1 && start + long > o.t.start - 0.1)) continue; // what is said stays at its word
    const low = w.y > 64; out.push({ was: near, t: { ...near, start, end: Math.min(total, start + long), ...(w.w < 62 && { x: Math.round(Math.min(72, Math.max(28, w.x))) }), y: low ? 74 : w.y < 34 ? 24 : Math.round(w.y), from: 'copy' } });
  }
  return out.map(({ t }) => t).sort((a, b) => a.start - b.start);
}

export function createCopy({ ed, status, busy, home }) {
  let open = null; let control = null; let back = null; const parts = new Set(COPY_PARTS.map(([id]) => id)); let pace = 100; let power = 100;
  const pick = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*', hidden: true }); pick.id = 'copyFile'; const show = make('div', 'cs-watch'); show.hidden = true; const screen = Object.assign(make('canvas'), { width: 180, height: 320 }); const say = make('p', 'hint'); const bar = Object.assign(make('progress'), { max: 1, value: 0 }); show.append(screen, say, bar);
  const may = () => { if (control || busy()) { status('Tapusin muna ang ginagawa.'); return false; } return true; };

  async function learn(file) {
    if (!may()) return; control = new AbortController(); draw(); show.hidden = false; const began = Date.now();
    try {
      const { recipe, found, thumbs, wordsProblem } = await studyVideo(file, (part, video) => {
        bar.value = part; say.textContent = `Pinapanood nang frame by frame: ${Math.round(part * 100)}%${part > 0.08 ? `, mga ${Math.max(1, Math.round(((Date.now() - began) / 1000) * (1 - part) / part))} segundo pa` : ''}`; const w = Math.round(Math.min(260, (190 * video.videoWidth) / video.videoHeight)); if (screen.width !== w) Object.assign(screen, { width: w, height: 190 }); screen.getContext('2d').drawImage(video, 0, 0, screen.width, 190);
      }, control.signal, document.getElementById('password').value ? readWords : null);
      recipe.found = found; recipe.thumbs = thumbs.slice(0, 14); keepStyle(recipe); open = recipe; status(`Nakopya ang istilo ng "${file.name.slice(0, 40)}".${wordsProblem ? ` Hindi nabasa ang captions nito: ${wordsProblem}` : ''}`);
    } catch (error) { if (error.stopped || error.name === 'AbortError') status('Itinigil.'); else { console.warn(error); status(error.message, true); } }
    control = null; show.hidden = true; draw();
  }
  async function wear(r, button) {
    if (control) { control.abort(); return; } if (!may()) return; if (!ed.clips.length) { status('Magdagdag muna ng sarili mong video.', true); return; } if (!parts.size) { status('Pumili ng kahit isang gagayahin.', true); return; }
    control = new AbortController(); const { signal } = control; ed.signal = signal; button.textContent = 'Itigil'; ed.player.pause(); const look = ed.looksNow(); const before = ed.step; let did = []; let wrong = ''; const style = { ...r.style, custom: { ...r.style.custom, pace, moves: power } };
    try {
      await ed.together(async () => {
        if ((parts.has('words') || parts.has('graphics')) && !ed.captions.length && (style.words?.shown || style.pops?.length)) { status('Isinusulat ng AI ang sinasabi…'); try { await ed.makeCaptions(); } catch (error) { console.warn(error); wrong = ` Walang captions: ${error.message}`; } } signal.throwIfAborted();
        did = await copyOnto(ed, style, new Set([...parts].filter((p) => !['graphics', 'effects'].includes(p))), { render: (...what) => bareOf(ed, ...what), tell: (t) => status(`${t}…`), signal });
        if (parts.has('effects')) { ed.set({ effect: style.bars ? 'cinema' : 'none' }); if (style.bars) did.push('guhit ng sinehan'); }
        if (parts.has('graphics')) { const list = graphicsFor(style, ed.captions, totalOf(ed.clips)); ed.put({ texts: [...ed.texts.filter((t) => t.from !== 'copy'), ...list.map(({ by, ...t }) => t)] }); if (list.length) did.push(`${list.length} title at graphics`); }
      });
      back = { step: before, look }; status(`Nagaya: ${did.join(', ') || 'walang nabago'}.${wrong} I-play para makita.`); ed.player.seek(0);
    } catch (error) { if (signal.aborted) status('Itinigil. Pindutin ang Undo para ibalik ang dati.'); else { console.warn(error); status(error.message, true); } }
    ed.signal = null; control = null; draw();
  }

  // The other video as a strip: as long as each shot is, with its picture, its camera and its transition.
  function strip(r) {
    const box = make('div', 'cs-strip'); const { shots } = r.style; const all = shots.reduce((n, s) => n + s.seconds, 0) || 1; box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${shots.length} shot`);
    const row = make('div', 'cs-shots'); shots.forEach((s, i) => { const d = make('i'); d.style.setProperty('--long', s.seconds); d.style.setProperty('--tone', TONES[s.move] || TONES.still); if (r.thumbs?.[i]) d.style.setProperty('--pic', `url(${r.thumbs[i]})`); if (s.join !== 'none') d.className = 'joined'; d.title = `${s.seconds.toFixed(1)}s, ${MOVE_NAMES[s.move]}${JOINS[s.join] ? `, ${JOINS[s.join]}` : ''}`; row.append(d); }); box.append(row);
    if (r.style.pops?.length) { const marks = make('div', 'cs-marks'); for (const p of r.style.pops) { const m = make('b'); m.style.setProperty('--at', `${Math.min(100, (p.at / all) * 100)}%`); marks.append(m); } box.append(marks); }
    return box;
  }
  const level = (name, value, least, most, set, sayIt) => { const l = make('label', 'cs-level', name); const o = make('output', '', sayIt(value)); const i = Object.assign(make('input'), { type: 'range', min: least, max: most, step: 5, value }); i.addEventListener('input', () => { set(Number(i.value)); o.textContent = sayIt(Number(i.value)); }); l.append(o, i); return l; };
  function card(r) {
    const li = make('li', open?.name === r.name ? 'on' : ''); const head = key('', () => { if (control) return; open = open?.name === r.name ? null : r; draw(); }, 'cs-open'); const pic = make('span', 'cs-pic'); if (r.thumbs?.[0]) pic.style.setProperty('--pic', `url(${r.thumbs[0]})`); const w = make('span'); w.append(make('strong', '', r.name), make('small', '', r.about || '')); head.append(pic, w); head.setAttribute('aria-expanded', String(open?.name === r.name)); li.append(head); if (open?.name !== r.name) return li;
    const body = make('div', 'cs-body'); body.append(strip(r)); const facts = make('ul', 'cs-facts'); const pops = r.style.pops?.length || 0; facts.append(...[...(r.found || []), pops ? `${pops} title o graphics na lumilitaw` : ''].filter(Boolean).slice(0, 9).map((t) => make('li', '', t))); body.append(facts, make('h3', '', 'Ano ang gagayahin'));
    const checks = make('div', 'cs-parts'); for (const [id, name] of COPY_PARTS) { const none = (id === 'graphics' && !pops) || (id === 'words' && !r.style.words?.shown) || (id === 'effects' && !r.style.bars) || (id === 'music' && !r.style.mood); const l = make('label', 'check'); const c = Object.assign(make('input'), { type: 'checkbox', checked: parts.has(id) && !none, disabled: none }); c.addEventListener('change', () => { if (c.checked) parts.add(id); else parts.delete(id); }); l.append(c, ` ${name}`); if (none) l.append(make('small', '', ' wala rito')); checks.append(l); } body.append(checks);
    body.append(level('Bilis ng putol', pace, 50, 200, (v) => { pace = v; }, (v) => (v === 100 ? 'gaya ng kinopya' : `${v}%`)), level('Lakas ng galaw', power, 0, 160, (v) => { power = v; }, (v) => (v ? `${v}%` : 'wala')));
    const acts = make('div', 'actions'); const go = key('Gayahin sa video ko', () => wear(r, go), 'primary'); acts.append(go, key('Burahin ang istilo', () => { if (control || !confirm(`Burahin ang istilong "${r.name}"?`)) return; forgetStyle(r.name); open = null; draw(); })); body.append(acts); li.append(body); return li;
  }
  function draw() {
    const top = make('section', 'cs-top'); top.append(make('h2', '', 'Copy style')); const go = key(control ? 'Itigil' : 'Pumili ng video na gagayahin', () => { if (control) control.abort(); else if (may()) pick.click(); }, control ? '' : 'primary'); top.append(make('p', 'hint', 'Ang paraan ng pag-edit ang kokopyahin: bilis ng putol, kamera, transition, kulay, captions at mga title. Hindi kokopyahin ang laman ng video.'), go, pick, show);
    if (back && ed.canUndo && ed.step !== back.step) top.append(key('Ibalik ang dati kong edit', () => { if (!may()) return; const { look } = back; const was = back.step; for (let i = 0; i < 6 && ed.step !== was && ed.canUndo; i++) ed.undo(); ed.looksBack(look); back = null; status('Naibalik ang dating edit.'); draw(); }));
    const kept = keptStyles(); const list = make('ul', 'cs-list'); list.append(...kept.map(card)); home.replaceChildren(top, ...(kept.length ? [make('h2', 'cs-mine', 'Mga istilong nakopya mo'), list] : [make('p', 'hint', 'I-save muna sa phone ang video na gusto mong gayahin, tapos piliin dito. Hanggang unang 60 segundo ang pinapanood.')]));
  }
  pick.addEventListener('change', () => { const [file] = pick.files; pick.value = ''; if (file) learn(file); });
  return { open() { if (!control) draw(); }, busy: () => Boolean(control), learn, ask() { if (may()) pick.click(); } };
}
