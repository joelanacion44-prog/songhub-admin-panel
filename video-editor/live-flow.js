// The Nodes tab of the Live editor: the owner puts steps in a row, gives the row a name, and it works on any video by itself. The same rows are nodes on the page of the nodes.
import { ELSE, flowProblem, KINDS, loadFlows, MOODS, MOST_STEPS, PLACES, readFlow, saveFlows, STARTERS, STARTS, TESTS } from './flow.js';
import { nameOfStep, runFlow } from './flow-run.js';
import { groupIcon } from './kit-face.js';
import { toolList, toolNamed } from './live-order.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (text, press, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', press); return b; };
const SVG = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
const SIGNS = { start: 'M7 5l12 7-12 7z', wish: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', captions: 'M3 5h18v14H3zM7 11h4M13 11h4M7 15h7', music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', text: 'M5 7V5h14v2M12 5v14M9 19h6', when: 'M12 3l9 9-9 9-9-9zM12 8v5M12 16h.01', keep: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', export: 'M12 3v11M8 10l4 4 4-4M4 16v4h16v-4' };
const TONE = { start: '#ffd05e', tool: '#4fe3b4', wish: '#ff9a62', captions: '#8f93ff', music: '#f06cc4', text: '#b78bff', when: '#ffd05e', keep: '#8fc7ff', export: '#ff7d3f' };
const LAST = 'editor-flow-last';
const newId = () => Math.random().toString(36).slice(2, 10);

// editor(): the project, or null. busy(). work(text, task): runs a task that locks the page. more(): what the tools use. film(): makes the video. tell(text).
export function createFlows({ editor, busy, work, more, film, tell }) {
  let list = loadFlows();
  let flow = list.find((f) => f.id === (() => { try { return localStorage.getItem(LAST); } catch { return ''; } })()) || list[0] || null;
  let states = []; // of the last run, for each step
  let undo = null; // takes the last run back
  let at = 0; // where a new step goes

  function store() {
    if (flow) { flow = readFlow(flow); list = list.some((f) => f.id === flow.id) ? list.map((f) => (f.id === flow.id ? flow : f)) : [...list, flow]; }
    try { saveFlows(list); localStorage.setItem(LAST, flow?.id || ''); } catch { tell('Hindi ma-save ang node sa browser na ito.'); }
  }
  const change = (values) => { flow = { ...flow, ...values }; states = []; store(); show(); };
  const setStep = (i, values, again = true) => { flow.steps[i] = { ...flow.steps[i], ...values }; store(); if (again) { states = []; show(); } };
  function select(label, options, value, set) {
    const box = make('label', '', label);
    const el = make('select');
    el.append(...options.map(([v, name]) => new Option(name, v)));
    el.value = value;
    el.addEventListener('change', () => set(el.value));
    box.append(el);
    return box;
  }
  function field(label, value, hint, set, lines = 1) {
    const box = make('label', '', label);
    const el = Object.assign(make(lines > 1 ? 'textarea' : 'input'), { value, placeholder: hint, maxLength: lines > 1 ? 500 : 120 });
    if (lines > 1) el.rows = lines;
    el.addEventListener('input', () => set(el.value));
    box.append(el);
    return box;
  }
  function card(tone, sign, title, about, state) {
    const li = make('li', `flow-node ${state?.state || ''}`);
    li.style.setProperty('--kind', tone);
    const head = make('header');
    const badge = make('span', 'flow-sign');
    badge.append(sign);
    const words = make('div');
    words.append(make('strong', '', title), make('small', '', state?.say || about));
    head.append(badge, words);
    li.append(head);
    return li;
  }
  function plus(i) {
    const li = make('li', 'flow-wire');
    const b = button('+', () => { at = i; openAdd(); });
    b.setAttribute('aria-label', i ? `Magdagdag pagkatapos ng node ${i}` : 'Magdagdag sa simula');
    b.disabled = busy() || flow.steps.length >= MOST_STEPS;
    li.append(b);
    return li;
  }
  function stepCard(step, i) {
    const tool = step.do === 'tool' && toolNamed(step.name);
    const [name, about] = KINDS[step.do];
    const li = card(TONE[step.do], tool ? groupIcon(tool.group) : SVG(SIGNS[step.do] || SIGNS.wish), tool ? tool.name : step.do === 'tool' ? nameOfStep(step) : name, tool ? tool.group : about, states[i]);
    const body = make('div', 'flow-fields');
    if (tool) {
      body.append(select('Saan?', PLACES, step.at, (v) => setStep(i, { at: v })));
      if (tool.options) body.append(select('Alin?', tool.options.map(([v, n]) => [String(v), String(n)]), tool.options.some(([v]) => String(v) === step.words) ? step.words : String(tool.options[0][0]), (v) => setStep(i, { words: v })));
    }
    if (step.do === 'wish') body.append(field('Ano ang gagawin?', step.words, 'Hal. Pagandahin ang kulay at lagyan ng niyebe', (v) => setStep(i, { words: v }, false), 2));
    if (step.do === 'text') body.append(field('Ano ang nakasulat?', step.words, 'Hal. I-follow mo ako', (v) => setStep(i, { words: v }, false)), select('Saan?', [['first', 'Sa simula'], ['last', 'Sa dulo']], step.at, (v) => setStep(i, { at: v })));
    if (step.do === 'music') body.append(select('Tugtog', MOODS, step.mood, (v) => setStep(i, { mood: v })));
    if (step.do === 'when') {
      body.append(select('Kung ang video ay…', TESTS, step.test, (v) => setStep(i, { test: v })));
      if (['longer', 'shorter'].includes(step.test)) { const box = field('Ilang segundo?', String(step.number), '30', (v) => { if (Number(v) > 0) setStep(i, { number: Number(v) }, false); }); Object.assign(box.lastChild, { type: 'number', min: 1, max: 3600 }); body.append(box); }
      body.append(select('Kung hindi', ELSE, step.or, (v) => setStep(i, { or: v })));
    }
    const keys = make('div', 'flow-keys');
    const move = (by) => { const next = [...flow.steps]; [next[i], next[i + by]] = [next[i + by], next[i]]; change({ steps: next }); };
    for (const [text, label, press, off] of [['‹', 'Iuna', () => move(-1), !i], ['›', 'Ihuli', () => move(1), i === flow.steps.length - 1], ['×', 'Alisin', () => change({ steps: flow.steps.filter((_, k) => k !== i) }), false]]) {
      const b = button(text, press);
      b.setAttribute('aria-label', `${label}: ${nameOfStep(step)}`);
      b.disabled = busy() || off;
      keys.append(b);
    }
    if (body.childElementCount) li.append(body);
    li.firstChild.append(keys);
    for (const el of li.querySelectorAll('select,input,textarea')) el.disabled = busy();
    return li;
  }
  function show() {
    const has = Boolean(flow);
    $('flowMine').hidden = !list.length;
    $('flowPick').replaceChildren(...list.map((f) => new Option(f.name, f.id)));
    if (has) $('flowPick').value = flow.id;
    for (const id of ['flowNamed', 'flowBoard', 'flowDo']) $(id).hidden = !has;
    $('flowNone').hidden = has;
    if (!has) return;
    if (document.activeElement !== $('flowName')) $('flowName').value = flow.name;
    const start = card(TONE.start, SVG(SIGNS.start), 'Simula', 'Kailan ito gagana?');
    const when = select('Kusang gagana', STARTS, flow.start, (v) => change({ start: v }));
    when.lastChild.disabled = busy();
    const fields = make('div', 'flow-fields');
    fields.append(when);
    start.append(fields);
    const left = $('flowBoard').scrollLeft;
    $('flowBoard').replaceChildren(start, plus(0), ...flow.steps.flatMap((s, i) => [stepCard(s, i), plus(i + 1)]));
    $('flowBoard').scrollLeft = left;
    $('flowRun').disabled = busy();
    $('flowBack').hidden = !undo;
  }

  /* ---------- choosing a step ---------- */

  const all = toolList();
  const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function openAdd() {
    $('stepFind').value = '';
    find();
    $('stepDialog').showModal();
  }
  function add(step) {
    $('stepDialog').close();
    const steps = [...flow.steps];
    steps.splice(at, 0, step);
    change({ steps });
    $('flowBoard').children[at * 2 + 2]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  function choice(tone, sign, name, about, step) {
    const b = button('', () => add(step));
    b.style.setProperty('--kind', tone);
    const badge = make('span', 'flow-sign');
    badge.append(sign);
    const words = make('span');
    words.append(make('strong', '', name), make('small', '', about));
    b.append(badge, words);
    return b;
  }
  const FIRST = { wish: { words: '' }, music: { mood: 'masaya' }, text: { words: '', at: 'first' }, when: { test: 'longer', number: 30, or: 'skip' } };
  function find() {
    const wanted = plain($('stepFind').value).split(/\s+/).filter(Boolean);
    const fits = (text) => wanted.every((w) => plain(text).includes(w));
    const group = $('stepGroup').value;
    const kinds = group ? [] : Object.entries(KINDS).filter(([id, [name, about]]) => id !== 'tool' && fits(`${name} ${about}`)).map(([id, [name, about]]) => choice(TONE[id], SVG(SIGNS[id]), name, about, { do: id, ...FIRST[id] }));
    const tools = all.filter((t) => (!group || t.group === group) && fits(`${t.name} ${t.group}`));
    const some = tools.slice(0, wanted.length || group ? 120 : 24).map((t) => choice(TONE.tool, groupIcon(t.group), t.name, t.group, { do: 'tool', name: t.key, at: 'all', words: t.options ? String(t.options[0][0]) : '' }));
    $('stepList').replaceChildren(...(kinds.length ? [make('h3', '', 'Mga hakbang'), ...kinds] : []), ...(some.length ? [make('h3', '', `Mga gamit (${tools.length})`), ...some] : []));
    if (!kinds.length && !some.length) $('stepList').append(make('p', 'hint', 'Walang ganyan. Subukan ang ibang salita.'));
  }
  $('stepGroup').append(new Option('Lahat ng grupo', ''), ...[...new Set(all.map((t) => t.group))].map((g) => new Option(g, g)));
  $('stepFind').addEventListener('input', find);
  $('stepGroup').addEventListener('change', find);

  /* ---------- the bar ---------- */

  const begin = (name, steps) => { flow = { id: newId(), name, start: 'no', steps: structuredClone(steps) }; states = []; store(); show(); };
  $('flowStarters').append(...STARTERS.map(([name, steps]) => button(name, () => { if (!busy()) begin(name, steps); })));
  for (const id of ['flowNew', 'flowFirst']) $(id).addEventListener('click', () => { if (!busy()) { begin(`Node ko ${list.length + 1}`, []); $('flowName').select(); } });
  $('flowPick').addEventListener('change', () => { if (busy()) { show(); return; } flow = list.find((f) => f.id === $('flowPick').value); states = []; undo = null; store(); show(); });
  $('flowName').addEventListener('input', () => { flow = { ...flow, name: $('flowName').value }; list = list.map((f) => (f.id === flow.id ? readFlow(flow) : f)); store(); const o = [...$('flowPick').options].find((x) => x.value === flow.id); if (o) o.textContent = flow.name; });
  $('flowTwice').addEventListener('click', () => { if (!busy()) begin(`${flow.name.slice(0, 32)} kopya`, flow.steps); });
  $('flowDrop').addEventListener('click', () => {
    if (busy() || !confirm(`Burahin ang "${flow.name}"?`)) return;
    list = list.filter((f) => f.id !== flow.id);
    flow = null;
    try { saveFlows(list); } catch { /* it comes back the next time */ }
    [flow = null] = list;
    states = [];
    show();
  });
  $('flowRun').addEventListener('click', () => { if (!busy()) run(flow); });
  $('flowBack').addEventListener('click', () => { if (busy() || !undo) return; undo(); undo = null; states = []; show(); tell('Naibalik ang video bago ang node.'); });

  async function run(which, by = '') {
    const ed = editor();
    if (!ed || busy()) return;
    const why = flowProblem(which);
    if (why) { $('flowSay').textContent = why; tell(why); return; }
    if (flow?.id !== which.id) { flow = which; show(); }
    const kept = { clips: ed.clips, captions: ed.captions, captionsFrom: ed.captionsFrom, texts: ed.texts, sounds: ed.sounds, overlays: ed.overlays, passed: ed.passed };
    const look = ed.looksNow();
    states = [];
    undo = null;
    let wantsFilm = false;
    let end = null;
    await work(`${by}${which.name}: nagsisimula`, async () => {
      show();
      end = await runFlow(ed, which, { ...more(), film: async () => { wantsFilm = true; }, onStep: (i, state, say) => { states[i] = { state, say }; show(); if (state === 'now') tell(`${which.name}: ${nameOfStep(which.steps[i])}`); } });
      undo = () => { ed.player.pause(); ed.put(kept); ed.player.setClips(kept.clips, 0); ed.looksBack(look); };
    });
    show();
    if (!end) { $('flowSay').textContent = 'Hindi natapos. Tingnan ang mga node.'; return; }
    ed.player.seek(0);
    const text = `Tapos na: ${end.did.length} nagawa${end.missed.length ? `, ${end.missed.length} hindi natuloy` : ''}${end.stopped ? ', itinigil ng Kung' : ''}.`;
    $('flowSay').textContent = `${text} I-play para makita.`;
    tell(text);
    if (wantsFilm) film(); // after everything else, because it locks the page itself
  }
  show();
  return {
    show,
    // Rows that work by themselves: when a video is opened, or when the bots are done.
    async wake(when) { for (const f of list.filter((x) => x.start === when)) await run(f, 'Automation, '); },
  };
}
