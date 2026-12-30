// The flop report on the YouTube page: which videos are weak, the one reason that weighs most, what to do about it, and how far the repair is. It never stays empty: when there is nothing to judge it says why and what comes next.
import { progressOf, rulesFrom } from './flop.js';
import { key, make } from './pins.js';
import { whole } from './yt-charts.js';
import { goRoom } from './yt-plus.js';

const DOWN = ['bagsak', 'freeze', 'mahina']; const NAMES = { bagsak: 'Bagsak', freeze: 'Naka-freeze', mahina: 'May aayusin' };
// The reason that weighs most comes first. what: in one line; todo: what the new version does about it.
export const CAUSES = [
  ['swipe', 'Nag-swipe agad ang karamihan', 'Palitan ang unang segundo: ipakita agad ang pinakamatinding sandali, walang pasakalye.'],
  ['bitin', 'Umalis sila sa gitna', 'Maglagay ng bagong pasabog bago ang segundong iniwan nila.'],
  ['haba', 'Masyadong mahaba', 'Paikliin. Bawat eksena ay dapat may bagong nangyayari.'],
  ['abot', 'Kaunti ang pinakitaan ng YouTube', 'Palitan ang title para mas nakakahinto, at gumawa ng mas malakas na bersyon.'],
  ['freeze', 'Tumigil na itong ipakita', 'Subukan ang bagong title. Kapag hindi gumalaw, bagong bersyon na.'],
];
export const causeOf = (v) => CAUSES.find(([id]) => v.problems?.some((p) => p.id === id)) || null;
export const downOf = (state) => (state?.videos || []).filter((v) => DOWN.includes(v.level)).sort((a, b) => DOWN.indexOf(a.level) - DOWN.indexOf(b.level) || a.views - b.views);
// How far the repair of a video is: [title, new version, result], each 'done', 'now' or ''.
export const stepsOf = (v) => [v.state === 'fixed' || v.state === 'kept' ? 'done' : v.state === 'plan' ? 'now' : '', v.remade ? 'done' : '', v.result !== undefined ? 'done' : v.state === 'fixed' || v.remade ? 'now' : ''];
// Why there is nothing to judge, or null: [what, why, buttons].
export function emptyOf(state) {
  if (!state) return ['Binabasa ang report…', '', []]; if (state.trouble) return ['Hindi mabasa ang YouTube', state.trouble, ['look', 'settings']]; if (state.mode === 'off') return ['Naka-off ang bantay', 'Hindi sinusuri ang mga video habang naka-off ito. I-on para makita ang report. Magtatanong muna ito bago may palitan.', ['on']];
  if (!state.last) return ['Hindi pa nasusuri ang channel', 'Pindutin ang Suriin ngayon para mabasa ang mga video mo.', ['look']];
  if (!state.videos.length) return ['Walang public na video sa channel', `Ito ang sinasabi ng YouTube ngayon tungkol sa ${state.name ? `“${state.name}”` : 'channel na nakakonekta'}. Kaya walang mahusgahan ang report.${state.hidden?.length || state.gone?.length ? ' Nasa ibaba ang mga dating video.' : ' Kung may video ka sa ibang channel, iyon ang i-connect sa Settings.'}`, ['make', 'studio', 'settings', 'look']];
  if (!downOf(state).length) return ['Walang bagsak ngayon', state.videos.some((v) => ['bago', 'hintay'].includes(v.level)) ? 'May bagong video na hinihintay pa ang numbers. Huhusgahan ito pagkalipas ng 24 oras.' : 'Maayos ang lahat ng video na nasuri.', ['look']]; return null;
}
const out = (text, href) => Object.assign(make('a', text, 'button'), { href, target: '_blank', rel: 'noopener noreferrer' }); const page = (text, href, main = '') => Object.assign(make('a', text, `button ${main}`.trim()), { href });
const gauge = (name, value, goal, text) => { const d = make('div', '', `fr-gauge${value >= goal ? ' good' : ''}`); const bar = make('i'); bar.style.setProperty('--long', `${Math.min(100, Math.max(0, value))}%`); bar.style.setProperty('--goal', `${goal}%`); bar.setAttribute('aria-hidden', 'true'); d.append(make('span', name), make('b', `${value}%`), bar, make('small', text)); return d; };
const face = (v) => Object.assign(make('img'), { src: `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg`, alt: '', loading: 'lazy', width: 160, height: 90 });

