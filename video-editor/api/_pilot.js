// Auto pilot: makes a graph for the node worker by itself, as often as the owner chose in the settings.
import { get, put } from '@vercel/blob';
import { chain, readGraph, TYPES } from '../graph.js';
import { trends } from './_trend.js';

const FILE = 'settings/pilot.json';
const HOUR = 3600e3;
const line = (value, most) => (typeof value === 'string' ? value.trim().slice(0, most) : '');
const pick = (type, name, value) => { const [, , options, first] = TYPES[type].fields.find(([n]) => n === name); return options.some(([v]) => v === value) ? value : first; };

// Everything is checked, because it comes from a page.
export function readPilot(given) {
  const p = given && typeof given === 'object' ? given : {};
  return {
    on: p.on === true,
    source: p.source === 'topics' ? 'topics' : 'trend',
    niche: line(p.niche, 200),
    place: pick('trend', 'place', p.place),
    angle: pick('trend', 'angle', p.angle),
    topics: (Array.isArray(p.topics) ? p.topics : []).map((t) => line(t, 400)).filter(Boolean).slice(0, 30),
    perDay: [1, 2, 3].includes(p.perDay) ? p.perDay : 1,
    to: pick('script', 'to', p.to),
    seconds: pick('script', 'seconds', p.seconds),
    shape: pick('toon', 'shape', p.shape),
    style: pick('toon', 'style', p.style),
    who: pick('toon', 'who', p.who),
    voice: ['hannah', 'troy'].includes(p.voice) ? p.voice : '', // the voices of the AI speak English only
    music: p.music === 'none' ? 'none' : pick('music', 'track', p.music),
    name: line(p.name, 40),
    posts: Object.fromEntries(['youtube', 'facebook', 'instagram'].filter((id) => p.posts?.[id] === true).map((id) => [id, true])),
    privacy: pick('youtube', 'privacy', p.privacy),
    last: Number(p.last) || 0,
    used: (Array.isArray(p.used) ? p.used : []).map((t) => line(t, 120)).slice(-30),
    note: line(p.note, 200),
  };
}
export async function loadPilot() {
  const found = await get(FILE, { access: 'private', useCache: false });
  return readPilot(found?.stream ? await new Response(found.stream).json().catch(() => null) : null);
}
export const savePilot = (pilot) => put(FILE, JSON.stringify(pilot), { access: 'private', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
// The worker looks once an hour, so half an hour is given away; otherwise every day would start an hour later.
export const isDue = (pilot, now = Date.now()) => pilot.on && now - pilot.last > (24 / pilot.perDay - 0.5) * HOUR;

// more: what a stronger version of a weak video gets on top: { toon, end } with values for the pictures and steps before the end.
export function graphOf(pilot, topic, more = {}) {
  const steps = [['idea', { topic }], ['script', { to: pilot.to, seconds: pilot.seconds }], ...(pilot.voice && pilot.to === 'en' ? [['voice', { who: pilot.voice }]] : []), ['toon', { shape: pilot.shape, style: pilot.style, who: pilot.who, ...more.toon }], ...(['komiks', 'bloke', 'block', 'piksel', 'roblox'].includes(pilot.style) ? [['styleedit', { style: { block: 'bloke', roblox: 'bloke' }[pilot.style] || pilot.style }], ['sfx']] : [['effects']]), ...(more.end || []), ...(pilot.music === 'none' ? [] : [['music', { track: pilot.music }]]), ...(pilot.name ? [['brand', { name: pilot.name }]] : [])];
  const last = steps.length;
  const posts = Object.keys(pilot.posts);
  const team = posts.length ? [['check'], ['schedule', { when: 'now', hour: 'now' }]] : [];
  const words = pilot.posts.youtube ? ['tags', 'describe', 'firstcomment'].map((type) => [type, type === 'tags' ? { to: pilot.to === 'en' ? 'en' : 'mix' } : { to: pilot.to }]) : []; // what belongs to a post on YouTube
  const all = [...steps, ['thumb'], ['post', { to: pilot.to }], ['export'], ...team, ...posts.map((id) => [id, { when: 'now', ...(id === 'youtube' && { privacy: pilot.privacy }) }]), ...words];
  return readGraph(chain(all, [...steps.slice(1).map((_, i) => [i + 1, i + 2]), [last, last + 1], [last, last + 2], [last, last + 3], ...team.map((_, i) => [last + 3 + i, last + 4 + i]), ...posts.map((_, i) => [last + 5, last + 6 + i]), ...words.map((_, i) => [last, last + 6 + posts.length + i])]));
}

// Returns { topic, graph } for the next video, or { note } with the reason when there is none; the settings page shows that too.
export async function nextVideo(request, pilot) {
  let topic = '';
  let note = '';
  if (pilot.source === 'topics') {
    topic = pilot.topics.find((t) => !pilot.used.includes(t.slice(0, 120))) || '';
    if (!topic) note = 'Ubos na ang mga paksa. Magdagdag ng bago.';
  } else {
    const { ideas, error } = await trends(request, pilot);
    if (ideas) topic = ideas[0].topic; else note = (await error.json()).error;
  }
  if (!topic) {
    if (note !== pilot.note) await savePilot({ ...pilot, note });
    return { note };
  }
  await savePilot({ ...pilot, last: Date.now(), used: [...pilot.used, topic.slice(0, 120)].slice(-30), note: '' });
  return { topic, graph: graphOf(pilot, topic) };
}
