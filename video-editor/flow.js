// A node of the owner's own: a list of steps for a video, made in the Live editor and used there and on the page of the nodes. No page and no network, so it can be tested on its own.
export const MOST_STEPS = 24;
const KEY = 'editor-flows';
// The kinds of steps: [name, about].
export const KINDS = {
  tool: ['Gamit', 'Isang gamit ng Live editor'],
  wish: ['Utos sa AI', 'Isulat ang gusto mo, AI ang pipili ng gamit'],
  captions: ['Captions', 'Ginagawang captions ang boses'],
  music: ['Musika', 'Background music'],
  text: ['Text', 'Malaking text sa simula o sa dulo'],
  when: ['Kung', 'Tinitingnan ang video, tapos nagpapasya kung itutuloy'],
  keep: ['I-save ang bersyon', 'Para may mababalikan'],
  export: ['Export', 'Ginagawa ang tapos na video. Sa Live editor lang'],
};
export const PLACES = [['all', 'Lahat ng clip'], ['first', 'Unang clip'], ['last', 'Huling clip']];
export const TESTS = [['longer', 'Mas mahaba sa … segundo'], ['shorter', 'Mas maikli sa … segundo'], ['speech', 'May captions'], ['silent', 'Walang captions'], ['upright', 'Patayo ang video'], ['wide', 'Pahiga ang video'], ['many', 'Higit sa isang clip']];
export const ELSE = [['skip', 'Laktawan ang kasunod na node'], ['stop', 'Itigil dito']];
export const STARTS = [['no', 'Kapag pinindot ko'], ['open', 'Pagkabukas ng video'], ['bots', 'Pagkatapos ng mga bot']];
export const MOODS = [['masaya', 'Masaya'], ['chill', 'Chill'], ['suspense', 'Suspense'], ['malungkot', 'Malungkot'], ['epic', 'Epic'], ['hiphop', 'Hip-hop'], ['sayaw', 'Sayaw'], ['relax', 'Relax'], ['nakakatawa', 'Nakakatawa'], ['kuwento', 'Kuwento']];

const line = (value, most) => (typeof value === 'string' ? value.slice(0, most) : '');
const one = (list, value) => (list.some(([v]) => v === value) ? value : list[0][0]);
const TOOL = /^[\w-]{1,30}\/[\w-]{1,40}$/;
function readStep(given) {
  const s = given && typeof given === 'object' ? given : {};
  if (!Object.hasOwn(KINDS, s.do)) return null;
  if (s.do === 'tool') return TOOL.test(s.name) ? { do: 'tool', name: s.name, at: one(PLACES, s.at), words: line(s.words, 120) } : null;
  if (s.do === 'wish') return { do: 'wish', words: line(s.words, 500) };
  if (s.do === 'music') return { do: 'music', mood: one(MOODS, s.mood) };
  if (s.do === 'text') return { do: 'text', words: line(s.words, 120), at: s.at === 'last' ? 'last' : 'first' };
  if (s.do === 'when') return { do: 'when', test: one(TESTS, s.test), number: Math.min(3600, Math.max(1, Math.round(Number(s.number)) || 30)), or: one(ELSE, s.or) };
  return { do: s.do };
}
// Everything is checked, because it can come from storage or from another device. Returns null when it is not a flow.
export function readFlow(given) {
  if (!given || typeof given !== 'object' || !Array.isArray(given.steps)) return null;
  return { id: /^[\w-]{1,20}$/.test(given.id) ? given.id : 'f', name: line(given.name, 40).trim() || 'Sariling node', start: one(STARTS, given.start), steps: given.steps.slice(0, MOST_STEPS).map(readStep).filter(Boolean) };
}
export function parseFlow(text) { try { return readFlow(JSON.parse(text)); } catch { return null; } }
// What is wrong with it, in words; empty when it can run.
export function flowProblem(flow) {
  if (!flow?.steps.length) return 'Magdagdag muna ng kahit isang node.';
  const at = flow.steps.findIndex((s) => ['wish', 'text'].includes(s.do) && !s.words.trim());
  return at >= 0 ? `Isulat muna ang laman ng ${KINDS[flow.steps[at].do][0]} (node ${at + 1}).` : '';
}
// Whether a video passes a "Kung". about: { seconds, captions, width, height, clips }.
export function passes({ test, number }, { seconds, captions, width, height, clips }) {
  return { longer: seconds > number, shorter: seconds < number, speech: captions > 0, silent: !captions, upright: height > width, wide: width > height, many: clips > 1 }[test];
}
export function loadFlows() { try { return (JSON.parse(localStorage.getItem(KEY)) || []).map(readFlow).filter(Boolean); } catch { return []; } }
export function saveFlows(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

const t = (name, words = '', at = 'all') => ({ do: 'tool', name, at, words });
// To begin with: [name, steps].
export const STARTERS = [
  ['Mabilis na TikTok', [t('auto/gaps'), { do: 'captions' }, t('auto/jumpZoom'), t('look/summer'), { do: 'music', mood: 'hiphop' }, { do: 'when', test: 'longer', number: 60, or: 'skip' }, t('auto/fit', '60')]],
  ['Malinis na podcast', [t('studio/voice-podcast'), t('auto/gaps'), { do: 'captions' }, t('grade/hollywood')]],
  ['Pang-benta', [t('grade/clarity'), { do: 'text', words: 'SALE NGAYON', at: 'first' }, t('camera/zoomIn'), { do: 'music', mood: 'masaya' }, { do: 'text', words: 'I-message na kami', at: 'last' }]],
  ['Kuwentong pelikula', [t('grade/hollywood'), t('camera/slowIn'), t('join/ink'), { do: 'music', mood: 'epic' }]],
];
