// Carries out what was ordered (skill-say.js) in the video: the right skill at the right moment, on the hand or the face that it was asked for, in the colour and with the words that were said.
import { nameOfOrder, orderOf, ordersIn, ordersSaid } from './skill-say.js';
import { CURSORS, hasWords, PRO_SKILLS, skillOf, skillText } from './skills.js';
import { PARTS as SPOTS, readTeach, taughtSkills } from './teach.js';
import { totalOf } from './timeline.js';
import { wraps } from './vfx-real.js';
import { vfxOf } from './vfx.js';

const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const partName = (p) => SPOTS[p] || '';
// How large on a body: against the size of the hand or the face; lift: how much higher than its middle it stands. A fire burns upwards from the palm.
const BIG = { rapoy: [3.1, 0.55], apoy: [2.8, 0.5], rusok: [3, 0.5], baga: [2.6, 0.4], aura: [2.6, 0], raura: [3, 0.2], pakpak: [1.5, 0], portal: [2.1, 0], rportal: [2.1, 0], kidlat: [2.6, 0.3], bola: [1.9, 0], kislap: [2.4, 0], hud: [1.8, 0], kalasag: [2.2, 0] };
// The same thing in the manner of professional editors. What is asked for by name is never changed for something else.
const NEAT = { subscribe: 'subsmalinis', follow: 'followmalinis', link: 'linkpro', title2: 'linisnatitle', tanong: 'tanongmalinis', bilang: 'bilangpro', singsing: 'progresopro', telepono: 'phonemalinis', browser: 'browsermalinis', checklist: 'tseklista', hakbang: 'hakbangpro', tsart: 'barpro', linya: 'linyapro', pie: 'donutpro', orasan: 'timelinepro' };
const round = (v) => Math.round(v * 100) / 100;

// The line of the captions at a moment, without an order that is in it; for a title that was asked for without words.
function lineAt(captions, time, orders) { const line = captions.find((l) => l.length && l.at(-1).end > time + 0.05 && !orders.some((o) => o.at >= l[0].start - 0.1 && o.at <= l.at(-1).end)); return line ? line.map((w) => w.word.trim()).join(' ').replace(/[,.]$/, '') : ''; }
// Where a word is said: for "kapag sinabi kong …".
function heardAt(captions, words) { const all = captions.flat(); const want = plain(words).split(' '); const out = []; for (let i = 0; i + want.length <= all.length; i++) if (want.every((w, k) => plain(all[i + k].word) === w)) out.push(all[i].start); return out; }

/**
 * ed: window.studio. orders: of skill-say.js. now: where the line stands. each(text, order): is asked before something is put, so that a cursor may go there first.
 * Gives { did: [words], missed: [words], texts }.
 */
