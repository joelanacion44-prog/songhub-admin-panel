// Copied styles of two places as one list, for the pages and for the server. at: when a style was last changed; made: when it was copied.
export const MOST_STYLES = 20;
const MOST_GONE = 60;
// a and b: { styles, gone: [{ name, at }] }. Of the same name the newest one stays; one that was removed later than it was changed goes.
export function mergeStyles(a, b) {
  const gone = new Map();
  for (const g of [...a.gone, ...b.gone]) gone.set(g.name, Math.max(g.at, gone.get(g.name) || 0));
  const kept = new Map();
  for (const s of [...a.styles, ...b.styles]) {
    if ((s.at || 0) <= (gone.get(s.name) ?? -1)) continue;
    const other = kept.get(s.name);
    if (!other || (s.at || 0) > (other.at || 0)) kept.set(s.name, s);
  }
  return {
    styles: [...kept.values()].sort((x, y) => (y.made || 0) - (x.made || 0)).slice(0, MOST_STYLES),
    gone: [...gone].filter(([name]) => !kept.has(name)).map(([name, at]) => ({ name, at })).sort((x, y) => y.at - x.at).slice(0, MOST_GONE),
  };
}
