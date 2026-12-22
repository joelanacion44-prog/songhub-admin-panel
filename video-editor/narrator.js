// The narrator of the Live editor: writes the words with AI, reads them with a voice or records the owner, and puts them on the timeline.
import { encodeWav, groupWords, splitScript } from './captions.js';
import { recordScenes } from './lines.js';
import { dropVoice, loadVoice, measureVoice, saveVoice, soundLike } from './myvoice.js';
import { askBox } from './publish.js';
import { evenLoudness } from './resound.js';
import { timeWords } from './story.js';
import { VOICE_EFFECTS } from './voicefx.js';

const $ = (id) => document.getElementById(id);
const PASSWORD = 'editor-password';
const RATE = 24000;
const GAP = 0.18; // seconds between the lines
const READ = 'Magandang araw! Ito ang totoong boses ko. Kapag nagkukuwento ako, minsan mabagal, minsan mabilis, at minsan natatawa pa ako. Ngayon, pakinggan mo kung paano ako magbilang: isa, dalawa, tatlo, apat, lima. Mahilig akong gumawa ng video tungkol sa pagkain, biyahe, at mga simpleng bagay sa bahay. Salamat sa panonood, at huwag kalimutang mag-follow!';

async function call(path, body, signal) {
  const response = await fetch(`/api/${path}`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify(body) }).catch((error) => { throw error.name === 'AbortError' ? error : new Error('Hindi maabot ang server. I-check ang internet.'); });
  if (response.ok) return response;
  if (response.status === 401) sessionStorage.removeItem(PASSWORD);
  throw new Error((await response.json().catch(() => ({}))).error || `Hindi nagawa ang boses (${response.status}).`);
}
async function sound(blob) {
  const context = new OfflineAudioContext(1, 1, RATE);
  const buffer = await context.decodeAudioData(await blob.arrayBuffer());
  if (buffer.numberOfChannels === 1) return buffer;
  const one = context.createBuffer(1, buffer.length, RATE);
  const [a, b] = [buffer.getChannelData(0), buffer.getChannelData(1)];
  one.copyToChannel(a.map((v, i) => (v + b[i]) / 2), 0);
  return one;
}
const toWav = (samples) => new Blob([encodeWav(samples, RATE)], { type: 'audio/wav' });

