// The voice of the owner, made by ElevenLabs with the owner's own key. Free plans of ElevenLabs cannot copy a voice.
import { fail } from './_shared.js';
import { load, Problem, save } from './_store.js';

const FILE = 'settings/voice.json';
const API = 'https://api.elevenlabs.io/v1';
const TYPES = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' };
const read = async () => (await load(FILE)).data || {};

async function eleven(key, path, init = {}) {
  let response;
  try {
    response = await fetch(`${API}/${path}`, { ...init, headers: { ...init.headers, 'xi-api-key': key }, signal: AbortSignal.timeout(50000) });
  } catch { throw new Problem('Hindi maabot ang ElevenLabs. Subukan ulit.'); }
  if (response.ok) return response;
  const detail = (await response.text()).slice(0, 500);
  console.error('ElevenLabs', path.split('/')[0], response.status, detail);
  if (/api_key_id_used|start with 'sk_'/i.test(detail)) throw new Problem('ID lang ng key ang na-paste. Kailangan ang mismong API key na nagsisimula sa sk_. Isang beses lang ito ipinapakita ng ElevenLabs, kaya gumawa ng bago at kopyahin agad.');
  if (/quota|credits/i.test(detail)) throw new Problem('Ubos na ang credits mo sa ElevenLabs ngayong buwan.');
  if (/instant_voice_cloning|subscription|upgrade|paid_plan/i.test(detail)) throw new Problem('Kailangan ng bayad na plan ng ElevenLabs (Starter pataas) para makopya ang boses.');
  if (/voice_limit/i.test(detail)) throw new Problem('Puno na ang mga boses sa ElevenLabs mo. Magbura ng isa roon.');
  if (/missing_permissions/i.test(detail)) throw new Problem('Kulang ang pahintulot ng API key. Payagan ang Text to Speech at Voices.');
  if ([401, 403].includes(response.status)) throw new Problem('Hindi tinanggap ng ElevenLabs ang API key.');
  throw new Problem(`Hindi natuloy sa ElevenLabs (${response.status}). Subukan ulit.`);
}
const shown = ({ key, id, name }) => Response.json({ key: Boolean(key), name: id ? name : '' }, { headers: { 'cache-control': 'no-store' } });

export const ownVoiceActions = {
  voiceState: async () => shown(await read()),
  async voiceKey({ key }) {
    const given = String(key ?? '').trim();
    if (!/^[\w-]{20,200}$/.test(given)) throw new Problem('Hindi mukhang API key ng ElevenLabs iyan.');
    await eleven(given, 'voices?page_size=1');
    const next = { key: given };
    await save(FILE, next);
    return shown(next);
  },
  // consent: the owner says that it is their own voice. Nobody else's voice is copied.
  async voiceClone({ audio, type, consent }) {
    if (consent !== true) throw new Problem('Lagyan muna ng check na boses mo ito.');
    const kind = String(type).split(';')[0];
    if (!Object.hasOwn(TYPES, kind) || typeof audio !== 'string') return fail(400, 'Hindi tama ang recording.');
    const bytes = Buffer.from(audio, 'base64');
    if (bytes.length < 20000 || bytes.length > 3e6) return fail(400, 'Mag-record ng mga 30 segundo.');
    const now = await read();
    if (!now.key) throw new Problem('Ilagay muna ang API key ng ElevenLabs.');
    const form = new FormData();
    form.set('name', 'Boses ko (Eksena)');
    form.append('files', new Blob([bytes], { type: kind }), `boses.${TYPES[kind]}`);
    form.set('remove_background_noise', 'true');
    const { voice_id: id } = await (await eleven(now.key, 'voices/add', { method: 'POST', body: form })).json();
    if (!id) throw new Problem('Hindi nagawa ng ElevenLabs ang boses. Subukan ulit.');
    const next = { key: now.key, id, name: 'Boses ko' };
    await save(FILE, next);
    if (now.id) await eleven(now.key, `voices/${encodeURIComponent(now.id)}`, { method: 'DELETE' }).catch(() => {}); // the copy it replaces
    return shown(next);
  },
  async voiceSay({ text }) {
    if (typeof text !== 'string' || !text.trim() || text.length > 300) return fail(400, 'Hindi tama ang haba ng text.');
    const { key, id } = await read();
    if (!key || !id) throw new Problem('Wala pang kopya ng boses mo.');
    const made = await eleven(key, `text-to-speech/${encodeURIComponent(id)}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }) });
    return new Response(await made.arrayBuffer(), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
  },
  async voiceForget() {
    const { key, id } = await read();
    if (key && id) await eleven(key, `voices/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    await save(FILE, {});
    return shown({});
  },
};
