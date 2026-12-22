// Gives a video file another sound track. The picture is copied as it is, so nothing gets blurrier and the timing stays the same.
const LONGEST = 20 * 60; // seconds; the whole sound is held in memory
const RATE = 48000;

// change(buffer) returns the new sound, or null to leave the file alone. Returns the new file, or null.
// The file is wrapped again because the Nodes page hands over files of another window, which the library does not accept.
export async function resound(file, change) {
  const mb = await import('./vendor/mediabunny.js');
  const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(new Blob([file])) });
  let output = null;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await input.getPrimaryAudioTrack()) return null;
    if (await input.computeDuration() > LONGEST) throw new Error('Hanggang 20 minuto lang ang kayang baguhin ang tunog. Hatiin muna ang video.');
    const old = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer()).catch(() => null);
    const sound = old && await change(old);
    if (!sound) return null;
    const codec = (await Promise.all(['aac', 'opus'].map(async (c) => await mb.canEncodeAudio(c, { numberOfChannels: sound.numberOfChannels, sampleRate: RATE, bitrate: 160e3 }) && c))).find(Boolean);
    if (!codec) throw new Error('Hindi kaya ng browser na ito ang pagbabago ng tunog. Subukan ang Chrome.');
    const target = new mb.BufferTarget();
    const webm = track.codec === 'vp8';
    output = new mb.Output({ format: webm ? new mb.WebMOutputFormat() : new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const video = new mb.EncodedVideoPacketSource(track.codec);
    const audio = new mb.AudioBufferSource({ codec: webm ? 'opus' : codec, bitrate: 160e3 });
    output.addVideoTrack(video, { rotation: track.rotation });
    output.addAudioTrack(audio);
    await output.start();
    const adding = audio.add(sound).then(() => audio.close());
    const decoderConfig = await track.getDecoderConfig();
    let started = false;
    for await (const packet of new mb.EncodedPacketSink(track).packets()) {
      if (packet.timestamp < 0 && !started && packet.type !== 'key') continue;
      await video.add(packet.timestamp < 0 ? packet.clone({ timestamp: 0 }) : packet, started ? undefined : { decoderConfig });
      started = true;
    }
    video.close();
    await adding;
    await output.finalize();
    output = null;
    return new File([target.buffer], file.name || 'video.mp4', { type: webm ? 'video/webm' : 'video/mp4' });
  } finally {
    if (output && output.state !== 'finalized') await output.cancel().catch(() => {});
    input.dispose();
  }
}

// Brings speech to the same loudness, without clipping.
export function evenLoudness(samples, wanted = 0.13) {
  const size = 2400;
  const loud = [];
  for (let k = 0; k < samples.length; k += size) {
    let sum = 0;
    const end = Math.min(samples.length, k + size);
    for (let i = k; i < end; i++) sum += samples[i] ** 2;
    loud.push(Math.sqrt(sum / (end - k)));
  }
  const top = Math.max(0, ...loud);
  const active = loud.filter((v) => v > top * 0.2);
  const now = active.reduce((n, v) => n + v, 0) / (active.length || 1);
  if (now < 0.001) return samples;
  const gain = Math.min(6, wanted / now);
  return samples.map((v) => { const x = v * gain; const a = Math.abs(x); return a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); });
}

// Puts a beep over [start, end] ranges in seconds, in place.
export function beepOver(channels, ranges, rate) {
  for (const samples of channels) {
    for (const [from, to] of ranges) {
      const [a, b] = [Math.max(0, Math.round(from * rate)), Math.min(samples.length, Math.round(to * rate))];
      const edge = rate * 0.008;
      for (let i = a; i < b; i++) {
        const open = Math.min(1, (i - a) / edge, (b - i) / edge);
        samples[i] = samples[i] * (1 - open) + 0.16 * open * Math.sin((2 * Math.PI * 1000 * i) / rate);
      }
    }
  }
}

/* ---------- swear words ---------- */
const PARTS = ['putang', 'tangina', 'tanginamo', 'kingina', 'pakshet', 'pakshit', 'tarantad', 'punyet', 'gagong', 'fuck', 'shit', 'bitch', 'asshole', 'motherf']; // anywhere in a word
const WHOLE = ['puta', 'gago', 'gaga', 'ulol', 'kupal', 'leche', 'lintik', 'bastard', 'tang', 'kantot', 'pokpok'];
const plain = (word) => word.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

// The numbers of the words to cover. more: extra words of the user.
export function swearWords(words, more = []) {
  const own = more.map(plain).filter(Boolean);
  const found = new Set();
  words.forEach((word, i) => {
    const w = plain(word);
    const next = plain(words[i + 1] ?? '');
    if (['putang', 'tang', 'king'].includes(w) && /^ina(mo)?$/.test(next)) { found.add(i); found.add(i + 1); return; }
    if (w === 'tang' || !w) return; // also the name of a drink
    if (own.includes(w) || WHOLE.includes(w) || PARTS.some((p) => w.includes(p))) found.add(i);
  });
  return found;
}
export const starred = (word) => word.replace(/[\p{L}\p{N}]+/u, (w) => w[0] + '*'.repeat(Math.max(2, w.length - 1)));
