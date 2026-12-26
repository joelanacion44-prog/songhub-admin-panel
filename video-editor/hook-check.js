// The window that tells how strong the first line is: rules while typing, and the AI when it is asked.
import { gradeOf, hookCheck } from './hook-rules.js';
import { key, make } from './pins.js';

const MARKS = [['stop', 'Nagpapahinto'], ['picture', 'Nakikita agad'], ['clear', 'Malinaw'], ['curious', 'Nakakabitin']];
let dialog = null;
// line, story: what is there now. ask(values): the question to the site. use(line): puts a line into the script; without it a line is copied.
export function openHook({ line = '', story = '', to = 'tl', ask, use = null }) {
  dialog?.remove(); dialog = make('dialog', '', 'smart hook'); dialog.setAttribute('aria-label', 'Hook checker');
  const face = make('div', '', 'hook-face'); const list = make('ul', '', 'hook-rules'); const field = Object.assign(make('textarea'), { value: line, rows: 2, maxLength: 300, placeholder: 'Hal. Kumurap ang litrato ng lolo ko.' }); const label = make('label', 'Unang linya ng video'); label.append(field);
  const out = make('div', '', 'hook-out'); out.setAttribute('role', 'status'); const row = make('div', '', 'actions'); const copy = Object.assign(make('select'), {}); copy.append(new Option('Tagalog', 'tl'), new Option('English', 'en')); copy.value = to; copy.setAttribute('aria-label', 'Wika ng video');
  const paint = (score, by) => { const [name, tone] = gradeOf(score); face.className = `hook-face ${tone}`; face.style.setProperty('--part', `${score}%`); const words = make('div'); words.append(make('h2', 'Hook checker'), make('strong', field.value.trim() ? name : 'Isulat ang unang linya'), make('small', by)); const dial = make('span', '', 'dial'); dial.append(make('b', field.value.trim() ? String(score) : '–')); face.replaceChildren(dial, words); };
  const quick = () => { const r = hookCheck(field.value); paint(r.score, 'Mabilis na check, libre'); list.replaceChildren(...(r.first ? r.checks.map((c) => make('li', c.ok ? c.good : c.bad, c.ok ? 'yes' : 'no')) : [])); };
  field.addEventListener('input', () => { quick(); out.replaceChildren(); });
  const go = key('Tanungin ang AI', async (b) => {
    if (!field.value.trim()) return field.focus(); b.disabled = true; const line2 = field.value.trim(); out.replaceChildren(make('p', 'Sinusukat ng AI ang hook…', 'busy'));
    try {
      const got = await ask({ kind: 'hook', to: copy.value, line: line2, story: String(story).slice(0, 3000) }); if (field.value.trim() !== line2) return undefined; paint(got.score, 'Marka ng AI'); const bars = make('dl', '', 'hook-bars');
      for (const [id, name] of MARKS) { const d = make('div'); const v = make('dd', String(got.marks[id])); const bar = make('i'); bar.style.setProperty('--part', `${got.marks[id] * 10}%`); d.append(make('dt', name), v, bar); bars.append(d); }
      out.replaceChildren(bars, make('p', got.why)); if (got.better.length) { const ul = make('ul', '', 'hook-better'); for (const t of got.better) { const li = make('li'); const words = make('span', t); words.translate = false; const mine = gradeOf(hookCheck(t).score)[1]; words.className = mine; li.append(words, key(use ? 'Gamitin' : 'Subukan ito', () => { field.value = t; if (use) { use(t); dialog.close(); } else { out.replaceChildren(); quick(); field.focus(); } })); ul.append(li); } out.append(make('h3', 'Subukan ang isa sa mga ito'), ul); }
    } catch (error) { out.replaceChildren(make('p', error.message, 'bad')); } finally { b.disabled = false; } return undefined;
  }, 'primary');
  row.append(go, ...(use ? [key('Ilagay sa script', () => { if (field.value.trim()) { use(field.value.trim()); dialog.close(); } })] : [key('Kopyahin', (b) => navigator.clipboard.writeText(field.value).then(() => { b.textContent = 'Nakopya na'; }, () => {}))]), key('Isara', () => dialog.close()));
  dialog.append(face, label, copy, list, out, row, make('p', 'Gumagamit ng 1 tanong ang AI. Hula ang marka: ang totoong sagot ay ang bilang ng hindi nag-swipe sa YouTube page.', 'hint')); document.body.append(dialog); quick(); dialog.showModal(); return dialog;
}
