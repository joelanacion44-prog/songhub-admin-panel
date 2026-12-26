// The office that works by itself: the daily round of the bots in the cloud and the automations of the nodes, together in one window.
import { createAutoList, hourName, newAutoId, nextAuto, whenName } from './auto-list.js';
import { chain, isReady } from './graph.js';
import { robot } from './crew.js';
import { BOT_OF } from './live.js';
import { applyMine, readMine } from './mine.js';

const $ = (id) => document.getElementById(id);
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const SEEN = 'office-reports-seen';
const DUTIES = { research: ['Research bot', 'Naghahanap ng 5 ideya mula sa uso ngayon'], analysis: ['Analysis bot', 'Binabasa ang numbers ng naka-connect na YouTube at Facebook'], it: ['IT bot', 'Tinitingnan kung may sira sa site at mga koneksiyon'], manager: ['Manager', 'Nag-uulat ng natapos, pumalya at susunod'] };
const DAYS = ['Linggo', 'Lunes', 'Martes', 'Miyerkules', 'Huwebes', 'Biyernes', 'Sabado'];

// ask(values): asks the site. ready(): the password. tell(report): a bot says something new in the chat. log(reports): for the bot log. changed(): something is different.
export function createAutoOffice({ ask, ready, tell, log, changed }) {
  let office = null;
  let autos = [];
  let seen = 0;
  try { seen = Number(localStorage.getItem(SEEN)) || 0; } catch { /* they are told again */ }
  const say = (text, bad = false) => { $('autoSay').textContent = text; $('autoSay').classList.toggle('bad', bad); };
  const list = createAutoList({ home: $('autoList'), ask, say, words: 'Buksan sa Nodes', changed(next) { autos = next; show(); load().catch(() => {}); }, open(a) { location.href = `nodes.html#auto=${a.id}`; } });

  for (const [id, [name, about]] of Object.entries(DUTIES)) {
    const row = make('label', '', 'duty');
    const face = make('span', '', 'bot');
    face.innerHTML = robot(id);
    const words = make('span');
    words.append(make('strong', name), make('small', about));
    row.append(face, words, Object.assign(make('input'), { type: 'checkbox', value: id }));
    $('dutyList').append(row);
  }
  $('dutyHour').append(...Array.from({ length: 24 }, (_, h) => new Option(hourName(h), h)));

  function report(r) {
    const li = make('li', '', r.bad ? 'bad' : '');
    const face = make('span', '', 'bot');
    face.innerHTML = robot(r.bot);
    const words = make('div');
    words.append(make('strong', DUTIES[r.bot][0]), make('small', whenName(r.at)), make('p', r.text));
    if (r.ideas.length) {
      const keys = make('div', '', 'actions');
      keys.append(...r.ideas.map((topic, i) => {
        const b = Object.assign(make('button', `Gawing video ang ${i + 1}`), { type: 'button' });
        b.addEventListener('click', () => list.during(b, async () => { await ask({ action: 'order', topics: [topic] }); say('Nasa pila na ng 24/7. Hindi ito kusang ipo-post.'); changed(); }));
        return b;
      }));
      words.append(keys);
    }
    li.append(face, words);
    return li;
  }
  function show() {
    if (!office) return;
    const next = nextAuto(autos);
    $('autoLine').hidden = !office.on && !next;
    $('autoLine').replaceChildren(...[office.on && `Awtomatiko ang opisina. Susunod na ulat: ${whenName(office.next)}`, next && `Susunod na video: ${next.name}, ${whenName(next.next)}`].filter(Boolean).map((text) => Object.assign(document.createElement('span'), { textContent: text })));
    $('toAuto').classList.toggle('on', office.on || Boolean(next));
    $('officeOn').checked = office.on;
    $('dutyHour').value = String(office.hour);
    for (const box of $('dutyList').querySelectorAll('input')) box.checked = office.duties[box.value];
    list.show(autos);
    $('autoNone').hidden = autos.length > 0;
    const reports = [...office.reports].reverse();
    $('reportNone').hidden = reports.length > 0;
    $('reports').replaceChildren(...reports.slice(0, 12).map(report));
    log(office.reports.map((r) => ({ id: `r${r.at}${r.bot}`, bot: r.bot, from: 'Awtomatikong opisina', at: r.at, state: r.bad ? 'bad' : 'done', text: r.text.split('\n')[0] })));
    changed(autos);
  }
  // What the bots found since the last visit is said in the chat, the oldest first.
  function news() {
    const fresh = office.reports.filter((r) => r.at > seen);
    if (!fresh.length) return;
    seen = Math.max(...fresh.map((r) => r.at));
    try { localStorage.setItem(SEEN, String(seen)); } catch { /* they are told again */ }
    for (const r of fresh.slice(-4)) tell(r);
  }
  async function load() {
    const got = await ask({ action: 'office' });
    if (!Array.isArray(got?.office?.reports)) return; // an answer that is not complete changes nothing
    office = got.office;
    autos = Array.isArray(got.autos) ? got.autos : [];
    show();
    news();
  }
  // What the page is about is not asked here: it stands in the Settings or in the Trend research of Nodes already.
  const nicheNow = () => { let own = ''; try { own = readMine().niche || JSON.parse(localStorage.getItem('editor-nodes') || '{}').nodes?.find((n) => n.type === 'trend' && n.values?.niche?.trim())?.values.niche || ''; } catch { /* unreadable */ } return String(own || office?.niche || '').trim().slice(0, 200); };
  const values = () => ({ on: $('officeOn').checked, hour: Number($('dutyHour').value), niche: nicheNow(), duties: Object.fromEntries([...$('dutyList').querySelectorAll('input')].map((b) => [b.value, b.checked])) });
  async function save() {
    office = (await ask({ action: 'officeSave', office: values() })).office;
    show();
  }
  const during = (el, run) => list.during(el, async () => { try { await run(); } catch (error) { show(); throw error; } });
  $('officeOn').addEventListener('change', () => during($('officeOn'), async () => { await save(); say(office.on ? `Naka-on na. Unang ulat: ${whenName(office.next)}. ${autos.some((a) => a.on) ? 'Puwedeng patay ang phone at PC.' : 'Para gumawa rin ng video, pindutin ang I-on sa automation sa ibaba.'}` : 'Naka-off na ang awtomatikong opisina. Hindi kasama rito ang mga automation ng Nodes.'); }));
  for (const id of ['dutyHour', 'dutyList']) $(id).addEventListener('change', () => during($(id), async () => { await save(); say('Na-save.'); }));
  $('dutyNow').addEventListener('click', () => during($('dutyNow'), async () => { say('Nag-iikot na ang mga bot. Sandali lang…'); if (nicheNow() !== office?.niche) await save(); office = (await ask({ action: 'officeNow' })).office; show(); news(); say('Tapos na ang mga bot. Nasa ibaba ang ulat nila, at nasa Bot chat din.'); $('reports').scrollIntoView({ block: 'nearest' }); }));
  async function open() {
    if (!await ready()) return;
    say('');
    if (!$('autoDialog').open) $('autoDialog').showModal();
    if (!office) say('Kinukuha…');
    await load().then(() => { if ((window.asWritten?.($('autoSay')) ?? $('autoSay').textContent) === 'Kinukuha…') say(''); }, (error) => say(error.message, true));
  }
  $('toAuto').addEventListener('click', open);
  $('autoLine').addEventListener('click', open);

  return {
    open, load,
    isOn: () => Boolean(office?.on),
    // What a bot will do by itself, in a few words; '' when nothing is planned.
    planOf(bot) {
      if (office?.on && office.duties[bot]) return `Kusang mag-uulat: ${whenName(office.next)}`;
      const a = nextAuto(autos.filter((x) => x.graph.nodes.some((n) => BOT_OF[n.type] === bot && isReady(x.graph, n))));
      return a ? `Automation: ${a.name}, ${whenName(a.next)}` : '';
    },
    facts() {
      const on = autos.filter((a) => a.on);
      return [office?.on ? `The office works by itself every day at ${office.hour}:00.` : 'The daily round of the office is off; the owner can switch it on with the button Automation.', on.length ? `Automations of videos: ${on.map((a) => `${a.name}, next ${whenName(a.next)}`).join('; ')}.` : 'There is no automation of videos.'].join(' ');
    },
    // An order from the chat, see autoIn() in orders.js. Returns what to say.
    async order({ off, topic, trend, days, hour }) {
      if (off) {
        await load();
        const on = autos.filter((a) => a.on);
        for (const a of on) autos = (await ask({ action: 'autoSave', auto: { ...a, on: false } })).list;
        if (office.on) office = (await ask({ action: 'officeSave', office: { ...office, on: false } })).office;
        show();
        return on.length ? `Opo, naka-off na ang ${on.map((a) => a.name).join(', ')} at ang araw-araw na ulat namin.` : 'Opo, naka-off na ang awtomatikong opisina.';
      }
      const graph = chain([trend ? ['trend'] : ['idea', { topic }], ['script'], ['toon'], ['effects'], ['music'], ['thumb'], ['post'], ['export']], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [5, 8]]);
      graph.nodes.forEach(applyMine);
      const name = trend ? 'Uso ngayon' : topic.slice(0, 40);
      autos = (await ask({ action: 'autoSave', auto: { id: newAutoId(), name, on: true, days, hours: [hour], topics: trend ? [] : [topic], refill: true, niche: topic || '', graph } })).list;
      show();
      const made = autos.at(-1);
      return `Opo! Kusa na kaming gagawa ng video ${trend ? 'tungkol sa uso' : `tungkol sa ${topic}`} ${days.length === 7 ? 'araw-araw' : `tuwing ${days.map((d) => DAYS[d]).join(', ')}`}, mga ${hourName(hour)}. Unang video: ${whenName(made.next)}.${trend ? '' : ' Kapag nagawa na ang paksang ito, ang Research bot ang maghahanap ng kaugnay na bago.'} Hindi namin ito ipo-post nang kusa.`;
    },
  };
}
