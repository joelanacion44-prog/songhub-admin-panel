// First look, then edit: the AI sees what kind of video it is, and the style, the music and the sounds follow from that. For the node "Suriin muna" and for the Live editor.
import { KINDS } from './content.js';
import { factsOf, sheetOf } from './director.js';
import { EDITS } from './edits.js';
import { loudOf, putSounds } from './funny.js';
import { soundOf } from './plan.js';
import { applyEdit } from './style-edit.js';
import { lengthOf, startOf } from './timeline.js';

// Without the AI: what the words say. Honest about it.
const WORDS = [['funny', /haha|hehe|tawa|joke|biro|prank|nakakatawa|funny/g], ['scary', /multo|takot|dilim|aswang|horror|ghost/g], ['sad', /iyak|luha|paalam|namatay|lungkot|miss/g], ['romance', /mahal kita|kasal|love|kilig|jowa/g], ['food', /luto|ulam|sarap|kain|recipe|masarap/g], ['product', /presyo|order|benta|bili|sale|promo/g], ['lesson', /paano|una|pangalawa|hakbang|tips|tandaan/g], ['news', /balita|ayon sa|pulis|gobyerno/g]];
export function guessKind(said) {
  const text = said.toLowerCase(); const best = WORDS.map(([id, re]) => [id, (text.match(re) || []).length]).sort((a, b) => b[1] - a[1])[0];
  return best[1] ? best[0] : text.split(/\s+/).length > 12 ? 'talk' : 'vlog';
}
// ask(values, signal): the AI. choose: 'auto' or one of KINDS. Returns { kind, say, did, sure }.
export async function lookAndEdit(ed, { ask, bare, choose = 'auto', strength = 60, much = 1, drawn = false, tell = () => {}, signal }) {
  let seen = { kind: choose, why: '', moments: [] }; let frames = []; let blind = '';
  tell('Pinapanood muna ang video');
  try {
    const sheet = await sheetOf(ed, 16, 180, { bare, tell, signal }); frames = sheet.frames;
    tell('Tinitingnan kung nakakatawa, drama o iba pa');
    seen = await ask({ ask: 'mood', image: sheet.image, count: frames.length, facts: factsOf(ed) }, signal);
  } catch (error) {
    if (signal?.aborted || (error.message && /isang minuto/.test(error.message) && sessionStorage.getItem('editor-cloud'))) throw error;
    console.warn(error); seen = { kind: guessKind(factsOf(ed).said), why: '', moments: [] }; blind = ' Ayon sa mga salita lang, dahil hindi makatingin ang AI ngayon.';
  }
  const kind = Object.hasOwn(KINDS, choose) ? choose : seen.kind; const k = KINDS[kind];
  // The places in the files themselves: the times change when silences go.
  const spots = seen.moments.flatMap(({ frame, sound }) => { const f = frames[frame - 1]; const i = f ? ed.clips.findIndex((c) => c.id === f.clip) : -1; if (i < 0) return []; const c = ed.clips[i]; return [{ sound, src: c.src, at: (c.kind === 'image' ? 0 : c.in) + (f.time - startOf(ed.clips, i)) * c.speed, image: c.kind === 'image' ? c.id : '' }]; });
  tell(`${k.name}: ginagawa ang edit`);
  const did = await applyEdit(ed, { ...EDITS[k.edit], ...(k.music && { music: k.music }) }, { strength, drawn, tell, signal });
  let n = 0;
  if (Number(much)) {
    const made = spots.flatMap(({ sound, src, at, image }, j) => { const i = ed.clips.findIndex((c) => (image ? c.id === image : c.src === src && at >= c.in - 0.02 && at < c.out)); if (i < 0) return []; const c = ed.clips[i]; const start = startOf(ed.clips, i) + Math.min(lengthOf(c) - 0.1, Math.max(0, (at - (c.kind === 'image' ? 0 : c.in)) / c.speed)); const s = soundOf(sound, j, start, loudOf(sound), ed.newId); return s ? [s] : []; });
    if (made.length) { ed.put({ sounds: [...ed.sounds, ...made].sort((a, b) => a.start - b.start) }); n = made.length; }
    if (k.sfx) n += putSounds(ed, { mood: k.sfx, much: k.much * Number(much) }).length;
    ed.commit();
  }
  if (n) did.push(`${n} tunog sa mga sandali`);
  return { kind, did, say: `${choose === 'auto' ? 'Nakita ng AI' : 'Pinili mo'}: ${k.name}.${seen.why && choose === 'auto' ? ` ${seen.why}` : ''}${blind} Ginawa: ${did.join(', ')}` };
}
