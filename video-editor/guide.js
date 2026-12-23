// Knows where a node belongs and what the user has to do next. No page, so it can be tested on its own.
import { ancestors, childrenOf, connect, isReady, nodeOf, parentOf, problems, refusal, TYPES } from './graph.js';

// The sensible order of the steps in one line.
const ORDER = ['trend', 'idea', 'script', 'voice', 'files', 'live', 'toon', 'cut', 'captions', 'clean', 'translate', 'short', 'effects', 'music', 'revise', 'shape', 'brand', 'thumb', 'post', 'export', 'youtube', 'facebook', 'instagram', 'tiktok', 'claude', 'share'];
const rank = (node) => ORDER.indexOf(node.type);
const depth = (graph, n) => ancestors(graph, n.id).length;

// The best node to put this one after, or null when there is none yet.
export function placeFor(graph, id) {
  const node = nodeOf(graph, id);
  const fits = graph.nodes.filter((n) => n.id !== id && isReady(graph, n) && !refusal(graph, n.id, id) && rank(n) <= rank(node));
  return fits.reduce((best, n) => (!best || depth(graph, n) > depth(graph, best) ? n : best), null);
}
export const looseOf = (graph) => graph.nodes.filter((n) => TYPES[n.type].takes && !parentOf(graph, n.id));

// Connects one node where it belongs. What came after that place and belongs later follows the new node.
export function wireIn(graph, id) {
  const before = placeFor(graph, id);
  if (!before) return null;
  const node = nodeOf(graph, id);
  const later = childrenOf(graph, before.id).filter((n) => rank(n) > rank(node));
  connect(graph, before.id, id);
  // The end of what hangs on this node already.
  let tail = node;
  for (let next = tail; next; next = childrenOf(graph, tail.id).find((n) => TYPES[n.type].out)) tail = next;
  if (TYPES[node.type].out) for (const n of later) if (!refusal(graph, tail.id, n.id) && rank(n) >= rank(tail)) connect(graph, tail.id, n.id);
  return before;
}
// Connects everything that is loose, earlier steps first. Returns [[from, to]] of the new places.
export function wireAll(graph) {
  const made = [];
  for (const n of looseOf(graph).sort((a, b) => rank(a) - rank(b))) {
    const before = wireIn(graph, n.id);
    if (before) made.push([before.id, n.id]);
  }
  return made;
}

const nameOf = (node) => TYPES[node.type].name;
// What to do next: { text, id, from, act }. act: what the button of the guide can do by itself: 'wire' or 'add:<type>'.
export function nextStep(graph, hasFiles, wide = true) {
  const [out, into] = wide ? ['kanan', 'kaliwa'] : ['ibaba', 'itaas'];
  const starts = graph.nodes.filter((n) => !TYPES[n.type].takes);
  const loose = looseOf(graph);
  if (!starts.length) {
    const type = graph.nodes.some((n) => ['script', 'voice', 'toon'].includes(n.type)) ? 'idea' : 'files';
    return { text: `Wala pang simula. Kailangan ng node na ${TYPES[type].name}. Pindutin ang Gawin para idagdag ko.`, act: `add:${type}` };
  }
  for (const n of loose.sort((a, b) => rank(a) - rank(b))) {
    const from = placeFor(graph, n.id);
    if (from) return { id: n.id, from: from.id, act: 'wire', text: `Hindi pa nakakabit ang ${nameOf(n)}. Ikabit ito sa ${nameOf(from)}: pindutin ang bilog sa ${out} ng ${nameOf(from)}, tapos ang bilog sa ${into} ng ${nameOf(n)}. O pindutin ang Gawin, ako na ang bahala.` };
  }
  if (loose.length) {
    const need = ORDER.find((type) => loose[0] && TYPES[loose[0].type].takes.includes(TYPES[type].out) && !graph.nodes.some((n) => n.type === type));
    if (need) return { id: loose[0].id, act: `add:${need}`, text: `Walang makakabitan ang ${nameOf(loose[0])}. Kailangan muna ng ${TYPES[need].name}. Pindutin ang Gawin para idagdag ko.` };
  }
  const [wrong] = problems(graph);
  if (wrong && !wrong.id) return { act: 'add:export', text: 'Wala pang dulo. Kailangan ng Export para magkaroon ng tapos na video. Pindutin ang Gawin para idagdag ko.' };
  if (wrong) {
    if (wrong.text.startsWith('Maglagay ng Captions')) return { id: wrong.id, act: 'add:captions', text: `${wrong.text} Pindutin ang Gawin para idagdag ko.` };
    return { id: wrong.id, text: wrong.text === 'Isulat muna ang ideya.' ? 'Isulat sa Ideya kung tungkol saan ang video. Halimbawa: paano mag-ipon kahit maliit ang kita.' : wrong.text };
  }
  const empty = graph.nodes.find((n) => n.type === 'files' && childrenOf(graph, n.id).length && !hasFiles(n.id));
  if (empty) return { id: empty.id, text: 'Nakakabit na lahat. Pindutin ang Pumili ng video at piliin ang video mo.' };
  return { ready: true, text: 'Handa na lahat. Pindutin ang Simulan sa itaas.' };
}
// One sentence for every node, in the order of the work.
export function tourOf(graph) {
  return graph.nodes.filter((n) => isReady(graph, n)).sort((a, b) => depth(graph, a) - depth(graph, b) || rank(a) - rank(b)).map((n) => {
    const next = childrenOf(graph, n.id).map(nameOf);
    const list = next.length > 1 ? `${next.slice(0, -1).join(', ')} at ${next.at(-1)}` : next[0];
    return { id: n.id, text: `${nameOf(n)}: ${TYPES[n.type].about}. ${next.length ? `Nakakabit ito sa ${list}.` : 'Ito ang dulo.'}` };
  });
}

/* ---------- the voice ---------- */

// The voices of the device itself: Filipino, else one whose letters sound nearly the same.
export function pickVoice(voices) {
  for (const code of ['fil', 'tl', 'id', 'es']) {
    const found = voices.filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === code);
    if (found.length) return found.find((v) => /natural|google/i.test(v.name)) || found[0];
  }
  return null;
}
