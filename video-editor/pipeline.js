// The list of steps from footage to finished post. Each step reads its state from the project, so it is always true.
// A step: { id, name, done(), skipped?(), action: () => [label, run], turn: () => text, skip?: () => void }

export function createPipeline(root, steps) {
  const make = (tag, className, parent) => {
    const el = document.createElement(tag);
    el.className = className;
    parent?.append(el);
    return el;
  };
  const button = (className, parent) => Object.assign(make('button', className, parent), { type: 'button' });

  const head = make('div', 'pipe-head', root);
  make('h2', '', head).textContent = 'Pipeline';
  const count = make('span', 'pipe-count', head);
  const bar = make('progress', 'pipe-bar', root);
  bar.max = steps.length;
  bar.setAttribute('aria-label', 'Natapos na hakbang');
  const turn = make('div', 'pipe-turn', root);
  const say = make('p', '', turn);
  say.setAttribute('role', 'status');
  const go = button('primary', turn);
  const pass = button('', turn);
  pass.textContent = 'Laktawan';

  const list = make('ol', 'pipe-steps', root);
  let current = null;
  let running = null;
  const start = (step) => { running = step; render(); step.action()[1](); };
  const rows = steps.map((step) => {
    const li = make('li', '', list);
    const mark = make('span', 'pipe-mark', li);
    mark.setAttribute('aria-hidden', 'true');
    const name = make('span', 'pipe-name', li);
    const state = make('small', '', name);
    name.prepend(step.name);
    const act = button('', li);
    act.addEventListener('click', () => start(step));
    return { step, li, mark, state, act };
  });
  go.addEventListener('click', () => { if (current) start(current); });
  pass.addEventListener('click', () => current?.skip?.());

  let busy = false;
  function render(nowBusy = busy) {
    if (busy && !nowBusy) running = null;
    busy = nowBusy;
    const states = rows.map(({ step }) => (step.done() ? 'done' : step.skipped?.() ? 'skipped' : 'open'));
    const finished = states.filter((s) => s !== 'open').length;
    current = rows[states.indexOf('open')]?.step || null;
    count.textContent = `${finished} / ${rows.length}`;
    bar.value = finished;
    rows.forEach(({ step, li, mark, state, act }, i) => {
      const working = busy && running === step;
      li.className = step === current ? 'now' : states[i];
      if (step === current) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      mark.textContent = { done: '✓', skipped: '–', open: i + 1 }[states[i]];
      state.textContent = working ? 'Ginagawa…' : { done: 'Tapos', skipped: 'Nilaktawan', open: '' }[states[i]];
      [act.textContent] = step.action();
      act.setAttribute('aria-label', `${act.textContent}: ${step.name}`);
    });
    turn.classList.toggle('finished', !current);
    say.textContent = current ? current.turn() : 'Tapos na lahat. Handa nang i-post.';
    go.hidden = !current;
    pass.hidden = !current?.skip;
    if (current) go.textContent = current.go?.() || current.action()[0];
  }
  return render;
}