export async function obey(ed, orders, { now = 0, look = 'pro', tell = () => {}, signal, each = async () => {}, add } = {}) {
  const did = []; const missed = []; const placed = []; const total = totalOf(ed.clips); const put = add || ((list) => ed.put({ texts: [...ed.texts, ...list] }));
  for (const order of orders) {
    signal?.throwIfAborted(); const name = nameOfOrder(order);
    if (order.away) { const same = (t) => (t.kind === 'skill' || t.kind === 'vfx') && (t.fx === order.id || nameOfOrder({ kind: t.kind, id: t.fx }).split(/[ ,]/)[0] === name.split(/[ ,]/)[0]); const gone = ed.texts.filter(same); if (!gone.length) { missed.push(`${name}: wala sa video`); continue; } if (order.at !== undefined) ed.put({ texts: ed.texts.map((t) => (same(t) && t.start < order.at && t.end > order.at ? { ...t, end: Math.max(t.start + 0.3, order.at) } : t)) }); else ed.put({ texts: ed.texts.filter((t) => !same(t)) }); did.push(`${name}: inalis`); continue; }
    let { kind, id } = order; if (kind === 'skill' && look === 'pro' && !order.part) id = NEAT[id] || id; const skill = kind === 'skill' ? skillOf(id) : null; const usual = skill ? skill[4] : Math.max(vfxOf(id)[4], order.part ? 3 : 0); const long = order.to !== undefined ? Math.max(0.4, order.to - order.from) : order.long || (order.when === 'all' ? total : order.part && order.part !== 'behind' ? Math.max(3, usual) : usual);
    const moments = order.heard ? heardAt(ed.captions, order.heard).slice(0, 4) : [order.at ?? order.from ?? (order.when === 'start' || order.when === 'all' ? 0 : order.when === 'end' ? Math.max(0, total - long - 0.05) : now)]; if (!moments.length) { missed.push(`${name}: hindi narinig ang “${order.heard}” sa captions`); continue; }
    for (const moment of moments) {
      const start = Math.max(0, Math.min(moment, total - 0.5)); const end = Math.min(total, start + long); const give = (values) => { const words = order.words || (skill && ['titulo', 'salita'].includes(skill[1]) && hasWords(id) ? lineAt(ed.captions, start, orders.filter((o) => o.at !== undefined)) : ''); return skill ? { ...skillText(id, values.start ?? start, total, { words, x: order.x, y: order.y, tint: order.tint, look: PRO_SKILLS.has(id) ? 'pro' : look }), ...(order.big && { size: round(skill[5][2] * order.big) }), end: values.end ?? end, ...((skill[1] === 'epekto' || skill[1] === 'sticker' && order.part) && !order.words && { quiet: true }), ...values } : { kind: 'vfx', fx: id, text: vfxOf(id)[1], x: order.x ?? 50, y: order.y ?? 50, size: round(46 * (order.big || 1)), color: order.tint || vfxOf(id)[3], start, end, ...values }; };
      let list = []; let note = '';
      if (order.part) {
        const { followBody, keysOf, shapeIn } = await import('./body-find.js'); const lines = await followBody(ed, { part: order.part, side: order.side, from: start, to: end, total, look: order.at === undefined && order.from === undefined && !order.heard, tell, signal });
        if (!lines.length) { missed.push(`${name}: walang nakitang ${partName(order.part)} sa ${round(start)}s`); if (order.part === 'behind') { await ed.loadPerson?.().catch(() => {}); list = [give({ behind: true })]; } else continue; }
        // What a skill measures is its width; that of an effect is its size.
        for (const line of lines) { if (wraps(id)) { const keys = keysOf(line, 2 * (order.part === 'finger' ? 1.6 : 1)); const [k] = keys; list.push(give({ start: round(line.start), end: round(Math.max(line.end, line.start + 0.5)), x: round(k.x), y: round(Math.max(0, k.y)), size: round(k.size), keys: keys.map((p) => ({ ...p, t: round(p.t), x: round(p.x), y: round(p.y), size: round(p.size) })), body: shapeIn(line, !['hand', 'hands', 'finger'].includes(order.part)) })); continue; } const [times, lift] = BIG[id] || (skill ? [skill[1] === 'sticker' ? 1.5 : 1.9, 0.15] : [2.2, 0]); let big = times * (order.big || 1); if (skill) { const { drawSkill } = await import('./skill-draw.js'); const c = Object.assign(document.createElement('canvas'), { width: 270, height: 480 }).getContext('2d'); const t = give({}); const { wide } = drawSkill(c, { ...t, size: 12 }, t.start + (t.end - t.start) * 0.5); big = (big * 12) / Math.max(8, (wide / 270) * 100); } const keys = keysOf(line, big, lift); const [k] = keys; if (order.part === 'behind') await ed.loadPerson?.().catch(() => {}); list.push(give({ start: round(line.start), end: round(Math.max(line.end, line.start + 0.5)), x: k.x, y: Math.max(0, k.y), size: round(Math.min(skill ? 30 : 160, k.size)), keys: keys.map((p) => ({ ...p, t: round(p.t), x: round(p.x), y: round(p.y), size: round(Math.min(skill ? 30 : 160, p.size)) })), ...(order.part === 'behind' && { behind: true }) })); }
        note = lines.length ? `, sumusunod sa ${partName(order.part)}` : '';
      } else list = [give({})];
      for (const t of list) { await each(t, { ...order, by: skill ? skill[1] : 'epekto', name }); put([t]); placed.push(t); } did.push(`${name} sa ${clock(list[0].start)}${note}`);
    }
  }
  return { did, missed, texts: placed };
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** What was ordered in the video itself, with what the owner has taught for a word and a place, and is not in it yet. */
export function saidNow(ed, t = readTeach()) { const there = ed.texts.filter((t) => t.kind === 'skill' || t.kind === 'vfx'); const taught = new Map(); return [...ordersSaid(ed.captions), ...taughtSkills(ed.captions, t).filter((s) => s.part && taught.set(s.word, (taught.get(s.word) || 0) + 1).get(s.word) <= 3).map((s) => ({ ...orderOf(s.skill, s.part), at: s.at }))].filter((o) => o.away || !there.some((t) => Math.abs(t.start - o.at) < 1.2 && nameOfOrder({ kind: t.kind, id: t.fx }).split(/[ ,]/)[0] === nameOfOrder(o).split(/[ ,]/)[0])); }
/** What the AI of the site makes of an order that this device does not understand. */
export async function askOrders(text, api) { const { orders = [] } = await (await api('script', 'application/json', JSON.stringify({ skillWish: text }))).json(); return orders.filter((o) => skillOf(o.skill)).slice(0, 8).map((o) => ({ ...orderOf(o.skill, SPOTS[o.part] ? o.part : ''), ...(/^#[\da-f]{6}$/i.test(o.color) && { tint: o.color }), ...(o.words && { words: String(o.words).slice(0, 80) }), ...(o.at >= 0 && { from: Number(o.at) }) })); }
export { ordersIn };
export const ownerOfOrder = (by) => CURSORS.find(([id]) => id === by);
