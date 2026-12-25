// The panels of the live editor, one at a time: a tab for each kind of work, and one for the part that is chosen.
const $ = (id) => document.getElementById(id);
const TABS = { toMedia: 'media', toEdit: 'edit', toOrder: 'order', toSmart: 'smart', toScenes: 'scenes', toLab: 'lab', toBoard: 'board', toThree: 'three', toVfx: 'vfx', toViral: 'viral', toCover: 'cover', toPeople: 'people', toRoom: 'room', toInk: 'ink', toRevise: 'revise', toKit: 'kit', toFlow: 'flow', toStyles: 'styles', toReader: 'text', toClean: 'clean', toNarrator: 'sound', toExport: 'export', toLog: 'log' };
const phone = matchMedia('(max-width:859px)');
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// opened(pane, byHand): after another panel is shown.
export function createPanes(opened = () => {}) {
  const parts = [...document.querySelectorAll('#notes [data-in]')];
  let pane = 'log';
  let last = 'order'; // where the owner was before a part was chosen
  let part = ''; // the chosen part
  function show(next, byHand = false) {
    if (next !== 'edit') last = next;
    pane = next;
    for (const el of parts) el.classList.toggle('away', el.dataset.in !== next);
    for (const [id, name] of Object.entries(TABS)) { $(id).setAttribute('aria-selected', name === next); $(id).tabIndex = name === next ? 0 : -1; }
    document.body.dataset.pane = next;
    $('notes').scrollTop = 0;
    if (byHand && phone.matches) scrollTo({ top: scrollY + $('notes').getBoundingClientRect().top - $('view').offsetHeight, behavior: calm.matches ? 'auto' : 'smooth' }); // under the picture, which stays in sight
    opened(next, byHand);
  }
  for (const [id, name] of Object.entries(TABS)) $(id).addEventListener('click', () => {
    if (byTop(name)) return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); // a second tap: back to the timeline
    return show(name, true);
  });
  const byTop = (name) => phone.matches && pane === name && $('notes').getBoundingClientRect().top < $('view').getBoundingClientRect().bottom + 8;
  $('tabs').addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const seen = [...$('tabs').children].filter((b) => !b.hidden);
    const next = seen[(seen.indexOf(document.activeElement) + step + seen.length) % seen.length];
    show(TABS[next.id]);
    next.focus();
  });
  return {
    show,
    working(on) { // the bots work: only what they do is shown
      $('tabs').hidden = on;
      document.body.classList.toggle('crewing', on);
      show(on ? 'log' : 'order');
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
