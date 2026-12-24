// Does the steps of a node of the owner's own on a video that is open: in the Live editor, or in the editor that the page of the nodes has out of sight.
import { flowProblem, KINDS, passes } from './flow.js';
import { homeOf, named, offered, timeOfStep, toolNamed, toolSteps, useStep } from './live-order.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

export const nameOfStep = (step) => (step.do === 'tool' ? toolNamed(step.name)?.name || 'Hindi na mahanap na gamit' : KINDS[step.do][0]);

// An order in words: the AI picks the tools and the settings. Returns what was done.
export async function obey(ed, wish, more) {
  const here = ed.player.time;
  let answer;
  try { answer = await ed.askRevise(wish, offered(), { line: Number(here.toFixed(1)), clipUnderLine: locate(ed.clips, here).index + 1 }); } catch (error) {
    answer = { tools: named(wish), actions: [] }; // the free AI is used up: a tool that is called by its name still works
    if (!answer.tools.length || error.status === 401 || error.name === 'AbortError') throw error;
  }
  const did = [];
  for (const step of toolSteps(ed, (answer.tools || []).filter((t) => t.name !== 'narrate/read'), here, wish)) {
    ed.player.seek(timeOfStep(ed, step, here));
    if (homeOf(step)) did.push((await useStep(ed, step, { ...more, time: here, pick: () => {} })).text);
  }
  for (const step of answer.actions || []) did.push(...await ed.reviseNow([step]));
  if (!did.length) throw new Error(answer.cannot?.trim() || 'Walang nabago. Linawin ang utos.');
  return did.join(', ');
}
function bigText(ed, { words, at }) {
  const total = totalOf(ed.clips);
  const long = Math.min(3, total);
  const start = at === 'last' ? Math.max(0, total - long) : 0;
  ed.put({ texts: [...ed.texts, { text: words.trim(), start, end: start + long, x: 50, y: 24, size: 12, color: '#ffffff', enter: 'pop' }] });
  return `Text: ${words.trim()}`;
}
// desk, study, render: what the tools use, as in the Live editor. captions(): makes the captions there. film(): makes the video, or null where that is not done.
// onStep(i, state, say): state is 'now', 'done', 'skip' or 'bad'. A step that cannot be done does not stop the others. Returns { did, missed, stopped }.
export async function runFlow(ed, flow, { desk, study, render, signal, captions, film = null, onStep = () => {} }) {
  const why = flowProblem(flow);
  if (why) throw new Error(why);
  const more = { desk, study, render, signal, tell: () => {} };
  const did = [];
  const missed = [];
  let skip = false;
  for (const [i, step] of flow.steps.entries()) {
    signal?.throwIfAborted();
    if (skip) { skip = false; onStep(i, 'skip', 'Nilaktawan'); continue; }
    onStep(i, 'now', 'Ginagawa…');
    try {
      let say = '';
      if (step.do === 'when') {
        const yes = passes(step, { seconds: totalOf(ed.clips), captions: ed.captions.length, width: ed.canvas.width, height: ed.canvas.height, clips: ed.clips.length });
        onStep(i, 'done', yes ? 'Oo, itinuloy' : step.or === 'stop' ? 'Hindi, kaya itinigil' : 'Hindi, kaya nilaktawan ang kasunod');
        if (yes) continue;
        if (step.or === 'skip') { skip = true; continue; }
        for (let k = i + 1; k < flow.steps.length; k++) onStep(k, 'skip', 'Hindi na umabot');
        return { did, missed, stopped: true };
      }
      if (step.do === 'tool') {
        const n = ed.clips.length;
        const clip = step.at === 'first' ? 1 : step.at === 'last' ? n : 0;
        const [ready] = toolSteps(ed, [{ name: step.name, clip, second: 0, words: step.words, off: false }], 0);
        if (!ready) throw new Error('Hindi na mahanap ang gamit na ito.');
        const middle = clip ? startOf(ed.clips, clip - 1) + lengthOf(ed.clips[clip - 1]) / 2 : 0;
        say = (await useStep(ed, ready, { ...more, time: middle, pick: () => {} })).text;
      } else if (step.do === 'wish') say = await obey(ed, step.words, more);
      else if (step.do === 'captions') { if (ed.captions.length) say = 'May captions na'; else { await captions(); say = `${ed.captions.length} caption`; } } else if (step.do === 'music') { await ed.makeMusic(`${step.mood}-0`); say = `Musika: ${ed.music.name}`; } else if (step.do === 'text') say = bigText(ed, step);
      else if (step.do === 'keep') { ed.commit(); ed.keepVersion(flow.name); say = 'Naitabi ang bersyon'; } else if (step.do === 'export') {
        if (!film) { onStep(i, 'skip', 'May sariling Export dito'); continue; }
        await film();
        say = 'Tapos na ang video';
      }
      ed.commit();
      did.push(say);
      onStep(i, 'done', say);
    } catch (error) {
      if (error.name === 'AbortError' || signal?.aborted) { onStep(i, '', ''); throw error; }
      console.warn(error);
      missed.push(`${nameOfStep(step)}: ${error.message}`);
      onStep(i, 'bad', error.message);
    }
  }
  return { did, missed, stopped: false };
}
