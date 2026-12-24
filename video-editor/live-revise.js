// Revise: a list of changes in plain words, one on every line, with or without a time. The bots do them one after another and tick them off.
const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const MOST = 12;
const secondsOf = (m, s) => Number(m) * 60 + Number(s);
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// Lines into tasks: { text, at }, at: seconds or null. Lines without a time become one task, because the AI does several things in one order.
export function readList(text) {
  const tasks = [];
  for (const raw of String(text).split('\n')) {
    const line = raw.replace(/^\s*(?:[-*•✓]|\d{1,2}[.)](?!\d))\s*/, '').trim();
    if (!line) continue;
    const found = line.match(/^(?:sa\s+)?\(?(\d{1,2}):([0-5]\d)\)?(?:\s*(?:[-–]|hanggang)\s*(\d{1,2}):([0-5]\d))?\s*[:,.–-]?\s*(.*)$/i);
    if (!found) { tasks.push({ text: line, at: null }); continue; }
    if (!found[5]) continue;
    tasks.push({ text: found[3] ? `${found[5]} (mula ${found[1]}:${found[2]} hanggang ${found[3]}:${found[4]})` : found[5], at: secondsOf(found[1], found[2]) });
  }
  const plain = tasks.filter((t) => t.at === null);
  const joined = [];
  for (const t of plain) { // short orders travel together: the free AI has few requests a day
    const last = joined.at(-1);
    if (last && last.lines.length < 3 && last.text.length + t.text.length < 400) { last.lines.push(t.text); last.text += `. ${t.text}`; } else joined.push({ text: t.text, at: null, lines: [t.text] });
  }
  return [...joined, ...tasks.filter((t) => t.at !== null).sort((a, b) => a.at - b.at).map((t) => ({ ...t, lines: [t.text] }))].slice(0, MOST);
}

// ready(): the password. work(text, job): one job at a time. obey(text): does one order at the line. snapshot(): gives the way back.
export function createRevise({ editor, ready, work, obey, snapshot, tell, signal, refresh }) {
  let back = null;
  $('reviseIdeas').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const box = $('reviseText');
    box.value = `${box.value.trim()}${box.value.trim() ? '\n' : ''}${b.textContent}`;
    box.focus();
  });
  $('reviseHere').addEventListener('click', () => {
    const box = $('reviseText');
    box.value = `${box.value.trimEnd()}${box.value.trim() ? '\n' : ''}${clock(editor().player.time)} `;
    box.focus();
  });
  $('reviseStop').addEventListener('click', () => signal()?.abort());
  $('reviseBack').addEventListener('click', () => { if (signal()) return; back?.(); back = null; $('reviseBack').hidden = true; tell('Naibalik ang video bago ang revise.'); refresh(); });
  $('reviseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ed = editor();
    if (signal() || !ed) return;
    const tasks = readList($('reviseText').value);
    if (!tasks.length) { tell('Isulat muna ang mga babaguhin.'); $('reviseText').focus(); return; }
    if (!await ready()) return;
    const rows = tasks.map((t) => {
      const li = make('li');
      li.dataset.state = 'wait';
      li.append(make('strong', '', `${t.at === null ? '' : `${clock(t.at)} `}${t.lines.join('. ')}`), make('small', '', 'Naghihintay'));
      return li;
    });
    $('reviseList').replaceChildren(...rows);
    const mark = (i, state, text) => { rows[i].dataset.state = state; rows[i].lastChild.textContent = text; };
    await work('Nirerebisa ang video', async () => {
      const undo = snapshot();
      const first = ed.player.time;
      let done = 0;
      $('reviseGo').disabled = true;
      $('reviseStop').hidden = false;
      try {
        for (const [i, t] of tasks.entries()) {
          signal().signal.throwIfAborted();
          if (t.at !== null && t.at >= ed.player.duration) { mark(i, 'bad', `Lampas sa dulo ng video, ${clock(ed.player.duration)} lang ito`); continue; }
          if (t.at !== null) ed.player.seek(t.at);
          mark(i, 'now', 'Ginagawa');
          tell(`Revise ${i + 1} sa ${tasks.length}: ${t.text}`.slice(0, 90));
          for (let tries = 0; ; tries++) {
            try { mark(i, 'done', await obey(t.text)); done++; break; } catch (error) {
              if (error.name === 'AbortError' || signal().signal.aborted) { mark(i, 'bad', 'Itinigil'); throw error; }
              if (error.status === 429 && tries < 1) { // the free AI takes only so much a minute
                for (let left = 30; left > 0; left--) { mark(i, 'now', `Puno ang AI, susubukan ulit sa ${left}s`); await new Promise((r) => { setTimeout(r, 1000); }); signal().signal.throwIfAborted(); }
                continue;
              }
              console.warn(error);
              mark(i, 'bad', error.message);
              if (error.status === 401) throw error;
              break;
            }
          }
          refresh();
        }
      } finally {
        $('reviseGo').disabled = false;
        $('reviseStop').hidden = true;
        for (const li of rows) if (li.dataset.state === 'wait') { li.dataset.state = 'bad'; li.lastChild.textContent = 'Hindi nagawa'; }
        ed.player.seek(Math.min(first, Math.max(0, ed.player.duration - 0.05)));
        if (done) {
          back = undo;
          $('reviseBack').hidden = false;
          const n = ed.versions.filter((v) => /^Revise \d+$/.test(v.name)).length + 1;
          if (ed.versions.length < 12) ed.keepVersion(`Revise ${n}`);
        }
      }
      if (done === tasks.length) $('reviseText').value = '';
      tell(done ? `Tapos ang revise: ${done} sa ${tasks.length}. I-play para makita.` : 'Walang nabago. Tingnan ang dahilan sa listahan.');
    });
  });
}
