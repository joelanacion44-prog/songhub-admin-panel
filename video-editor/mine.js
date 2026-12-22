// The choices of the settings page. They live in this browser and are the first values everywhere else.
import { TYPES } from './graph.js';

const KEY = 'editor-settings';
export function readMine() {
  try { const saved = JSON.parse(localStorage.getItem(KEY)); return saved && typeof saved === 'object' ? saved : {}; } catch { return {}; }
}
export const saveMine = (values) => localStorage.setItem(KEY, JSON.stringify(values));

// setting -> the fields of nodes it belongs to
const FIELDS = {
  to: [['script', 'to'], ['post', 'to']], seconds: [['script', 'seconds']], shape: [['toon', 'shape'], ['shape', 'shape']], style: [['toon', 'style']], who: [['toon', 'who']],
  look: [['effects', 'look']], music: [['music', 'track']], name: [['brand', 'name']], logo: [['brand', 'logo']], niche: [['trend', 'niche']], privacy: [['youtube', 'privacy']],
};
export function applyMine(node) {
  const mine = readMine();
  for (const [key, places] of Object.entries(FIELDS)) {
    for (const [type, name] of places) {
      const field = type === node.type && mine[key] !== undefined && TYPES[type].fields.find(([n]) => n === name);
      // A value that an example has set on purpose stays.
      if (field && node.values[name] === field[3] && (!Array.isArray(field[2]) || field[2].some(([v]) => v === mine[key]))) node.values[name] = String(mine[key]);
    }
  }
  return node;
}
// Sets a select of a page to the choice of the settings, when it has that choice.
export function preset(select, key) {
  const value = readMine()[key];
  if (value !== undefined && [...select.options].some((o) => o.value === value)) select.value = value;
}
