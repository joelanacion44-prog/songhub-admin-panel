// The Tagalog voices for videos that are made in the cloud. The owner lends the free Google key to the site; it is stored encrypted, and neither a page nor the cloud computer ever gets it back.
import { del } from '@vercel/blob';
import { load, Problem, save } from './_store.js';

const FILE = 'settings/speech.json';
const API = 'https://generativelanguage.googleapis.com/v1beta/';
const NONE = { headers: { 'cache-control': 'no-store' } };
const keyOf = async () => String((await load(FILE)).data?.key || '');
export const canSpeak = async () => Boolean(await keyOf());

const google = (path, key, body) => fetch(API + path, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': key, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(54000) });
const LIST = 'models?pageSize=1000';
// Only the voices, and never the Pro ones, which cost money.
const speaker = (path) => /^models\/[\w.-]{1,80}:generateContent$/.test(path) && /tts/i.test(path) && !/pro/i.test(path);

export const speechActions = {
  speechState: async () => Response.json({ key: await canSpeak() }, NONE),
  async speechKey({ key }) {
    const given = String(key ?? '').trim();
    if (!/^[\w.-]{20,200}$/.test(given)) throw new Problem('Hindi mukhang Google key iyan.');
    const answer = await google(LIST, given).catch(() => { throw new Problem('Hindi maabot ang Google. Subukan ulit.'); });
    if (!answer.ok) { console.error('Speech key', answer.status); throw new Problem('Hindi tinanggap ng Google ang key. Gumawa ng bago sa Google AI Studio.'); }
    await save(FILE, { key: given });
    return Response.json({ key: true }, NONE);
  },
  async speechDrop() { await del(FILE); return Response.json({ key: false }, NONE); },
  // Worker: asks Google for a voice in the name of the owner. The answer goes on as it comes, because the sound of a long script is large.
  async speechSay({ path, body }) {
    if (path !== LIST && !speaker(String(path))) throw new Problem('Boses lang ang puwedeng hingin dito.');
    const key = await keyOf(); if (!key) throw new Problem('Wala nang Google key sa site. Buksan ang automation sa Nodes at i-save ulit.');
    let asked = null;
    if (path !== LIST) {
      const text = body?.contents?.[0]?.parts?.[0]?.text; const voiceName = body?.generationConfig?.speechConfig?.voiceConfig?.prebuiltVoiceConfig?.voiceName;
      if (typeof text !== 'string' || !text.trim() || text.length > 20000 || !/^[A-Za-z]{2,30}$/.test(voiceName || '')) throw new Problem('Hindi mabasa ang ipapabasa.');
      asked = { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } } };
    }
    let answer; try { answer = await google(path, key, asked); } catch (error) { console.error('Speech', error.name); return Response.json({ error: 'Matagal sumagot ang Google.' }, { status: 503, ...NONE }); } // the page then tries the next voice model
    if (!answer.ok) console.error('Speech', answer.status);
    return new Response(answer.body, { status: answer.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  },
};
