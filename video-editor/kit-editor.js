// The 814 tools on the Editor page itself, in the tab Gamit. It is loaded when that tab is opened for the first time.
import { hush } from './kit-face.js';
import { bareOf, createKitPanel } from './kit-panel.js';
import { use } from './kit.js';
import { homeOf, named, offered, timeOfStep, toolSteps, useStep } from './live-order.js';
import { studyVideo } from './mimic.js';

const $ = (id) => document.getElementById(id);
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function readWords(image) {
  const response = await fetch('/api/pick', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent($('password').value) }, body: JSON.stringify({ ask: 'words', image }), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Hindi sumagot ang AI.');
  return response.json();
}

// ed: window.studio. status(text, bad): the message of the page. busy(): the page is making something. bar: the timeline.
export function openKitHere({ ed, status, busy, bar, openText }) {
  let running = null;
  const ready = () => !busy() && !document.querySelector('.tools').disabled;
  const fresh = () => { $('status').textContent = ''; $('status').classList.remove('bad'); };
  async function until(done) {
    for (;;) {
      running?.signal.throwIfAborted();
      if ($('status').classList.contains('bad') && $('status').textContent) throw new Error($('status').textContent);
      if (done()) return;
      await pause(150);
    }
  }
  // What a tool uses of the page: its buttons and its fields for files, as the Live editor does from outside.
  const desk = {
    $, fresh, say: () => $('status').textContent,
    async press(id) {
      fresh();
      ed.player.pause();
      $(id).click();
      await until(() => ready() && $('status').textContent !== '');
      return $('status').textContent.replace(/ (Puwede|Mababawi) .*/, '');
    },
    async sticker(emoji) { $('ownSticker').value = emoji; await desk.press('addSticker'); },
    async give(id, file) {
      fresh();
      const files = new DataTransfer();
      files.items.add(file);
      $(id).files = files.files;
      $(id).dispatchEvent(new Event('change'));
      await until(ready);
    },
  };
  const study = (file, onStep, signal) => studyVideo(file, onStep, signal, $('password').value ? readWords : null);
  async function run({ tool, option, given, at, all, tell }) {
    running = new AbortController();
    ed.signal = running.signal;
    ed.player.pause();
    $('kitStop').hidden = !(tool.stops || tool.slow);
    let [played, picked, well] = [null, null, false];
    const reading = tool.slow && setInterval(() => { if (desk.say()) tell(desk.say()); }, 300);
    try {
      tell(`${tool.name}…`);
      const before = ed.step;
      const done = await use(tool, { ed, desk, ...at, ...given, signal: running.signal, tell, render: (...what) => bareOf(ed, ...what), study, time: ed.player.time, all, pick: (lane, id) => { picked = [lane, id]; } }, option);
      clearInterval(reading);
      const text = `${done.text.replace(/\.$/, '').replace(' sa itaas ng timeline', '')}.`;
      tell(text);
      ed.commit(); // the settings and the music are a step of undo too
      status(ed.step !== before ? `${text} Mababawi ito sa I-undo.` : text);
      if (done.watch) played = Math.min(at.start + 0.001, Math.max(0, ed.player.duration - 0.1));
      if (done.play !== undefined) played = done.play;
      if (tool.id === 'replay') played = ed.player.time;
      well = true;
    } catch (error) {
      clearInterval(reading);
      console.warn(error);
      const text = error.name === 'AbortError' ? 'Itinigil.' : error.message;
      tell(text, error.name !== 'AbortError');
      status(text, error.name !== 'AbortError');
    }
    $('kitStop').hidden = true;
    ed.signal = null;
    running = null;
    if (picked) { if (tool.words) openText(); bar.choose(...picked); } // a new text is written at once
    if (played !== null) ed.watch(played, Math.min(3, ed.player.duration - played));
    return well;
  }
  const kit = createKitPanel({ editor: () => (ed.clips.length ? ed : null), shown: () => ed.canvas, view: ed.canvas, busy: () => Boolean(running) || busy(), say: () => {}, run });
  // An order in words: the AI picks tools and settings, and they are used one by one. Returns whether something was changed.
  async function order(wish) {
    if (running || busy()) return false;
    running = new AbortController();
    ed.signal = running.signal;
    ed.player.pause();
    const here = ed.player.time;
    const [did, missed] = [[], []];
    for (const id of ['revise', 'reviseUndo']) $(id).disabled = true;
    $('revised').replaceChildren();
    status('Iniisip ng AI ang gagawin…');
    try {
      let answer;
      try { answer = await ed.askRevise(wish, offered(), { line: Number(here.toFixed(1)), clipUnderLine: kit.under().index + 1 }); } catch (error) {
        answer = { tools: named(wish), actions: [], cannot: '' }; // the free AI is used up: a tool that is called by its name still works
        if (!answer.tools.length || error.status === 401 || error.name === 'AbortError') throw error;
      }
      const attempt = async (name, work) => { try { did.push(...await work()); } catch (error) { console.warn(error); if (error.name === 'AbortError') throw error; missed.push(name ? `${name}: ${error.message}` : error.message); } };
      for (const step of toolSteps(ed, (answer.tools || []).filter((t) => { if (t.name !== 'narrate/read') return true; missed.push('Boses: gamitin ang Voiceover sa tab na Tunog.'); return false; }), here, wish)) {
        const { tool } = homeOf(step);
        ed.player.seek(timeOfStep(ed, step, here));
        await attempt(tool.name, async () => [(await useStep(ed, step, { desk, study, render: (...what) => bareOf(ed, ...what), tell: () => {}, signal: running.signal, time: here, pick: () => {} })).text]);
      }
      for (const step of answer.actions || []) await attempt('', () => ed.reviseNow([step]));
      if (answer.cannot?.trim()) missed.push(`Hindi ko nagawa: ${answer.cannot.trim()}`);
      ed.commit();
      ed.player.seek(Math.min(here, Math.max(0, ed.player.duration - 0.05)));
      if (did.length) { $('wish').value = ''; status(`Tapos na: ${did.length} pagbabago. I-play para makita.`); } else status(missed[0] || 'Walang nabago. Linawin ang gusto mong baguhin.', true);
    } catch (error) {
      console.warn(error);
      status(error.name === 'AbortError' ? 'Itinigil.' : error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message, error.name !== 'AbortError');
    }
    $('revised').replaceChildren(...[...did, ...missed].map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    for (const id of ['revise', 'reviseUndo']) $(id).disabled = false;
    ed.signal = null;
    running = null;
    return did.length > 0;
  }
  $('kitStop').addEventListener('click', () => running?.abort());
  const { changed } = ed;
  ed.changed = () => { changed?.(); kit.show(); };
  let later = 0;
  ed.player.addEventListener('seeked', () => { clearTimeout(later); if (!ed.player.playing) later = setTimeout(kit.refresh, 450); kit.show(); });
  ed.player.addEventListener('play', () => { hush(true); const wait = setInterval(() => { if (!ed.player.playing) { clearInterval(wait); hush(false); kit.show(); } }, 300); });
  kit.show();
  return { busy: () => Boolean(running), refresh: kit.refresh, order };
}
