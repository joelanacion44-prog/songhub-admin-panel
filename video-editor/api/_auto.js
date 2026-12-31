// Automations: graphs of the node page that the cloud makes again and again, at the days and hours that the owner chose.
import { get, put } from '@vercel/blob';
import { canSpeak } from './_speech.js';
import { childrenOf, isReady, readGraph, speaksGoogle, tieEnd, TYPES } from '../graph.js';
import { trends } from './_trend.js';
import { dayOf, fillPlan, finishIdea, pickIdea, readPlan as readDays, writePlan as writeDays } from '../idea-plan.js';
import { makePrompt } from './_prompt.js';
import { DRAMAS } from '../content.js';

const FILE = 'settings/auto.json';
const HOUR = 3600e3;
const MANILA = 8 * HOUR; // the hours are those of the Philippines, which has no summer time
const DAY = 24 * HOUR;
export const MOST = 8;
const line = (value, most) => (typeof value === 'string' ? value.trim().slice(0, most) : '');
const numbers = (list, below) => [...new Set((Array.isArray(list) ? list : []).filter((n) => Number.isInteger(n) && n >= 0 && n < below))].sort((a, b) => a - b);

// Everything is checked, because it comes from a page. Returns null when there is no graph.
export function readAuto(given) {
  const a = given && typeof given === 'object' ? given : {};
  const graph = readGraph(a.graph);
  if (!graph || !/^[a-z0-9]{8}$/.test(a.id)) return null;
  return {
    id: a.id, tied: a.tied === true, name: line(a.name, 60) || 'Automation', on: a.on === true, days: numbers(a.days, 7), hours: numbers(a.hours, 24).slice(0, 4),
    topics: (Array.isArray(a.topics) ? a.topics : []).map((t) => line(t, 400)).filter(Boolean).slice(0, 50), again: a.again === true, refill: a.refill === true, niche: line(a.niche, 200),
    at: Math.max(0, Math.floor(Number(a.at)) || 0), last: Number(a.last) || 0, made: Math.max(0, Math.floor(Number(a.made)) || 0), lastTopic: line(a.lastTopic, 120), past: (Array.isArray(a.past) ? a.past : []).map((t) => line(t, 80)).filter(Boolean).slice(-15), note: line(a.note, 200), graph,
  };
}
// Why it cannot run by itself, in words; empty when it can.
// speaks: the site has the Google key for the Tagalog voices.
export function autoProblem(auto, speaks = false) {
  const ready = auto.graph.nodes.filter((n) => isReady(auto.graph, n));
  const has = (type) => ready.some((n) => n.type === type);
  if (!auto.days.length || !auto.hours.length) return 'Pumili ng araw at oras.';
  if (has('files')) return 'Hindi puwede ang Video ko sa automation, dahil walang pipili ng video. Gamitin ang Ideya o Trend research.';
  if (!has('idea') && !has('trend') && !has('prompt') && !has('calendar')) return 'Kailangan ng Kalendaryo, Ideya, Trend research o Automated prompt sa simula.';
  if (has('idea') && !has('calendar') && !auto.topics.length && !auto.refill) return 'Maglagay ng kahit isang paksa.';
  if (has('myvoice') || ready.some((n) => n.type === 'voice' && n.values.who === 'ako')) return 'Hindi ka makakapag-record sa automation. Pumili ng boses ng AI, o alisin ang node ng boses.';
  if (!speaks && speaksGoogle(auto.graph)) return 'Wala pa sa site ang libreng Google key para sa boses na Tagalog. Buksan ang automation sa Nodes at i-save ulit.';
  if (!has('export')) return 'Kailangan ng Export para may lumabas na video.';
  return '';
}
export async function loadAutos() {
  const found = await get(FILE, { access: 'private', useCache: false });
  const saved = found?.stream ? await new Response(found.stream).json().catch(() => null) : null;
  return (Array.isArray(saved?.list) ? saved.list : []).map(readAuto).filter(Boolean).slice(0, MOST);
}
export const saveAutos = (list) => put(FILE, JSON.stringify({ list }), { access: 'private', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });

// The times it has to run, from the days before now to the week after, in milliseconds.
function slots(auto, now) {
  const today = Math.floor((now + MANILA) / DAY);
  const out = [];
  for (let d = today - 1; d <= today + 7; d++) if (auto.days.includes((d + 4) % 7)) for (const h of auto.hours) out.push(d * DAY + h * HOUR - MANILA); // day 0 was a Thursday
  return out;
}
export const nextRun = (auto, now = Date.now()) => (auto.on ? slots(auto, now).find((t) => t > now) || 0 : 0);
// The worker looks once an hour. A time that was missed for longer than three hours is left out, so nothing comes at a strange hour.
export const isDueNow = (auto, now = Date.now()) => auto.on && slots(auto, now).some((t) => t <= now && now - t < 3 * HOUR && t > auto.last);

