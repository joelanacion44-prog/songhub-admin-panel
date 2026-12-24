// The eyes and the hands of the AI director, for the Live editor and for the node: the pictures it gets, and how its advice is carried out.
import { useStep } from './live-order.js';
import { MOVES } from './smart-moves.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

export { MARKS, MOVES } from './smart-moves.js';
const TOOL = { light: 'repair/lift', colour: 'colour/auto', sharp: 'repair/sharp', push: 'camera/slowIn', punch: 'camera/crash', pull: 'camera/slowOut', blur: 'colour/blur', follow: 'camera/follow', slow: 'speed/lazy', fast: 'speed/brisk' };
export const factsOf = (ed) => ({ seconds: totalOf(ed.clips), clips: ed.clips.length, captions: ed.captions.length > 0, music: Boolean(ed.music), shape: ed.value('aspect'), said: ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 1500) });

// Numbered pictures spread over the video, at least one of every clip when there is room: { image, frames: [{ time, clip, from, to, thumb }] }.
export async function sheetOf(ed, most, short, { bare, tell = () => {}, signal }) {
  const total = totalOf(ed.clips);
  const n = Math.max(3, Math.min(most, Math.max(ed.clips.length, Math.round(total / 1.5))));
  const times = ed.clips.length > 1 && ed.clips.length <= n
    ? ed.clips.flatMap((c, i) => { const k = Math.max(1, Math.floor((n * lengthOf(c)) / total)); return Array.from({ length: k }, (_, j) => startOf(ed.clips, i) + (lengthOf(c) * (j + 0.5)) / k); }).slice(0, most)
    : Array.from({ length: n }, (_, i) => (total * (i + 0.5)) / n);
  const frames = [];
  const pictures = [];
  await ed.withPictures(async (mediaAt) => {
    for (const [i, time] of times.entries()) {
      signal?.throwIfAborted();
      tell(`Tinitingnan ang larawan ${i + 1} sa ${times.length}`);
      const { index } = locate(ed.clips, time);
      pictures.push(bare(await mediaAt(time), time, ed.clips[index], short));
      const start = startOf(ed.clips, index);
      frames.push({ time, clip: ed.clips[index].id, from: Math.max(start, i ? (times[i - 1] + time) / 2 : 0), to: Math.min(start + lengthOf(ed.clips[index]), i < times.length - 1 ? (times[i + 1] + time) / 2 : total) });
    }
  });
  const [w, h] = [pictures[0].width, pictures[0].height];
  const across = Math.ceil(Math.sqrt((times.length * h) / w * 1.2)) || 1;
  const page = Object.assign(document.createElement('canvas'), { width: across * w, height: Math.ceil(times.length / across) * h }).getContext('2d');
  const one = Object.assign(document.createElement('canvas'), { width: w, height: h });
  pictures.forEach((p, i) => {
    one.getContext('2d').putImageData(p, 0, 0);
    frames[i].thumb = one.toDataURL('image/jpeg', 0.7);
    const [x, y] = [(i % across) * w, Math.floor(i / across) * h];
    page.putImageData(p, x, y);
    page.fillStyle = '#000'; page.fillRect(x, y, 34, 26);
    page.fillStyle = '#fff'; page.font = '700 19px sans-serif'; page.fillText(String(i + 1), x + 6, y + 20);
  });
  return { image: page.canvas.toDataURL('image/jpeg', 0.78), frames };
}

// Does what a piece of advice says. more: what the tools need. Returns it in words.
export async function carryOut(ed, tip, frames, more) {
  const frame = frames[tip.frame - 1];
  const index = ed.clips.findIndex((c) => c.id === frame.clip);
  if (MOVES[tip.do].clip && index < 0) throw new Error('Wala na ang clip na ito.');
  if (TOOL[tip.do]) return (await useStep(ed, { name: TOOL[tip.do], clip: index + 1, second: 0, words: '', off: false }, { ...more, time: startOf(ed.clips, index) + 0.02, pick: () => {} })).text;
  if (tip.do === 'drop') {
    if (ed.clips.length < 2) throw new Error('Iisa lang ang clip, kaya hindi ito maaalis.');
    ed.setClips(ed.clips.filter((c) => c.id !== frame.clip), 0);
    return 'Inalis ang clip';
  }
  if (tip.do === 'music') { await ed.reviseNow([{ action: 'music', text: tip.mood, find: '', number: 0, from: 0, to: 0 }]); return `Musika: ${ed.music.name}`; }
  ed.set(tip.do === 'join' ? { transition: 'dissolve' } : { effect: tip.do });
  ed.commit();
  return MOVES[tip.do].name;
}
