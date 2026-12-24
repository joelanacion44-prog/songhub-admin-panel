// An answer of the AI that is right but for a word that is not in a list: the nearest word is put in, instead of losing the whole answer and asking again.
const plain = (v) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
function nearest(list, value) {
  const v = plain(value);
  return list.find((o) => plain(o) === v) ?? (v && list.find((o) => plain(o) && (v.includes(plain(o)) || plain(o).includes(v)))) ?? (list.includes('') ? '' : list.includes('none') ? 'none' : list[0]);
}
// Returns the data in the form of the schema, or undefined when a part cannot be read.
export function mend(schema, data) {
  if (schema.enum) return schema.enum.includes(data) ? data : nearest(schema.enum, data);
  if (schema.type === 'object') {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined;
    const out = {};
    for (const [key, part] of Object.entries(schema.properties)) { const v = mend(part, data[key]); if (v === undefined) return undefined; out[key] = v; }
    return out;
  }
  if (schema.type === 'array') return Array.isArray(data) ? data.map((d) => mend(schema.items, d)).filter((d) => d !== undefined) : [];
  if (schema.type === 'string') return data === undefined || data === null ? '' : typeof data === 'object' ? undefined : String(data);
  if (schema.type === 'integer' || schema.type === 'number') { const n = Number(data); return Number.isFinite(n) ? (schema.type === 'integer' ? Math.round(n) : n) : 0; }
  if (schema.type === 'boolean') return data === true || data === 'true';
  return data;
}
// The text that Groq refused, if it is whole. Nothing comes back when it was cut off.
export function mended(schema, text) {
  try { return mend(schema, JSON.parse(text)); } catch { return undefined; }
}
