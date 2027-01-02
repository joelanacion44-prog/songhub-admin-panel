// The page Instructions: the lists of teach.js, each changed in its place and kept at once.
import { meanOf, placeOf, PLACES } from './jarvis-mind.js';
import { CURSORS, SKILLS, skillOf } from './skills.js';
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
  $('ideas').replaceChildren(...IDEAS.filter((t) => !now.rules.some(([r]) => r === t)).map((t) => button(t, () => add('rules', [t, 1]))));
}
function add(list, row) { if (now[list].length >= MOST[list]) { tell(`Hanggang ${MOST[list]} lang dito. Mag-alis muna ng isa.`, true); return false; } keep({ [list]: [...now[list].filter((r) => r[0].toLowerCase() !== row[0].toLowerCase()), row] }); return true; }
const form = (id, list, a, b) => $(id).addEventListener('submit', (e) => { e.preventDefault(); const [x, y] = [$(a).value.trim(), b ? $(b).value.trim() : 1]; if (!x) return $(a).focus(); if (!y) return $(b).focus(); if (add(list, [x, y])) { $(a).value = ''; if (b && $(b).tagName !== 'SELECT') $(b).value = ''; $(a).focus(); } return undefined; });
form('ruleForm', 'rules', 'rule'); form('wordForm', 'words', 'word', 'mean'); form('actForm', 'acts', 'when', 'does'); form('skillForm', 'skills', 'heard', 'skill');
$('call').addEventListener('change', () => keep({ call: $('call').value }));
$('skill').append(...CURSORS.map(([id, name]) => { const g = Object.assign(document.createElement('optgroup'), { label: name }); g.append(...SKILLS.map((s, i) => [s, i]).filter(([s]) => s[1] === id).sort((a, b) => (b[1] >= 280) - (a[1] >= 280)).map(([s]) => new Option(s[2], s[0]))); return g; }));
$('tryForm').addEventListener('submit', (e) => {
  e.preventDefault(); const text = $('tryText').value.trim(); if (!text) return; const own = taughtAct(text); const order = own ? own.does : text; const said = order.match(/^(?:sabihin|say)[: ]+(.+)/i); const { place, idea } = placeOf(order, true); const { ask } = meanOf(order, () => false);
  $('tryOut').textContent = `${own ? `Nakilala ang “${own.words}”. ` : ''}${said ? `Sasagot si Jarvis: “${said[1]}”` : idea ? `Gagawa si Jarvis ng video: ${idea}` : place ? `Bubuksan ni Jarvis ang ${PLACES[place][1]}` : ask ? 'Sasagutin ito agad ni Jarvis' : 'Ipapasa ito ni Jarvis sa AI, kasama ang mga utos at salita mo'}`;
});
$('clear').addEventListener('click', () => { if (confirm('Burahin ang lahat ng itinuro mo sa mga bot?')) keep({ ...EMPTY }, 'Nabura na ang lahat.'); });
draw();
