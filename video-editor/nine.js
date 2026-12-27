// The nine bots of the live editor. Every step really changes the project in the editor (`ed`, window.studio of app.js);
// `stage` only shows it: the cursor goes to the place, then the change is made.
import { freshTrack } from './music.js';
import { slice } from './beats.js';
import { loadFont } from './styles.js';
import { atWords, hitCuts, inRhythm, tinted, wearWords, withEffect, withJoins, withLook, withMoves, worn } from './copystyle.js';
import { lookOf, meanLook } from './mimic.js';
import { applyPlan, checkFacts, denser, readableStyle, simpleFacts, simplePlan, soundOf } from './plan.js';
import { chooseRecipe } from './recipes.js';
import { dropRange, gapsOf, locate, soundRanges, splitAt, startOf, timeOf, totalOf } from './timeline.js';

export const CREW = [
  { id: 'plan', face: 'manager', name: 'Planner', lane: 'clips', about: 'Nagpaplano ng buong edit at nagtse-check sa dulo' },
  { id: 'cut', face: 'edit', name: 'Cutter', lane: 'clips', about: 'Nag-aalis ng patlang at uhm, at nagka-cut sa beat' },
  { id: 'caption', face: 'caption', name: 'Captions', lane: 'captions', about: 'Ginagawang captions ang boses' },
  { id: 'motion', face: 'gen', name: 'Graphics', lane: 'graphics', about: 'Gumagalaw na title, bilang, listahan at tsart' },
  { id: 'camera', face: 'broll', name: 'Camera', lane: 'camera', about: 'Zoom, alog at pagsunod sa tao' },
  { id: 'back', face: 'editor', name: 'Background', lane: 'clips', about: 'Pinapalitan ang likod ng tao' },
  { id: 'colour', face: 'ads', name: 'Kulay', lane: 'effects', about: 'Liwanag, filter, effect at transition' },
  { id: 'sfx', face: 'sfx', name: 'Sounds', lane: 'sounds', about: 'Whoosh, boom at pop sa tamang oras' },
  { id: 'music', face: 'music', name: 'Musika', lane: 'music', about: 'Background music na humihina kapag may nagsasalita' },
];
const FILLER = /^(u+h*m+|u+h+|a+hm+|e+hm+|h+m+|erm*)$/i;
const POINTS = /^(dito|ito|eto|heto|tingnan|tignan|here|this|look)$/i;
const plainWord = (w) => w.replace(/[^\p{L}\p{N}]/gu, '');
const lineText = (c) => c.map((w) => w.word).join(' ');
const at = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const chunks = (list, most) => { const size = Math.ceil(list.length / most); return Array.from({ length: Math.ceil(list.length / size) || 0 }, (_, i) => list.slice(i * size, (i + 1) * size)); };

