// The tab "Linis" of the live editor: dead air with a list to choose from, words that can go, and everything at once.
import { clearDead, EARS, findDead } from './dead-air.js';
import { cutWords, slipsOf } from './reader.js';
import { totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const KIND = { quiet: 'Tahimik', black: 'Itim ang larawan', still: 'Nakatigil ang larawan' };
// Words that many people say without noticing; they can be right, so the owner decides.
const HABITS = ['ano', 'ayun', 'kumbaga', 'basta', 'bale', 'parang', 'diba', 'syempre', 'actually', 'basically', 'literally', 'like', 'okay', 'so'];
const plain = (word) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// editor(), clock(s), work(text, task): runs a slow task alone. free(): false while something runs. transcribe(): makes the words. cleanSound(): takes the noise away. changed(): the timeline has to be drawn again.
export function createCleaner({ editor, clock, work, free, tell, transcribe, cleanSound, changed }) {
  let dead = []; // { start, end, kind, on }
  let of = null; // the clips they were found in
  const say = (text, bad = false) => { $('deadSay').textContent = text; $('deadSay').classList.toggle('bad', bad); };
  const breath = () => Number($('deadBreath').value) / 100;
  const chosen = () => dead.filter((d) => d.on);
  const saved = (list) => list.reduce((n, d) => n + Math.max(0, d.end - d.start - breath() * 2), 0);
  const settings = () => ({ min: Number($('deadLong').value) / 10, drop: EARS[$('deadEar').value], pictures: $('deadPictures').checked });

  function draw() {
    const list = chosen();
    $('deadList').replaceChildren(...dead.map((d) => {
      const box = make('input', { type: 'checkbox', checked: d.on });
      box.addEventListener('change', () => { d.on = box.checked; draw(); changed(); });
      const hear = make('button', { type: 'button', textContent: 'Silipin' });
      hear.setAttribute('aria-label', `Silipin ang ${clock(d.start)}`);
      hear.addEventListener('click', () => { if (free()) editor().watch(Math.max(0, d.start - 0.7), d.end - d.start + 1.4); });
      return make('li', {}, make('label', { className: 'check' }, box, ` ${clock(d.start)}, ${(d.end - d.start).toFixed(1)}s. ${KIND[d.kind]}`), hear);
    }));
    $('deadWays').hidden = !dead.length;
    $('deadCut').disabled = $('deadFast').disabled = !list.length;
    $('deadCut').textContent = list.length ? `Alisin ang ${list.length}, bawas ${saved(list).toFixed(1)}s` : 'Alisin ang napili';
  }
  function forget() { if (!dead.length) return; dead = []; draw(); changed(); }
  async function look(signal) {
    const ed = editor();
    const { dead: found, heard } = await findDead(ed, { ...settings(), tell: say, signal });
    of = ed.clips;
    dead = found.map((d) => ({ ...d, on: d.kind !== 'still' })); // a picture that stands still is often meant so
    draw();
    changed();
    say(dead.length ? `${dead.length} dead air, ${dead.reduce((n, d) => n + d.end - d.start, 0).toFixed(1)} segundo lahat. Pula ang mga ito sa timeline.` : heard ? 'Walang nakitang dead air. Kung mayroon, bawasan ang haba o piliin ang Mas marami.' : 'Walang naririnig na boses sa video.');
    tell($('deadSay').textContent);
  }
  const mayCut = () => { if (!free()) return false; if (editor().voice) { say('May voice over na, at mawawala ito sa tiyempo. Alisin muna ang voice over sa tab na Tunog.', true); return false; } return true; };
  function clear(how) {
    if (!mayCut()) return;
    const list = chosen();
    const seconds = clearDead(editor(), list, how, breath());
    dead = [];
    draw();
    say(seconds > 0.05 ? `${how === 'cut' ? 'Inalis' : 'Pinabilis'} ang ${list.length} dead air. ${seconds.toFixed(1)} segundo ang nabawas. Mababawi ito sa Undo.` : 'Masyadong maikli ang mga ito para bawasan.');
    tell($('deadSay').textContent);
  }
  $('deadFind').addEventListener('click', () => work('Hinahanap ang dead air', look).catch((error) => say(error.message, true)));
  $('deadCut').addEventListener('click', () => clear('cut'));
  $('deadFast').addEventListener('click', () => clear('fast'));
  const showValues = () => { $('deadLongNow').textContent = `${(Number($('deadLong').value) / 10).toFixed(1)}s`; $('deadBreathNow').textContent = `${breath().toFixed(2)}s`; };
  $('deadLong').addEventListener('input', () => { showValues(); forget(); });
  $('deadBreath').addEventListener('input', () => { showValues(); draw(); });
  for (const id of ['deadEar', 'deadPictures']) $(id).addEventListener('change', forget);

  /* ---------- words ---------- */

  let list = null; // the captions that are shown
  let note = ''; // what was just taken out
  function drop(numbers, name) {
    const ed = editor();
    if (!mayCut() || !numbers.length) return;
    if (numbers.length >= ed.captions.flat().length) return void $('fillSay').replaceChildren('Matitira dapat kahit isang salita.');
    const seconds = cutWords(ed, numbers);
    note = $('fillSay').textContent = seconds > 0.01 ? `Naalis: ${name}, ${seconds.toFixed(1)} segundo. Mababawi ito sa Undo.` : 'Masyadong maikli ang mga ito para i-cut.';
    tell($('fillSay').textContent);
  }
  function words() {
    const ed = editor();
    if (ed.captions === list) return;
    list = ed.captions;
    const own = ed.captionsFrom === 'video' ? list.flat() : [];
    const said = own.map((w) => plain(w.word));
    const slips = slipsOf(own);
    const habits = HABITS.map((h) => [h, said.flatMap((w, i) => (w === h ? [i] : []))]).filter(([, at]) => at.length > 1);
    const button = (text, numbers, name) => { const b = make('button', { type: 'button', textContent: text }); b.addEventListener('click', () => drop(numbers, name)); return b; };
    $('fillMake').hidden = own.length > 0;
    $('fillList').replaceChildren(...(slips.length ? [button(`Uhm at inulit: ${slips.length}`, slips, `${slips.length} uhm o inulit`)] : []), ...habits.map(([h, at]) => button(`“${h}”: ${at.length}`, at, `${at.length} “${h}”`)));
    $('fillSay').textContent = note ? note : !own.length ? 'Kailangan muna ng transcript para mahanap ang mga "uhm" at inulit na salita.' : slips.length || habits.length ? 'Pindutin ang gusto mong alisin sa video.' : 'Malinis na: walang uhm o inulit na salita.';
    note = '';
  }
  $('fillMake').addEventListener('click', transcribe);

  /* ---------- everything ---------- */

  $('cleanAll').addEventListener('click', () => { if (mayCut()) work('Nililinis ang video', async (signal) => {
    const ed = editor();
    const before = totalOf(ed.clips);
    const did = [];
    await look(signal);
    const quiet = dead.filter((d) => d.kind !== 'still');
    if (quiet.length && clearDead(ed, quiet, 'cut', breath()) > 0.05) did.push(`${quiet.length} dead air`);
    dead = [];
    draw();
    const slips = ed.captionsFrom === 'video' ? slipsOf(ed.captions.flat()) : [];
    if (slips.length && slips.length < ed.captions.flat().length && cutWords(ed, slips) > 0.01) did.push(`${slips.length} uhm o inulit`);
    say('Nililinis ang ingay sa boses…');
    try { await cleanSound(); did.push('ingay sa boses'); } catch (error) { console.warn(error); }
    say(did.length ? `Naalis: ${did.join(', ')}. ${before.toFixed(1)}s naging ${totalOf(ed.clips).toFixed(1)}s.` : 'Malinis na ang video. Walang inalis.');
    tell($('deadSay').textContent);
  }).catch((error) => say(error.message, true)); });

  showValues();
  draw();
  return {
    show() { if (dead.length && editor().clips !== of) { dead = []; draw(); say('Nagbago ang video. Hanapin ulit ang dead air.'); } words(); },
    get marks() { return dead; }, // for the timeline
  };
}
