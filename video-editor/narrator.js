// The narrator of the Live editor: writes the words with AI, reads them with a voice or records the owner, and puts them on the timeline.
import { groupWords, splitScript } from './captions.js';
import { bufferOf, geminiKey, speakTagalog } from './gemini.js';
import { recordScenes } from './lines.js';
import { deliver, keepManner, keptManner, levelOf, mannerOf, orderOf, pace, PRESETS, tagOf } from './delivery.js';
import { dropVoice, loadVoice, soundLike } from './myvoice.js';
import { askBox } from './publish.js';
import { stretch } from './stretch.js';
import { chooseVoice, dropSaved, MINE, savedVoices, takeSample } from './voicecopy.js';
import { VOICE_EFFECTS } from './voicefx.js';
import { call, joinLines, lengthFor, sound, toWav } from './voiceover.js';
import { TTS_CHOICES, TTS_VOICES } from './tts-voices.js';
import { isGoogle, needsGoogle, readLines, voiceReady } from './voices.js';

const $ = (id) => document.getElementById(id);
const READ = 'Magandang araw! Ito ang totoong boses ko. Kapag nagkukuwento ako, minsan mabagal, minsan mabilis, at minsan natatawa pa ako. Ngayon, pakinggan mo kung paano ako magbilang: isa, dalawa, tatlo, apat, lima. Mahilig akong gumawa ng video tungkol sa pagkain, biyahe, at mga simpleng bagay sa bahay. Salamat sa panonood, at huwag kalimutang mag-follow!';

