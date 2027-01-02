// Free Tagalog voices from Google Gemini, with the owner's own free key. The key stays on this device and goes from the browser straight to Google.
// Google allows only a few requests a day for free, so all lines of a video go in one request and are cut apart here.
import { PHONE, phoneLines, phoneNow } from './phone-voice.js';
import { alignLines, cutSpans } from './align.js';
import { encodeWav } from './captions.js';
import { orderHeard, orderText, writtenInEnglish } from './spoken-order.js';
import { TTS_VOICES } from './tts-voices.js';

const KEY = 'gemini-key';
const API = 'https://generativelanguage.googleapis.com/v1beta';
export const GEMINI_VOICES = Object.fromEntries(TTS_VOICES.map(([id, name]) => [id, name]));
export const geminiKey = () => localStorage.getItem(KEY) || '';
export const dropGeminiKey = () => localStorage.removeItem(KEY);

const REASONS = [
  [/API[_ ]key not valid|API_KEY_INVALID/i, 'Hindi tama ang Google key. Kopyahin ulit at i-paste.'],
  [/location is not supported/i, 'Hindi pa available ang Gemini API sa lugar mo.'],
  [/PERMISSION_DENIED|SERVICE_DISABLED|blocked/i, 'Hindi pinapayagan ng Google ang key na ito. Gumawa ng bago sa Google AI Studio.'],
];
async function google(path, key, body, signal) {
  let response;
  try {
    response = await fetch(`${API}/${path}`, { method: body ? 'POST' : 'GET', signal, headers: { 'x-goog-api-key': key, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Hindi maabot ang Google. I-check ang internet.');
  }
  if (response.ok) return response.json();
  const detail = await response.text();
  console.warn('Gemini', response.status, detail.slice(0, 600));
  const said = REASONS.find(([pattern]) => pattern.test(detail))?.[1];
  const soon = response.status === 429 && !/PerDay/i.test(detail) ? Number(detail.match(/"retryDelay":\s*"(\d+)/)?.[1]) || 0 : 0; // only too many in one minute
  throw Object.assign(new Error(said || (response.status === 429 ? 'Ubos na ang libreng boses ng Google sa ngayon. Subukan ulit bukas, o gamitin ang English na boses.' : `Hindi nagawa ng Google ang boses (${response.status}). Subukan ulit.`)), { status: response.status, soon });
}
// The models that speak change their names now and then, so Google is asked which there are. The Pro ones have no free share, so they are never used.
export const speakersIn = (models) => (models || []).filter((m) => /tts/i.test(m.name) && !/pro/i.test(m.name) && (!m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent')))
  .map((m) => m.name.replace(/^models\//, '')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
let speakers = null;
async function speakersOf(key, signal) {
  if (!speakers?.length) speakers = speakersIn((await google('models?pageSize=1000', key, null, signal)).models);
  if (!speakers.length) throw new Error('Walang libreng boses na magagamit ang Google key na ito.');
  return speakers;
}

/* ---------- cutting the lines apart ---------- */

// The parts of the sound that belong to each line: [[from, to], …] in samples. weights: how long each line is, in letters. Pure, so it can be tested.
export function cutLines(sound, rate, weights) {
  const step = Math.round(rate * 0.02);
  const loud = Array.from({ length: Math.ceil(sound.length / step) }, (_, i) => { let s = 0; const end = Math.min(sound.length, (i + 1) * step); for (let k = i * step; k < end; k++) s += sound[k] ** 2; return Math.sqrt(s / Math.max(1, end - i * step)); });
  const limit = ([...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.92)] || 0) * 0.07;
  const first = Math.max(0, loud.findIndex((v) => v > limit));
  const last = Math.max(first + 1, loud.findLastIndex((v) => v > limit) + 1);
  const gaps = [];
  for (let i = first; i < last;) { if (loud[i] > limit) { i++; continue; } const from = i; while (i < last && loud[i] <= limit) i++; if (i - from >= 6) gaps.push([from, i]); }
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let sum = 0;
  const wanted = weights.slice(0, -1).map((w) => { sum += w; return first + ((last - first) * sum) / total; });
  // The best gaps, in order: long ones, near the place where the line should end.
  const n = wanted.length;
  let cuts = null;
  if (n && gaps.length >= n) {
    const value = (g, i) => Math.min(gaps[g][1] - gaps[g][0], 60) / 20 - (6 * Math.abs((gaps[g][0] + gaps[g][1]) / 2 - wanted[i])) / (last - first);
    const best = Array.from({ length: n }, () => Array(gaps.length).fill(-Infinity));
    const back = Array.from({ length: n }, () => Array(gaps.length).fill(-1));
    for (let i = 0; i < n; i++) {
      let top = [i ? -Infinity : 0, -1];
      for (let g = i; g < gaps.length; g++) {
        if (i && best[i - 1][g - 1] > top[0]) top = [best[i - 1][g - 1], g - 1];
        best[i][g] = top[0] + value(g, i);
        back[i][g] = top[1];
      }
    }
    let g = best[n - 1].indexOf(Math.max(...best[n - 1]));
    cuts = [];
    for (let i = n - 1; i >= 0; i--) { cuts[i] = gaps[g]; g = back[i][g]; }
  } else if (n) { // it was read without rests: the quietest moment near each end
    const reach = Math.round(0.45 / 0.02);
    cuts = wanted.map((w) => { let at = Math.round(w); for (let k = Math.max(first + 1, Math.round(w) - reach); k < Math.min(last - 1, w + reach); k++) if (loud[k] < loud[at]) at = k; return [at, at]; });
  }
  const edges = [[0, first], ...(cuts || []), [last, last]];
  const pad = 3; // a breath of 0.06 seconds at both ends
  return weights.map((_, i) => [Math.max(0, edges[i][1] - pad) * step, Math.min(sound.length, Math.min(edges[i + 1][0] + pad, i === n ? loud.length : edges[i + 1][1] || Infinity) * step)]);
}

/* ---------- listening to the owner ---------- */

// The voices of Google and how each sounds; the one that is nearest to the owner is changed the least.
const NEAR = 'Women: Zephyr bright, Kore firm, Leda youthful, Aoede breezy, Callirrhoe easy-going, Autonoe bright, Despina smooth, Erinome clear, Laomedeia upbeat, Achernar soft, Gacrux mature, Pulcherrima forward, Vindemiatrix gentle, Sulafat warm. '
  + 'Men: Puck upbeat, Charon informative, Fenrir excitable, Orus firm, Enceladus breathy, Iapetus clear, Umbriel easy-going, Algieba smooth, Algenib gravelly, Rasalgethi informative, Alnilam firm, Schedar even, Achird friendly, Zubenelgenubi casual, Sadachbia lively, Sadaltager knowledgeable.';
export const NEAR_NAMES = [...NEAR.matchAll(/([A-Z][a-z]+) [a-z]/g)].map((m) => m[1]).filter((n) => !['Women', 'Men'].includes(n));
const listenersIn = (models) => (models || []).filter((m) => /gemini.*flash/i.test(m.name) && !/tts|image|live|audio|embed/i.test(m.name) && (!m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent')))
  .map((m) => m.name.replace(/^models\//, '')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
// wav: a short sample of the owner, who agreed to it. Gives { google, style }, or nothing when Google cannot do it now.
export async function hearStyle(wav, signal) {
  const key = geminiKey();
  if (!key) return null;
  try {
    const models = listenersIn((await google('models?pageSize=1000', key, null, signal)).models);
    const bytes = new Uint8Array(await wav.arrayBuffer());
    let data = '';
    for (let i = 0; i < bytes.length; i += 0x8000) data += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    for (const model of models.slice(0, 3)) {
      const answer = await google(`models/${model}:generateContent`, key, {
        contents: [{ parts: [{ inlineData: { mimeType: 'audio/wav', data: btoa(data) } }, { text: `This is a narrator. voice: the name from this list that sounds most like this person. ${NEAR} style: in English, at most 35 words, how this person speaks, for an actor who has to read in the same way: pace, energy, mood, accent, where the voice rises, rests. Do not say who it is and do not repeat what is said.` }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { voice: { type: 'STRING', enum: NEAR_NAMES }, style: { type: 'STRING' } }, required: ['voice', 'style'] } },
      }, signal).catch((error) => { if ([404, 429, 500, 503].includes(error.status)) return null; throw error; });
      const text = answer?.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text;
      if (!text) continue;
      const { voice, style } = JSON.parse(text);
      if (NEAR_NAMES.includes(voice)) return { google: voice, style: String(style || '').replace(/\s+/g, ' ').slice(0, 300) };
    }
  } catch (error) { if (error.name === 'AbortError') throw error; console.warn(error); }
  return null;
}

/* ---------- speaking ---------- */

// What was really said, word by word, by the free ear of the site (Groq Whisper). Null when nobody can listen now.
async function hearWords(sound, rate, english, signal) {
  let password = '';
  try { password = sessionStorage.getItem('editor-password') || ''; } catch { /* no storage */ }
  const seconds = sound.length / rate;
  const to = seconds < 120 ? 16000 : 8000;
  if (!password || seconds > 240) return null;
  const small = Float32Array.from({ length: Math.floor(seconds * to) }, (_, i) => { const at = (i * rate) / to; const k = Math.floor(at); return sound[k] + ((sound[k + 1] ?? sound[k]) - sound[k]) * (at - k); });
  try {
    const response = await fetch(`/api/transcribe?language=${english ? 'en' : 'tl'}`, { method: 'POST', signal, headers: { 'content-type': 'audio/wav', 'x-editor-password': encodeURIComponent(password) }, body: encodeWav(small, to) });
    if (!response.ok) return null;
    const { words } = await response.json();
    return words?.length ? words : null;
  } catch (error) { if (error.name === 'AbortError') throw error; console.warn(error); return null; }
}

// Whether the site can listen to the sound: it needs the password, and not more than four minutes.
const canHear = (lines) => { try { return Boolean(sessionStorage.getItem('editor-password')) && lines.join(' ').length / 13 < 225; } catch { return false; } };
const bytesOf = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
// manner: how to read it, in English words (delivery.js, tts-voices.js). voice: a name of GEMINI_VOICES, or the measured voice of the owner { pitch, google, style }. Reads the lines and gives { rate, parts: Float32Array[] }, one part for each line.
// english: what the caller believes; what the lines themselves say comes first, since a wrong language made Google translate the script and read the order aloud.
export async function speakTagalog(lines, voice, signal, again = true, manner = '', asked = false) {
  const english = writtenInEnglish(lines, asked); if (voice === PHONE || phoneNow()) return phoneLines(lines, voice, signal, english);
  const key = geminiKey();
  if (!key) throw new Error('Ilagay muna ang libreng Google key.');
  const models = await speakersOf(key, signal);
  const own = typeof voice === 'object' ? voice : null;
  const name = own ? own.google || (own.pitch < 165 ? 'Orus' : 'Leda') : GEMINI_VOICES[voice] || 'Kore';
  // Short, in English, and with a clear mark where the script begins: a longer order in Filipino was sometimes read aloud.
  const how = [own?.style?.replace(/[.\s]+$/, ''), manner].filter(Boolean).join('; ') || 'natural, as if telling a story to a friend';
  const bodyOf = (text) => ({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: name } } } } });
  // When nobody will listen to the sound afterwards, only the script is sent: what is not there cannot be read aloud.
  let bare = !canHear(lines); let spare = null; let busy = null;
  let unsure = false; const tried = new Map();
  for (const model of models.slice(0, 5).flatMap((m) => [m, m])) { // each model has its own free share; the second time only after a sound that nobody could check
    if (tried.get(model) === (bare ? 'bare' : 'told') || (tried.has(model) && !bare)) continue; tried.set(model, bare ? 'bare' : 'told');
    let answer;
    try { answer = await google(`models/${model}:generateContent`, key, bodyOf(bare ? lines.join('\n\n') : orderText(lines, how, english)), signal); } catch (error) {
      if (![404, 429, 500, 503].includes(error.status)) throw error;
      busy = busy?.status === 429 ? busy : error;
      continue;
    }
    const got = answer.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!got) { busy ||= new Error('Walang ibinalik na boses ang Google. Subukan ulit, o baguhin ang script.'); continue; }
    const bytes = bytesOf(got.data);
    let [rate, sound] = [Number(got.mimeType?.match(/rate=(\d+)/)?.[1]) || 24000, null];
    if (/l16|pcm|s16le/i.test(got.mimeType || '')) { const view = new DataView(bytes.buffer); sound = Float32Array.from({ length: bytes.length >> 1 }, (_, i) => view.getInt16(i * 2, true) / 32768); } else {
      const context = new OfflineAudioContext(1, 1, rate);
      sound = (await context.decodeAudioData(bytes.buffer)).getChannelData(0);
      ({ sampleRate: rate } = context);
    }
    let words = bare && !canHear(lines) ? null : await hearWords(sound, rate, english, signal);
    const spans = words && alignLines(words, lines);
    if (spans) { if (spans.lead > 1) console.warn(`${spans.lead} words before the script were left out`); return { rate, parts: cutSpans(sound, rate, spans) }; }
    const order = words ? orderHeard(words, lines) : 0; if (order) { console.warn(`The order was read aloud, ${order.toFixed(1)} s were left out`); sound = sound.slice(Math.round(order * rate)); words = words.filter((w) => w.start >= order - 0.1); }
    const plainly = { rate, parts: cutLines(sound, rate, lines.map((l) => l.length + 6)).map(([a, b]) => sound.slice(a, b)) };
    if (bare && !words) return plainly; if (!words) { spare = plainly; bare = true; continue; } // nobody could listen to it: once more with the script alone
    if (words.length <= lines.join(' ').split(/\s+/).length * 1.35) return plainly; // only heard badly: there are not more words than in the script
    if (bare) return plainly; unsure = true; bare = true; // something else was said: once more with the script alone
  }
  if (spare) throw new Error('Hindi ma-check ang boses ngayon. Subukan ulit mamaya, para siguradong script lang ang mababasa.');
  if (unsure) throw new Error('Hindi tama ang nabasa ng Google. Pindutin ulit, o paikliin ang script.');
  if (again && busy?.soon > 0 && busy.soon <= 65) {
    await new Promise((resolve) => { setTimeout(resolve, busy.soon * 1000 + 1000); });
    signal?.throwIfAborted();
    return speakTagalog(lines, voice, signal, false, manner, asked);
  }
  throw busy;
}

// As a sound of 24,000 samples a second, like all other voices of the site.
export function bufferOf(samples, rate) {
  const to = 24000;
  const all = rate === to ? samples : Float32Array.from({ length: Math.round((samples.length * to) / rate) }, (_, i) => { const at = (i * rate) / to; const k = Math.floor(at); return samples[k] + ((samples[k + 1] ?? samples[k]) - samples[k]) * (at - k); });
  const buffer = new OfflineAudioContext(1, 1, to).createBuffer(1, Math.max(1, all.length), to);
  buffer.copyToChannel(all, 0);
  return buffer;
}

/* ---------- asking for the key ---------- */

const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
// True when there is a key, after asking for it when needed. skip: the words of a button to go on without it, which gives 'skip'.
export function geminiReady(skip = '') {
  if (geminiKey()) return Promise.resolve(true);
  const box = make('dialog', { id: 'geminiDialog' });
  const title = make('h2', { id: 'geminiTitle', textContent: 'Libreng boses na Tagalog' });
  box.setAttribute('aria-labelledby', title.id);
  const input = make('input', { type: 'password', autocomplete: 'off', spellcheck: false });
  const say = make('p', { className: 'hint' });
  say.setAttribute('role', 'status');
  const go = make('button', { type: 'submit', className: 'primary', textContent: 'I-save' });
  const no = make('button', { type: 'button', textContent: 'Isara' });
  const pass = skip && make('button', { type: 'button', textContent: skip });
  const form = make('form', { method: 'dialog' }, title, make('p', { textContent: 'Galing ito sa Google AI Studio. Kailangan lang ng libreng key, isang beses. Huwag lagyan ng billing o card ang project ng key, para siguradong walang bayad.' }),
    make('ol', {}, make('li', {}, make('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener', textContent: 'Buksan ang Google AI Studio' }), ' at mag-sign in.'), make('li', { textContent: 'Pindutin ang Create API key, tapos Copy.' }), make('li', { textContent: 'I-paste dito.' })),
    make('label', {}, 'Google key ', input), say,
    make('p', { className: 'hint', textContent: 'Sa device na ito lang naka-save ang key. Kaunti lang ang libreng gamit bawat araw. Sa libreng key, puwedeng gamitin ng Google ang text para pagandahin ang serbisyo nila.' }), make('div', { className: 'actions' }, go, pass, no));
  box.append(form);
  return new Promise((resolve) => {
    let ok = false;
    no.addEventListener('click', () => box.close());
    if (pass) pass.addEventListener('click', () => { ok = 'skip'; box.close(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const key = input.value.trim();
      if (!/^[\w.-]{20,200}$/.test(key)) { say.textContent = 'Hindi mukhang key iyan. Kopyahin ulit mula sa Google AI Studio.'; return; }
      go.disabled = true;
      say.className = 'hint';
      say.textContent = 'Tinitingnan ang key…';
      try {
        speakers = null;
        await speakersOf(key);
        localStorage.setItem(KEY, key);
        ok = true;
        box.close();
      } catch (error) { say.className = 'hint bad'; say.textContent = error.message; }
      go.disabled = false;
    });
    box.addEventListener('close', () => { box.remove(); resolve(ok); });
    document.body.append(box);
    box.showModal();
  });
}
