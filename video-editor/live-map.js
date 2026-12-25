// The map with its views: the earth, the Philippines and the streets. Used on the home page of the owner and on the Control page.
import { createGlobe, TONES } from './globe.js';
import { createStreet } from './street.js';
import { createTown } from './town.js';
import { cityOf, make, mapsLink, spotOf, when } from './pins.js';

// open(id): a house of the drawn town was tapped.
export function createMap(home, open = () => {}) {
  const views = make('div', '', 'map-views'); const spot = make('div', '', 'spot'); spot.hidden = true; spot.setAttribute('role', 'status');
  views.innerHTML = '<button type="button" data-view="world" aria-pressed="true">Mundo</button><button type="button" data-view="ph" aria-pressed="false">Pilipinas</button><button type="button" data-view="town" aria-pressed="false">Mga bahay</button><button type="button" data-view="street" aria-pressed="false" hidden>Kalye</button><button type="button" data-view="in" aria-label="Lumapit">+</button><button type="button" data-view="out" aria-label="Lumayo">−</button>';
  const by = (name) => views.querySelector(`[data-view=${name}]`); home.append(views, spot);
  let globe = null; let street = null; let town = null; let users = []; let places = []; let mode = 'world'; let sign = ''; let had = false;
  function choose(pin) {
    const shut = make('button', '×', 'spot-close'); shut.type = 'button'; shut.setAttribute('aria-label', 'Isara'); shut.addEventListener('click', () => { spot.hidden = true; });
    const list = make('ul'); list.append(...pin.list.slice(0, 12).map((d) => { const li = make('li'); li.style.setProperty('--tone', TONES[d.tone]); li.append(make('strong', d.what), make('small', `${when(d.at)}${d.n > 1 ? `, ${d.n} beses` : ''}${d.ip ? `, IP ${d.ip}` : ''}`)); if (d.gps) li.append(make('small', `GPS: nasa loob ng ${d.gps.within > 999 ? `${(d.gps.within / 1000).toFixed(1)} km` : `${d.gps.within} metro`}`)); return li; }));
    const acts = make('div', '', 'actions'); if (pin.list.some((d) => d.gps)) { const b = make('button', 'Tingnan ang kalye', 'primary'); b.type = 'button'; b.addEventListener('click', () => { view('street'); street.focus(pin); spot.hidden = true; }); const d = pin.list.find((x) => x.gps); const real = make('button', 'Mga bahay sa paligid', 'primary'); real.type = 'button'; real.addEventListener('click', () => view('town', { ...d.gps, name: d.name || 'Narito' })); b.className = ''; acts.append(real, b); } acts.append(mapsLink(pin));
    spot.replaceChildren(shut, make('h3', cityOf(pin.list[0])), list, acts); spot.hidden = false;
  }
  try { globe = createGlobe(home, choose); } catch (error) { console.warn(error); home.classList.add('flat'); }
  const exact = () => places.filter((p) => p.list.some((d) => d.gps));
  function view(to, near = null) {
    mode = to; globe?.pause(['town', 'street'].includes(to)); for (const b of views.querySelectorAll('[aria-pressed]')) b.setAttribute('aria-pressed', b.dataset.view === to); spot.hidden = true;
    if (to === 'town') { try { town ||= createTown(home, (u) => open(u.id)); } catch (error) { console.warn(error); by('town').hidden = true; return view('street'); } home.append(views, spot); street?.show(false); town.set(users); town.show(true, near); return undefined; }
    town?.show(false);
    if (to === 'street') { street ||= createStreet(home); home.append(views, spot); street.set(exact()); street.show(true); if (exact()[0]) street.focus(exact()[0]); } else { street?.show(false); globe?.view(to); }
    return undefined;
  }
  views.addEventListener('click', (e) => { const to = e.target.dataset.view; if (!to) return; if (to === 'in' || to === 'out') (mode === 'street' ? street : mode === 'town' ? town : globe)?.near(to === 'in' ? 0.75 : 1.33); else view(to); });
  return {
    works: Boolean(globe), view, choose,
    // users: [{ id, name, live, at }], one house each
    people(list) { users = list; town?.set(list); },
    set(list) { // drawn again only when something is different, so that the map does not jump while it is live
      const now = JSON.stringify(list.map((p) => [p.lat, p.lon, p.title, p.tone, p.n])); places = list; by('street').hidden = !exact().length; if (mode === 'street' && !exact().length) view('ph'); if (now === sign) return; const first = !had && list.length > 0; had ||= first; sign = now; globe?.set(list); street?.set(exact());
      if (first && mode === 'world' && list.every((s) => s.lat > 4 && s.lat < 21.5 && s.lon > 116 && s.lon < 127.5)) view('ph');
    },
    focus(pin) { if (mode === 'town' || (mode === 'street' && !pin.list.some((d) => d.gps))) view('ph'); if (mode === 'street') street.focus(pin); else globe?.focus(pin); choose(pin); },
    pinOf: (id) => places.find((p) => p.list.some((d) => d.id === id && spotOf(d))),
  };
}
