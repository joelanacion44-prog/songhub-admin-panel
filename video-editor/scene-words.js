// What a drawn scene is made of, with the names on the page. The script of the server, the chat and stage.js use the same lists.
export const PLACES = { home: 'Bahay', kitchen: 'Kusina', school: 'Paaralan', office: 'Opisina', market: 'Palengke', hospital: 'Ospital', street: 'Kalye', city: 'Lungsod', village: 'Baryo', farm: 'Bukid', forest: 'Gubat', mountain: 'Bundok', beach: 'Tabing-dagat', sea: 'Ilalim ng dagat', sky: 'Langit', space: 'Kalawakan', plain: 'Simpleng kulay' };
export const TIMES = { day: 'Umaga', sunset: 'Dapithapon', night: 'Gabi' };
export const WEATHERS = { clear: 'Maaliwalas', rain: 'Ulan', storm: 'Bagyo', snow: 'Niyebe', rainbow: 'Bahaghari' };
export const PEOPLE = { man: 'Lalaki', woman: 'Babae', boy: 'Batang lalaki', girl: 'Batang babae', grandfather: 'Lolo', grandmother: 'Lola', farmer: 'Magsasaka', cook: 'Kusinero', teacher: 'Guro', student: 'Estudyante', doctor: 'Doktor', worker: 'Manggagawa', nobody: 'Walang tao' };
export const ACTS = { talk: 'Nagsasalita', point: 'Nagtuturo', think: 'Nag-iisip', walk: 'Naglalakad', hold: 'May hawak', work: 'May ginagawa', cheer: 'Masaya', sad: 'Malungkot', surprised: 'Nagulat', together: 'Nag-uusap ang dalawa' };
export const LISTS = { place: PLACES, time: TIMES, weather: WEATHERS, who: PEOPLE, act: ACTS };
export const MOST_THINGS = 4;
// Only what is in the lists; own: chosen by the owner, so nothing is changed to suit the story.
export function cleanDraw(draw, own = false) {
  const show = (Array.isArray(draw?.show) ? draw.show : []).map((e) => String(e).trim()).filter((e) => e && e.length <= 16).slice(0, MOST_THINGS);
  return { show, ...Object.fromEntries(Object.entries(LISTS).map(([key, list]) => [key, Object.hasOwn(list, draw?.[key]) ? draw[key] : ''])), ...(own && { own }) };
}
