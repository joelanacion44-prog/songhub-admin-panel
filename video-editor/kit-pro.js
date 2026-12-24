// The 42 advanced tools of the live editor: grading, 3D, studio sound, and edits that go through the whole video by themselves.
import { soundOf } from './plan.js';
import { drawPro, GRADES, LOOKS_3D } from './pro-shader.js';
import { lengthOf, splitAt, startOf, totalOf } from './timeline.js';
import { VOICES_PRO } from './voicefx.js';

const stop = (text) => { throw new Error(text); };
const many = (ed) => { if (ed.clips.length < 2) stop('Kailangan ng dalawa o higit pang clip. Hatiin muna ang video.'); };
const free = (ed) => { if (ed.voice) stop('May voice over na ang video, at mawawala ito sa tiyempo. Gawin muna ito bago lagyan ng boses.'); };

const grades = GRADES.map(([id, name, options]) => (options
  ? { id, name, many: true, options: [...options, ['off', 'Alisin']], run: ({ ed, clip, all }, choice) => {
    ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? { ...c, grade: choice === 'off' ? '' : `${id}:${choice}` } : c)));
    return choice === 'off' ? `Inalis: ${name}` : `${name}: ${options.find(([v]) => v === choice)[1]}`;
  } }
  : { id, name, on: (c) => c.grade === id, values: { grade: id }, off: { grade: '' } }));

