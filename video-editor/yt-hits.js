// "Ano ang pumatok" on the YouTube page: the best videos, what they share, and a button that puts the next one on the calendar.
import { findHits } from './hits.js';
import { make } from './pins.js';
import { brief } from './yt-charts.js';

const times = (n) => `${n >= 10 ? Math.round(n) : n.toFixed(1)}×`;
export function hitsPart(data, card, open) {
  const h = findHits(data.videos, data.parts.videos || [], data.read || Date.now()); const inside = [];
  if (!h.enough) return card('Ano ang pumatok', '', make('p', `Kailangan ng 4 na public na video na mahigit 2 araw na. ${h.count} pa lang ang mayroon.`, 'yt-none'));
  if (h.hits.length) { const list = make('ol', '', 'hits'); for (const { v, times: t, kept, watched } of h.hits) {
    const li = make('li'); const words = make('div'); const name = make('strong', v.title); name.translate = false; const facts = make('small', [`${brief(v.views)} views`, kept !== null && `${kept}% ang hindi nag-swipe`, watched !== null && `${watched}% ang napanood`].filter(Boolean).join(', ')); words.append(name, facts); const row = make('div', '', 'actions');
    const next = Object.assign(make('a', 'Gawan ng kasunod', 'button primary'), { href: `calendar.html#idea=${encodeURIComponent(`Kasunod ng “${v.title.replace(/#\S+/g, '').trim()}”: bagong pangyayari sa parehong paksa`.slice(0, 300))}` }); const see = make('button', 'Detalye'); see.type = 'button'; see.addEventListener('click', () => open(v)); row.append(next, see); words.append(row);
    li.append(Object.assign(make('img'), { src: v.picture, alt: '', loading: 'lazy' }), make('b', times(t), 'hit-times'), words); list.append(li); } inside.push(list); } else inside.push(make('p', `Halos pare-pareho ang mga video: wala pang umabot sa 1.5 beses ng karaniwan (${brief(h.usual)} views).`, 'yt-none'));
  if (h.shared.length) { const list = make('ul', '', 'traits'); for (const s of h.shared) { const li = make('li'); const bar = make('i'); bar.style.setProperty('--part', `${Math.min(100, (s.times / Math.max(...h.shared.map((x) => x.times))) * 100)}%`); const name = make('strong', s.name); if (s.kind === 'Salita') name.translate = false; li.append(make('span', s.kind), name, make('b', times(s.times)), bar, make('small', `${s.count} video, ${brief(s.views)} views ang gitna`)); list.append(li); } inside.push(make('h4', 'Pagkakapareho ng mga pumatok'), list); }
  inside.push(make('p', h.sure ? 'Kumpara ito sa ibang video ng channel mo. Hindi ito patunay na iyon ang dahilan.' : `${h.count} video pa lang ang pinagbatayan, kaya hula pa ito. Lilinaw ito kapag umabot sa 15.`, 'yt-none'));
  const c = card('Ano ang pumatok', `Kumpara sa karaniwang video mo, ${brief(h.usual)} views.`, ...inside); c.classList.add('wide'); return c;
}