const manly = (who) => TTS_VOICES.find(([id]) => id === who)?.[2] === 'lalaki';
// editor(): the editor behind the page. work(name, task): runs a slow task while nothing else can run. ready(): asks for the password.
export function createNarrator({ editor, work, ready }) {
  const say = (text, bad = false) => { $('narrateSay').textContent = text; $('narrateSay').classList.toggle('bad', bad); };
  let copy = { key: false, name: '' }; // the paid copy of the own voice
  $('freeVoices').append(...TTS_CHOICES.map(([id, name]) => new Option(name, id)));
  let voices = []; // the saved ones
  const KEPT = 'narrate-voice';
  const saved = (who) => voices.find((v) => `my:${v.id}` === who);
  async function showVoices(pick = '') { // pick: the value that is chosen now
    voices = await savedVoices();
    const now = pick || (voices.length || !$('narrateVoice').dataset.ready ? localStorage.getItem(KEPT) : '') || $('narrateVoice').value;
    $('narrateVoice').dataset.ready = 'yes';
    $('myVoices').hidden = !voices.length;
    $('myVoices').replaceChildren(...voices.map((v) => new Option(v.name, `my:${v.id}`)));
    if ([...$('narrateVoice').options].some((o) => o.value === now)) $('narrateVoice').value = now;
    if (!$('narrateVoice').value) $('narrateVoice').value = voices[0] ? `my:${voices[0].id}` : 'record';
    if (pick) localStorage.setItem(KEPT, pick);
    $('voiceTry').hidden = $('narrateVoice').value === 'record';
    $('voiceList').replaceChildren(...voices.map((v) => {
      const li = document.createElement('li');
      const button = (text, run, label = text) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text }); b.setAttribute('aria-label', `${label}: ${v.name}`); b.addEventListener('click', run); return b; };
      const name = Object.assign(document.createElement('strong'), { textContent: v.name });
      const about = Object.assign(document.createElement('small'), { textContent: `${v.seconds} segundo${v.google ? ', itinugma ng Google' : ''}` });
      li.append(name, about, button('Orihinal', () => playOf(v.blob), 'Pakinggan ang orihinal'), button('Ilagay sa video', () => putWhole(v), 'Ilagay mismo ang recording sa video'),
        button('Burahin', async () => { if (!confirm(`Buburahin ang boses na “${v.name}” sa device na ito. Ituloy?`)) return; await dropSaved(v.id); if ($('narrateVoice').value === `my:${v.id}`) localStorage.removeItem(KEPT); await showVoices(); show(); }));
      return li;
    }));
  }
  const player = new Audio();
  const playOf = (blob) => { editor()?.player.pause(); URL.revokeObjectURL(player.src); player.src = URL.createObjectURL(blob); player.play().catch(() => {}); };
  const hint = (text, bad = false) => { $('voiceFileSay').textContent = text; $('voiceFileSay').classList.toggle('bad', bad); };
  const failed = (tellIt) => (error) => { console.warn(error); tellIt(error.name === 'AbortError' ? 'Itinigil.' : error.message, true); show(); };
  $('copyPick').addEventListener('click', () => $('voiceFile').click());
  $('voiceFile').addEventListener('change', async () => {
    const [file] = $('voiceFile').files;
    $('voiceFile').value = '';
    if (!file || !confirm(MINE)) return;
    $('copyPick').disabled = true;
    hint('Pinapakinggan ang boses…');
    try {
      await takeSample(file);
      const [mine] = await savedVoices();
      await showVoices(`my:${mine.id}`);
      hint(`Naka-save na ang “${mine.name}” at napili na sa Boses. ${geminiKey() ? 'Pindutin ang Pakinggan ang boses.' : 'Para magsalita ito ng Tagalog, hihingin ang libreng Google key.'}`);
    } catch (error) { failed(hint)(error); }
    $('copyPick').disabled = false;
    show();
  });
  // The recording itself, as it is.
  const putWhole = (v) => work('Narrator', async () => {
    const ed = editor();
    const start = $('narrateHere').checked ? ed.player.time : 0;
    await ed.narrate(v.whole || v.blob, start, v.name, null);
    show();
    const over = start + ed.voice.buffer.duration - ed.player.duration;
    hint(`Nailagay na ang mismong boses mo sa video.${over > 0.5 ? ` Mas mahaba ito nang ${over.toFixed(1)} segundo, kaya mapuputol sa dulo.` : ''}`);
    return { text: `Inilagay ang boses: ${v.name}`, play: start };
  }).catch(failed(hint));
  // How fast and how firm: kept on this device, the same for the next video. A change is heard at once in the voice that was just made, without asking the AI again.
  let manner = keptManner();
  let made = null; // { key, parts, again }: the lines as they came from the voice
  function showManner() {
    $('narrateSpeed').value = manner.speed;
    $('narrateHard').value = manner.hard;
    $('narrateSpeedNow').textContent = `${manner.speed}%`;
    $('narrateHardNow').textContent = `${manner.hard}%`;
    for (const [i, b] of [...$('narratePresets').children].entries()) b.setAttribute('aria-pressed', PRESETS[i][1].speed === manner.speed && PRESETS[i][1].hard === manner.hard);
  }
  function setManner(next, done) {
    manner = mannerOf(next);
    showManner();
    if (!done) return;
    keepManner(manner);
    if (made?.again && editor()?.voice?.name === made.name) work('Narrator', async () => { say('Binabago ang bilis at tigas…'); const said = await made.again(); show(); say(said); return { text: said, play: made.start }; }).catch(failed(say));
  }
  $('narratePresets').append(...PRESETS.map(([name, values]) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name }); b.addEventListener('click', () => setManner(values, true)); return b; }));
  for (const id of ['narrateSpeed', 'narrateHard']) for (const type of ['input', 'change']) $(id).addEventListener(type, () => setManner({ speed: $('narrateSpeed').value, hard: $('narrateHard').value }, type === 'change'));
  showManner();
  const trials = new Map(); // a voice is only made once to listen to, the free share is small
  $('voiceTry').addEventListener('click', () => work('Narrator', async (signal) => {
    const who = $('narrateVoice').value;
    const tagalog = $('narrateLanguage').value === 'tl';
    const key = `${who} ${tagalog} ${levelOf(manner.hard)}`;
    if (!trials.has(key)) {
      const mine = saved(who);
      if (mine) await chooseVoice(mine);
      const real = mine ? 'like' : who;
      if (!await voiceReady(real, tagalog)) throw new Error('Ilagay ang libreng Google key, o pumili ng ibang boses.');
      say('Ginagawa ang halimbawa…');
      const line = tagalog ? 'Magandang araw! Ganito ang magiging tunog ng boses na ito sa video mo.' : 'Hello! This is how this voice will sound in your video.';
      trials.set(key, ['babae', 'lalaki'].includes(real) ? await (await call('voice', { text: line, voice: real }, signal)).blob() : (await readLines([line], real, { tagalog, signal, hard: manner.hard }))[0]);
    }
    playOf(who === 'record' ? trials.get(key) : toWav((await deliver(await sound(trials.get(key)), manner)).getChannelData(0)));
    say('Ito ang magiging tunog.');
  }).catch(failed(say)));
  $('narrateRead').addEventListener('click', () => {
    $('narrateText').value = spoken();
    $('narrateCaptions').checked = true; // they follow the voice
    say('Nakuha ang mga salita. Itutugma ang captions sa bagong boses.');
  });
  const spoken = () => (editor()?.captions || []).map((c) => c.map((w) => w.word).join(' ')).join(' ');
  showVoices().then(show);
  $('narrateEffect').append(...VOICE_EFFECTS.map(([value, name]) => new Option(name, value)));

  function show() {
    const ed = editor();
    const me = loadVoice();
    $('narrateRead').hidden = !ed?.captions.length;
    const like = $('narrateVoice').querySelector('[value=like]');
    like.textContent = me ? 'Kahawig ng boses ko (libre)' : 'Kahawig ng boses ko (i-record muna)';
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

  async function lines(signal, pieces, who, tagalog) {
    if (who === 'record') {
      const done = await recordScenes(pieces.map((text) => ({ say: text })), signal);
      if (!done) throw new Error('Itinigil ang recording.');
      return Promise.all(done.filter((d) => d.audio).map(async (d) => ({ text: d.say, buffer: await sound(d.audio) })));
    }
    const mine = saved(who);
    if (mine) { await chooseVoice(mine); who = 'like'; }
    const me = loadVoice();
    if (who === 'like' && !me) throw new Error('Mag-upload o mag-record muna ng boses mo.');
    if (who === 'copy' && !copy.name) copy = await askBox({ action: 'voiceState' });
    if (who === 'copy' && !copy.name) throw new Error('Wala pang kopya sa ElevenLabs. Pindutin ang I-record, tapos ang “Gusto ko ng eksaktong kopya”.');
    if (!await voiceReady(who, tagalog)) throw new Error('Ilagay ang libreng Google key, o pumili ng ibang boses.');
    if (needsGoogle(who, tagalog) && geminiKey()) {
      say('Ginagawa ang boses…');
      const { rate, parts } = await speakTagalog(pieces, who === 'like' ? me : who, signal, true, orderOf(manner.hard));
      return Promise.all(pieces.map(async (text, i) => { const buffer = bufferOf(parts[i], rate); return { text, buffer: who === 'like' ? await soundLike(buffer, me) : buffer }; }));
    }
    const made = [];
    for (const [i, text] of pieces.entries()) {
      say(`Ginagawa ang boses, ${i + 1} sa ${pieces.length}…`);
      let blob;
      if (who === 'copy') blob = await (await call('box', { action: 'voiceSay', text }, signal)).blob();
      else if (['babae', 'lalaki'].includes(who)) blob = await (await call('voice', { text, voice: who }, signal)).blob();
      else blob = await (await call('speak', { text: `${tagOf(manner.hard)} ${text}`.trim(), voice: who === 'like' ? (me.pitch < 165 ? 'daniel' : 'hannah') : who }, signal)).blob();
      const buffer = await sound(blob);
      made.push({ text, buffer: who === 'like' ? await soundLike(buffer, me) : buffer });
    }
    return made;
  }
  // A little faster when the words are longer than the video, never so fast that it sounds strange.
  function fitted(parts, room) {
    const rests = parts.length * 0.18;
    const speed = Math.min(1.3, parts.reduce((n, p) => n + p.buffer.duration, 0) / Math.max(0.5, room - rests - 0.1));
    if (speed <= 1.02) return parts;
    return parts.map(({ text, buffer }) => {
      const [samples] = stretch([buffer.getChannelData(0)], speed, buffer.sampleRate);
      const short = new OfflineAudioContext(1, 1, buffer.sampleRate).createBuffer(1, samples.length, buffer.sampleRate);
      short.copyToChannel(samples, 0);
      return { text, buffer: short };
    });
  }
  async function put({ text, who, tagalog, start, captions, fit, signal }) {
    const pieces = splitScript(text, 175);
    if (!pieces.length) throw new Error('Isulat muna ang sasabihin, o ipasulat sa AI.');
    const name = who === 'record' ? 'Boses ko' : [...$('narrateVoice').options].find((o) => o.value === who).textContent.replace(/ \(.*/, '');
    const key = JSON.stringify([pieces, who, tagalog, levelOf(manner.hard)]);
    const parts = who !== 'record' && made?.key === key ? made.parts : await lines(signal, pieces, who, tagalog); // only another speed: the same reading is used again
    if (!parts.length) throw new Error('Walang na-record na boses.');
    const lay = async () => {
      const ed = editor();
      let next = who === 'record' ? parts : await Promise.all(parts.map(async (p) => ({ ...p, buffer: await deliver(p.buffer, manner) }))); // a recording of the owner stays as it was said
      if (fit) next = fitted(next, ed.player.duration - start);
      const { blob, words, seconds } = joinLines(next, start, who === 'record' ? 0 : manner.hard);
      await ed.narrate(blob, start, name, captions ? groupWords(words.filter((w) => w.start < ed.player.duration), Number(ed.value('max'))) : null);
      made = { key: who === 'record' ? '' : key, parts, start, name, again: who === 'record' ? null : async () => { const { effect } = ed.voice; const { rate } = await lay(); if (effect) await ed.voiceEffect(effect); return `Bago na ang boses: mga ${rate} salita bawat minuto.`; } };
      return { rate: pace(text, seconds), over: start + seconds - 0.18 - ed.player.duration };
    };
    return { name, ...await lay() };
  }
  $('narrateGo').addEventListener('click', () => work('Narrator', async (signal) => {
    const start = $('narrateHere').checked ? editor().player.time : 0;
    const { name, over, rate } = await put({ text: $('narrateText').value, who: $('narrateVoice').value, tagalog: $('narrateLanguage').value === 'tl', start, captions: $('narrateCaptions').checked, fit: $('narrateFit').checked, signal });
    show();
    say(over > 0.5 ? `Nailagay na, pero sobra ng ${over.toFixed(1)} segundo sa video. Paikliin ang script o ilagay sa simula.` : `Nailagay na ang narrator, mga ${rate} salita bawat minuto. Hininaan ang tunog ng video.`, over > 0.5);
    return { text: `Naglagay ng narrator: ${name}`, play: start };
  }).catch(failed(say)));
  // Asked for in a sentence: { voice, quoted }. The words are those between quotation marks, else the captions, else the AI writes them.
  async function read({ voice, quoted }, signal) {
    const ed = editor();
    await showVoices();
    const topic = voice.match(/\b(?:tungkol sa|about|paksa:?)\s+(.{3,200})/i)?.[1].trim() || '';
    let text = quoted || (topic ? '' : spoken());
    let tagalog = !/\benglish\b/i.test(voice);
    if (!text) {
      const about = topic || ed.plan?.hook || ed.texts.map((t) => t.text).join('. ');
      if (!about) throw new Error('Sabihin kung ano ang babasahin. Halimbawa: lagyan ng boses tungkol sa pag-iipon.');
      ({ text } = await (await call('script', { topic: about.slice(0, 500), to: tagalog ? 'tl' : 'en', seconds: lengthFor(ed.player.duration) }, signal)).json());
    } else tagalog = /\b(ang|ng|mga|sa|na|ako|ko|mo|ka|ito|si|ay|at)\b/i.test(text);
    const now = $('narrateVoice').value;
    let who = /\b(lalaki|male)\b/i.test(voice) ? 'puck' : /\b(babae|female)\b/i.test(voice) ? 'kore' : saved(now) || isGoogle(now) || ['like', 'copy'].includes(now) ? now : voices[0] ? `my:${voices[0].id}` : 'kore';
    if (/\bboses (ko|natin)\b|\bsarili|\bakin/i.test(voice) && !saved(who) && voices[0]) who = `my:${voices[0].id}`;
    if (!tagalog && isGoogle(who)) who = manly(who) ? 'daniel' : 'hannah';
    if (isGoogle(who)) {
      const ready = await voiceReady(who, true, 'Gamitin ang English na boses');
      if (!ready) throw new Error('Kailangan ng libreng Google key para sa boses na Tagalog. O mag-upload ng boses mo sa tab na Tunog.');
      if (ready === 'skip') who = manly(who) ? 'daniel' : 'hannah';
    }
    const { name, over } = await put({ text, who, tagalog, start: 0, captions: !ed.captions.length || text === spoken(), fit: true, signal });
    show();
    return { text: `Nilagyan ng boses: ${name}${over > 0.5 ? `, pero sobra ng ${over.toFixed(1)} segundo` : ''}` };
  }

  $('narrateWrite').addEventListener('click', () => work('Narrator', async (signal) => {
    const ed = editor();
    const heard = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 320);
    const topic = $('narrateTopic').value.trim();
    if (!topic && !heard) throw new Error('Isulat kung tungkol saan ang video.');
    say('Isinusulat ng AI ang sasabihin…');
    const seconds = lengthFor(ed.player.duration);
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
        await takeSample(blob, `Recording ${new Date().toLocaleString('fil', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`);
        const [mine] = await savedVoices();
        await showVoices(`my:${mine.id}`);
        sample = blob;
        URL.revokeObjectURL($('myVoicePlay').src);
        $('myVoicePlay').src = URL.createObjectURL(blob);
        $('myVoicePlay').hidden = false;
        show();
        tell('Naka-save na ang boses mo at napili na sa Boses.');
      } catch (error) { console.warn(error); tell(error.message, true); }
    };
    recorder.start();
    $('myVoiceRecord').textContent = 'Itigil ang record';
    return undefined;
  });
  $('myVoiceDialog').addEventListener('close', () => { recorder?.stop(); $('myVoicePlay').pause(); });
  $('myVoiceDrop').addEventListener('click', async () => {
    if (!confirm('Buburahin ang lahat ng naka-save na boses mo rito, pati ang kopya at API key ng ElevenLabs. Ituloy?')) return;
    for (const v of await savedVoices()) await dropSaved(v.id);
    dropVoice();
    localStorage.removeItem(KEPT);
    await showVoices();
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
    sample ||= (saved($('narrateVoice').value) || voices[0])?.blob;
    if (!sample) throw new Error('Mag-upload o mag-record muna, mga 30 segundo o higit pa.');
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
    localStorage.setItem(KEPT, who);
    $('voiceTry').hidden = who === 'record';
    say(saved(who) ? 'Gagayahin ang naka-save na boses. Kahawig ito, hindi eksaktong kopya.' : who === 'record' ? 'Ipapakita ang bawat linya habang nagre-record ka.' : ['babae', 'lalaki'].includes(who) ? 'Tagalog ito, pero kailangan ng credits sa Vercel AI Gateway.' : who === 'copy' ? 'Gagamitin ang credits mo sa ElevenLabs.' : isGoogle(who) ? 'Tagalog ito at libre, gamit ang Google key mo.' : who === 'like' && geminiKey() ? 'Tagalog o English, ayon sa napiling Wika.' : 'English lang ang boses na ito. Kapag Tagalog ang script, may accent.');
    if ((who === 'like' && !loadVoice()) || (who === 'copy' && !copy.name)) $('myVoice').click();
  });
  return { show, read };
}
