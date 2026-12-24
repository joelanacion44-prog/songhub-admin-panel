// The copied styles of the owner in the private storage, the same on every device. Only numbers and short words are kept, never a picture or a sound.
import { MOST_STYLES, mergeStyles } from '../style-merge.js';
import { change, Problem } from './_store.js';

const FILE = 'settings/styles.json';
const HEX = /^#[0-9a-f]{6}$/i;
const AHEAD = 60e3; // a clock that is wrong must not win forever
const time = (value) => Math.min(Date.now() + AHEAD, Math.max(0, Math.round(Number(value)) || 0));

// A plain copy: numbers, yes or no, and short words, in lists and objects that are not deep.
function plain(value, deep = 0) {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') return value.slice(0, 120);
  if (typeof value !== 'object' || deep > 6) return undefined;
  if (Array.isArray(value)) return value.slice(0, 80).map((v) => plain(v, deep + 1) ?? null);
  return Object.fromEntries(Object.entries(value).filter(([key]) => /^[a-z]\w{0,23}$/i.test(key) && !['constructor', 'prototype'].includes(key)).slice(0, 60).map(([key, v]) => [key, plain(v, deep + 1)]).filter(([, v]) => v !== undefined));
}
export function readStyle(given) {
  const s = plain(given);
  if (!s || typeof s.name !== 'string' || !s.name.trim() || !Array.isArray(s.style?.shots) || !s.style.shots.length || !s.style.shots.every((x) => x?.seconds > 0 && x.look)) return null;
  s.style.colours = Array.isArray(s.style.colours) ? s.style.colours.filter((c) => HEX.test(c)).slice(0, 8) : [];
  if (s.style.own && !(HEX.test(s.style.own.color) && HEX.test(s.style.own.highlight) && /^[\w ]{0,40}$/.test(s.style.own.font))) delete s.style.own;
  return { ...s, at: time(s.at), made: time(s.made) };
}
// What one device has and removed goes together with what the site has. Returns the list that both should have now.
export function stylesSync({ styles, gone }) {
  if (!Array.isArray(styles) || !Array.isArray(gone) || styles.length > MOST_STYLES || gone.length > 200) throw new Problem('Hindi mabasa ang mga istilo.');
  const here = { styles: styles.map(readStyle).filter(Boolean), gone: gone.filter((g) => typeof g?.name === 'string').map((g) => ({ name: g.name.slice(0, 120), at: time(g.at) })) };
  return change(FILE, (data) => {
    const result = mergeStyles(data || { styles: [], gone: [] }, here);
    return { data: JSON.stringify(result) === JSON.stringify(data) ? null : result, result };
  });
}
