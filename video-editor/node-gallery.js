// The ready arrangements as pictures: the style, the length, where it goes and how many nodes, instead of a long list of words.
import { icon } from './icons.js';
import { sceneOf, styleOf } from './node-scene.js';
import { TYPES } from './graph.js';
import { KIND } from './nodes-hud.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const TABS = [['', 'Lahat'], ['daily', 'Kusa araw-araw'], ['youtube', 'YouTube'], ['facebook', 'Facebook'], ['files', 'Video ko'], ['long', 'Mahaba'], ['mine', 'Mga ayos ko']];
// What stands for a video without a drawn style: the sign and the colour of its subject.
const THEMES = { aidrama: ['comment', '#ff8fb4'], horror: ['jolt', '#9a86ff'], docu: ['research', '#5cc8f2'], history: ['chapters', '#e5b061'], news: ['trend', '#ff8a6b'], tips: ['idea', '#ffd15c'], motivation: ['viral', '#6fe0a0'], comedy: ['toon', '#ffb14d'] };
function art(a) {
  const theme = a.lead.type === 'toon' && styleOf(a.lead) < 0 && (THEMES[a.content] || ['toon', '#ff9a62']); const scene = sceneOf(theme ? { type: theme[0], values: {} } : a.lead, false);
  scene.style.setProperty('--kind', theme ? theme[1] : KIND[TYPES[a.lead.type].out || 'end']); return scene;
}
// lists(): [{ id, name, make(), daily, mine }], choose(id), manage()
export function createGallery({ dialog, lists, choose, manage }) {
  const tabs = dialog.querySelector('.ready-tabs'); const grid = dialog.querySelector('.gallery'); let tab = ''; let all = [];
  const fits = (a) => !tab || (tab === 'daily' ? a.daily : tab === 'mine' ? a.mine : tab === 'long' ? a.seconds >= 120 : tab === 'files' ? a.has.has('files') : a.has.has(tab));
  function look(a) {
    const g = a.make(); const has = new Set(g.nodes.map((n) => n.type)); const find = (t) => g.nodes.find((n) => n.type === t); const lead = find('toon') || find('files') || g.nodes[0];
    return { ...a, has, lead, count: g.nodes.length, content: find('script')?.values.content, seconds: Number(find('script')?.values.seconds) || 0 };
  }
  function card(a) {
    const b = Object.assign(make('button', 'ready'), { type: 'button' }); const text = make('span', 'about'); const facts = make('span', 'facts');
    if (a.seconds) facts.append(make('span', '', a.seconds >= 120 ? `${Math.round(a.seconds / 60)} minuto` : `${a.seconds} segundo`)); facts.append(make('span', '', `${a.count} node`));
    for (const app of ['youtube', 'facebook', 'instagram', 'tiktok']) if (a.has.has(app)) { const i = make('i', `app-${app}`); i.title = TYPES[app].name; i.append(icon(app)); facts.append(i); }
    text.append(make('strong', '', a.name), facts); b.append(art(a), text); b.addEventListener('click', () => { dialog.close(); choose(a.id); }); return b;
  }
  function draw() {
    tabs.replaceChildren(...TABS.map(([id, name]) => { const b = Object.assign(make('button', '', name), { type: 'button' }); b.setAttribute('aria-pressed', String(tab === id)); b.addEventListener('click', () => { tab = id; draw(); tabs.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); grid.scrollTop = 0; }); return b; }));
    const seen = all.filter(fits); grid.replaceChildren(...seen.map(card)); if (!seen.length) grid.append(make('p', 'none', 'Wala ka pang na-save na ayos. Pindutin ang I-save o burahin sa ibaba.'));
  }
  dialog.querySelector('.manage').addEventListener('click', () => { dialog.close(); manage(); });
  return () => { all = lists().map(look); draw(); dialog.showModal(); };
}