// options: { recipe, music ('' for none, 'ai', or a mood), aspect, title, background ('', 'none', 'blur', '#rrggbb', 'image') }.
// stage: { go(bot, place) → promise, state(bot, state, text), log(bot, text, time), plan(lines), heard(clips, captions), fail() }. place: { time, lane } or { x, y } in percent of the picture.
export async function runCrew(ed, options, stage, signal) {
  const facts = { before: totalOf(ed.clips), cuts: 0, graphics: 0, moves: 0, sounds: 0, colours: 0 };
  let recipe = options.recipe;
  const check = () => { if (signal.aborted) throw Object.assign(new Error('Itinigil ang mga bot.'), { stopped: true }); };
  // One visible step. place() is asked late, because the others may have moved things meanwhile. did: what to write down.
  async function act(bot, say, place, work, did = '') {
    check();
    stage.state(bot, 'work', say);
    await stage.go(bot, place());
    check();
    const result = await work();
    const words = typeof did === 'function' ? did(result) : did;
    const where = place();
    if (words) stage.log(bot, words, where.time);
    return result;
  }
  const done = (bot, text) => stage.state(bot, 'done', text);
  const skip = (bot, text) => { stage.state(bot, 'skip', text); stage.log(bot, text); };
  const startOfLine = (line) => ed.captions[line]?.[0].start ?? 0;
  const lines = () => ed.captions.map((c) => ({ start: c[0].start, text: lineText(c) }));
  const middle = () => ({ x: 50, y: 45 });

  ed.signal = signal;

  /* ---------- 1. planning and cutting ---------- */

  for (const { id } of CREW) stage.state(id, 'wait', 'Naghihintay');
  await act('plan', 'Pinapanood ang video', middle, () => {}, `Binasa ang video: ${ed.clips.length} clip, ${at(facts.before)}`);
  if (options.aspect && options.aspect !== ed.value('aspect')) {
    await act('plan', 'Inaayos ang hugis', middle, () => ed.set({ aspect: options.aspect }), `Hugis: ${options.aspect === 'original' ? 'gaya ng video' : options.aspect}`);
  }

  async function removeSilence() {
    const [shortest, pad] = recipe.pause || [0.6, 0.15];
    stage.state('cut', 'work', 'Pinakikinggan ang mga patlang');
    const gaps = [];
    for (const clip of ed.clips.filter((c) => c.kind === 'video')) {
      const mono = await ed.monoOf(clip.src);
      check();
      const ranges = mono && soundRanges(mono.subarray(Math.round(clip.in * 16000), Math.round(clip.out * 16000)), 16000, shortest, pad);
      if (ranges) gaps.push(...gapsOf(clip, ranges).map(([from, to]) => ({ src: clip.src, from, to, speed: clip.speed })));
    }
    for (const group of chunks(gaps, 12)) {
      await act('cut', 'Pinuputol ang patlang', () => ({ time: timeOf(ed.clips, group[0].src, group[0].from) ?? 0, lane: 'clips' }), () => {
        let next = ed.clips;
        let saved = 0;
        for (const { src, from, to, speed } of group) {
          const start = timeOf(next, src, from);
          if (start === null) continue;
          const shorter = dropRange(next, start, start + (to - from) / speed, ed.newId);
          saved += totalOf(next) - totalOf(shorter);
          next = shorter;
        }
        const time = timeOf(ed.clips, group[0].src, group[0].from) ?? 0;
        ed.setClips(next, Math.min(time, totalOf(next)));
        facts.cuts += group.length;
        return saved;
      }, (saved) => `Tinanggal ang ${group.length > 1 ? `${group.length} patlang` : 'patlang'}, ${saved.toFixed(1)}s`);
    }
    ed.put({ passed: { cut: 'done' } });
    return gaps.length;
  }
  let gaps = 0;
  const jumps = !ed.voice; // with a voiceover the timing must stay
  if (jumps) gaps = await removeSilence(); else stage.log('cut', 'Hindi nagputol dahil may voiceover na');
  done('cut', gaps ? `${gaps} patlang ang natanggal` : 'Walang mahabang patlang');

  /* ---------- 2. what is said, and the plan ---------- */

  let silent = false;
  if (ed.captions.length) done('caption', 'May captions na');
  else if (options.silent) { silent = true; skip('caption', 'Walang nagsasalita sa video'); }
  else {
    stage.state('caption', 'work', 'Ginagawang captions ang boses');
    await stage.go('caption', { time: 0, lane: 'captions' });
    try {
      await ed.makeCaptions();
      stage.heard(ed.clips, ed.captions);
      stage.log('caption', `${ed.captions.length} caption ang nagawa`, 0);
    } catch (error) {
      if (!error.silent) throw error;
      silent = true;
      skip('caption', 'Walang nagsasalita sa video');
    }
  }
  check();
  if (!silent && jumps) {
    const extra = ed.captions.flat().filter((w) => FILLER.test(plainWord(w.word))).map((w) => {
      const { index, source } = locate(ed.clips, w.start);
      return { src: ed.clips[index].src, source, seconds: w.end - w.start };
    });
    for (const group of chunks(extra, 6)) {
      await act('cut', 'Inaalis ang mga uhm', () => ({ time: timeOf(ed.clips, group[0].src, group[0].source) ?? 0, lane: 'clips' }), () => {
        let next = ed.clips;
        for (const w of group) {
          const start = timeOf(next, w.src, w.source);
          if (start !== null) next = dropRange(next, start, start + w.seconds, ed.newId);
        }
        ed.setClips(next, 0);
      }, `Inalis ang ${group.length} "uhm" o "ah"`);
    }
    if (extra.length) done('cut', `${gaps ? `${gaps} patlang at ` : ''}${extra.length} uhm ang natanggal`);
  }

  let plan;
  if (silent) plan = { design: recipe.design, palette: recipe.palette, music: recipe.music || 'sayaw', hook: options.title || '', moments: [], sections: [], graphics: [], thumbnail: { line: 0, text: options.title || '', time: totalOf(ed.clips) / 3 } };
  else {
    await act('plan', 'Pinaplano ang edit', () => ({ time: 0, lane: 'captions' }), () => ed.makePlan(true));
    plan = ed.plan || simplePlan(lines());
  }
  if (options.title) plan.hook = options.title;
  if (recipe.id === 'auto') {
    recipe = { ...chooseRecipe(plan.music, silent), ...(options.recipe.aspect && { aspect: options.recipe.aspect }) };
    stage.log('plan', `Napiling istilo: ${recipe.name}`);
  }
  const moves = recipe.moves || ['punch', 'zoomIn', 'pulse'];
  if (!silent) {
    const hits = recipe.hits;
    let turn = 0;
    const strong = (moments) => denser(moments, lines(), recipe.every, moves).map((m, i) => ({
      ...m, move: moves.includes(m.move) ? m.move : moves[i % moves.length],
      sound: hits && (m.sound === 'none' ? !recipe.quiet && i % 2 === 0 : !recipe.quiet || i % 2 === 0) ? hits[turn++ % hits.length] : hits ? 'none' : m.sound,
    }));
    if (recipe.transition === 'none') plan.sections = plan.sections.slice(0, 2); // fast cuts need few transitions
    else plan.sections = plan.sections.map((s) => ({ ...s, transition: recipe.transition }));
    // Only what fits stays; the second time fills the holes that this leaves.
    for (let i = 0; i < 2; i++) plan.moments = applyPlan({ ...plan, moments: strong(plan.moments) }, ed.clips, ed.captions, ed.newId).moments;
    plan.graphics = recipe.facts ? checkFacts(plan.graphics?.length ? plan.graphics : simpleFacts(lines()), ed.captions.length) : [];
  }
  ed.plan = plan;
  const copied = recipe.style && worn(recipe.style); // read shot by shot from another video, see copystyle.js
  const high = copied?.words?.shown && copied.words.y < 45; // captions at the top: titles go below them
  if (copied) { plan.sections = []; plan.moments = plan.moments.map((m) => ({ ...m, move: 'none' })); }
  if (silent && jumps) await (copied ? cutLikeIt() : cutOnBeat());
  else if (copied) {
    await act('cut', 'Ginagaya ang haba ng mga shot', () => ({ time: 0, lane: 'clips' }), () => ed.setClips(atWords(ed.clips, copied.shots, ed.captions.map((c) => c[0].start), ed.newId), 0), () => `${ed.clips.length} shot, malapit sa haba ng ginagaya`);
  }
  stage.plan([
    `Istilo: ${recipe.name}`,
    silent ? 'Walang nagsasalita: sa beat ang mga cut' : `${plan.moments.length} galaw ng kamera at ${plan.sections.length} transition`,
    `${plan.graphics.length + (plan.hook ? 1 : 0)} motion graphics`,
    recipe.person || recipe.behind ? 'Ihihiwalay ang tao sa likod kung may tao' : 'Mananatili ang likod ng video',
  ]);
  stage.log('plan', silent ? 'Handa na ang plano: sa beat ang mga cut' : `Handa na ang plano: ${plan.moments.length} malalakas na sandali`);
  done('plan', 'Nakabantay sa mga bot');

  async function putMusic() {
    if (ed.music) return void done('music', 'May musika na');
    const picked = copied?.custom?.mood; // the owner chose the music of this style
    if (picked === 'none') return void skip('music', 'Walang musika, gaya ng pinili mo sa style');
    if (!options.music) return void skip('music', 'Walang musika, gaya ng pinili mo');
    const mood = options.music === 'ai' ? picked || recipe.music || plan.music || 'kuwento' : options.music;
    await act('music', 'Gumagawa ng musika', () => ({ time: 0, lane: 'music' }), () => ed.makeMusic(freshTrack(mood)), () => `Musika: ${ed.music.name}`);
    await act('music', 'Inaayos ang lakas', () => ({ time: Math.min(3, totalOf(ed.clips) / 2), lane: 'music' }), () => ed.set({ musicVolume: copied?.custom?.musicLevel || (silent ? 70 : recipe.quiet ? 12 : 16) }), silent ? '' : 'Humihina ang musika kapag may nagsasalita');
    done('music', ed.music.name);
  }
  async function cutLikeIt() {
    await act('cut', 'Ginagaya ang haba ng bawat shot', () => ({ time: 0, lane: 'clips' }), () => {
      ed.setClips(inRhythm(ed.clips, copied.shots, ed.newId), 0);
      facts.cuts += ed.clips.length - 1;
    }, () => `${ed.clips.length} shot na kasinghaba ng sa ginagaya`);
    done('cut', `${ed.clips.length} shot, gaya ng kinopya`);
    await putMusic();
  }
  // Without speech the music leads: it comes first and the cuts fall on its beat.
  async function cutOnBeat() {
    await putMusic();
    const beat = await ed.beat();
    if (!beat) return void done('cut', 'Walang beat na masusundan');
    const [beats, speeds] = recipe.slices;
    await act('cut', 'Kinakat sa beat', () => ({ time: beat.first, lane: 'clips' }), () => {
      const many = totalOf(ed.clips) / (beats * beat.period) > 90 ? beats * 2 : beats;
      ed.setClips(slice(ed.clips, beat, many, speeds, ed.newId), 0);
      facts.cuts += ed.clips.length - 1;
    }, () => `${ed.clips.length} cut sa ${Math.round(60 / beat.period)} BPM${speeds.some((s) => s !== 1) ? ', may bilis at bagal' : ''}`);
    done('cut', `${ed.clips.length} cut na sabay sa beat`);
  }

  /* ---------- 3. everybody at once ---------- */

  // The model that finds people is needed for the background and for text behind the person.
  let person = null; // null: not looked for
  async function findPeople() {
    stage.state('back', 'work', 'Hinahanap ang tao');
    try { await ed.loadPerson(); } catch { return void (person = false); }
    let seen = 0;
    await ed.withPictures(async (mediaAt) => {
      for (const p of [0.08, 0.3, 0.52, 0.74, 0.92]) {
        check();
        const media = await mediaAt(p * totalOf(ed.clips));
        if (ed.findPerson(media.el, media.clip.rotate || 0)) seen++;
      }
    });
    person = seen >= 2;
  }
  async function background() {
    const wish = options.background;
    let look = recipe.person;
    if (wish === 'none') look = null;
    else if (wish) look = { ...(look?.rim && { rim: look.rim }), ...(look?.clones && { clones: look.clones }), fill: wish[0] === '#' ? 'color' : wish, ...(wish[0] === '#' && { colors: [wish] }) };
    if (!look && !recipe.behind) return void done('back', 'Hindi ginalaw ang likod');
    await stage.go('back', middle());
    await findPeople();
    if (!person) return void skip('back', 'Walang malinaw na tao, kaya hindi ginalaw ang likod');
    if (!look) return void done('back', 'Naihiwalay ang tao para sa text sa likod');
    const values = (i) => ({ cut: 'person', fill: look.fill, ...(look.colors && { fillColor: look.colors[i % look.colors.length] }), rim: look.rim || '', clones: look.clones || 0 });
    const paint = (test, i) => ed.setClips(ed.clips.map((c, n) => (test(c, n) ? { ...c, ...values(i) } : c)));
    const name = { blur: 'malabong likod', color: 'makulay na likod', image: 'larawan mo sa likod' }[look.fill];
    if (!look.part) {
      await act('back', 'Pinapalitan ang likod', middle, () => paint(() => true, 0), `Nilagyan ng ${name}`);
      return void done('back', `May ${name} na`);
    }
    // Only strong moments: part of the video keeps its own background, so the change is a surprise.
    let count = 0;
    if (silent) {
      for (let n = 1; n < ed.clips.length && count < 12; n += 3) {
        const { id } = ed.clips[n];
        await act('back', 'Ginugupit ang tao', () => ({ time: startOf(ed.clips, Math.max(0, ed.clips.findIndex((c) => c.id === id))), lane: 'clips' }), () => paint((c) => c.id === id, count), count ? '' : `Nilagyan ng ${name}`);
        count++;
      }
    } else for (const m of plan.moments.filter((_, i) => i % 2 === 0).slice(0, 10)) {
      await act('back', 'Ginugupit ang tao', () => ({ time: startOfLine(m.line), lane: 'clips' }), () => {
        const id = piece(startOfLine(m.line), 2.2);
        paint((c) => c.id === id, count);
      }, `Nilagyan ng ${name}`);
      count++;
    }
    done('back', `${count} bahagi ang may ${name}`);
  }
  // Makes a clip of its own of `seconds` from a time and returns its id.
  function piece(time, seconds) {
    const known = new Set(ed.clips.map((c) => c.id));
    const end = Math.min(time + seconds, locate(ed.clips, time + 0.02).end);
    const next = splitAt(splitAt(ed.clips, end, ed.newId()), time, ed.newId());
    ed.setClips(next.map((c) => (known.has(c.id) ? c : { ...c, transition: 'none' })));
    return ed.clips[locate(ed.clips, time + 0.06).index].id;
  }

  async function camera() {
    if (options.aspect && options.aspect !== 'original' && ed.canvas.width !== ed.canvas.height) {
      stage.state('camera', 'work', 'Sinusundan ang tao');
      await stage.go('camera', middle());
      await ed.followPerson(160).then(() => stage.log('camera', 'Inilagay sa gitna ang tao'), () => {});
      check();
    }
    if (copied) {
      await act('camera', 'Ginagaya ang galaw ng bawat shot', () => ({ time: 0, lane: 'camera' }), () => { ed.setClips(withMoves(ed, ed.clips, copied, { talking: !silent, keep: true })); facts.moves = ed.clips.filter((c) => c.keys?.length).length; }, () => `${facts.moves} galaw na gaya ng kinopya`);
      return void done('camera', facts.moves ? `${facts.moves} galaw ng kamera` : 'Panatag ang kamera, gaya ng kinopya');
    }
    if (recipe.jump && ed.clips.length > 2) {
      await act('camera', 'Zoom sa bawat ikalawang cut', () => ({ time: startOf(ed.clips, 1), lane: 'camera' }), () => {
        ed.setClips(ed.clips.map((c, i) => (i % 2 && !c.keys?.length && !c.zoom ? { ...c, zoom: recipe.jump } : c)));
      }, `Salitang zoom na ${Math.round(recipe.jump * 100 - 100)}% kada cut`);
    }
    if (silent) {
      for (const n of ed.clips.map((_, i) => i).filter((i) => i % 2 === 0).slice(0, 24)) {
        const { id } = ed.clips[n];
        const index = () => Math.max(0, ed.clips.findIndex((c) => c.id === id));
        await act('camera', 'Zoom sa beat', () => ({ time: startOf(ed.clips, index()), lane: 'camera' }), () => {
          ed.setClips(ed.clips.map((c) => (c.id === id ? { ...c, ...(recipe.fx && n % 4 === 0 && { fx: recipe.fx }), keys: [{ t: c.in, zoom: 1.22, x: 0, y: 0, angle: 0, opacity: 1 }, { t: c.in + Math.min(0.3 * c.speed, (c.out - c.in) * 0.9), zoom: 1, x: 0, y: 0, angle: 0, opacity: 1 }] } : c)));
          facts.moves++;
        });
      }
      return void done('camera', `${facts.moves} zoom na sabay sa beat`);
    }
    const names = { punch: 'Mabilis na zoom', zoomIn: 'Dahan-dahang zoom', shake: 'Alog', pulse: 'Pintig' };
    for (const [i, m] of plan.moments.entries()) {
      await act('camera', names[m.move], () => ({ time: startOfLine(m.line), lane: 'camera' }), () => {
        ed.setClips(applyPlan({ sections: [], moments: [m] }, ed.clips, ed.captions, ed.newId).clips);
        if (recipe.fx && i % 3 === 0) { // the clip effect of the style, only for a moment
          const id = piece(startOfLine(m.line), recipe.fx === 'echo' ? 0.9 : 0.5);
          ed.setClips(ed.clips.map((c) => (c.id === id ? { ...c, fx: recipe.fx } : c)));
        }
        facts.moves++;
      }, `${names[m.move]}: "${lineText(ed.captions[m.line] || []).slice(0, 40)}"`);
    }
    done('camera', `${facts.moves} galaw ng kamera`);
  }

  async function graphics(peopleFound) {
    const look = ed.style;
    const placed = [];
    const add = async (g, say, did) => {
      const where = { x: g.x ?? 50, y: g.y };
      await act('motion', say, () => ({ ...where, time: g.start }), () => {
        ed.put({ texts: [...ed.texts, g] });
        placed.push(g.start);
        facts.graphics++;
      }, did);
    };
    const total = () => totalOf(ed.clips);
    if (plan.hook.trim() && !ed.texts.some((t) => t.start < 1) && !ed.value('introText').trim()) {
      let behind = false;
      if (recipe.behind) {
        stage.state('motion', 'work', 'Naghihintay sa Background bot');
        await peopleFound;
        behind = Boolean(person);
      }
      const lower = recipe.hook === 'lower';
      await add({ text: plan.hook.trim(), start: 0, end: Math.min(lower ? 4 : 3, total()), y: high ? 72 : lower ? 60 : behind ? 34 : 22, x: 50, size: lower ? 8 : behind ? 13 : 10, color: '#ffffff', accent: look.highlight, kind: recipe.hook, ...(behind && { behind }) },
        'Inilalagay ang panimulang title', behind ? `Title sa likod ng tao: ${plan.hook.trim()}` : `Title: ${plan.hook.trim()}`);
    }
    const seconds = { count: 2.6, list: 4.2, bars: 4.2, quote: 2.8, big: 1.8, kinetic: 2.6 };
    let free = 3.2;
    let turned = 0;
    for (const g of plan.graphics.sort((a, b) => a.line - b.line)) {
      const start = startOfLine(g.line);
      const kind = recipe.facts === 'kinetic' && ['quote', 'big'].includes(g.kind) ? 'kinetic' : g.kind;
      if (start < free || start > total() - 1) continue;
      const end = Math.min(total(), start + seconds[kind]);
      const behind = kind === 'big' && recipe.behind && Boolean(person);
      free = end + 0.4;
      const names = { count: 'Umaakyat na bilang', list: 'Listahan', bars: 'Tsart', quote: 'Linyang may marker', big: 'Dambuhalang salita', kinetic: 'Lumilipad na salita' };
      await add({ text: g.text, start, end, x: 50, y: high ? 68 : kind === 'list' || kind === 'bars' ? 32 : behind ? 34 : 25, size: 10, color: '#ffffff', accent: look.highlight, kind, ...(behind && { behind }) }, `Gumagawa: ${names[kind]}`, `${names[kind]}: ${g.text.split('\n').join(', ')}`);
      turned++;
    }
    if (recipe.marks) { // an arrow where somebody says "here" or "this"
      const spots = ed.captions.flat().filter((w) => POINTS.test(plainWord(w.word)) && w.start > 3.5 && ed.texts.every((t) => w.start > t.end || w.start + 1.6 < t.start));
      let last = -10;
      for (const w of spots.slice(0, 12)) {
        if (w.start - last < 8 || turned > 9) continue;
        last = w.start;
        const words = w.word;
        await add({ text: words, start: w.start, end: Math.min(total(), w.start + 1.6), x: 50, y: 52, size: 9, color: '#ffffff', accent: look.highlight, kind: turned++ % 2 ? 'circle' : 'arrow' }, 'Itinuturo ang sinasabi', `Arrow sa "${words}"`);
      }
    }
    if (facts.graphics) done('motion', `${facts.graphics} motion graphics`); else skip('motion', silent ? 'Walang title na ilalagay. Puwede kang magsulat sa Pamagat.' : 'Walang kailangang graphics');
    return placed;
  }

  async function colours() {
    if (copied && stage.render) {
      stage.state('colour', 'work', 'Kinokopya ang kulay');
      await stage.go('colour', middle());
      const wear = await withLook(ed, copied, stage.render, (text) => stage.state('colour', 'work', text));
      await act('colour', 'Kinokopya ang kulay', middle, () => { ed.setClips(tinted(wear(ed.clips), copied.custom)); facts.colours++; }, 'Itinugma ang liwanag at kulay');
      await act('colour', 'Kinokopya ang transition', () => ({ time: 0, lane: 'effects' }), () => { ed.set({ transition: 'none', effect: recipe.effect || 'none' }); ed.setClips(withEffect(ed, withJoins(ed.clips, copied), copied.custom)); facts.colours++; }, 'Transition na gaya ng kinopya');
      return void done('colour', 'Itinugma ang kulay at transition');
    }
    stage.state('colour', 'work', 'Sinusukat ang liwanag at kulay');
    await stage.go('colour', middle());
    const looks = [];
    const ctx = Object.assign(document.createElement('canvas'), { width: 48, height: 48 }).getContext('2d', { willReadFrequently: true });
    await ed.withPictures(async (mediaAt) => {
      for (let i = 0; i < 6; i++) {
        check();
        ctx.drawImage((await mediaAt(((i + 0.5) / 6) * totalOf(ed.clips))).el, 0, 0, 48, 48);
        looks.push(lookOf(ctx.getImageData(0, 0, 48, 48)));
      }
    });
    const now = meanLook(looks);
    const near = (value, low, high) => Math.round(Math.max(low, Math.min(high, value)));
    const target = recipe.match || { light: 112, contrast: Math.max(now.contrast, 48), colour: Math.max(now.colour, 34) };
    const some = (value) => (recipe.filter && recipe.filter !== 'none' ? 100 + (value - 100) / 2 : value); // a filter already adds its own
    const tones = {
      brightness: near(some(100 * (target.light / Math.max(20, now.light)) ** (recipe.match ? 0.8 : 0.35)), 75, 135),
      contrast: near(some(100 * (target.contrast / Math.max(12, now.contrast)) ** 0.5), 85, 125),
      saturate: near(some(100 * (target.colour / Math.max(6, now.colour)) ** 0.5), recipe.match ? 0 : 92, 150),
    };
    if (recipe.tones) recipe.tones.forEach((t, i) => { const key = ['brightness', 'contrast', 'saturate'][i]; tones[key] = near((tones[key] * t) / 100, 60, 150); });
    await act('colour', 'Inaayos ang liwanag', middle, () => ed.set(tones), `Liwanag ${tones.brightness}%, contrast ${tones.contrast}%, tingkad ${tones.saturate}%`);
    facts.colours++;
    if (recipe.filter && recipe.filter !== 'none') { await act('colour', 'Naglalagay ng filter', middle, () => ed.set({ filter: recipe.filter }), 'Nilagyan ng kulay ng istilo'); facts.colours++; }
    if (recipe.effect && recipe.effect !== 'none') { await act('colour', 'Naglalagay ng effect', () => ({ time: 0, lane: 'effects' }), () => ed.set({ effect: recipe.effect }), 'Nilagyan ng effect ang buong video'); facts.colours++; }
    await act('colour', 'Pinipili ang transition', () => ({ time: 0, lane: 'effects' }), () => {
      ed.set({ transition: recipe.transition === 'none' ? 'none' : recipe.transition, transitionSeconds: recipe.quiet ? 0.6 : 0.35, bar: recipe.bar || 'none', barColor: ed.style.highlight });
    });
    for (const s of plan.sections) {
      if (!ed.captions[s.line]) continue;
      await act('colour', 'Naglalagay ng transition', () => ({ time: startOfLine(s.line), lane: 'clips' }), () => {
        ed.setClips(applyPlan({ sections: [s], moments: [] }, ed.clips, ed.captions, ed.newId).clips);
      }, `Transition sa ${at(startOfLine(s.line))}`);
      facts.colours++;
    }
    done('colour', `${facts.colours} ayos ng kulay at effect`);
  }

  async function captionStyle() {
    if (!ed.captions.length) return;
    const colors = await ed.captionColours();
    check();
    const design = recipe.chosen && plan.design ? plan.design : recipe.design;
    await act('caption', 'Pinipili ang estilo ng captions', () => ({ x: 50, y: ed.value('position') }), () => ed.chooseStyle(readableStyle(design, recipe.chosen ? plan.palette : recipe.palette, colors)), () => `Estilo: ${ed.style.name}`);
    if (copied?.words?.shown) await act('caption', 'Kinokopya ang puwesto ng captions', () => ({ x: 50, y: copied.words.y }), () => wearWords(ed, copied), 'Captions sa parehong puwesto');
    if (copied?.own) {
      await loadFont(copied.own.font).catch(() => {});
      await act('caption', 'Inilalagay ang kulay at font mo', () => ({ x: 50, y: ed.value('position') }), () => ed.set({ color: copied.own.color, highlight: copied.own.highlight, font: copied.own.font }), 'Kulay at font na pinili mo');
    }
    done('caption', `${ed.captions.length} caption, ${ed.style.name}`);
  }

  async function effectsSounds(graphicsDone) {
    if (copied?.custom?.hit) { // the owner chose the sound for this style
      const n = await act('sfx', 'Naglalagay ng tunog sa mga cut', () => ({ time: 0, lane: 'sounds' }), () => { const made = hitCuts(ed, copied.custom); facts.sounds += made; return made; }, (made) => `${made} sound effect sa mga cut`);
      if (n) done('sfx', `${n} sound effect`); else skip('sfx', 'Walang sound effect, gaya ng pinili mo');
      return;
    }
    let n = ed.sounds.length;
    const add = (kind, start, volume, say) => act('sfx', say, () => ({ time: Math.max(0, start()), lane: 'sounds' }), () => {
      const sound = soundOf(kind, n++, Math.max(0, start()), volume, ed.newId);
      if (sound) { ed.put({ sounds: [...ed.sounds, sound] }); facts.sounds++; }
      return sound;
    }, (sound) => (sound ? `${sound.name} sa ${at(start())}` : ''));
    if (silent) {
      const hits = recipe.hits || ['Whoosh'];
      for (const i of ed.clips.map((_, k) => k).filter((k) => k && k % 4 === 0).slice(0, 14)) await add(hits[i % hits.length], () => startOf(ed.clips, Math.min(i, ed.clips.length - 1)) - 0.05, 0.35, 'Tunog sa cut');
    }
    for (const m of plan.moments) if (m.sound !== 'none') await add(m.sound, () => startOfLine(m.line), recipe.quiet ? 0.3 : 0.42, 'Tunog sa malakas na salita');
    for (const s of plan.sections) if (ed.captions[s.line]) await add('Whoosh', () => startOfLine(s.line) - 0.1, 0.45, 'Whoosh sa transition');
    if (recipe.pops || recipe.hook === 'big') {
      stage.state('sfx', 'work', 'Naghihintay sa Graphics');
      for (const start of await graphicsDone) await add(recipe.pops ? 'Pop' : 'Boom', () => start, 0.4, 'Tunog sa graphics');
    }
    if (facts.sounds) done('sfx', `${facts.sounds} sound effect`); else skip('sfx', 'Walang dagdag na tunog sa istilong ito');
  }

  // When one fails the others stop too, and the first error is the one that counts.
  const people = background();
  const drawn = graphics(people);
  const jobs = [people, drawn, camera(), colours(), captionStyle(), effectsSounds(drawn), silent ? Promise.resolve() : putMusic()];
  await Promise.all(jobs).catch(async (error) => { stage.fail?.(); await Promise.allSettled(jobs); throw error; });

  /* ---------- 4. the check at the end ---------- */

  await act('plan', 'Tsine-check ang buong video', () => ({ time: 0, lane: 'clips' }), () => {
    const total = totalOf(ed.clips);
    let last = { start: -1 };
    const sounds = [...ed.sounds].sort((a, b) => a.start - b.start).filter((s) => { // two sounds at once are noise
      if (s.start > total - 0.05 || s.start - last.start < 0.18) return false;
      last = s;
      return true;
    });
    const texts = ed.texts.filter((t) => t.start < total - 0.3).map((t) => (t.end > total ? { ...t, end: total } : t));
    const fixed = ed.sounds.length - sounds.length + ed.texts.length - texts.length;
    ed.put({ sounds, texts, passed: { cut: 'done', effects: 'done' } });
    return fixed;
  }, (fixed) => (fixed ? `Inalis ang ${fixed} nagkapatong na tunog o text` : 'Walang nagkakapatong na tunog o text'));
  await act('plan', 'Gumagawa ng thumbnail', () => ({ time: plan.thumbnail.time || 0, lane: 'clips' }), () => ed.makeThumbnail(), 'May thumbnail na');
  const after = totalOf(ed.clips);
  done('plan', `Tapos: ${at(facts.before)} → ${at(after)}`);
  return { ...facts, after, recipe, silent };
}

// For tests and for the page: which bot a finished step of the Revise bot belongs to.
const OWNERS = [[/^(Musika|Lakas ng musika|Inalis ang musika)/, 'music'], [/caption|→/i, 'caption'], [/patlang|Pinutol|Hindi naputol|Bilis/, 'cut'], [/sound effect/, 'sfx'], [/^(Filter|Effect|Liwanag|Contrast|Tingkad|Transition|Progress|Template)/, 'colour'], [/text|Pamagat/i, 'motion'], [/^Hugis/, 'camera']];
export const ownerOf = (did) => OWNERS.find(([words]) => words.test(did))?.[1] || 'plan';
