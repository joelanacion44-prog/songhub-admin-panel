// The voices of the person's own ElevenLabs account, as a narrator. The key stays on this device and goes from the browser straight to ElevenLabs; what is read counts there as credits of that account.
const KEY = 'eleven-key'; const API = 'https://api.elevenlabs.io/v1'; const MODELS = ['eleven_multilingual_v2', 'eleven_v3', 'eleven_flash_v2_5', 'eleven_turbo_v2_5']; const MOST = 2500; // letters of one request
export const elevenKey = () => localStorage.getItem(KEY) || ''; export const dropEleven = () => { localStorage.removeItem(KEY); list = models = null; };
let list = null; let models = null;

// What ElevenLabs says, as words that help. Pure.
export function whyNot(status, detail = '') {
  if (/api_key_id_used|start with 'sk_'/i.test(detail)) return 'ID lang ng key ang na-paste. Kailangan ang mismong API key na nagsisimula sa sk_. Isang beses lang ito ipinapakita, kaya gumawa ng bago at kopyahin agad.';
  if (/library voices|paid_plan|free_users?_not_allowed|upgrade|subscription/i.test(detail)) return 'Galing sa Voice Library ang boses na ito. Kailangan ng bayad na plan ng ElevenLabs para magamit ito rito. Pumili ng ibang boses sa listahan, o mag-upgrade sa ElevenLabs.';
  if (/quota|credits/i.test(detail)) return 'Ubos na ang credits mo sa ElevenLabs ngayong buwan.'; if (/missing_permissions/i.test(detail)) return 'Kulang ang pahintulot ng API key. Payagan ang Text to Speech at Voices (Read).'; if (/voice_not_found|voice_does_not_exist/i.test(detail)) return 'Wala na ang boses na ito sa ElevenLabs mo. Pumili ng iba.';
  if (status === 401 || status === 403) return 'Hindi tinanggap ng ElevenLabs ang API key.'; if (status === 429) return 'Abala ang ElevenLabs. Subukan ulit pagkaraan ng isang minuto.'; return `Hindi natuloy sa ElevenLabs (${status}). Subukan ulit.`;
}
async function eleven(path, { key = elevenKey(), body, signal } = {}) {
  let response; try { response = await fetch(`${API}/${path}`, { method: body ? 'POST' : 'GET', signal, headers: { 'xi-api-key': key, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); } catch (error) { if (error.name === 'AbortError') throw error; throw new Error('Hindi maabot ang ElevenLabs. I-check ang internet.'); }
  if (response.ok) return response; const detail = (await response.text()).slice(0, 600); console.warn('ElevenLabs', response.status, detail); throw Object.assign(new Error(whyNot(response.status, detail)), { status: response.status });
}
// [{ id, name, about }]: own and made voices first, then those of the library, then the ready ones.
export async function elevenVoices(key = elevenKey()) {
  if (list && key === elevenKey()) return list; const { voices = [] } = await (await eleven('voices', { key })).json(); const rank = { cloned: 0, generated: 0, professional: 1, premade: 2 };
  const got = voices.filter((v) => /^[\w-]{10,60}$/.test(v?.voice_id)).map((v) => ({ id: v.voice_id, name: String(v.name || 'Boses').slice(0, 60), about: [v.labels?.gender, v.labels?.accent, v.category].filter(Boolean).join(', ').slice(0, 60), rank: rank[v.category] ?? 1 })).sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)); if (key === elevenKey()) list = got; return got;
}
// The model that speaks the language, as the account itself tells: the names and the languages of the models change. Pure with the answer given.
export function modelIn(all, language) { const can = (Array.isArray(all) ? all : []).filter((m) => m?.can_do_text_to_speech !== false && (language === 'en' ? ['en'] : ['fil', 'tl']).some((l) => (m?.languages || []).some((x) => x?.language_id === l))); return MODELS.find((id) => can.some((m) => m.model_id === id)) || can[0]?.model_id || MODELS[0]; }
async function modelFor(language, signal) { try { models ??= await (await eleven('models', { signal })).json(); } catch (error) { if (error.name === 'AbortError') throw error; return MODELS[0]; } /* a key without the right to read the models still speaks */ return modelIn(models, language); }
// "id|name" as the node keeps it. Pure.
export const PICKED = /^([\w-]{10,60})\|([^|\n]{0,60})$/; export const pickedOf = (value) => { const m = String(value || '').match(PICKED); return m ? { id: m[1], name: m[2] } : null; };
// One sound (Blob) for each line. Each request knows the line before and after it, so that the voice goes on and does not begin anew.
export async function elevenLines(lines, voice, { signal, language = 'tl', tell = () => {} } = {}) {
  const model = await modelFor(language, signal); const near = model !== 'eleven_v3'; const out = []; for (const [i, text] of lines.entries()) { signal?.throwIfAborted(); tell(`Boses ${i + 1} sa ${lines.length}`); out.push(await (await eleven(`text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, { signal, body: { text: text.slice(0, MOST), model_id: model, ...(near && i && { previous_text: lines[i - 1].slice(-300) }), ...(near && lines[i + 1] && { next_text: lines[i + 1].slice(0, 300) }) } })).blob()); } return out;
}

const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
// True when there is a key, after asking for it when needed.
export function elevenReady(again = false) {
  if (elevenKey() && !again) return Promise.resolve(true); const box = make('dialog', { id: 'geminiDialog' }); const title = make('h2', { id: 'elevenTitle', textContent: 'Mga boses mo sa ElevenLabs' }); box.setAttribute('aria-labelledby', title.id);
  const input = make('input', { type: 'password', autocomplete: 'off', spellcheck: false }); const say = make('p', { className: 'hint' }); say.setAttribute('role', 'status'); const go = make('button', { type: 'submit', className: 'primary', textContent: 'I-save' }); const no = make('button', { type: 'button', textContent: 'Isara' });
  const form = make('form', { method: 'dialog' }, title, make('p', { textContent: 'Lalabas dito ang lahat ng boses sa My Voices ng account mo, at puwede silang maging narrator.' }), make('ol', {}, make('li', {}, make('a', { href: 'https://elevenlabs.io/app/settings/api-keys', target: '_blank', rel: 'noopener', textContent: 'Buksan ang API keys ng ElevenLabs' }), ' at mag-sign in.'), make('li', { textContent: 'Gumawa ng key. Payagan ang Text to Speech, at Voices (Read).' }), make('li', { textContent: 'Kopyahin agad ang key na nagsisimula sa sk_ at i-paste dito.' })),
    make('label', {}, 'ElevenLabs API key ', input), say, make('p', { className: 'hint', textContent: 'Sa device na ito lang naka-save ang key. Gumagamit ng credits ng ElevenLabs mo ang bawat basa.' }), make('div', { className: 'actions' }, go, no)); box.append(form);
  return new Promise((resolve) => {
    let ok = false; no.addEventListener('click', () => box.close()); form.addEventListener('submit', async (e) => { e.preventDefault(); const key = input.value.trim(); if (!/^[\w-]{20,200}$/.test(key)) { say.className = 'hint bad'; say.textContent = 'Hindi mukhang API key ng ElevenLabs iyan.'; return; } go.disabled = true; say.className = 'hint'; say.textContent = 'Tinitingnan ang key…'; try { const got = await elevenVoices(key); localStorage.setItem(KEY, key); list = got; models = null; ok = true; box.close(); } catch (error) { say.className = 'hint bad'; say.textContent = error.message; } go.disabled = false; });
    box.addEventListener('close', () => { box.remove(); resolve(ok); }); document.body.append(box); box.showModal();
  });
}
