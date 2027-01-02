// The page Instructions: the lists of teach.js, each changed in its place and kept at once.
import { meanOf, placeOf, PLACES } from './jarvis-mind.js';
import { CURSORS, SKILLS, skillOf } from './skills.js';
import { EDIT_CHOICES } from './teach-edit.js';
import { draft, fromAi, partsOf, together } from './teach-make.js';
import { EMPTY, LANGS, MOST, readTeach, saveTeach, taughtAct } from './teach.js';

const $ = (id) => document.getElementById(id); const make = (tag, text = '', kind = '') => Object.assign(document.createElement(tag), { textContent: text, className: kind });
const IDEAS = ['Maikli at diretso ang sagot', 'Maging magalang, gumamit ng po at opo', 'Lagyan ng hook ang unang 3 segundo ng bawat script', 'Simpleng salita na maiintindihan ng bata', 'Huwag gumamit ng malalim na Tagalog', 'Laging may aral sa dulo ng kuwento', 'Magtanong muna bago gumawa ng mahabang script'];
let now = readTeach(); const tell = (text, bad = false) => { $('note').textContent = text; $('note').classList.toggle('bad', bad); };
function keep(change, words = 'Na-save. Susundin na ito ng mga bot.') { now = { ...now, ...change }; try { saveTeach(now); tell(words); } catch { tell('Hindi ma-save sa browser na ito.', true); } now = readTeach(); draw(); }
const button = (text, act, label) => { const b = Object.assign(make('button', text), { type: 'button' }); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', act); return b; };
function rows(id, list, say) { $(id).replaceChildren(...list.map((r, i) => { const li = make('li'); const words = make('span'); words.append(...say(r)); li.append(words, button('×', () => keep({ [id]: list.filter((_, k) => k !== i) }, 'Naalis.'), `Alisin: ${r[0]}`)); return li; })); }
const pair = (a, b) => [make('b', a), document.createTextNode(` → ${b}`)];
function draw() {
  $('langs').replaceChildren(...LANGS.map(([id, name]) => { const b = button(name, () => keep({ lang: id })); b.setAttribute('aria-pressed', String(now.lang === id)); return b; })); if (document.activeElement !== $('call')) $('call').value = now.call;
  rows('rules', now.rules, ([t]) => [document.createTextNode(t)]); [...$('rules').children].forEach((li, i) => { const [, on] = now.rules[i]; const c = Object.assign(make('input'), { type: 'checkbox', checked: Boolean(on) }); c.setAttribute('aria-label', `Sundin: ${now.rules[i][0]}`); c.addEventListener('change', () => keep({ rules: now.rules.map((r, k) => (k === i ? [r[0], c.checked ? 1 : 0] : r)) })); li.classList.toggle('off', !on); li.prepend(c); });
  rows('words', now.words, ([a, b]) => pair(a, b)); rows('acts', now.acts, ([a, b]) => pair(a, b)); rows('skills', now.skills, ([a, b]) => pair(a, window.siteText?.(skillOf(b)?.[2] || b) || skillOf(b)?.[2] || b));
  drawTeam(); drawEdits();
  $('ideas').replaceChildren(...IDEAS.filter((t) => !now.rules.some(([r]) => r === t)).map((t) => button(t, () => add('rules', [t, 1]))));
}
/* ---------- the nine, and the whole video ---------- */

const MUCH = [[0, 'Kaunti'], [1, 'Sakto'], [2, 'Marami']]; const shownIn = new Set(); // the cursors whose skills are open
function drawTeam() {
  $('team').replaceChildren(...CURSORS.map(([id, name, tone, about]) => {
    const c = now.team[id] || { on: 1, much: 1, tint: '', fav: [], ban: [] }; const set = (change) => { const next = { ...c, ...change }; const usual = next.on && next.much === 1 && !next.tint && !next.fav.length && !next.ban.length; const { [id]: _, ...rest } = now.team; keep({ team: usual ? rest : { ...rest, [id]: next } }); };
    const li = make('li', '', c.on ? '' : 'off'); li.style.setProperty('--own', tone); const on = Object.assign(make('input'), { type: 'checkbox', checked: Boolean(c.on) }); on.setAttribute('aria-label', `Kasama si ${name} sa pag-edit`); on.addEventListener('change', () => set({ on: on.checked ? 1 : 0 })); const head = make('label', '', 'te-cursor'); const w = make('span'); w.append(make('strong', name), make('small', about)); head.append(on, w); li.append(head); if (!c.on) return li;
    const much = make('div', '', 'te-row'); much.setAttribute('role', 'group'); much.setAttribute('aria-label', `Gaano karami ang ilalagay ni ${name}`); for (const [v, text] of MUCH) { const b = button(text, () => set({ much: v })); b.setAttribute('aria-pressed', String(c.much === v)); much.append(b); } li.append(much);
    const more = make('details'); more.open = shownIn.has(id); more.addEventListener('toggle', () => { if (more.open) shownIn.add(id); else shownIn.delete(id); }); more.append(make('summary', c.fav.length + c.ban.length || c.tint ? 'Kulay at mga skill, may pinili ka' : 'Kulay at mga skill'));
    if (id !== 'kulay') { const own = make('label', '', 'check'); const use = Object.assign(make('input'), { type: 'checkbox', checked: Boolean(c.tint) }); own.append(use, document.createTextNode(' Sariling kulay')); const pick = Object.assign(make('input'), { type: 'color', value: c.tint || tone }); pick.setAttribute('aria-label', `Kulay ni ${name}`); use.addEventListener('change', () => set({ tint: use.checked ? pick.value : '' })); pick.addEventListener('change', () => set({ tint: pick.value })); const line = make('div', '', 'te-tint'); line.append(own, pick); more.append(line); }
    const mine = SKILLS.filter((s) => s[1] === id); const chips = (key, title, other) => { const box = make('div'); box.append(make('p', title, 'te-try')); const row = make('div', '', 'te-row te-chips'); row.append(...c[key].map((s) => button(`${window.siteText?.(skillOf(s)[2]) || skillOf(s)[2]} ×`, () => set({ [key]: c[key].filter((x) => x !== s) }), `Alisin: ${skillOf(s)[2]}`))); const pick = make('select'); pick.setAttribute('aria-label', title); pick.append(new Option('Pumili ng skill…', ''), ...mine.filter((s) => !c[key].includes(s[0])).map((s) => new Option(s[2], s[0]))); pick.addEventListener('change', () => { if (pick.value) set({ [key]: [...c[key], pick.value], [other]: c[other].filter((x) => x !== pick.value) }); }); box.append(row, pick); return box; };
    more.append(chips('fav', 'Unahin ang mga ito', 'ban'), chips('ban', 'Huwag gamitin ang mga ito', 'fav')); li.append(more); return li;
  }));
}
function drawEdits() { $('edits').replaceChildren(...EDIT_CHOICES.map(([key, name, list]) => { const l = make('label', `${name} `); const s = make('select'); s.append(...list.map(([v, text]) => new Option(text, v, false, (now.edit[key] || '') === v))); s.addEventListener('change', () => { const { [key]: _, ...rest } = now.edit; keep({ edit: s.value ? { ...rest, [key]: s.value } : rest }); }); l.append(s); return l; })); }

/* ---------- made from a wish ---------- */

const WISHES = ['Nakakatakot na kuwento, Taglish, kaunting title, pulang salita, walang sticker', 'Benta ng produkto, mabilis, maraming salita, masayang musika', 'Tips sa pera, propesyonal, maikli ang sagot, asul na title', 'Balita, magalang na Tagalog, kaunting galaw ng kamera', 'Travel vlog, masaya, mainit ang kulay, walang patlang']; let made = null; let busy = false;
$('wishes').append(...WISHES.map((t) => button(t, () => { $('wish').value = window.siteText?.(t) || t; $('wish').focus(); })));
const nameIn = (key, v) => { const [, name, list] = EDIT_CHOICES.find(([k]) => k === key); return [name, list.find(([id]) => id === v)[1]]; }; const say = (t) => window.siteText?.(t) || t;
function wordsOf({ kind, a, b }) { // [what it is, its words]
  if (kind === 'lang') return ['Wika ng sagot', say(LANGS.find(([id]) => id === a)[1])]; if (kind === 'call') return ['Tatawagin kang', a]; if (kind === 'rules') return ['Utos', a]; if (kind === 'words') return ['Salita', `${a} → ${b}`]; if (kind === 'acts') return ['Kapag sinabi ko', `${a} → ${b}`]; if (kind === 'skills') return ['Skill sa video', `${a} → ${say(skillOf(b)[2])}`]; if (kind === 'edit') { const [n, v] = nameIn(a, b); return ['Buong video', `${say(n)}: ${say(v)}`]; }
  const name = CURSORS.find(([id]) => id === a)[1]; return [`Cursor ${name}`, !b.on ? say('Magpahinga muna') : [say(MUCH.find(([v]) => v === b.much)[1]), b.tint, b.fav.length ? `${say('unahin')}: ${b.fav.map((s) => say(skillOf(s)[2])).join(', ')}` : '', b.ban.length ? `${say('huwag')}: ${b.ban.map((s) => say(skillOf(s)[2])).join(', ')}` : ''].filter(Boolean).join(', ')];
}
async function askAi(wish) {
  const r = await fetch('/api/script', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem('editor-password') || '') }, body: JSON.stringify({ teachWish: wish }), signal: AbortSignal.timeout(45000) }); if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error || `Server ${r.status}`), { status: r.status }); return r.json();
}
async function makeIt(wish) {
  if (busy || !wish.trim()) { $('wish').focus(); return; } busy = true; const go = $('makeGo'); go.disabled = true; go.textContent = 'Ginagawa…'; $('made').hidden = true; let about = ''; let set = null;
  try { const got = await askAi(wish.trim()); set = together(fromAi(got), draft(wish)); about = String(got.say || ''); if (!partsOf(set, EMPTY).length) set = null; } catch (error) { console.warn(error); about = error.status === 401 ? 'Ginawa ito ng device mo mula sa mga salita mo. Mag-sign in para AI ang gumawa nang mas detalyado.' : error.status ? `Ginawa ito ng device mo mula sa mga salita mo, dahil hindi makasagot ang AI ngayon: ${error.message}` : 'Ginawa ito ng device mo mula sa mga salita mo, dahil hindi maabot ang AI.'; }
  set ||= draft(wish); const parts = partsOf(set, now); made = { parts, all: partsOf(set, EMPTY) }; busy = false; go.disabled = false; go.textContent = 'Gumawa ulit'; $('made').hidden = false; $('madeSay').textContent = parts.length ? about : 'Naituro mo na ang lahat ng ito.'; $('madeAdd').hidden = $('madeOnly').hidden = !parts.length;
  $('madeList').replaceChildren(...parts.map((p) => { const li = make('li'); const c = Object.assign(make('input'), { type: 'checkbox', checked: true }); const [what, text] = wordsOf(p); c.setAttribute('aria-label', `${what}: ${text}`); c.addEventListener('change', () => { p.off = !c.checked; li.classList.toggle('off', p.off); }); const w = make('span'); w.append(make('b', what), document.createTextNode(` ${text}`)); li.append(c, w); li.addEventListener('click', (e) => { if (e.target !== c) c.click(); }); return li; })); $('made').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function use(from) { const chosen = made.parts.filter((p) => !p.off); if (!chosen.length) { tell('Pumili ng kahit isa.', true); return; } let next = from; let left = 0; for (const p of chosen) { const after = p.add(next); if (MOST[p.kind] && after[p.kind].length > MOST[p.kind]) { left++; continue; } next = after; } made = null; $('made').hidden = true; $('wish').value = ''; $('makeGo').textContent = 'Gumawa'; keep(next, left ? `Naidagdag, pero ${left} ang hindi na kasya. Mag-alis muna ng luma.` : 'Naidagdag na. Susundin na ito ng mga bot at ng 9 cursor.'); $('note').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
$('makeForm').addEventListener('submit', (e) => { e.preventDefault(); makeIt($('wish').value); }); $('madeAdd').addEventListener('click', () => use(now)); $('madeNo').addEventListener('click', () => { made = null; $('made').hidden = true; });
$('madeOnly').addEventListener('click', () => { if (!confirm('Papalitan nito ang lahat ng itinuro mo dati. Ituloy?')) return; const off = new Set(made.parts.filter((p) => p.off).map((p) => JSON.stringify([p.kind, p.a]))); made.parts = made.all.filter((p) => !off.has(JSON.stringify([p.kind, p.a]))); use({ ...EMPTY }); });

function add(list, row) { if (now[list].length >= MOST[list]) { tell(`Hanggang ${MOST[list]} lang dito. Mag-alis muna ng isa.`, true); return false; } keep({ [list]: [...now[list].filter((r) => r[0].toLowerCase() !== row[0].toLowerCase()), row] }); return true; }
const form = (id, list, a, b) => $(id).addEventListener('submit', (e) => { e.preventDefault(); const [x, y] = [$(a).value.trim(), b ? $(b).value.trim() : 1]; if (!x) return $(a).focus(); if (!y) return $(b).focus(); if (add(list, [x, y])) { $(a).value = ''; if (b && $(b).tagName !== 'SELECT') $(b).value = ''; $(a).focus(); } return undefined; });
form('ruleForm', 'rules', 'rule'); form('wordForm', 'words', 'word', 'mean'); form('actForm', 'acts', 'when', 'does'); form('skillForm', 'skills', 'heard', 'skill');
$('call').addEventListener('change', () => keep({ call: $('call').value }));
$('skill').append(...CURSORS.map(([id, name]) => { const g = Object.assign(document.createElement('optgroup'), { label: name }); g.append(...SKILLS.map((s, i) => [s, i]).filter(([s]) => s[1] === id).sort((a, b) => (b[1] >= 280) - (a[1] >= 280)).map(([s]) => new Option(s[2], s[0]))); return g; }));
$('tryForm').addEventListener('submit', (e) => {
  e.preventDefault(); const text = $('tryText').value.trim(); if (!text) return; const own = taughtAct(text); const order = own ? own.does : text; const said = order.match(/^(?:sabihin|say)[: ]+(.+)/i); const { place, idea } = placeOf(order, true); const { ask } = meanOf(order, () => false);
  $('tryOut').textContent = `${own ? `Nakilala ang “${own.words}”. ` : ''}${said ? `Sasagot si Jarvis: “${said[1]}”` : idea ? `Gagawa si Jarvis ng video: ${idea}` : place ? `Bubuksan ni Jarvis ang ${PLACES[place][1]}` : ask ? 'Sasagutin ito agad ni Jarvis' : 'Ipapasa ito ni Jarvis sa AI, kasama ang mga utos at salita mo'}`;
});
draw();
if (/^#gusto=/.test(location.hash)) { let wish = ''; try { wish = decodeURIComponent(location.hash.slice(7)).slice(0, 800); } catch { /* not a wish */ } history.replaceState(null, '', location.pathname); if (wish) { $('wish').value = wish; makeIt(wish); } } // from the app
$('clear').addEventListener('click', () => { if (confirm('Burahin ang lahat ng itinuro mo sa mga bot?')) keep({ ...EMPTY }, 'Nabura na ang lahat.'); });
