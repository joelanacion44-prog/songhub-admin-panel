// Free Tagalog voices from Google Gemini, with the owner's own free key. The key stays on this device and goes from the browser straight to Google.
// Google allows only a few requests a day for free, so all lines of a video go in one request and are cut apart here.
const KEY = 'gemini-key';
const API = 'https://generativelanguage.googleapis.com/v1beta';
export const GEMINI_VOICES = { kore: 'Kore', leda: 'Leda', puck: 'Puck', orus: 'Orus' };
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
// The models that speak change their names now and then, so Google is asked which there are. The quick ones come first.
export const speakersIn = (models) => (models || []).filter((m) => /tts/i.test(m.name) && (!m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent')))
  .map((m) => m.name.replace(/^models\//, '')).sort((a, b) => /pro/i.test(a) - /pro/i.test(b) || b.localeCompare(a, 'en', { numeric: true }));
let speakers = null;
async function speakersOf(key, signal) {
  if (!speakers?.length) speakers = speakersIn((await google('models?pageSize=1000', key, null, signal)).models);
  if (!speakers.length) throw new Error('Walang boses na magagamit ang Google key na ito.');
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

/* ---------- speaking ---------- */

const bytesOf = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
// Reads the lines and gives { rate, parts: Float32Array[] }, one part for each line.
export async function speakTagalog(lines, voice, signal, again = true) {
  const key = geminiKey();
  if (!key) throw new Error('Ilagay muna ang libreng Google key.');
  const models = await speakersOf(key, signal);
  const text = `Basahin nang natural sa wikang Filipino, parang nagkukuwento sa isang kaibigan. Huminto nang dalawang segundo sa pagitan ng mga talata. Basahin lang ang mga talata, wala nang iba:\n\n${lines.join('\n\n')}`;
  const body = { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: GEMINI_VOICES[voice] || 'Kore' } } } } };
  let busy = null;
  for (const model of models.slice(0, 5)) { // each model has its own free share
    let answer;
    try { answer = await google(`models/${model}:generateContent`, key, body, signal); } catch (error) {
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
    return { rate, parts: cutLines(sound, rate, lines.map((l) => l.length + 6)).map(([a, b]) => sound.slice(a, b)) };
  }
  if (again && busy?.soon > 0 && busy.soon <= 65) {
    await new Promise((resolve) => { setTimeout(resolve, busy.soon * 1000 + 1000); });
    signal?.throwIfAborted();
    return speakTagalog(lines, voice, signal, false);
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
  const form = make('form', { method: 'dialog' }, title, make('p', { textContent: 'Galing ito sa Google. Kailangan lang ng libreng key, isang beses.' }),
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
