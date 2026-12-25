// The guard of the uploads on the YouTube page: how each video does, what was repaired, and what the next scripts learn from it.
import { key, make } from './pins.js';
import { askBox } from './publish.js';
import { whole } from './yt-charts.js';

const LEVELS = { bagsak: 'Bagsak', freeze: 'Naka-freeze', mahina: 'May aayusin', ayos: 'Maayos', bago: 'Bago pa', hintay: 'Hinihintay ang numbers' };
const AGAIN = [['review', 'Kusang gawin sa 24/7, titingnan ko muna'], ['post', 'Kusang gawin at i-post sa YouTube'], ['off', 'Huwag gumawa']];
const MODES = [['auto', 'Kusang ayusin'], ['ask', 'Itanong muna'], ['off', 'Patay']];
let state = null; let looked = false;
export function guardPart(card, open) {
  const inside = make('div', '', 'yt-guard'); const say = make('p'); say.setAttribute('role', 'status'); const tell = (t, bad = false) => { say.textContent = t; say.classList.toggle('bad', bad); };
  const send = async (values, words, done = '') => { tell(words); for (const b of inside.querySelectorAll('button,input')) b.disabled = true; try { state = await askBox(values); tell(done); } catch (error) { tell(error.message, true); } draw(); };
  const act = (what, video, words, done) => send({ action: 'bantayDo', what, video }, words, done);
  function row(v) {
    const li = make('li', '', `is-${v.level}`); const head = make('div', '', 'yt-guard-head'); head.append(make('b', LEVELS[v.level] || v.level, 'yt-level'), make('strong', v.title)); li.append(head, make('small', `${whole(v.views)} views${v.kept === null || v.kept === undefined ? '' : `, ${v.kept}% ang hindi agad nag-swipe`}${v.watched === null || v.watched === undefined ? '' : `, ${v.watched}% ang napanood`}`));
    if (v.problems.length) { const ul = make('ul'); ul.append(...v.problems.map((p) => make('li', p.text))); li.append(ul); } else if (v.level === 'bago') li.append(make('p', 'Huhusgahan pagkalipas ng 24 oras.'));
    const row2 = make('div', '', 'actions');
    if (v.plan && v.state === 'plan') { const p = make('p', '', 'yt-new'); p.append('Bagong title: ', make('b', v.plan.title)); li.append(p); row2.append(key('Gamitin sa YouTube', () => { if (confirm(`Palitan ang title, unang linya ng description at tags sa YouTube?\n\n${v.plan.title}`)) act('fix', v.id, 'Ipinapadala sa YouTube…', 'Napalitan na sa YouTube.'); }, 'primary')); }
    if (v.past?.length) li.append(make('p', `Hindi umangat sa: ${v.past.map((x) => `“${x.title}” (+${whole(Math.max(0, x.gained))} views)`).join(', ')}. Sinusubukan ang iba.`, 'yt-about'));
    if (v.state === 'fixed') { li.append(make('p', `Naayos na ng AI ang title${v.old ? `. Dati: ${v.old}` : ''}. ${v.result === undefined ? 'Titingnan ang epekto pagkalipas ng 2 araw.' : v.result > 0 ? `+${whole(v.result)} views mula noon.` : 'Walang nadagdag na views mula noon.'}`)); if (v.old) row2.append(key('Ibalik ang dati', () => { if (confirm('Ibalik ang dating title, description at tags sa YouTube?')) act('undo', v.id, 'Ibinabalik…', 'Naibalik na ang dati.'); })); }
    if (v.state === 'undone') li.append(make('p', 'Ibinalik mo ang dati. Hindi na ito gagalawin.')); if (v.state === 'sending') li.append(make('p', 'Ipinapadala sa YouTube.')); if (v.why && v.state !== 'fixed') li.append(make('p', v.why, 'bad'));
    if (['bagsak', 'mahina', 'freeze'].includes(v.level)) { if (v.remade) { const a = Object.assign(make('a', 'Tingnan sa 24/7'), { href: 'box.html' }); const p = make('p', v.posts ? 'Ginagawa ang mas malakas na bersyon, at kusa itong ipo-post. ' : 'Ginagawa ang mas malakas na bersyon. Tingnan mo muna bago i-post. '); p.append(a); li.append(p); } else row2.append(key('Gumawa ng mas malakas na bersyon', () => { if (confirm('Ipagawa sa 24/7 ang bagong bersyon? Hindi ito ipo-post hangga’t hindi mo tinitingnan.')) act('remake', v.id, 'Inilalagay sa 24/7…', 'Nasa pila na ng 24/7. Tingnan doon kapag tapos na.'); })); }
    const see = open(v.id); if (see) row2.append(key('Tingnan', see)); if (row2.children.length) li.append(row2); return li;
  }
  // The whole channel: do views and subscribers still move, and what is done about it.
  function still(f) {
    const box = make('div', '', 'yt-freeze'); const names = { gumagalaw: 'Gumagalaw', freeze: 'Naka-freeze', nagbibilang: 'Nagbibilang pa' }; const one = (name, x, unit) => { const d = make('div', '', `is-${x.state}`); d.append(make('span', name), make('b', names[x.state]), make('small', x.gained === null ? `Kailangan ng ${x.days} araw na bilang.` : `${x.gained > 0 ? '+' : ''}${whole(x.gained)} ${unit} sa huling ${x.days} araw`)); return d; };
    box.append(one('Views', f.views, 'views'), one('Subscriber', f.subs, 'subscriber')); const frozen = f.views.state === 'freeze' || f.subs.state === 'freeze'; const made = f.episode && Date.now() - f.episode < 7 * 86400e3;
    const p = make('p', made ? `${f.posts ? 'Ginagawa ang bagong episode, at kusa itong ipo-post.' : 'May bagong episode na ipinagawa sa 24/7. Tingnan at i-post ito.'} ` : !frozen ? 'Binabantayan bawat oras.' : state.mode !== 'auto' ? 'Piliin ang Kusang ayusin para kumilos ang anti-freeze.' : state.again === 'off' ? 'Bagong title lang ang susubukan. Para gumawa rin ng bagong episode, baguhin ang pagpipilian sa ibaba.' : 'Papalitan ang title ng mga huminto. Kapag 2 araw nang walang bagong upload, kusang gagawa ang 24/7 ng bagong episode.');
    if (made) p.append(Object.assign(make('a', 'Buksan ang 24/7'), { href: 'box.html' })); const wrap = make('div', '', 'yt-still'); wrap.append(make('h4', 'Anti-freeze'), box, p); return wrap;
  }
  function draw() {
    if (!state) { inside.replaceChildren(say); return; }
    const modes = make('div', '', 'yt-days'); modes.setAttribute('role', 'group'); modes.setAttribute('aria-label', 'Paano aayusin'); const also = make('select'); also.append(...AGAIN.map(([id, t]) => new Option(t, id))); also.value = state.again; const save = (mode) => send({ action: 'bantayDo', what: 'mode', mode, again: also.value }, 'Sine-save…', 'Na-save.');
    modes.append(...MODES.map(([id, t]) => { const b = key(t, () => save(id)); b.setAttribute('aria-pressed', String(state.mode === id)); return b; })); also.addEventListener('change', () => { if (also.value === 'post' && !confirm('Kusang ipo-post sa YouTube, public, ang bagong bersyon ng mga bagsak na video, nang hindi mo muna nakikita. Ituloy?')) { also.value = state.again; return; } save(state.mode); }); const label = make('label', 'Bagong video kapag may bagsak o naka-freeze (hanggang 1 bawat araw, 3 bawat linggo)', 'yt-also'); label.append(also); label.hidden = state.mode !== 'auto';
    const top = make('div', '', 'yt-guard-top'); top.append(modes, key('Suriin ngayon', look)); const parts = [top, make('p', { auto: 'Lahat ng bagsak o naka-freeze, luma man o bago, ay kusang inaayos: bagong title, unang linya ng description at tags. Kapag hindi umangat pagkalipas ng 2 araw, ibang title naman ang susubukan, hanggang 3 beses. Puwede mong ibalik ang dati.', ask: 'Maghahanda lang ito ng bagong title. Ikaw ang pipindot bago mapalitan sa YouTube.', off: 'Hindi nagbabantay at hindi natututo ang script.' }[state.mode], 'yt-about'), label, say, ...(state.freeze && state.mode !== 'off' ? [still(state.freeze)] : [])];
    if (state.lessons.length && state.mode !== 'off') { const ul = make('ul', '', 'yt-lessons'); ul.append(...state.lessons.map((l) => make('li', l.text))); parts.push(make('h4', 'Kusang ilalagay sa susunod na mga script'), ul); }
    if (state.videos.length) { const ul = make('ul', '', 'yt-guarded'); const rows = state.videos.map(row); ul.append(...rows.slice(0, 5)); parts.push(make('h4', 'Bawat upload'), ul); if (rows.length > 5) { const more = make('details'); const rest = make('ul', '', 'yt-guarded'); rest.append(...rows.slice(5)); more.append(make('summary', `Iba pang ${rows.length - 5} video`), rest); parts.push(more); } }
    if (state.weekly) parts.push(make('h4', 'Lingguhang ulat'), make('p', state.weekly.text));
    if (state.last) parts.push(make('small', `Huling tingin: ${new Date(state.last).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}. Inuulit bawat oras.`)); inside.replaceChildren(...parts);
  }
  const look = () => send({ action: 'bantayLook' }, 'Sinusuri ang bawat video…', 'Tapos na ang pagsusuri.');
  draw(); if (!looked) { looked = true; askBox({ action: 'bantayState' }).then((s) => { if (!s.videos) throw new Error('Hindi nabasa ang bantay. Subukan ulit mamaya.'); state = s; draw(); if (!s.last && s.mode !== 'off') look(); }).catch((error) => { looked = false; tell(error.message, true); }); }
  const c = card('Bantay sa bawat upload', '', inside); c.classList.add('wide'); return c;
}