// Cuts the timeline at these moments, in seconds.
function cutAt(ed, times) {
  let { clips } = ed;
  const before = clips.length;
  for (const time of times) clips = splitAt(clips, time, ed.newId(), 0.25);
  if (clips.length > before) ed.setClips(clips);
  return clips.length - before;
}
// Where the picture changes at once: samples through the video, then looks closer around every jump.
async function sceneCuts({ ed, clip, all, start, end, signal, tell }) {
  const [from, to] = all ? [0, totalOf(ed.clips)] : [start, end];
  const known = ed.clips.map((_, i) => startOf(ed.clips, i));
  const step = Math.max(0.3, (to - from) / 220);
  const cuts = [];
  const ctx = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d', { willReadFrequently: true });
  await ed.withPictures(async (mediaAt) => {
    const look = async (time) => { signal?.throwIfAborted(); const m = await mediaAt(time); ctx.drawImage(m.el, 0, 0, 24, 24); return ctx.getImageData(0, 0, 24, 24).data; };
    const far = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / (a.length * 0.75); };
    const steps = [];
    let last = await look(from + 0.02);
    for (let time = from + step; time < to - 0.05; time += step) {
      const now = await look(time);
      steps.push({ time, d: far(last, now), a: last, b: now });
      last = now;
      tell(`Hinahanap ang mga eksena: ${Math.round(((time - from) / (to - from)) * 100)}%`);
    }
    const usual = [...steps].sort((a, b) => a.d - b.d)[Math.floor(steps.length / 2)]?.d || 0;
    for (const { time, d, a, b } of steps) {
      if (d < Math.max(24, usual * 3)) continue;
      let [low, high] = [time - step, time];
      while (high - low > 0.045) { const middle = (low + high) / 2; const now = await look(middle); if (far(now, a) < far(now, b)) low = middle; else high = middle; }
      if (known.every((k) => Math.abs(k - high) > 0.3)) cuts.push(high);
    }
  });
  if (clip.kind === 'image' && !all) return [];
  return cuts;
}
const JOINS = ['whipPan', 'spinZoom', 'glitchCut', 'slices', 'blur', 'page', 'tilesFlip', 'squeeze'];
const edits = [
  { id: 'scenes', name: 'Hatiin sa bawat eksena', slow: true, stops: true, many: true, run: async (k) => {
    const count = cutAt(k.ed, await sceneCuts(k));
    return count ? `Hinati sa ${count + 1} eksena` : 'Walang nakitang palit ng eksena';
  } },
  { id: 'perLine', name: 'Hatiin sa bawat caption', run: ({ ed }) => {
    if (!ed.captions.length) stop('Gumawa muna ng captions.');
    const count = cutAt(ed, ed.captions.slice(1).map((c) => c[0].start - 0.04));
    return count ? `Hinati sa ${count + 1} bahagi, ayon sa captions` : 'Hati na ang video sa bawat caption';
  } },
  { id: 'gaps', name: 'Alisin ang dead air', slow: true, run: ({ ed, desk }) => { free(ed); return desk.press('autoCut'); } },
  { id: 'jumpZoom', name: 'Palit-lapit sa bawat putol', watch: true, run: ({ ed }) => {
    many(ed);
    ed.setClips(ed.clips.map((c, i) => ({ ...c, keys: [], zoom: i % 2 ? 1.2 : 1 })));
    return { text: 'Salitan ang layo at lapit ng bawat clip', play: 0 };
  } },
  { id: 'fit', name: 'Ikasya sa oras', options: [['15', '15 segundo'], ['30', '30 segundo'], ['60', '60 segundo']], run: ({ ed }, want) => {
    free(ed);
    const total = totalOf(ed.clips);
    if (total <= Number(want) + 0.05) stop(`Mas maikli na ang video sa ${want} segundo.`);
    // First a little faster, so that nothing is lost; what is still too long goes from the end of every clip.
    const quick = Math.min(1.35, total / want);
    let clips = ed.clips.map((c) => (c.kind === 'image' ? c : { ...c, speed: Math.min(4, c.speed * quick) }));
    const part = Number(want) / totalOf(clips);
    if (part < 1) clips = clips.map((c) => ({ ...c, out: c.in + (c.out - c.in) * part }));
    ed.setClips(clips, 0);
    return { text: `${total.toFixed(1)} segundo naging ${totalOf(clips).toFixed(1)}${part < 0.99 ? ', may pinutol sa dulo ng bawat clip' : ', walang pinutol'}`, play: 0 };
  } },
  { id: 'even', name: 'Pantay na haba ng clip', run: ({ ed }) => {
    many(ed);
    free(ed);
    const short = Math.max(0.8, Math.min(...ed.clips.map(lengthOf)));
    ed.setClips(ed.clips.map((c) => ({ ...c, out: Math.min(c.out, c.in + short * c.speed) })), 0);
    return `Tig-${short.toFixed(1)} segundo na ang bawat clip`;
  } },
  { id: 'teaser', name: 'Pasilip sa simula', options: [['2', '2 segundo'], ['3', '3 segundo']], run: ({ ed, clip, source, start }, seconds) => {
    free(ed);
    const from = Math.max(clip.in, Math.min(source, clip.out - 0.6 * clip.speed));
    if (start < 0.05 && from - clip.in < 0.5) stop('Ilagay muna ang linya sa pinakamagandang bahagi ng video.');
    const taste = { ...clip, id: ed.newId(), in: from, out: Math.min(clip.out, from + seconds * clip.speed), transition: 'none', ...(clip.kind === 'image' && { in: 0, out: Number(seconds) }) };
    ed.setClips([taste, ...ed.clips.map((c, i) => (i ? c : { ...c, transition: 'whipPan' }))], 0);
    return { text: 'Inilagay sa simula ang bahaging ito, bilang pasilip', play: 0 };
  } },
  { id: 'loop', name: 'Loop na walang putol', run: ({ ed }) => {
    free(ed);
    const total = totalOf(ed.clips);
    if (total < 2) stop('Masyadong maikli ang video para rito.');
    const cut = splitAt(ed.clips, total / 2, ed.newId());
    const at = Math.max(1, cut.findIndex((_, i) => startOf(cut, i) >= total / 2 - 0.02));
    ed.setClips([...cut.slice(at).map((c, i) => (i ? c : { ...c, transition: 'none' })), ...cut.slice(0, at).map((c, i) => (i ? c : { ...c, transition: 'blur' }))], 0);
    return { text: 'Ang dulo ay karugtong na ng simula. Bagay sa video na paulit-ulit', play: 0 };
  } },
  { id: 'cutSounds', name: 'Tunog sa bawat putol', bot: 'sfx', lane: 'sounds', run: ({ ed }) => {
    many(ed);
    const fresh = ed.clips.slice(1).map((_, i) => startOf(ed.clips, i + 1) - 0.08).filter((time) => ed.sounds.every((s) => Math.abs(s.start - time) > 0.3)).map((time, i) => soundOf('Whoosh', i, Math.max(0, time), 0.7, ed.newId));
    if (!fresh.length) stop('May tunog na ang bawat putol.');
    ed.put({ sounds: [...ed.sounds, ...fresh] });
    return { text: `Naglagay ng ${fresh.length} tunog sa mga putol`, play: Math.max(0, fresh[0].start - 0.8) };
  } },
  { id: 'mixJoins', name: 'Iba-ibang transition', run: ({ ed }) => {
    many(ed);
    ed.setClips(ed.clips.map((c, i) => (i ? { ...c, transition: JOINS[(i - 1) % JOINS.length] } : c)));
    return { text: `Iba-iba na ang ${ed.clips.length - 1} transition`, play: Math.max(0, startOf(ed.clips, 1) - 0.8) };
  } },
];

export const fitTo = (ed, seconds) => edits.find((t) => t.id === 'fit').run({ ed }, seconds).text; // for the nodes
const paint = (ctx, id) => { drawPro(ctx, id, 1.3); };
// setting and voiceTools come from the other files of the kit.
export const kitPro = (setting, voiceTools) => [
  { name: 'Kusang edit', bot: 'cut', lane: 'clips', tools: edits },
  { name: 'Pro na kulay at ilaw', bot: 'colour', lane: 'clips', picture: paint, tools: grades },
  { name: '3D at istilo', bot: 'colour', lane: 'effects', picture: paint, tools: LOOKS_3D.map(([id, name]) => setting(id, name, (c) => c.fx === id, { fx: id }, { fx: '' }, { watch: true })) },
  { name: 'Pro na tunog', bot: 'sfx', lane: 'clips', tools: voiceTools(VOICES_PRO) },
];
