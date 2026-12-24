// Edit by text: what is said in the video as words. Cutting words here cuts the same part out of the video.
import { dropRange, totalOf } from './timeline.js';

const plain = (word) => word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}'-]/gu, '');
const FILLER = /^(u+h*m+|u+h+|a+h+|e+h+|e+r+m*|h+m+|a+hm+)$/;
// "araw araw" and "iba iba" are real words, so of single words only these count as said twice by mistake.
const SMALL = new Set('ang ng sa na nga mga si ni kay ay at o pero kasi yung iyong yong ako ikaw siya kami tayo kayo sila ko mo ka niya nila namin natin para kung kapag the a an i we you he she it they and but so to of in on is was my this that'.split(' '));

// The numbers of the words that can go: "uhm", and the first of what was said twice.
export function slipsOf(words) {
  const said = words.map((w) => plain(w.word));
  const out = new Set();
  said.forEach((w, i) => { if (FILLER.test(w)) out.add(i); });
  const kept = said.map((_, i) => i).filter((i) => !out.has(i) && said[i]);
  for (let i = 0; i < kept.length; i++) for (let n = 5; n > 0; n--) {
    const [one, two] = [kept.slice(i, i + n), kept.slice(i + n, i + 2 * n)];
    if (two.length < n || one.some((k, j) => said[k] !== said[two[j]])) continue;
    if (n === 1 && !SMALL.has(said[one[0]])) continue;
    if (n > 1 && new Set(one.map((k) => said[k])).size === 1) continue; // "ha ha ha ha"
    if (words[two[0]].start - words[one.at(-1)].end > 2) continue;
    one.forEach((k) => out.add(k));
    i += n - 1;
    break;
  }
  return [...out].sort((a, b) => a - b);
}
// The stretch of the video that goes with words from..to: the short silence after them goes too.
export function rangeOf(words, from, to, total) {
  const [before, after] = [words[from - 1], words[to + 1]];
  const start = Math.max(before ? before.end : 0, words[from].start - 0.04);
  const end = Math.min(after ? Math.max(words[to].end, after.start - 0.04) : total, words[to].end + 0.25);
  return [start, end];
}
// Cuts words out of the video, the last first so that the times of the others stay right.
export function cutWords(ed, numbers) {
  const words = ed.captions.flat();
  const groups = [];
  for (const n of numbers) { if (groups.at(-1)?.[1] === n - 1) groups.at(-1)[1] = n; else groups.push([n, n]); }
  let clips = ed.clips;
  const total = totalOf(clips);
  const first = groups.length ? rangeOf(words, ...groups[0], total)[0] : 0;
  for (const [from, to] of groups.reverse()) clips = dropRange(clips, ...rangeOf(words, from, to, total), ed.newId);
  const seconds = total - totalOf(clips);
  if (seconds > 0.01) ed.setClips(clips, Math.min(first, totalOf(clips) - 0.05));
  return seconds;
}

