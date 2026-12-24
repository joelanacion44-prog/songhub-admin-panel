// What the transcript can do besides cutting: search, correct a line, save as a file, numbers about the speech, and what the AI finds in it.
import { setText, textOf, toSrt } from './captions.js';
import { dropRange, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SMALL = new Set('ang ng sa na nga mga si ni kay ay at o pero kasi yung iyong yong ako ikaw siya kami tayo kayo sila ko mo ka niya nila namin natin para kung kapag pag din rin lang po opo ito iyan yan iyon yun dito diyan doon may wala hindi the a an i we you he she it they and but so to of in on is was my this that are for with be as have not'.split(' '));
const stamp = (s, comma = '.') => { const ms = Math.round(s * 1000); const two = (n) => String(n).padStart(2, '0'); return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)}${comma}${String(ms % 1000).padStart(3, '0')}`; };

// The transcript as a file: how is txt, times, vtt or srt. Pure, so it can be tested.
export function written(captions, how, clock) {
  if (how === 'srt') return toSrt(captions);
  if (how === 'vtt') return `WEBVTT\n\n${captions.map((c) => `${stamp(c[0].start)} --> ${stamp(c.at(-1).end)}\n${textOf(c)}\n`).join('\n')}`;
  if (how === 'times') return captions.map((c) => `[${clock(c[0].start)}] ${textOf(c)}`).join('\n');
  // Sentences together; a new paragraph after a rest.
  let out = '';
  captions.forEach((c, i) => { const rest = i ? c[0].start - captions[i - 1].at(-1).end : 0; out += `${i ? (rest > 1.2 ? '\n\n' : ' ') : ''}${textOf(c)}`; });
  return out;
}
export function numbersOf(captions) {
  const words = captions.flat();
  if (!words.length) return null;
  const spoken = captions.reduce((n, c) => n + c.at(-1).end - c[0].start, 0);
  const count = new Map();
  for (const w of words) { const p = plain(w.word).replace(/[^\p{L}\p{N}-]/gu, ''); if (p.length > 2 && !SMALL.has(p)) count.set(p, (count.get(p) || 0) + 1); }
  return { words: words.length, speed: Math.round(words.length / Math.max(0.02, spoken / 60)), most: [...count].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 5) };
}

// ask(body): the answer of the server. work(text, task): a slow task that runs alone. picked(): the numbers of the chosen words. fresh(): the owner starts a change; false while something runs.
export function createTranscript({ editor, clock, ask, work, fresh, picked, tell, saveAs, name }) {
  let list = null;
  let found = [];
  let at = -1;
  const say = (text, bad = false) => { $('scriptSay').textContent = text; $('scriptSay').classList.toggle('bad', bad); };
  const go = (time) => { const ed = editor(); ed.player.pause(); ed.player.seek(Math.min(Math.max(0, time) + 0.02, ed.player.duration - 0.05)); };

  function search(step = 0) {
    const want = plain($('readFind').value.trim());
    const spans = [...$('readWords').querySelectorAll('[data-i]')];
    for (const s of spans) s.classList.remove('hit', 'here');
    found = [];
    if (want) { // a phrase can go over several words
      const parts = want.split(/\s+/);
      const said = spans.map((s) => plain(s.textContent));
      for (let i = 0; i + parts.length <= said.length; i++) if (parts.every((p, k) => said[i + k].includes(p))) found.push(i);
      for (const i of found) for (let k = 0; k < parts.length; k++) spans[i + k].classList.add('hit');
    }
    at = found.length ? (step ? (at + step + found.length) % found.length : 0) : -1;
    $('readFound').textContent = want ? (found.length ? `${at + 1} sa ${found.length}` : 'Wala') : '';
    if (at < 0) return;
    const s = spans[found[at]];
    s.classList.add('here');
    const home = $('readWords');
    home.scrollTop = s.offsetTop - home.clientHeight / 2;
    if (step) go(editor().captions.flat()[Number(s.dataset.i)].start);
  }
  $('readFind').addEventListener('input', () => search());
  $('readFind').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(e.shiftKey ? -1 : 1); } });
  $('readNext').addEventListener('click', () => search(1));

  /* ---------- a line that was heard wrong ---------- */

  let line = -1;
  $('readFix').addEventListener('click', () => {
    const [first] = picked();
    if (first === undefined) return;
    let n = 0;
    line = editor().captions.findIndex((c) => { n += c.length; return first < n; });
    $('fixText').value = textOf(editor().captions[line]);
    $('fixLine').hidden = false;
    $('fixText').focus();
  });
  $('fixNo').addEventListener('click', () => { $('fixLine').hidden = true; });
  $('fixLine').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('fixText').value.trim();
    const ed = editor();
    if (!text || !ed.captions[line] || !fresh()) return;
    ed.put({ captions: ed.captions.map((c, i) => (i === line ? setText(c, text) : c)) });
    $('fixLine').hidden = true;
    tell('Naitama ang linya, pati sa captions.');
  });

  /* ---------- files ---------- */

  const text = (how) => written(editor().captions, how, clock);
  $('scriptCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text('txt')); say('Nakopya na ang transcript.'); } catch { say('Ayaw ng browser. Gamitin ang I-download.', true); }
  });
  $('scriptSave').addEventListener('click', () => {
    const how = $('scriptHow').value;
    saveAs(new Blob([text(how)], { type: 'text/plain;charset=utf-8' }), `${name()}-transcript.${how === 'times' ? 'txt' : how}`);
    say('Na-download na ang transcript.');
  });

  /* ---------- what is in it ---------- */

  let result = null;
  function results() {
    const box = $('digest');
    box.replaceChildren();
    if (!result) return;
    const { summary, chapters, best } = result;
    if (summary) box.append(make('h4', { textContent: 'Buod' }), make('p', { textContent: summary }));
    const jump = (time, title) => { const b = make('button', { type: 'button', className: 'goto' }, make('b', { textContent: clock(time) }), ` ${title}`); b.addEventListener('click', () => go(time)); return b; };
    if (chapters.length) {
      const copy = make('button', { type: 'button', textContent: 'Kopyahin para sa YouTube' });
      copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(chapters.map((c) => `${clock(c.time)} ${c.title}`).join('\n')); say('Nakopya na ang chapters. I-paste sa description ng YouTube.'); } catch { say('Ayaw ng browser ang pagkopya.', true); } });
      box.append(make('h4', { textContent: 'Chapters' }), ...chapters.map((c) => jump(c.time, c.title)), copy);
    }
    if (best.length) box.append(make('h4', { textContent: 'Pinakamagandang bahagi' }), ...best.map((b) => {
      const keep = make('button', { type: 'button', textContent: 'Ito lang ang itira' });
      keep.addEventListener('click', () => {
        const ed = editor();
        if (!fresh()) return;
        if (ed.voice) return void say('May voice over na, at mawawala ito sa tiyempo.', true);
        const total = totalOf(ed.clips);
        let clips = b.end < total - 0.1 ? dropRange(ed.clips, b.end, total, ed.newId) : ed.clips;
        if (b.start > 0.1) clips = dropRange(clips, 0, b.start, ed.newId);
        ed.setClips(clips, 0);
        tell(`Natira ang ${totalOf(clips).toFixed(1)} segundo. Mababawi ito sa Undo.`);
      });
      return make('div', { className: 'best' }, jump(b.start, `${b.title} (${Math.round(b.end - b.start)}s)`), make('small', { textContent: b.why }), keep);
    }));
  }
  $('digestGo').addEventListener('click', () => work('Binabasa ng AI ang transcript', async () => {
    const { captions } = editor();
    if (!captions.length) throw new Error('Mag-transcribe muna.');
    say('Binabasa ng AI ang transcript…');
    // Long talks: lines together, so that the whole of it fits.
    const together = Math.max(1, Math.ceil(captions.length / 220));
    const rows = [];
    for (let i = 0; i < captions.length; i += together) { const part = captions.slice(i, i + together); rows.push({ start: part[0][0].start, end: part.at(-1).at(-1).end, text: part.map(textOf).join(' ') }); }
    const answer = await ask({ kind: 'digest', to: $('scriptTo').value, lines: rows.map((r) => [Math.round(r.start), r.text.slice(0, 300)]), seconds: Math.round(editor().player.duration) });
    result = {
      summary: answer.summary,
      chapters: answer.chapters.filter((c) => rows[c.line]).map((c, i) => ({ time: i ? rows[c.line].start : 0, title: c.title })),
      best: answer.best.filter((b) => rows[b.from] && rows[b.to] && b.to >= b.from).map((b) => ({ start: Math.max(0, rows[b.from].start - 0.15), end: rows[b.to].end + 0.25, title: b.title, why: b.why })),
    };
    results();
    say('Pindutin ang oras para mapanood ang bahaging iyon.');
  }).catch((error) => say(error.message, true)));

  return {
    show() {
      const ed = editor();
      $('readFix').disabled = !picked().length;
      if (ed.captions === list) return;
      list = ed.captions;
      const facts = numbersOf(list);
      $('scriptTools').hidden = $('readSearch').hidden = !facts;
      $('fixLine').hidden = true;
      if (result) { result = null; results(); } // the times are no longer right
      $('scriptFacts').textContent = facts ? `${facts.words} salita, ${facts.speed} bawat minuto (${facts.speed > 185 ? 'mabilis' : facts.speed < 105 ? 'mabagal' : 'tama lang'}).${facts.most.length ? ` Madalas: ${facts.most.map(([w, n]) => `${w} (${n})`).join(', ')}` : ''}` : '';
      if ($('readFind').value) search();
    },
  };
}
