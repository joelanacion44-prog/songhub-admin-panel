// Knows where a node belongs in the graph. No page, so it can be tested on its own.
import { wired, ancestors, childrenOf, connect, isReady, nodeOf, ORDER, parentOf, refusal, TYPES } from './graph.js';

const rank = (node) => ORDER.indexOf(node.type);
const depth = (graph, n) => ancestors(graph, n.id).length;

// The best node to put this one after, or null when there is none yet.
export function placeFor(graph, id) {
  const node = nodeOf(graph, id);
  const fits = graph.nodes.filter((n) => n.id !== id && isReady(graph, n) && !refusal(graph, n.id, id) && rank(n) <= rank(node));
  return fits.reduce((best, n) => (!best || depth(graph, n) > depth(graph, best) ? n : best), null);
}
export const looseOf = (graph) => graph.nodes.filter((n) => TYPES[n.type].takes && !TYPES[n.type].may && !parentOf(graph, n.id));

// Connects one node where it belongs. What came after that place and belongs later follows the new node.
export function wireIn(graph, id) {
  const before = placeFor(wired(graph), id);
  if (!before) return null;
  const node = nodeOf(graph, id);
  const later = childrenOf(wired(graph), before.id).filter((n) => rank(n) > rank(node));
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
  const days = graph.nodes.find((n) => n.type === 'calendar' && !childrenOf(graph, n.id).length); const trend = days && graph.nodes.find((n) => n.type === 'trend' && !parentOf(graph, n.id)); if (trend) { connect(graph, days.id, trend.id); made.push([days.id, trend.id]); } // the research can begin alone, but the calendar goes before it
  for (const n of looseOf(graph).sort((a, b) => rank(a) - rank(b))) {
    const before = wireIn(graph, n.id);
    if (before) made.push([before.id, n.id]);
  }
  return made;
}
