// What the Live editor still does by itself after the Export: it opens the project behind the film, adds what is missing and leaves alone what is there.
import { freshTrack } from './music.js';
import { KINDS } from './content.js';
import { factsOf, sheetOf } from './director.js';
import { EDITS } from './edits.js';
import { strongStart, wakeAll } from './hook-start.js';
import { loudOf } from './funny.js';
import { soundOf } from './plan.js';
import { guessKind, lookAndEdit } from './smart-look.js';
import { cameraKeys, putCta } from './style-edit.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

// A shot of its own for the first second, made from the strongest moment, and the words over it.
export async function openStrong(ed, { hook = '', kind = '', at, film, tell = () => {}, signal }) {
  const { strikingOf } = await import('./hook-start.js'); const best = film ? null : strikingOf({ clips: ed.clips, sounds: ed.sounds, texts: ed.texts })?.clip || ed.clips[0]; let made = '';
  if (kind || !ed.overlays.some((o) => o.first)) try { const { FIRSTS, filmFirst, kindFor, putFirst } = await import('./first-shot.js'); const what = Object.hasOwn(FIRSTS, kind) ? kind : kindFor(`${hook} ${ed.captions.flat().slice(0, 16).map((w) => w.word).join(' ')}`); const W = ed.canvas.width; const H = ed.canvas.height; const blob = await filmFirst({ film: film || ed.sources.get(best.src)?.file, at: film ? at : best.kind === 'image' ? undefined : best.in + (lengthOf(best) * best.speed) / 2 }, { shape: H > W ? '9:16' : W > H ? '16:9' : '1:1', kind: what, onFrame: (_, part) => tell(`Ginagawa ang unang segundo: ${Math.round(part * 100)}%`), stopped: () => Boolean(signal?.aborted) }); signal?.throwIfAborted(); if (blob) { await putFirst(ed, blob, what); made = FIRSTS[what]; } } catch (error) { if (signal?.aborted) throw error; console.warn(error); }
  return [...(made ? [`unang segundo: ${made}`] : []), ...strongStart(ed, { text: hook })].join('; ');
}
// styled: an earlier node gave the video its style. drawn: scenes with a camera of their own. Returns what was done, in words.
export async function finishLive(ed, bench, { ask, bare, full = false, styled = false, drawn = false, cta = '', ending = null, hook = '', tell = () => {}, signal }) {
  const did = [];
  if (!ed.captions.length && !ed.voice) { tell('Nakikinig ang bot ng Captions'); try { await bench.captions({}); if (ed.captions.length) did.push('captions'); } catch (error) { if (signal.aborted) throw error; console.warn(error); } bench.fresh(); }
  if (full || !styled) { const { say } = await lookAndEdit(ed, { ask, bare, drawn, tell, signal }); did.push(say.replace(/^.*?Ginawa: /, '')); } else {
    let seen = { kind: '', moments: [] }; let frames = [];
    try { tell('Pinapanood ng Direktor ang tapos na video'); const sheet = await sheetOf(ed, 16, 180, { bare, tell, signal }); frames = sheet.frames; seen = await ask({ ask: 'mood', image: sheet.image, count: frames.length, facts: factsOf(ed) }, signal); } catch (error) { if (signal.aborted) throw error; console.warn(error); seen.kind = guessKind(factsOf(ed).said); }
    const k = KINDS[seen.kind] || KINDS.vlog;
    // Sounds on the moments that have none near them.
    const made = seen.moments.flatMap(({ frame, sound }, i) => { const at = frames[frame - 1]?.time; if (at === undefined || ed.sounds.some((s) => Math.abs(s.start - at) < 0.7)) return []; const s = soundOf(sound, i, at, loudOf(sound) * 0.8, ed.newId); return s ? [{ ...s, by: 'finish' }] : []; });
    if (made.length) { ed.put({ sounds: [...ed.sounds, ...made].sort((a, b) => a.start - b.start) }); did.push(`${made.length} tunog sa mga sandali`); }
    if (!ed.music && k.music !== 'none') { tell('Gumagawa ng musika'); await ed.makeMusic(freshTrack(k.music || EDITS[k.edit].music)); ed.set({ musicVolume: ed.captions.length || ed.voice ? 10 : 55 }); did.push('musika'); }
    // A camera for the clips that stand still.
    if (!drawn && ed.clips.some((c) => !c.keys?.length)) { ed.setClips(ed.clips.map((c, i) => (c.keys?.length ? c : { ...c, keys: cameraKeys(c, startOf(ed.clips, i), ed.captions, EDITS[k.edit].camera === 'none' ? 'calm' : EDITS[k.edit].camera, 0.45, i) })), 0); did.push('galaw ng kamera'); }
  }
  tell('Tinatapos ang mga detalye');
  const total = totalOf(ed.clips);
  if (total > 6 && !ed.texts.some((t) => t.start < 2.5 && t.by !== 'hook') && await openStrong(ed, { hook, tell, signal })) did.push('malakas na simula'); if (total > 6 && total < 200) { const { mended } = wakeAll(ed); if (mended) did.push(`${mended} matamlay na bahagi ang ginising`); }
  if (cta && total > 8 && !ed.texts.some((t) => t.end > total - 2.8 && t.by !== 'end')) { putCta(ed, cta, 'dulo'); did.push('tawag sa manonood'); }
  if (ending) { const { endWell } = await import('./ending.js'); const end = endWell(ed, ending); if (end) did.push(end); }
  if (ed.value('bar') === 'none') { ed.set({ bar: 'bottom' }); did.push('progress bar'); }
  // Short clips of one shot follow one another without a join: a soft one, unless a join was chosen.
  if (ed.clips.length > 1 && ed.value('transition') === 'none' && !drawn && ed.clips.every((c) => lengthOf(c) > 1.2)) { ed.set({ transition: 'dissolve', transitionSeconds: 0.25 }); did.push('transition'); }
  ed.commit(); await bench.saved();
  return did.length ? did.join(', ') : 'Wala nang kailangang idagdag';
}