// editor(): the editor behind the page. work(name, task): runs a slow task while nothing else can run. ready(): asks for the password.
export function createNarrator({ editor, work, ready }) {
  const say = (text, bad = false) => { $('narrateSay').textContent = text; $('narrateSay').classList.toggle('bad', bad); };
  let copy = { key: false, name: '' }; // the paid copy of the own voice
  $('narrateEffect').append(...VOICE_EFFECTS.map(([value, name]) => new Option(name, value)));

  function show() {
    const ed = editor();
    const me = loadVoice();
    const like = $('narrateVoice').querySelector('[value=like]');
    like.textContent = me ? 'Kahawig ng boses ko (English, libre)' : 'Kahawig ng boses ko (i-record muna)';
    const exact = $('narrateVoice').querySelector('[value=copy]');
    exact.textContent = copy.name ? 'Kopya ng boses ko (Tagalog, English)' : 'Kopya ng boses ko (kailangan ng ElevenLabs)';
    $('myVoiceState').textContent = [me && `May sample na ng boses mo, mga ${Math.round(me.pitch)} Hz ang taas.`, copy.name && 'May kopya na rin sa ElevenLabs.'].filter(Boolean).join(' ') || 'Wala pang sample ng boses mo.';
    $('myVoiceDrop').hidden = !me && !copy.name;
    $('copyKeyPart').hidden = copy.key;
    $('copyMake').hidden = !copy.key;
    const voice = ed?.voice;
    $('narrateNow').hidden = !voice;
    if (voice) {
      $('narrateName').textContent = `${voice.name}, ${voice.buffer.duration.toFixed(1)} segundo`;
      $('narrateEffect').value = voice.effect || '';
      $('narrateLoud').value = ed.value('voiceVolume');
      $('videoLoud').value = ed.value('volume');
    }
  }

  /* ---------- making it ---------- */

  async function lines(signal, pieces) {
    const who = $('narrateVoice').value;
    if (who === 'record') {
      const done = await recordScenes(pieces.map((text) => ({ say: text })), signal);
      if (!done) throw new Error('Itinigil ang recording.');
      return Promise.all(done.filter((d) => d.audio).map(async (d) => ({ text: d.say, buffer: await sound(d.audio) })));
    }
    const me = loadVoice();
    if (who === 'like' && !me) throw new Error('I-record muna ang sample ng boses mo sa “Sariling boses”.');
    if (who === 'copy' && !copy.name) throw new Error('Gumawa muna ng kopya ng boses mo sa “Sariling boses”.');
    const made = [];
    for (const [i, text] of pieces.entries()) {
      say(`Ginagawa ang boses, ${i + 1} sa ${pieces.length}…`);
      let blob;
      if (who === 'copy') blob = await (await call('box', { action: 'voiceSay', text }, signal)).blob();
      else if (['babae', 'lalaki'].includes(who)) blob = await (await call('voice', { text, voice: who }, signal)).blob();
      else blob = await (await call('speak', { text, voice: who === 'like' ? (me.pitch < 165 ? 'daniel' : 'hannah') : who }, signal)).blob();
      const buffer = await sound(blob);
      made.push({ text, buffer: who === 'like' ? await soundLike(buffer, me) : buffer });
    }
    return made;
  }
  $('narrateGo').addEventListener('click', () => work('Narrator', async (signal) => {
    const pieces = splitScript($('narrateText').value);
    if (!pieces.length) throw new Error('Isulat muna ang sasabihin, o ipasulat sa AI.');
    const parts = await lines(signal, pieces);
    if (!parts.length) throw new Error('Walang na-record na boses.');
    const ed = editor();
    const gap = Math.round(GAP * RATE);
    const all = new Float32Array(parts.reduce((n, p) => n + p.buffer.length + gap, 0));
    const start = $('narrateHere').checked ? ed.player.time : 0;
    const words = [];
    let at = 0;
    for (const { text, buffer } of parts) {
      all.set(evenLoudness(buffer.getChannelData(0)), at);
      words.push(...timeWords(text, start + at / RATE, buffer.duration));
      at += buffer.length + gap;
    }
    const name = $('narrateVoice').value === 'record' ? 'Boses ko' : $('narrateVoice').selectedOptions[0].textContent.replace(/ \(.*/, '');
    const captions = $('narrateCaptions').checked ? groupWords(words.filter((w) => w.start < ed.player.duration), Number(ed.value('max'))) : null;
    await ed.narrate(toWav(all), start, name, captions);
    const over = start + all.length / RATE - ed.player.duration;
    show();
    say(over > 0.5 ? `Nailagay na, pero sobra ng ${over.toFixed(1)} segundo sa video. Paikliin ang script o ilagay sa simula.` : 'Nailagay na ang narrator. Hininaan ang tunog ng video.', over > 0.5);
    return { text: `Naglagay ng narrator: ${name}`, play: start };
  }).catch((error) => { say(error.name === 'AbortError' ? 'Itinigil.' : error.message, true); show(); }));

  $('narrateWrite').addEventListener('click', () => work('Narrator', async (signal) => {
    const ed = editor();
    const heard = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 320);
    const topic = $('narrateTopic').value.trim();
    if (!topic && !heard) throw new Error('Isulat kung tungkol saan ang video.');
    say('Isinusulat ng AI ang sasabihin…');
    const seconds = [15, 30, 60, 90].find((s) => s >= ed.player.duration * 0.85) || 90;
    const { text } = await (await call('script', { topic: `${topic || 'Ang laman ng video'}${heard ? `. Sinasabi sa video: ${heard}` : ''}`.slice(0, 500), to: $('narrateLanguage').value, seconds }, signal)).json();
    $('narrateText').value = text;
    say('Tapos na. Basahin at ayusin, tapos pindutin ang Gawin ang boses.');
    return { text: 'Isinulat ang script ng narrator' };
  }).catch((error) => say(error.name === 'AbortError' ? 'Itinigil.' : error.message, true)));

  const change = (task) => { try { const done = task(editor()); if (done?.catch) done.catch((error) => say(error.message, true)); } catch (error) { say(error.message, true); } };
  $('narrateEffect').addEventListener('change', () => change(async (ed) => { say('Binabago ang boses…'); await ed.voiceEffect($('narrateEffect').value); say('Tapos na. I-play para marinig.'); }));
  $('narrateLoud').addEventListener('input', () => change((ed) => ed.set({ voiceVolume: $('narrateLoud').value })));
  $('videoLoud').addEventListener('input', () => change((ed) => ed.set({ volume: $('videoLoud').value })));
  $('narrateMove').addEventListener('click', () => change((ed) => { ed.moveVoice(ed.player.time); say('Dito na magsisimula ang narrator.'); }));
  $('narrateRemove').addEventListener('click', () => change((ed) => { ed.removeVoice(); show(); say('Inalis ang narrator. Ibinalik ang lakas ng video.'); }));

  /* ---------- the own voice ---------- */

  let sample = null; // the recording, only kept while the window is open
  let recorder = null;
  const tell = (text, bad = false) => { $('myVoiceSay').textContent = text; $('myVoiceSay').classList.toggle('bad', bad); };
  $('myVoice').addEventListener('click', async () => {
    if (!await ready()) return;
    $('myVoiceText').textContent = READ;
    tell('');
    show();
    $('myVoiceDialog').showModal();
    askBox({ action: 'voiceState' }).then((state) => { copy = state; show(); }, (error) => tell(error.message, true));
  });
  $('myVoiceRecord').addEventListener('click', async () => {
    if (recorder) return recorder.stop();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } }); } catch (error) { console.warn(error); return tell('Hindi mabuksan ang mikropono. Payagan ito sa settings ng browser.', true); }
    const chunks = [];
    const began = Date.now();
    recorder = new MediaRecorder(stream, { audioBitsPerSecond: 96000 });
    const clock = setInterval(() => {
      const s = Math.round((Date.now() - began) / 1000);
      tell(`Nagre-record, ${s} segundo. Basahin nang natural.`);
      if (s >= 60) recorder?.stop();
    }, 500);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      clearInterval(clock);
      const { mimeType } = recorder;
      recorder = null;
      stream.getTracks().forEach((t) => t.stop());
      $('myVoiceRecord').textContent = 'I-record ulit';
      if (!$('myVoiceDialog').open) return;
      tell('Sinusuri ang boses…');
      try {
        const blob = new Blob(chunks, { type: mimeType });
        const me = await measureVoice(await sound(blob));
        if (!me || me.seconds < 6) throw new Error('Kulang o mahina ang narinig na boses. Lumapit sa mikropono at basahin ang buong text.');
        saveVoice({ pitch: me.pitch, bands: me.bands, at: Date.now() });
        sample = blob;
        URL.revokeObjectURL($('myVoicePlay').src);
        $('myVoicePlay').src = URL.createObjectURL(blob);
        $('myVoicePlay').hidden = false;
        show();
        tell('Nakuha na ang boses mo. Puwede mo nang piliin ang “Kahawig ng boses ko”.');
      } catch (error) { console.warn(error); tell(error.message, true); }
    };
    recorder.start();
    $('myVoiceRecord').textContent = 'Itigil ang record';
    return undefined;
  });
  $('myVoiceDialog').addEventListener('close', () => { recorder?.stop(); $('myVoicePlay').pause(); });
  $('myVoiceDrop').addEventListener('click', async () => {
    if (!confirm('Buburahin ang sample ng boses mo rito, pati ang kopya at API key ng ElevenLabs. Ituloy?')) return;
    dropVoice();
    sample = null;
    $('myVoicePlay').hidden = true;
    try { if (copy.key) copy = await askBox({ action: 'voiceForget' }); tell('Nabura na.'); } catch (error) { tell(error.message, true); }
    show();
  });
  const press = (id, task) => $(id).addEventListener('click', async () => {
    $(id).disabled = true;
    try { await task(); } catch (error) { console.warn(error); tell(error.message, true); }
    $(id).disabled = false;
    show();
  });
  press('copyKeySave', async () => { tell('Tinitingnan ang key…'); copy = await askBox({ action: 'voiceKey', key: $('copyKey').value }); $('copyKey').value = ''; tell('Tama ang key. Mag-record, tapos gumawa ng kopya.'); });
  press('copyGo', async () => {
    if (!sample) throw new Error('Mag-record muna sa itaas, mga 30 segundo o higit pa.');
    if (!$('copyMine').checked) throw new Error('Lagyan muna ng check na boses mo ito.');
    tell('Ginagawa ng ElevenLabs ang kopya…');
    const bytes = new Uint8Array(await sample.arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    copy = await askBox({ action: 'voiceClone', audio: btoa(text), type: sample.type, consent: true });
    tell('Handa na ang kopya ng boses mo. Piliin ang “Kopya ng boses ko”.');
  });
  $('narrateVoice').addEventListener('change', () => {
    const who = $('narrateVoice').value;
    say(who === 'record' ? 'Ipapakita ang bawat linya habang nagre-record ka.' : ['babae', 'lalaki'].includes(who) ? 'Tagalog ito, pero kailangan ng credits sa Vercel AI Gateway.' : who === 'copy' ? 'Gagamitin ang credits mo sa ElevenLabs.' : 'English lang ang boses na ito. Kapag Tagalog ang script, may accent.');
    if ((who === 'like' && !loadVoice()) || (who === 'copy' && !copy.name)) $('myVoice').click();
  });
  return { show };
}