// Makes the graph for the next video: { topic, graph, auto } with the automation as it is after it, or { note, auto } with the reason when there is none.
export async function nextOfAuto(request, auto) {
  // One that was saved before Fix my flop existed gets it once, between the Live editor and the Manager check.
  if (!auto.tied) { const graph = structuredClone(auto.graph); if (graph.nodes.some((n) => n.type === 'finish')) tieEnd(graph); auto = { ...auto, graph, tied: true }; }
  const why = autoProblem(auto, speaksGoogle(auto.graph) && await canSpeak());
  if (why) return { note: why, auto: { ...auto, note: why } };
  const graph = structuredClone(auto.graph);
  const ready = graph.nodes.filter((n) => isReady(graph, n));
  const trend = ready.find((n) => n.type === 'trend');
  let topic = '';
  let { at, topics, past } = auto;
  const prompt = ready.find((n) => n.type === 'prompt');
  const calendar = ready.find((n) => n.type === 'calendar'); let kept = auto.graph;
  if (calendar) { // the idea of today; an empty calendar is filled from what is searched for now
    const from = childrenOf(graph, calendar.id).find((n) => n.type === 'trend'); const today = dayOf(); let days = readDays(calendar.values.list); let idea = pickIdea(days, today);
    if (!idea) {
      if (!calendar.values.refill) { const note = 'Ubos na ang ideya sa Kalendaryo. Magdagdag ng bago.'; return { note, auto: { ...auto, note } }; }
      const ask = from?.values || { niche: String(auto.niche || '').slice(0, 200) }; const { ideas, error } = await trends(request, { ...ask, to: ready.find((n) => n.type === 'script')?.values.to || 'tl', count: 7, used: days.map((x) => x.t) });
      if (!ideas) { const note = (await error.json()).error; return { note, auto: { ...auto, note } }; } days = fillPlan(days, ideas.map((x) => x.topic), days.some((x) => x.d === today && x.done) ? dayOf(Date.now() + DAY) : today, 14); idea = pickIdea(days, today); if (!idea) return { note: 'Walang nahanap na ideya.', auto: { ...auto, note: 'Walang nahanap na ideya.' } };
    }
    topic = idea.t; days = finishIdea(days, idea.d); kept = { ...auto.graph, nodes: auto.graph.nodes.map((n) => (n.id === calendar.id ? { ...n, values: { ...n.values, list: writeDays(days) } } : n)) };
    if (from) { graph.wires = graph.wires.filter((w) => w.to !== from.id).map((w) => (w.from === from.id ? { ...w, from: calendar.id } : w)); graph.nodes = graph.nodes.filter((n) => n.id !== from.id); } Object.assign(calendar, { type: 'idea', values: { topic: topic.slice(0, 500), use: 'all' } });
  } else if (prompt) {
    const to = ready.find((n) => n.type === 'script')?.values.to || 'tl'; const drama = prompt.values.drama || (ready.find((n) => n.type === 'toon' && Object.hasOwn(DRAMAS, n.values.style))?.values.style ?? '');
    const made = await makePrompt(request, { ...prompt.values, topic: prompt.values.topic.slice(0, 500), drama, to }, past || []);
    if (made.error) { const note = (await made.error.json()).error; return { note, auto: { ...auto, note } }; }
    topic = made.title; past = [...(past || []), made.title].slice(-15);
    for (const n of ready) { if (n.type === 'script' && !n.values.content) n.values.content = prompt.values.content; if (n.type === 'prompt') Object.assign(n, { type: 'idea', values: { topic: made.prompt } }); }
  } else if (trend) {
    const { ideas, error } = await trends(request, trend.values);
    if (!ideas) { const note = (await error.json()).error; return { note, auto: { ...auto, note } }; }
    topic = (ideas.find((i) => i.topic.slice(0, 120) !== auto.lastTopic) || ideas[0]).topic;
    for (const n of ready) if (n.type === 'trend') Object.assign(n, { type: 'idea', values: { topic: topic.slice(0, 500) } }); // the cloud gets the idea, not the question
  } else {
    if (at >= topics.length && auto.refill) { // the Research bot brings new ones
      const { ideas, error } = await trends(request, { niche: auto.niche, used: topics });
      if (!ideas) { const note = (await error.json()).error; return { note, auto: { ...auto, note } }; }
      topics = [...topics, ...ideas.map((i) => i.topic.slice(0, 400))].slice(-50);
      at = topics.length - ideas.length;
    } else if (at >= topics.length) {
      if (!auto.again) { const note = 'Ubos na ang mga paksa. Magdagdag ng bago.'; return { note, auto: { ...auto, note } }; }
      at = 0;
    }
    topic = topics[at];
    at += 1;
    for (const n of ready) if (n.type === 'idea') n.values.topic = topic;
  }
  return { topic, graph, auto: { ...auto, graph: kept, topics, at, past, last: Date.now(), made: auto.made + 1, lastTopic: topic.slice(0, 120), note: '' } };
}
export const shown = (auto) => ({ ...auto, next: nextRun(auto), alone: auto.graph.nodes.filter((n) => TYPES[n.type].posts && n.values.when === 'now').map((n) => TYPES[n.type].name) });