// go(text, task): does task() as one change of the owner. captions(): makes them.
// timeOf(s): how a moment is written. chosen(): after other words are picked.
export function createReader({ root, editor, tell, captions, free, timeOf, chosen = () => {} }) {
  const $ = (id) => root.querySelector(`#${id}`);
  let list = null; // the captions that are shown
  let spans = [];
  let words = [];
  let picked = null; // [from, to]
  let now = -1;
  const numbers = () => (picked ? Array.from({ length: picked[1] - picked[0] + 1 }, (_, i) => picked[0] + i) : []);
  function mark() {
    spans.forEach((s, i) => s.setAttribute('aria-pressed', Boolean(picked && i >= picked[0] && i <= picked[1])));
    const own = editor()?.captionsFrom === 'voice';
    $('readCut').disabled = $('readKeep').disabled = !picked || own;
    $('readNone').hidden = !picked;
    chosen();
  }
  function show() {
    const ed = editor();
    if (!ed || root.hidden || ed.captions === list) return;
    list = ed.captions;
    words = list.flat();
    picked = null;
    now = -1;
    spans = words.map((w, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: w.word }); b.dataset.i = i; return b; });
    $('readWords').replaceChildren(...list.map((line, n) => { const p = document.createElement('p'); const from = list.slice(0, n).reduce((s, l) => s + l.length, 0); p.append(Object.assign(document.createElement('button'), { type: 'button', className: 'at', textContent: timeOf(line[0].start) })); line.forEach((_, k) => p.append(spans[from + k], ' ')); return p; }));
    const own = ed.captionsFrom === 'voice';
    const slips = own ? [] : slipsOf(words);
    slips.forEach((i) => spans[i].classList.add('slip'));
    $('readMake').hidden = words.length > 0;
    $('readBar').hidden = !words.length;
    $('readSlips').hidden = !slips.length;
    $('readSlips').textContent = `Alisin ang ${slips.length} salitang mali o inulit`;
    $('readSay').textContent = !words.length ? 'Pindutin ang I-transcribe para maging text ang sinasabi sa video.' : own ? 'Boses ng narrator ang text na ito. Para baguhin, palitan ang sinasabi sa Narrator.' : 'Pindutin ang unang salita, tapos ang huling salita, at pindutin ang Burahin sa video.';
    mark();
  }
  $('readWords').addEventListener('click', (e) => {
    const ed = editor();
    const time = e.target.closest('.at');
    if (time && ed) { ed.player.pause(); ed.player.seek(words[Number(time.nextElementSibling.dataset.i)].start + 0.02); return; }
    const b = e.target.closest('[data-i]');
    if (!b || !ed) return;
    const i = Number(b.dataset.i);
    if (!picked || picked[0] !== picked[1]) picked = [i, i];
    else if (picked[0] === i) picked = null;
    else picked = [Math.min(picked[0], i), Math.max(picked[1], i)];
    ed.player.pause();
    ed.player.seek(Math.min(words[picked ? picked[0] : i].start + 0.02, ed.player.duration - 0.02));
    mark();
  });
  const cut = (which) => {
    const ed = editor();
    if (!free() || !which.length) return;
    if (which.length === words.length) return void tell('Matitira dapat kahit isang salita.');
    const seconds = cutWords(ed, which);
    tell(seconds > 0.01 ? `Naalis ang ${which.length} salita, ${seconds.toFixed(1)} segundo. Mababawi ito sa Undo.` : 'Masyadong maikli ang bahaging iyon para i-cut.');
  };
  $('readCut').addEventListener('click', () => cut(numbers()));
  $('readKeep').addEventListener('click', () => { const keep = new Set(numbers()); cutAround(keep); });
  function cutAround(keep) {
    const ed = editor();
    if (!free() || !keep.size) return;
    const total = totalOf(ed.clips);
    const [from, to] = rangeOf(words, picked[0], picked[1], total);
    let clips = to < total - 0.05 ? dropRange(ed.clips, to, total, ed.newId) : ed.clips;
    if (from > 0.05) clips = dropRange(clips, 0, from, ed.newId);
    ed.setClips(clips, 0);
    tell(`Natira ang napili, ${totalOf(clips).toFixed(1)} segundo. Mababawi ito sa Undo.`);
  }
  $('readNone').addEventListener('click', () => { picked = null; mark(); });
  $('readSlips').addEventListener('click', () => cut(slipsOf(words)));
  $('readMake').addEventListener('click', captions);
  return {
    show, numbers,
    follow(time) { // the word that is said now
      if (root.hidden || !words.length) return;
      if (now >= 0 && time >= words[now].start && time < (words[now + 1]?.start ?? words[now].end)) return;
      const i = words.findLastIndex((w) => w.start <= time);
      const at = i >= 0 && time < words[i].end + 0.6 ? i : -1;
      if (at === now) return;
      spans[now]?.classList.remove('now');
      now = at;
      const s = spans[now];
      if (!s) return;
      s.classList.add('now');
      const home = $('readWords');
      if (editor().player.playing && (s.offsetTop < home.scrollTop || s.offsetTop > home.scrollTop + home.clientHeight - 40)) home.scrollTop = s.offsetTop - home.clientHeight / 2;
    },
  };
}
