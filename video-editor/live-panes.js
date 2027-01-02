// The panels of the live editor, one at a time: a tab for each kind of work, and one for the part that is chosen.
import { createLiveSheet } from './live-sheet.js';
const $ = (id) => document.getElementById(id);
export const TABS = { toMedia: 'media', toEdit: 'edit', toOrder: 'order', toSmart: 'smart', toScenes: 'scenes', toLab: 'lab', toBoard: 'board', toThree: 'three', toVfx: 'vfx', toViral: 'viral', toCover: 'cover', toPeople: 'people', toRoom: 'room', toInk: 'ink', toRevise: 'revise', toKit: 'kit', toFlow: 'flow', toStyles: 'styles', toReader: 'text', toClean: 'clean', toNarrator: 'sound', toExport: 'export', toLog: 'log' };
// The tabs by kind of work: one press for the kind, a second one for the tool.
const GROUPS = [['media', 'Media', ['toMedia']], ['edit', 'Edit', ['toEdit', 'toKit', 'toClean', 'toRevise']], ['ai', 'AI bot', ['toOrder', 'toSmart', 'toViral', 'toFlow', 'toLog']], ['look', 'Itsura', ['toStyles', 'toRoom', 'toVfx', 'toScenes', 'toPeople', 'toThree', 'toLab', 'toInk']], ['text', 'Text', ['toReader', 'toCover']], ['sound', 'Tunog', ['toNarrator', 'toBoard']], ['out', 'Export', ['toExport']]];
const phone = matchMedia('(max-width:859px)');
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// opened(pane, byHand): after another panel is shown.
export function createPanes(opened = () => {}) {
  const parts = [...document.querySelectorAll('#notes [data-in]')];
  let pane = 'log';
  let last = 'order'; // where the owner was before a part was chosen
  let part = ''; // the chosen part
  const rail = Object.assign(document.createElement('nav'), { id: 'groups', hidden: true }); rail.setAttribute('aria-label', 'Uri ng gawa'); $('tabs').before(rail); const latest = {};
  for (const [id, name, tabs] of GROUPS) {
    const b = Object.assign(document.createElement('button'), { type: 'button', value: id, className: `group-${id}` }); b.append(Object.assign(document.createElement('span'), { textContent: name })); rail.append(b);
    b.addEventListener('click', () => { const seen = tabs.filter((t) => !$(t).hidden); const to = seen.includes(latest[id]) ? latest[id] : seen[0]; if (!to) return; if (sheet?.on()) { if (sheet.shown && pane !== 'edit' && seen.includes(Object.keys(TABS).find((t) => TABS[t] === pane))) sheet.close(); else show(TABS[to], true); } else if (byTop(TABS[to])) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); else show(TABS[to], true); });
  }
  const sort = () => { const mine = GROUPS.find(([, , tabs]) => tabs.some((t) => TABS[t] === pane)); for (const [id, , tabs] of GROUPS) { const b = rail.querySelector(`[value=${id}]`); const seen = tabs.filter((t) => !$(t).hidden); b.hidden = !seen.length; if (id === mine?.[0]) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); for (const t of tabs) $(t).classList.toggle('other', id !== mine?.[0]); if (id === mine?.[0]) $('tabs').classList.toggle('single', seen.length < 2); } };
  new MutationObserver(sort).observe($('tabs'), { subtree: true, attributes: true, attributeFilter: ['hidden'] }); // a tab comes when its tool can be used
  const sheet = createLiveSheet(); let crewed = false;
  const under = () => ($('tabs').offsetHeight ? $('tabs') : $('notes')); // what comes under the picture on a phone
  function show(next, byHand = false) {
    if (next !== 'edit') last = next;
    pane = next;
    for (const el of parts) el.classList.toggle('away', el.dataset.in !== next);
    for (const [id, name] of Object.entries(TABS)) { $(id).setAttribute('aria-selected', name === next); $(id).tabIndex = name === next ? 0 : -1; }
    document.body.dataset.pane = next; const tab = Object.keys(TABS).find((t) => TABS[t] === next); const kind = GROUPS.find(([, , tabs]) => tabs.includes(tab)); if (kind && tab !== 'toEdit') latest[kind[0]] = tab; sort(); $(tab)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $('notes').scrollTop = 0;
    if (sheet?.on()) { if (byHand) sheet.open(); else if (sheet.shown) sheet.draw(); } else if (byHand && phone.matches) scrollTo({ top: scrollY + under().getBoundingClientRect().top - $('view').offsetHeight, behavior: calm.matches ? 'auto' : 'smooth' }); // under the picture, which stays in sight
    opened(next, byHand);
  }
  for (const [id, name] of Object.entries(TABS)) $(id).addEventListener('click', () => {
    if (sheet?.on()) return show(name, true);
    if (byTop(name)) return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); // a second tap: back to the timeline
    return show(name, true);
  });
  const byTop = (name) => phone.matches && pane === name && under().getBoundingClientRect().top < $('view').getBoundingClientRect().bottom + 8;
  $('tabs').addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const seen = [...$('tabs').children].filter((b) => !b.hidden && !b.classList.contains('other'));
    const next = seen[(seen.indexOf(document.activeElement) + step + seen.length) % seen.length];
    show(TABS[next.id]);
    next.focus();
  });
  return {
    show,
    working(on) { // the bots work: only what they do is shown
      $('tabs').hidden = rail.hidden = on;
      document.body.classList.toggle('crewing', on);
      show(on ? 'log' : 'order');
      if (on) crewed = true; else if (crewed) { crewed = false; requestAnimationFrame(sheet.open); } // what the nine did is to be decided on
    },
    choose(key) { // key: which part is chosen, or nothing
      if (key === part) return;
      part = key;
      $('toEdit').hidden = !key;
      if (key && pane !== 'kit') show('edit'); // a tool is for the chosen part, so the tools stay
      else if (!key && pane === 'edit') show(last);
    },
  };
}
