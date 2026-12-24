// The Istilo tab of the Live editor: studies another video shot by shot, keeps its style as a card, and puts it on the open project.
// The colours and the font of every card can be changed for the brand of the owner.
import { copyOnto, describe, forgetStyle, keepStyle, keptStyles, PARTS } from './copystyle.js';
import { readableStyle } from './plan.js';
import { createLinkStyle } from './link-style.js';
import { filterOf, fitting, usualOf } from './style-fit.js';
import { loadFont } from './styles.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

export function createStyles({ editor, link, study, sample, work, snapshot, tell, render, signal }) {
  const parts = new Set(PARTS.map(([id]) => id));
  let undo = null;
  $('styleParts').append(...PARTS.map(([id, name]) => {
    const input = Object.assign(make('input'), { type: 'checkbox', checked: true });
    input.addEventListener('change', () => { if (input.checked) parts.add(id); else parts.delete(id); });
    const label = make('label', 'check');
    label.append(input, name);
    return label;
  }));
  function apply(r) {
    if (!parts.size) { tell('Pumili ng kahit isang gagayahin.'); return; }
    work('Ginagaya ang istilo', async () => {
      const ed = editor();
      const back = snapshot();
      const own = r.style.own;
      const did = await copyOnto(ed, r.style, parts, { render, tell, signal: signal() });
      if (parts.has('words') && ed.captions.length && (own || !r.style.words?.shown)) {
        if (!r.style.words?.shown) ed.chooseStyle(readableStyle(r.design, r.palette, []));
        const c = { ...usualOf(r), ...own };
        await loadFont(c.font).catch(() => {});
        ed.set({ color: c.color, highlight: c.highlight, font: c.font });
        did.push('kulay at font ng tatak');
      }
      if (own && ed.texts.some((t) => t.kind !== 'cover')) ed.put({ texts: ed.texts.map((t) => (t.kind === 'cover' ? t : { ...t, color: own.color || t.color, accent: own.highlight || t.accent })) });
      undo = back;
      $('styleBack').hidden = false;
      tell(did.length ? `Nagaya: ${did.join(', ')}. I-play para makita.` : 'Walang nabago. Pumili ng ibang gagayahin.');
    });
  }
  $('styleBack').addEventListener('click', () => { undo?.(); undo = null; $('styleBack').hidden = true; tell('Naibalik ang dating edit.'); });

  function card(r) {
    const li = make('li');
    const canvas = Object.assign(document.createElement('canvas'), { width: 216, height: 270 });
    const body = make('div', 'style-body');
    const draw = () => { sample(canvas, r, { ...usualOf(r), ...r.style.own }); canvas.style.filter = filterOf(r.style.custom); };
    const list = make('ul');
    list.append(...describe(r.style).map((text) => make('li', '', text)));
    const ways = make('div', 'actions');
    const use = Object.assign(make('button', 'primary', 'Gamitin sa video ko'), { type: 'button' });
    use.addEventListener('click', () => apply(r));
    const drop = Object.assign(make('button', 'quiet', 'Burahin'), { type: 'button' });
    drop.addEventListener('click', () => { if (confirm(`Burahin ang istilong "${r.name}"?`)) { forgetStyle(r.name); show(true); } });
    ways.append(use, drop);
    body.append(make('h4', '', r.name), fitting(r, draw), list, ways);
    li.append(canvas, body);
    loadFont((r.style.own || usualOf(r)).font).catch(() => {}).then(draw);
    return li;
  }
  let shown = '';
  function show(again = false) {
    const kept = keptStyles();
    const now = kept.map((r) => r.name).join('|');
    if (!again && now === shown && $('styleList').childElementCount) return;
    shown = now;
    $('styleList').replaceChildren(...kept.map(card));
    $('styleNone').hidden = kept.length > 0;
  }
  async function learn(file) {
    $('stylePick').disabled = true;
    $('stylePart').hidden = false;
    $('stylePart').value = 0;
    $('styleSay').textContent = 'Pinapanood nang frame by frame…';
    try {
      const { recipe, found, wordsProblem } = await study(file, (part) => { $('stylePart').value = part; $('styleSay').textContent = `Pinapanood nang frame by frame: ${Math.round(part * 100)}%`; });
      const name = $('styleName').value.trim().slice(0, 40);
      if (name) recipe.name = name;
      keepStyle(recipe);
      $('styleName').value = '';
      $('styleSay').textContent = `Nakopya ang "${recipe.name}": ${found.slice(0, 2).join('. ')}.${wordsProblem ? ` Hindi nabasa ang estilo ng text: ${wordsProblem}` : ''}`;
      show(true);
    } catch (error) { console.warn(error); $('styleSay').textContent = error.message; }
    $('stylePick').disabled = false;
    $('stylePart').hidden = true;
  }
  $('stylePick').addEventListener('click', () => $('styleFile').click());
  $('styleFile').addEventListener('change', () => { const [file] = $('styleFile').files; $('styleFile').value = ''; if (file) learn(file); });
  createLinkStyle($('styleLink'), { ...link, study, pick: () => $('styleFile').click(), done: ({ recipe }) => { const name = $('styleName').value.trim().slice(0, 40); if (name) recipe.name = name; $('styleName').value = ''; keepStyle(recipe); show(true); $('styleList').firstElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  // Styles came in from another device. A card that is being changed stays as it is.
  const fresh = () => { if (!$('styleList').querySelector('details[open]') && !$('styleList').contains(document.activeElement)) show(true); };
  return { show, fresh };
}
