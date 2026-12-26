// What did well on the channel, and what those videos have in common. Counted from the numbers of YouTube, without AI. Pure.
const HOUR = 3600e3; const MANILA = 8 * HOUR;
const middle = (list) => { const s = [...list].sort((a, b) => a - b); const h = s.length / 2; return s.length ? (s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2) : 0; };
const LITTLE = new Set('ang mga may para kung nang sila siya niya nila kayo ako ikaw ito iyon yung dito hindi wala lang din rin pero kasi pag kapag bakit paano sino saan ano the and for with that this what when from you your his her was are not video shorts short part'.split(' '));
const DAYS = ['Linggo', 'Lunes', 'Martes', 'Miyerkules', 'Huwebes', 'Biyernes', 'Sabado'];
const local = (v) => new Date(Date.parse(v.at) + MANILA);
export const wordsIn = (title) => [...new Set(String(title).toLowerCase().replace(/#\S+/g, ' ').match(/[\p{L}]{4,}/gu) || [])].filter((w) => !LITTLE.has(w));
const lengthOf = (s) => (s <= 20 ? 'Hanggang 20 segundo' : s <= 40 ? '21 hanggang 40 segundo' : s <= 65 ? '41 hanggang 65 segundo' : s <= 180 ? '1 hanggang 3 minuto' : 'Mahigit 3 minuto');
const TRAITS = [
  ['Haba', (v) => [lengthOf(v.long)]], ['Araw', (v) => [DAYS[local(v).getUTCDay()]]], ['Oras', (v) => { const h = local(v).getUTCHours(); return [h < 6 ? 'Madaling-araw' : h < 11 ? 'Umaga' : h < 14 ? 'Tanghali' : h < 18 ? 'Hapon' : 'Gabi']; }],
  ['Title', (v) => [/\?/.test(v.title) && 'May tanong', /\d/.test(v.title) && 'May numero', v.title.length <= 40 ? 'Maikli, hanggang 40 letra' : 'Mahaba, higit 40 letra'].filter(Boolean)], ['Salita', (v) => wordsIn(v.title)],
];
// videos: { id, title, at, views, long, privacy }; reports: rows by video. Videos younger than two days are left out, because they still run.
export function findHits(videos, reports = [], now = Date.now()) {
  const old = videos.filter((v) => v.privacy === 'public' && now - Date.parse(v.at) > 48 * HOUR); const usual = middle(old.map((v) => v.views)); if (old.length < 4 || usual <= 0) return { enough: false, count: old.length, usual, hits: [], shared: [] };
  const of = (v) => reports.find((r) => r.video === v.id); const hits = [...old].sort((a, b) => b.views - a.views).slice(0, 3).filter((v) => v.views >= usual * 1.5).map((v) => { const r = of(v); return { v, times: v.views / usual, kept: r?.views >= 30 && r.engagedViews !== undefined ? Math.round((r.engagedViews / r.views) * 100) : null, watched: r?.views >= 30 && r.averageViewPercentage ? Math.round(r.averageViewPercentage) : null }; });
  const shared = [];
  for (const [kind, read] of TRAITS) {
    const groups = new Map(); for (const v of old) for (const name of read(v)) groups.set(name, [...(groups.get(name) || []), v]);
    const found = [...groups].filter(([, list]) => list.length >= (kind === 'Salita' ? 2 : 3) && list.length < old.length).map(([name, list]) => { const rest = middle(old.filter((v) => !list.includes(v)).map((v) => v.views)); return { kind, name, count: list.length, views: middle(list.map((v) => v.views)), times: middle(list.map((v) => v.views)) / Math.max(1, rest) }; }).filter((x) => x.times >= 1.3).sort((a, b) => b.times - a.times || b.count - a.count);
    shared.push(...found.slice(0, kind === 'Salita' ? 3 : 1));
  }
  return { enough: true, count: old.length, usual, hits, shared, sure: old.length >= 15 };
}
