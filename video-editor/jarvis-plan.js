// "Make a video about …" said to Jarvis becomes a plan that can be started at once: what it is about, how long, in which style and language. Each can be changed by pressing or by saying it.
// The nodes come from node-wish.js, without asking an AI. Pure, for the tests.
import { LENGTHS } from './content.js';
import { graphFrom } from './node-wish.js';

export const LOOKS = [['piksel', '3D pixel'], ['block', 'Cinematic block'], ['craft', 'Cinematic craft'], ['roblox', 'Roblox'], ['komiks', 'Komiks'], ['cine', 'Cine'], ['bloke', '3D bloke'], ['stick', 'Stickman']];
export const TIMES = LENGTHS.slice(0, 6); const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
const WORDS = { piksel: /3d ?(?:pi[kx]sel)|pi[kx]sel|minecraft/, block: /(?:cinematic )?block\b/, craft: /(?:cinematic )?craft\b/, roblox: /roblox|robloks/, komiks: /komiks|comics?/, cine: /2\.5d|\bcine\b/, bloke: /bloke|lego/, stick: /stick ?man/ };
const TAGALOG = /\b(ang|ng|sa|na|nang|mga|ka|mo|ko|ako|ikaw|gawa|gawan|gumawa|gusto|tungkol|kuwento|kwento|yung|yong|ay|at|para|batang|segundo|minuto|isang|si|ni)\b/;
const MAKE = /^(?:(?:hey|ok|sige|please|pls|paki|can you|could you|i want you to|gusto ko(?:ng)?|gusto kong)[ ,]+)*(?:(?:na )?(?:i?gawa(?:n|in)?|gumawa|magagawa|make|create|generate|magsimula)\b(?: (?:ka|mo|me|ako|nga|us|po|na|natin|tayo))*)?(?: ?(?:ng|a|an|the|ang|isang|one|bagong|new))*(?: (?:maikling|short|animated))*(?: ?(?:video|animation|animated video|reel|short|tiktok|clip)\b)?(?: ?(?:ng|na|for me|para sa akin))?[ :,.]*/;
const TIDY = /(?:^|[ ,]+)(?:na )?(?:\d+|isang) ?-?(?:segundo(?:ng)?|seconds?|secs?|minuto(?:ng)?|minutes?|mins?)(?: (?:lang|long))?(?= |$|,)|(?:^|[ ,]+)(?:na |in |sa |using )?(?:3d ?pi[kx]sel|pi[kx]sel|minecraft|cinematic (?:block|craft)|roblox|komiks|comics?|stick ?man|lego|2\.5d)(?: (?:style|na style))?(?= |$|,)|(?:^|[ ,]+)(?:and|at|saka|tapos)? ?(?:i-?post|post|upload|publish)(?: (?:it|mo|na|natin))* (?:sa|to|on) .*$|(?:^|[ ,]+)(?:sa|in) (?:tagalog|english|ingles)(?= |$|,)/g;
// The subject when it was not said with "about": what is left of the sentence.
function subjectOf(words) { const rest = plain(words).replace(MAKE, '').replace(TIDY, ' ').replace(/\s+/g, ' ').replace(/^[ ,.:]+|[ ,.:]+$/g, '').replace(/ (?:na|ng|in|sa|with)$/, ''); return rest.replace(/[^a-z0-9]/g, '').length > 2 ? rest : ''; }
// What a later word changes: { seconds, style, to }, or null when it changes nothing.
export function changeOf(text) {
  const said = plain(text); const out = {}; const style = Object.entries(WORDS).find(([, re]) => re.test(said)); if (style) [out.style] = style; if (/\b(english|ingles)\b/.test(said)) out.to = 'en'; else if (/\btagalog\b/.test(said)) out.to = 'tl';
  const m = said.match(/(\d+) ?-?(segundo|second|sec|s\b|minuto|minute|min)/); if (m) { const n = Number(m[1]) * (/^min/.test(m[2]) ? 60 : 1); out.seconds = TIMES.reduce((a, [s]) => (Math.abs(s - n) < Math.abs(a - n) ? s : a), TIMES[0][0]); } return Object.keys(out).length ? out : null;
}
export const isYes = (t) => /^(oo|opo|yes|yep|yeah|sige|sige na|ok|okay|go|tara|game|simulan|simulan (mo )?na|start|start it|do it|gawin mo na|tuloy|ituloy)( na| po| lang)*$/.test(plain(t).replace(/[^a-z ]/g, '').trim());
export const isNo = (t) => /^(huwag|wag|hindi|hinde|no|nope|cancel|stop|itigil|ayaw|ayoko|wag na|huwag na|saka na|mamaya na|not now)( na| po| muna)*$/.test(plain(t).replace(/[^a-z ]/g, '').trim());
// usual: { style, seconds, to } from the settings of the site. Gives { about, style, seconds, to, own, words, why }.
export function planOf(words, usual = {}) {
  const made = graphFrom(words); if (made.why) return { why: made.why }; const said = changeOf(words) || {}; const of = (type) => made.graph.nodes.find((n) => n.type === type)?.values || {};
  const style = said.style || (of('toon').show ? '' : of('toon').style) || usual.style || 'piksel'; const english = !TAGALOG.test(plain(words)); const about = (made.topic || (made.own ? '' : subjectOf(words))).trim(); const trend = made.graph.nodes.some((n) => ['trend', 'prompt'].includes(n.type));
  return { words, own: made.own, free: trend || Boolean(of('toon').show), about, style, seconds: said.seconds || (/\d+ ?(?:segundo|sec|min)/.test(plain(words)) ? of('script').seconds : '') || usual.seconds || '30', to: said.to || (english ? 'en' : usual.to || 'tl') };
}
// The nodes of a plan, as the plan stands now.
// prepare(graph): puts the other choices of the settings in, before those of the plan.
export function graphOf(plan, prepare = () => {}) {
  const base = graphFrom(plan.own ? plan.words : `${plan.words}, ${plan.style === 'block' ? 'piksel' : plan.style}`); const g = base.graph; prepare(g); if (plan.own) return g;
  for (const n of g.nodes) { if (n.type === 'idea' && plan.about) n.values.topic = plan.about.slice(0, 500); if (n.type === 'script') Object.assign(n.values, { seconds: plan.seconds, to: plan.to }); if (n.type === 'toon' && !n.values.show) n.values.style = plan.style; if (n.type === 'tts') n.values.language = plan.to; if (n.type === 'post') n.values.to = plan.to; if (n.type === 'styleedit') n.values.style = { roblox: 'bloke', komiks: 'komiks', bloke: 'bloke' }[plan.style] || 'piksel'; }
  return g;
}