// act(what, id, words, done), look(), turnOn(), tell(text, bad), open(id) => function or nothing.
export function flopReport({ act, look, turnOn, tell, open }) {
  const el = make('div', '', 'fr'); const brief = make('section', '', 'yt-card wide fr-brief'); brief.hidden = true; const say = make('p', '', 'fr-say'); say.setAttribute('role', 'status');
  const buttons = { look: (only) => key('Suriin ngayon', look, only ? 'primary' : ''), on: () => key('I-on ang bantay', turnOn, 'primary'), settings: () => page('Buksan ang Settings', 'settings.html#accounts'), studio: () => out('Tingnan sa YouTube Studio', 'https://studio.youtube.com/'), make: () => page('Gumawa ng video', 'nodes.html', 'primary') };
  const claude = (v) => key('Ipagawa kay Claude', async () => { const ask = `Gamitin ang Eksena. Ayusin mo ang bagsak kong video na “${v.title}”. Tingnan muna ang my_flops, sabihin kung bakit bumagsak, tapos gumawa ng mas malakas na bagong bersyon na buo ang wakas. Huwag munang i-post.`; try { await navigator.clipboard.writeText(ask); tell('Nakopya na ang utos. I-paste mo ito kay Claude.'); } catch { prompt('Kopyahin ang utos at i-paste kay Claude:', ask); } });
  const again = (v, main = '') => key('Gumawa ng bagong bersyon', () => { if (confirm('Ipagawa sa 24/7 ang bagong bersyon? Hindi ito ipo-post hangga’t hindi mo tinitingnan.')) act('remake', v.id, 'Inilalagay sa 24/7…', 'Nasa pila na ng 24/7. Tingnan doon kapag tapos na.'); }, main);
  function one(v, n) {
    const li = make('li', '', `is-${v.level}`); const cause = causeOf(v); const top = make('div', '', 'fr-top'); const words = make('div', '', 'fr-words'); const first = make('div', '', 'yt-guard-head'); first.append(make('b', NAMES[v.level], 'yt-level'), ...(n === 0 ? [make('span', 'Unahin ito', 'fr-first')] : []));
    words.append(first, make('strong', v.title), make('small', `${whole(v.views)} views${v.usual ? `, ${whole(v.usual)} ang karaniwan mo` : ''}`)); top.append(face(v), words); li.append(top);
    if (Number.isFinite(v.kept) || Number.isFinite(v.watched)) { const row = make('div', '', 'fr-gauges'); if (Number.isFinite(v.kept)) row.append(gauge('Hindi agad nag-swipe', v.kept, 60, 'Dapat 60% pataas')); if (Number.isFinite(v.watched)) row.append(gauge('Napanood', v.watched, 65, 'Dapat 65% pataas')); li.append(row); }
    if (cause) { const why = make('div', '', 'fr-why'); const list = make('ul'); list.append(...v.problems.map((p) => make('li', p.text))); why.append(make('h5', `Bakit: ${cause[1]}`), list, make('h5', 'Ang gagawin'), make('p', cause[2])); li.append(why); }
    const steps = make('ol', '', 'fr-steps'); const at = stepsOf(v); const texts = [v.state === 'fixed' ? 'Napalitan na ang title' : v.state === 'kept' ? 'Malakas na ang title' : v.state === 'plan' ? 'May handang title' : 'Title', v.remade ? 'Ipinagawa na ang bagong bersyon' : 'Bagong bersyon', v.result === undefined ? 'Resulta' : v.result > 0 ? `+${whole(v.result)} views` : 'Walang nadagdag']; steps.append(...texts.map((t, i) => { const s = make('li', t, at[i]); if (at[i] === 'done') s.append(make('span', ', tapos', 'sr')); return s; })); li.append(steps);
    const row = make('div', '', 'actions'); if (v.state === 'plan' && v.plan) { const p = make('p', '', 'yt-new'); p.append('Bagong title: ', make('b', v.plan.title)); li.append(p); row.append(key('Gamitin sa YouTube', () => { if (confirm(`Palitan ang title, unang linya ng description at tags sa YouTube?\n\n${v.plan.title}`)) act('fix', v.id, 'Ipinapadala sa YouTube…', 'Napalitan na sa YouTube.'); }, 'primary')); } else if (!['fixed', 'kept', 'undone', 'sending'].includes(v.state)) row.append(key('Ayusin ang title', () => act('plan', v.id, 'Gumagawa ang AI ng 6 na title at pinipili ang pinakamalakas…', 'Tapos na. Tingnan ang resulta sa video.'), 'primary'));
    if (v.why && v.state !== 'fixed') li.append(make('p', v.why, 'bad')); if (v.remade) row.append(page('Tingnan sa 24/7', 'box.html')); else row.append(again(v, ['fixed', 'kept', 'undone'].includes(v.state) ? 'primary' : ''), claude(v)); const see = open(v.id); if (see) row.append(key('Tingnan ang numbers', see)); li.append(row); return li;
  }
  const lost = (title, about, list, more) => { const box = make('div', '', 'fr-lost'); const ul = make('ul'); ul.append(...list.map((v) => { const li = make('li'); const words = make('div'); words.append(make('strong', v.title || 'Video na hindi na alam ang title'), make('small', `${whole(v.views)} views${Number.isFinite(v.kept) ? `, ${v.kept}% ang hindi agad nag-swipe` : ''}${causeOf(v) ? `. ${causeOf(v)[1]}` : ''}`)); li.append(words, ...more(v)); return li; })); box.append(make('h4', title), make('p', about, 'yt-about'), ul); return box; };
  function draw(state, said = ['', false]) {
    say.textContent = said[0]; say.classList.toggle('bad', said[1]); const parts = [say]; const none = emptyOf(state); const down = state && state.mode !== 'off' ? downOf(state) : [];
    if (none) { const box = make('div', '', 'fr-none'); const row = make('div', '', 'actions'); row.append(...none[2].map((id) => buttons[id](none[2][0] === 'look'))); box.append(make('h4', none[0]), ...(none[1] ? [make('p', none[1])] : []), ...(row.children.length ? [row] : [])); parts.push(box); }
    if (down.length) {
      const r = rulesFrom(state.videos); const tiles = make('dl', '', 'fr-tiles'); const tile = (name, value, about) => { const d = make('div'); d.append(make('dt', name), make('dd', value), make('small', about)); tiles.append(d); }; const main = CAUSES.map((c) => [c, down.filter((v) => causeOf(v) === c).length]).sort((a, b) => b[1] - a[1])[0];
      tile('Kailangang ayusin', `${down.length} sa ${state.videos.length}`, 'na video'); if (main[1] > 1 || (main[1] && down.length === 1)) tile('Pinakamadalas na dahilan', main[0][1], `sa ${main[1]} na video`); if (r.measured) tile('Umaalis sila', `ika-${r.cliff[0]} hanggang ${r.cliff[1]}`, 'segundo ng video'); tile('Haba ng bagong bersyon', `${r.seconds[0]} hanggang ${r.seconds[1]}`, 'segundo'); parts.push(tiles);
      const got = progressOf(state.videos); if (got) parts.push(make('p', `Mula nang gumawa ng bagong bersyon (${got.count} video): hindi agad nag-swipe ${got.before.kept}% naging ${got.after.kept}%${got.before.watched !== null && got.after.watched !== null ? `, napanood ${got.before.watched}% naging ${got.after.watched}%` : ''}.`, 'yt-about'));
      const ul = make('ul', '', 'fr-list'); ul.append(...down.slice(0, 5).map(one)); parts.push(ul); if (down.length > 5) { const more = make('details'); const rest = make('ul', '', 'fr-list'); rest.append(...down.slice(5).map((v) => one(v, 9))); more.append(make('summary', `Iba pang ${down.length - 5} video`), rest); parts.push(more); }
    }
    if (state?.hidden?.length) parts.push(lost('Hindi public', 'Nasa channel pa ang mga ito, pero hindi makikita ng mga tao. Ikaw ang magpapalit nito sa YouTube Studio.', state.hidden, (v) => [out('Buksan sa Studio', `https://studio.youtube.com/video/${encodeURIComponent(v.id)}/edit`)]));
    if (state?.gone?.length) parts.push(lost('Wala na sa YouTube', 'Dating nasa channel. Hindi ito tinanggal ng site. Puwede pang gawan ng bago at mas malakas na bersyon ang may title.', state.gone, (v) => (v.remade ? [page('Tingnan sa 24/7', 'box.html')] : v.title ? [again(v)] : [])));
    if (state?.last) { const foot = make('div', '', 'fr-foot'); foot.append(make('small', `Huling suri: ${new Date(state.last).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}`), ...(none ? [] : [key('Suriin ngayon', look)])); parts.push(foot); } el.replaceChildren(...parts);
    const weak = down.length ? `${down.length} video ang kailangang ayusin` : none && state && !['Walang bagsak ngayon'].includes(none[0]) ? none[0] : ''; brief.hidden = !weak; brief.replaceChildren(make('h3', weak), make('p', down.length ? `Unahin: ${down[0].title}${causeOf(down[0]) ? `. ${causeOf(down[0])[1]}.` : ''}` : none?.[1] || ''), key('Buksan ang Flop report', () => goRoom('flop'), 'primary'));
  }
  return { el, brief, draw, tell: (t, bad = false) => { say.textContent = t; say.classList.toggle('bad', bad); } };
}
