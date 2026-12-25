// The settings of what is chosen on the timeline of the Live editor.
import { setText, textOf } from './captions.js';
import { vfxOf } from './vfx.js';
import { changed, glide, GLIDES, LOOKS, moved, pointAt, withoutPoint, withPoint } from './glide.js';
import { canCopy, dress, forgetLook, keepLook, keptLooks, laneOf, lookFrom } from './copycat.js';
import { DETAILS, PLAIN } from './detail.js';
import { POWERS } from './steady.js';
import { COVER_SHAPES, COVERS } from './cover.js';
import { BORDERS } from './borders.js';
import { SAME_NAMES } from './draw.js';
import { PANES } from './multi.js';
import { SCENES } from './scenes.js';
import { TONES } from './tone.js';
import { GRAPHICS } from './graphics.js';
import { designs, loadFont, palettes } from './styles.js';
import { lengthOf, locate, poseAt, startOf, withKey } from './timeline.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const SHAPES = [['none', 'Buo'], ['rounded', 'Bilugang kanto'], ['circle', 'Bilog'], ['square', 'Parisukat'], ['heart', 'Puso'], ['star', 'Bituin'], ['hexagon', 'Heksagono'], ['diamond', 'Diyamante']];
const PLACES = [['', 'Pumili'], ['50,50,100', 'Buong lapad'], ['50,50,60', 'Gitna'], ['25,20,40', 'Itaas, kaliwa'], ['75,20,40', 'Itaas, kanan'], ['25,80,40', 'Ibaba, kaliwa'], ['75,80,40', 'Ibaba, kanan'], ['50,20,70', 'Itaas, gitna'], ['50,80,70', 'Ibaba, gitna']];
const ENTRANCES = [['pop', 'Biglang litaw'], ['fade', 'Dahan-dahan'], ['slide', 'Dudulas'], ['none', 'Wala']];
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const CUTS = [['none', 'Huwag alisin'], ['person', 'Tao lang ang itira (AI)'], ['green', 'Alisin ang isang kulay (green screen)']];
const BACKS = [['', 'Itim'], ['blur', 'Malabong video'], ['color', 'Isang kulay'], ...SAME_NAMES, ...SCENES.map(([id, name]) => [`scene:${id}`, name])];
const BLENDS = [['', 'Karaniwan'], ['screen', 'Alisin ang itim (apoy, usok, ilaw)'], ['multiply', 'Alisin ang puti (guhit, papel)'], ['overlay', 'Ihalo sa video'], ['soft-light', 'Mahinang halo'], ['lighter', 'Nagliliwanag'], ['difference', 'Baligtad na kulay'], ['luminosity', 'Liwanag lang']];
const percent = (v) => `${Math.round(v)}%`;
const seconds = (v) => `${Number(v.toFixed(1))}s`;

// root: the panel; view(): { ed, desk, chosen, busy }; tell(text); swap(id): asks for another file for a clip
export function createInspector({ root, view, tell, swap, beat, track, match, steady }) {
  const $ = (id) => root.querySelector(`#${id}`);
  let shown = ''; // what the fields were made for
  const stateOf = ({ ed, chosen }) => {
    if (!chosen) return '';
    const { lane, id } = chosen;
    const part = lane === 'clips' || lane === 'camera' ? ed.clips.find((c) => c.id === id) : lane === 'graphics' ? ed.texts[id] : lane === 'captions' ? [ed.captions[id] && textOf(ed.captions[id]), ed.rig.second, ed.styleId, ed.value('size'), ed.value('position'), ed.value('font'), ed.value('color'), ed.value('highlight')]
      : lane === 'sounds' || lane === 'overlays' ? ed[lane].find((p) => p.id === id) : lane === 'music' ? [ed.music?.name, ed.value('musicVolume'), ed.rig.song, ed.value('duck')] : null;
    return part ? JSON.stringify([lane, id, part]) : '';
  };

  /* fields; set(value, last): last is false while a slider is being dragged */
  const wrap = (label, control) => { const el = make('label', '', label); el.append(control); return el; };
  function range(label, value, [min, max, step = 1], say, set) {
    const input = Object.assign(make('input'), { type: 'range', min, max, step });
    input.value = value;
    const now = make('b', '', say(Number(value)));
    const el = make('label', '', label);
    el.append(now, input);
    const put = (last) => { const v = Number(input.value); now.textContent = say(v); input.setAttribute('aria-valuetext', say(v)); set(v, last); };
    input.addEventListener('input', () => put(false));
    input.addEventListener('change', () => put(true));
    return el;
  }
  function select(label, value, options, set) {
    const el = make('select');
    el.append(...options.map(([v, name]) => new Option(name, v)));
    el.value = value;
    el.addEventListener('change', () => set(el.value, true));
    return wrap(label, el);
  }
  function color(label, value, set) {
    const input = Object.assign(make('input'), { type: 'color', value });
    input.addEventListener('input', () => set(input.value, false));
    input.addEventListener('change', () => set(input.value, true));
    return wrap(label, input);
  }
  function check(label, value, set) {
    const input = Object.assign(make('input'), { type: 'checkbox', checked: Boolean(value) });
    input.addEventListener('change', () => set(input.checked, true));
    const el = make('label', 'check');
    el.append(input, ` ${label}`);
    return el;
  }
  function button(text, run) { const b = Object.assign(make('button', '', text), { type: 'button' }); b.addEventListener('click', run); return b; }
  const optionsOf = (desk, id) => [...desk.$(id).options].map((o) => [o.value, o.textContent]);

  // Changes one part. While a slider moves it is only drawn; at the end it becomes one step to undo.
  const change = (kind, same) => (values, last) => {
    const { ed } = view();
    ed.player.pause();
    ed.sketch({ [kind]: ed[kind].map((p, i) => {
      if (!same(p, i)) return p;
      return typeof values === 'function' ? { ...p, ...values(p) } : kind === 'clips' ? { ...p, ...values } : changed(p, values, ed.player.time);
    }) });
    if (last) { ed.commit(); shown = stateOf(view()); }
  };

  const again = () => { shown = ''; show(); };
  const COLOURS = ['look', 'light', 'contrast', 'color', 'warm', 'tone', 'tonePower', 'edge', ...DETAILS.map(([id]) => id)];
  // The points of movement. times: when they are on the timeline; here: there is one at this moment.
  function points(times, here, add, drop) {
    const el = make('div', 'points wide');
    const { ed } = view();
    const jump = (way) => {
      const now = ed.player.time;
      const to = way < 0 ? times.findLast((t) => t < now - 0.06) : times.find((t) => t > now + 0.06);
      if (to === undefined) { tell('Wala nang punto sa direksiyong iyon.'); return; }
      ed.player.pause();
      ed.player.seek(to);
    };
    const [back, on] = [button('◀', () => jump(-1)), button('▶', () => jump(1))];
    back.setAttribute('aria-label', 'Naunang punto');
    on.setAttribute('aria-label', 'Susunod na punto');
    back.disabled = on.disabled = !times.length;
    const main = button(here ? 'Alisin ang punto' : 'Maglagay ng punto', () => { ed.player.pause(); (here ? drop : add)(); again(); tell(here ? 'Naalis ang punto.' : 'May punto na rito. Ilipat ang linya, tapos galawin ang puwesto o laki.'); });
    main.classList.toggle('on', here);
    el.append(make('strong', '', times.length ? `Galaw: ${times.length} punto` : 'Galaw sa oras'), back, main, on);
    return el;
  }
  const partPoints = (part, set) => {
    const now = () => Math.min(part.end, Math.max(part.start, view().ed.player.time)); // asked when it is needed, because the line moves on
    return [
      points((part.keys || []).map((k) => Math.min(part.start + k.t, part.end - 0.03)), Boolean(pointAt(part, now())), () => set((p) => withPoint(p, now()), true), () => set((p) => withoutPoint(p, now()), true)),
      select('Handang galaw', '', [['', part.keys?.length ? 'Pumili ng iba' : 'Pumili'], ...GLIDES.map(([id, name]) => [id, name]), ...(part.keys?.length ? [['off', 'Walang galaw']] : [])], (v) => {
        if (!v) return;
        set((p) => (v === 'off' ? { ...moved(p, now()), keys: [] } : { keys: glide(p, v, now()) }), true);
        again();
        if (v !== 'off') view().ed.watch(part.start, Math.min(4, part.end - part.start));
      }),
    ];
  };
  function looks(set) {
    const el = make('div', 'looks wide');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Mga istilo ng text');
    el.append(...LOOKS.map(([name, look]) => {
      const b = button(name, () => { set(look, true); again(); tell(`Istilo: ${name}.`); });
      Object.assign(b.style, { fontFamily: `"${look.font}"`, color: look.color, background: look.back ? look.backColor : '#3a3642' });
      loadFont(look.font);
      return b;
    }));
    return el;
  }

  // The look of this part for other parts and other videos (copycat.js).
  let copied = null;
  const dressing = (lane, id, part) => {
    if (!canCopy(lane, part)) return [];
    const own = laneOf(lane);
    const WORD = { clips: 'clip', graphics: 'text', overlays: 'larawan at video' }[own];
    const mine = (p, i) => (own === 'graphics' ? i === Number(id) : p.id === id);
    const put = async (look, pick, done) => {
      const { ed } = view();
      ed.player.pause();
      if (look.values.cut === 'person') { tell('Binubuksan ang AI na humahanap ng tao…'); try { await ed.loadPerson(); } catch { tell('Hindi mabuksan ang AI na humahanap ng tao. I-check ang internet.'); return; } }
      const count = dress(ed, look, pick);
      again();
      tell(count ? done(count) : `Walang ibang ${WORD} na malalagyan.`);
    };
    const el = make('details', 'wide more');
    el.open = opened.has('looks');
    el.addEventListener('toggle', () => (el.open ? opened.add('looks') : opened.delete('looks')));
    const row = make('div', 'row');
    row.append(button('Kopyahin', () => { copied = lookFrom(lane, part); again(); tell('Kinopya ang ayos. Pumili ng iba, tapos pindutin ang I-paste.'); }));
    if (copied?.lane === own) row.append(button('I-paste', () => put(copied, mine, () => 'Nailagay ang kinopyang ayos. Mababawi ito sa Undo.')));
    row.append(button(`Ilagay sa lahat ng ${WORD}`, () => put(lookFrom(lane, part), (p, i) => !mine(p, i), (n) => `${n} pa ang may ganitong ayos. Mababawi ito sa Undo.`)));
    const kept = make('div', 'row kept');
    for (const look of keptLooks(lane)) {
      const drop = button('×', () => { forgetLook(look.name, lane); again(); tell(`Inalis ang "${look.name}" sa mga ayos mo.`); });
      drop.setAttribute('aria-label', `Alisin ang ayos: ${look.name}`);
      const pair = make('span');
      pair.append(button(look.name, () => put(look, mine, () => `Nailagay ang "${look.name}". Mababawi ito sa Undo.`)), drop);
      kept.append(pair);
    }
    const name = Object.assign(make('input'), { type: 'text', maxLength: 30, placeholder: 'Hal. Vlog ko', autocomplete: 'off' });
    const save = () => {
      const text = name.value.trim() || `Ayos ko ${keptLooks(lane).length + 1}`;
      if (!keepLook(text, lookFrom(lane, part))) { tell('Hindi na-save. Puno na ang listahan; mag-alis muna ng isa.'); return; }
      again();
      tell(`Na-save ang "${text}". Magagamit mo ito sa susunod na video.`);
    };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    const keep = make('div', 'row');
    keep.append(wrap('Pangalan ng ayos', name), button('I-save', save));
    el.append(make('summary', '', 'Kopyahin o i-save ang ayos'), row, ...(kept.children.length ? [kept] : []), keep);
    return [el];
  };
  const opened = new Set(); // the parts of the panel that are unfolded
  function detailFields(clip, set) {
    const el = make('details', 'wide more');
    el.open = opened.has('detail');
    el.addEventListener('toggle', () => (el.open ? opened.add('detail') : opened.delete('detail')));
    const fields = make('div', 'fields');
    fields.append(...DETAILS.map(([key, name, min, max]) => range(name, clip[key] || 0, [min, max], String, (v, last) => set({ [key]: v }, last))));
    el.append(make('summary', '', 'Talas, linis at ilaw'), fields);
    return el;
  }

  // Taking the background away, for a clip and for what lies on top.
  function cutFields(part, set) {
    return [
      select('Alisin ang likod', part.cut || 'none', CUTS, async (v) => {
        const { ed } = view();
        if (v === 'person') {
          tell('Binubuksan ang AI na humahanap ng tao…');
          try { await ed.loadPerson(); } catch { tell('Hindi mabuksan ang AI na humahanap ng tao. I-check ang internet.'); again(); return; }
        }
        set((p) => ({ cut: v, ...(v === 'green' && { keySpill: p.keySpill ?? 100 }), ...(p.speed && { fill: v === 'none' ? '' : p.fill || 'scene:studio' }) }), true);
        tell(v === 'none' ? 'Ibinalik ang likod.' : 'Inalis ang likod.');
        again();
      }),
      ...(part.cut === 'green' ? [
        color('Kulay na aalisin', part.keyColor || '#00ff00', (v, last) => set({ keyColor: v }, last)),
        range('Lawak ng kulay', part.keyRange ?? 60, [5, 140], String, (v, last) => set({ keyRange: v }, last)),
        range('Lambot ng gilid', part.keySoft ?? 30, [2, 100], String, (v, last) => set({ keySoft: v }, last)),
        range('Bawas sa gilid', part.keyTrim || 0, [0, 10, 0.5], String, (v, last) => set({ keyTrim: v }, last)),
        range('Alisin ang kulay sa gilid', part.keySpill || 0, [0, 100], percent, (v, last) => set({ keySpill: v }, last)),
      ] : []),
    ];
  }

  const PANELS = {
    clips({ ed, desk }, id) {
      const clip = ed.clips.find((c) => c.id === id);
      const index = ed.clips.indexOf(clip);
      const set = change('clips', (c) => c.id === id);
      const sourceNow = (c) => { const at = locate(ed.clips, ed.player.time); return ed.clips[at.index]?.id === id ? at.source : c.in; };
      const pose = poseAt(clip, sourceNow(clip));
      const inside = (clip.keys || []).filter((k) => k.t >= clip.in - 0.01 && k.t <= clip.out + 0.01);
      const near = (k, c) => Math.abs(k.t - sourceNow(c)) < 0.1;
      const posed = (key, unit = 1) => (v, last) => set((c) => (c.keys?.length ? withKey(c, sourceNow(c), { ...poseAt(c, sourceNow(c)), [key]: v / unit }) : { [key]: v / unit }), last);
      const tone = (label, key, min, max, normal) => range(label, clip[key] ?? normal, [min, max], (v) => (normal ? percent(v) : String(v)), (v, last) => set({ [key]: v }, last));
      const film = clip.kind === 'video';
      return [`Clip ${index + 1}`, [
        ...(film ? [
          range('Lakas ng tunog', clip.volume * 100, [0, 200, 5], percent, (v, last) => set({ volume: v / 100 }, last)),
          select('Bilis', clip.speed, [...new Set([...SPEEDS, clip.speed])].sort((a, b) => a - b).map((v) => [v, `${Number(v.toFixed(2))}x`]), (v) => {
            ed.setClips(ed.clips.map((c) => (c.id === id ? { ...c, speed: Number(v) } : c)), startOf(ed.clips, index) + 0.001);
            tell(`Bilis: ${v}x. Ang clip ay ${seconds(lengthOf(ed.clips[index]))} na.`);
          }),
        ] : [range('Tagal', clip.out, [0.3, 20, 0.1], seconds, (v, last) => { if (last) ed.setClips(ed.clips.map((c) => (c.id === id ? { ...c, out: v } : c)), startOf(ed.clips, index) + 0.001); })]),
        range('Laki', (pose.zoom || 1) * 100, [20, 300], percent, posed('zoom', 100)),
        range('Ikot', pose.angle || 0, [-180, 180], (v) => `${v}°`, posed('angle')),
        range('Linaw', (pose.opacity ?? 1) * 100, [0, 100], percent, posed('opacity', 100)),
        points(inside.map((k) => Math.min(startOf(ed.clips, index) + Math.max(0, k.t - clip.in) / clip.speed, startOf(ed.clips, index) + lengthOf(clip) - 0.02)), inside.some((k) => near(k, clip)),
          () => set((c) => withKey(c, sourceNow(c), poseAt(c, sourceNow(c))), true),
          () => set((c) => { const keys = c.keys.filter((k) => !near(k, c)); return { ...(!keys.length && poseAt(c, sourceNow(c))), keys }; }, true)),
        select('Filter', clip.look || 'none', optionsOf(desk, 'look'), (v) => set({ look: v }, true)),
        tone('Liwanag', 'light', 50, 150, 100), tone('Contrast', 'contrast', 50, 150, 100), tone('Kulay', 'color', 0, 200, 100), tone('Init', 'warm', -100, 100, 0),
        select('Timpla ng kulay', clip.tone || 'none', TONES.map(([v, name]) => [v, name]), (v) => { set({ tone: v }, true); again(); }),
        ...(clip.tone && clip.tone !== 'none' ? [range('Tapang ng timpla', clip.tonePower ?? 60, [0, 100], percent, (v, last) => set({ tonePower: v }, last))] : []),
        range('Madilim na gilid', clip.edge || 0, [0, 100], percent, (v, last) => set({ edge: v }, last)),
        detailFields(clip, set),
        ...(film ? [select('Patatagin ang maalog', clip.steady ? clip.steadyPower || '' : '', POWERS, (v) => steady(id, v))] : []),
        ...cutFields(clip, set),
        ...((clip.cut && clip.cut !== 'none') || (clip.mask && clip.mask !== 'none') ? [
          select('Nasa likod', clip.fill === 'black' ? '' : clip.fill || '', [...BACKS, ...(ed.hasBackdrop ? [['image', 'Larawan ko']] : [])], (v) => { set({ fill: v || 'black' }, true); again(); }),
          ...(clip.fill === 'color' ? [color('Kulay ng likod', clip.fillColor || '#5b2be0', (v, last) => set({ fillColor: v }, last))] : []),
        ] : []),
        select('Multi frame', clip.multi || '', [['', 'Wala'], ...PANES.map(([v, name]) => [v, name])], (v) => set({ multi: v }, true)),
        select('Border', clip.edging || '', [['', 'Wala'], ...BORDERS.map(([v, name]) => [v, name])], (v) => set({ edging: v }, true)),
        ...(ed.clips.length > 1 ? [select('Itugma ang kulay sa', '', [['', 'Pumili ng clip'], ...ed.clips.flatMap((c, i) => (c.id === id ? [] : [[c.id, `Clip ${i + 1}`]]))], (v) => { if (v) match(id, v); })] : []),
        ...(film ? [
          range('Unti-unting lakas', clip.fadeIn || 0, [0, 5, 0.25], seconds, (v, last) => set({ fadeIn: v }, last)),
          range('Unti-unting hina', clip.fadeOut || 0, [0, 5, 0.25], seconds, (v, last) => set({ fadeOut: v }, last)),
        ] : []),
        ...(index ? [select('Transition bago ito', clip.transition || '', optionsOf(desk, 'clipTransition'), (v) => { set({ transition: v }, true); ed.watch(Math.max(0, startOf(ed.clips, index) - 0.7), 1.8); })] : []),
      ], [button('Palitan ang video', () => swap(id)), ...(ed.clips.length > 1 ? [button('Kulay sa lahat ng clip', () => {
        const from = ed.clips.find((c) => c.id === id);
        ed.put({ clips: ed.clips.map((c) => ({ ...c, ...Object.fromEntries(COLOURS.map((k) => [k, from[k]])) })) });
        tell('Pare-pareho na ang kulay ng lahat ng clip.');
      })] : []), button('Ibalik sa dati', () => {
        set({ zoom: 1, x: 0, y: 0, angle: 0, opacity: 1, look: 'none', light: 100, contrast: 100, color: 100, warm: 0, tone: 'none', edge: 0, ...PLAIN, steady: '', steadyPower: '', held: null, multi: '', edging: '', cut: 'none', fill: '', rim: '', clones: 0, keys: [], fadeIn: 0, fadeOut: 0, ...(film && { volume: 1 }) }, true);
        shown = '';
        show();
      })]];
    },
    graphics({ ed, desk }, id) {
      const i = Number(id);
      const given = ed.texts[i];
      const t = moved(given, Math.max(given.start, ed.player.time));
      const set = change('texts', (_, n) => n === i);
      if (t.kind === 'cover') {
        const { mode } = t;
        return ['Takip', [
          select('Uri', mode, COVERS, (v) => { set({ mode: v, ...(v === 'lens' && t.color === '#000000' && { color: '#ffffff' }) }, true); again(); }),
          select('Hugis', t.shape, COVER_SHAPES, (v) => set({ shape: v }, true)),
          range('Lapad', t.size, [4, 120], percent, (v, last) => set({ size: v }, last)),
          range('Taas', (t.tall || 1) * 100, [15, 300], percent, (v, last) => set({ tall: v / 100 }, last)),
          range('Kaliwa o kanan', t.x, [0, 100], percent, (v, last) => set({ x: v }, last)),
          range('Taas o baba', t.y, [0, 100], percent, (v, last) => set({ y: v }, last)),
          ...(mode === 'solid' ? [] : [range('Tapang', t.power ?? 70, [0, 100], percent, (v, last) => set({ power: v }, last))]),
          range('Ikot', Math.round(t.angle || 0), [-180, 180], (v) => `${v}°`, (v, last) => set({ angle: v }, last)),
          ...(['solid', 'lens'].includes(mode) ? [color('Kulay', t.color || '#000000', (v, last) => set({ color: v }, last))] : []),
          ...partPoints(given, set),
        ], [button('Sundan ang nasa ilalim', () => track('graphics', id))]];
      }
      if (t.kind === 'vfx') return [vfxOf(t.fx)?.[1] || 'VFX', [
        range('Laki', Math.round(t.size), [8, 220], percent, (v, last) => set({ size: v }, last)), range('Kaliwa o kanan', t.x ?? 50, [0, 100], percent, (v, last) => set({ x: v }, last)), range('Taas o baba', t.y, [0, 100], percent, (v, last) => set({ y: v }, last)), range('Ikot', Math.round(t.angle || 0), [-180, 180], (v) => `${v}°`, (v, last) => set({ angle: v }, last)),
        color('Kulay', t.color, (v, last) => set({ color: v }, last)), ...partPoints(given, set), check('Baligtad', t.flip, (v) => set({ flip: v }, true)), check('Nasa likod ng tao (AI)', t.behind, (v) => set({ behind: v }, true)),
      ], [button('Sundan ang nasa ilalim', () => track('graphics', id))]];
      if (t.kind === 'ink') return ['Guhit', [
        range('Laki', Math.round(t.size * 5), [15, 200], percent, (v, last) => set({ size: v / 5 }, last)), range('Kaliwa o kanan', t.x ?? 50, [0, 100], percent, (v, last) => set({ x: v }, last)), range('Taas o baba', t.y, [0, 100], percent, (v, last) => set({ y: v }, last)), range('Ikot', Math.round(t.angle || 0), [-180, 180], (v) => `${v}°`, (v, last) => set({ angle: v }, last)),
        ...partPoints(given, set), check('Gumagalaw na parang cartoon', t.boil, (v) => set({ boil: v }, true)), check('Nasa likod ng tao (AI)', t.behind, (v) => set({ behind: v }, true)),
      ], [button('Sundan ang nasa ilalim', () => track('graphics', id))]];
      const words = Object.assign(make('textarea'), { value: t.text, rows: Math.min(4, t.text.split('\n').length + (t.kind ? 0 : 1)), maxLength: 400, id: 'inspectWords' });
      words.addEventListener('input', () => { if (words.value.trim()) set({ text: words.value }, false); });
      words.addEventListener('change', () => { if (words.value.trim()) set({ text: words.value }, true); else words.value = view().ed.texts[i].text; });
      return [t.kind ? GRAPHICS.find(([k]) => k === t.kind)?.[1] || 'Graphic' : 'Text', [
        wrap(t.kind ? 'Text, isang bahagi bawat linya' : 'Text', words),
        ...(t.kind ? [] : [looks(set)]),
        range('Laki', t.size, [3, 40, 0.5], String, (v, last) => set({ size: v }, last)),
        range('Kaliwa o kanan', t.x ?? 50, [0, 100], percent, (v, last) => set({ x: v }, last)),
        range('Taas o baba', t.y, [0, 100], percent, (v, last) => set({ y: v }, last)),
        range('Ikot', Math.round(t.angle || 0), [-180, 180], (v) => `${v}°`, (v, last) => set({ angle: v }, last)),
        ...partPoints(given, set),
        color('Kulay', t.color, (v, last) => set({ color: v }, last)),
        select('Font', t.font || '', [['', 'Gaya ng captions'], ...optionsOf(desk, 'font')], (v) => set({ font: v }, true)),
        ...(t.kind ? [color('Pangalawang kulay', t.accent || ed.value('highlight'), (v, last) => set({ accent: v }, last))] : [
          select('Paglabas', t.enter || 'fade', ed.textMoves, (v) => { set({ enter: v }, true); ed.watch(t.start, Math.min(2, t.end - t.start)); }),
          check('May kulay sa likod', t.back, (v) => set({ back: v }, true)),
          color('Kulay sa likod', t.backColor || '#140a20', (v, last) => set({ back: true, backColor: v }, last)),
        ]),
        check('Nasa likod ng tao (AI)', t.behind, (v) => set({ behind: v }, true)),
      ], [button('Sundan ang nasa ilalim', () => track('graphics', id))]];
    },
    captions({ ed, desk }, id) {
      const i = Number(id);
      const words = Object.assign(make('input'), { type: 'text', value: textOf(ed.captions[i]), maxLength: 200 });
      words.addEventListener('change', () => { const text = words.value.trim(); if (text) { ed.put({ captions: ed.captions.map((c, n) => (n === i ? setText(c, text) : c)) }); tell('Napalitan ang caption.'); } });
      const put = (key) => (v, last) => { ed.set({ [key]: v }); if (last) shown = stateOf(view()); };
      const [design, palette] = ed.styleId.split(/-(?=\d+$)/);
      const style = (d, p) => { ed.chooseStyle(`${d}-${p}`); ed.set({}); shown = ''; show(); };
      const own = wrap('Text ng caption na ito', words);
      own.className = 'wide';
      // The piece of the second language that shares most time with this caption.
      const { second } = ed.rig;
      const shared = (l) => Math.min(l.end, ed.captions[i].at(-1).end) - Math.max(l.start, ed.captions[i][0].start);
      const line = second?.lines.reduce((best, l) => (shared(l) > Math.max(0, best ? shared(best) : 0) ? l : best), null);
      const other = line && Object.assign(make('input'), { type: 'text', value: line.text, maxLength: 200 });
      other?.addEventListener('change', () => { const text = other.value.trim(); ed.tune({ second: { ...second, lines: second.lines.flatMap((l) => (l !== line ? [l] : text ? [{ ...l, text }] : [])) } }); tell('Napalitan ang pangalawang wika.'); });
      const under = other && wrap('Pangalawang wika', other);
      if (under) under.className = 'wide';
      return ['Captions', [
        own, ...(under ? [under] : []), make('p', 'wide', 'Para sa lahat ng captions:'),
        select('Disenyo', design, designs, (v) => style(v, palette)),
        select('Mga kulay', palette, palettes, (v) => style(design, v)),
        range('Laki', ed.value('size'), [4, 13, 0.5], String, put('size')),
        range('Taas o baba', ed.value('position'), [10, 95], percent, put('position')),
        select('Font', ed.value('font'), optionsOf(desk, 'font'), put('font')),
        color('Kulay', ed.value('color'), put('color')),
        color('Kulay ng sinasabi', ed.value('highlight'), put('highlight')),
      ]];
    },
    overlays({ ed }, id) {
      const given = ed.overlays.find((p) => p.id === id);
      const o = moved(given, Math.max(given.start, ed.player.time));
      const set = change('overlays', (p) => p.id === id);
      return ['Nasa ibabaw', [
        ...(o.tall ? [] : [
          range('Laki', o.size, [5, 150], percent, (v, last) => set({ size: v }, last)),
          range('Ikot', o.angle, [-180, 180], (v) => `${v}°`, (v, last) => set({ angle: v }, last)),
          range('Kaliwa o kanan', o.x, [0, 100], percent, (v, last) => set({ x: v }, last)),
          range('Taas o baba', o.y, [0, 100], percent, (v, last) => set({ y: v }, last)),
        ]),
        ...(o.tall ? [] : partPoints(given, set)),
        range('Linaw', o.opacity * 100, [0, 100], percent, (v, last) => set({ opacity: v / 100 }, last)),
        ...(o.kind === 'video' ? [range('Lakas ng tunog', o.volume * 100, [0, 100], percent, (v, last) => set({ volume: v / 100 }, last))] : []),
        ...(o.tall ? [] : [select('Hugis', o.shape, SHAPES, (v) => set({ shape: v }, true)), select('Paglabas', o.enter, ENTRANCES, (v) => { set({ enter: v }, true); ed.watch(o.start, Math.min(1.5, o.end - o.start)); })]),
        select('Halo sa video', o.blend || '', BLENDS, (v) => set({ blend: v }, true)),
        ...cutFields(o, set),
        check('May gilid', o.border, (v) => set({ border: v }, true)),
        color('Kulay ng gilid', o.borderColor || '#ffffff', (v, last) => set({ border: true, borderColor: v }, last)),
        ...(o.tall ? [] : [
          select('Puwesto', '', PLACES, (v) => { if (!v) return; const [x, y, size] = v.split(',').map(Number); set({ x, y, size }, true); again(); }),
          check('May anino', o.shadow, (v) => set({ shadow: v }, true)),
        ]),
        check('Baligtarin, kaliwa at kanan', o.flip, (v) => set({ flip: v }, true)),
      ], [...(o.tall ? [] : [button('Sundan ang nasa ilalim', () => track('overlays', id))]), ...(ed.overlays.at(-1) === given ? [] : [button('Ilagay sa pinakaibabaw', () => { ed.put({ overlays: [...ed.overlays.filter((p) => p !== ed.overlays.find((q) => q.id === id)), ed.overlays.find((q) => q.id === id)] }); tell('Nasa pinakaibabaw na.'); })])]];
    },
    sounds({ ed }, id) {
      const s = ed.sounds.find((p) => p.id === id);
      const set = change('sounds', (p) => p.id === id);
      return [s.name, [range('Lakas', (s.volume ?? 1) * 100, [0, 200], percent, (v, last) => set({ volume: v / 100 }, last))], [button('Pakinggan', () => ed.hear(s.key))]];
    },
    music({ ed }) {
      return [ed.music.name, [range('Lakas ng musika', ed.value('musicVolume'), [0, 100], percent, (v, last) => { ed.set({ musicVolume: v }); if (last) shown = stateOf(view()); }),
        ...(() => {
          const total = ed.player.duration;
          const long = ed.music.buffer.duration;
          const { song } = ed;
          const part = (label, key, most, step = 0.25) => range(label, song[key], [0, Math.max(step, most), step], seconds, (v, last) => { ed.tune({ song: { ...ed.rig.song, [key]: v } }, last); if (last) shown = stateOf(view()); });
          return [
            part('Simula sa loob ng kanta', 'from', Math.floor(long - 1), 0.1), part('Papasok sa video sa', 'start', Math.floor(total - 0.5), 0.1),
            part('Unti-unting lakas', 'in', Math.min(8, total / 2)), part('Unti-unting hina', 'out', Math.min(8, total / 2)),
            check('Hinaan kapag may nagsasalita', ed.value('duck'), (v) => { ed.set({ duck: v }); shown = stateOf(view()); }),
          ];
        })(), beat()], [button('Pinakamasiglang bahagi', () => {
        const from = Math.round(ed.liveliest() * 10) / 10;
        ed.tune({ song: { ...ed.rig.song, from } });
        again();
        tell(from ? `Magsisimula ang kanta sa ${from.toFixed(1)} segundo nito.` : 'Nasa simula na ang pinakamasigla.');
      }), button('Pakinggan', () => ed.watch(ed.song.start, Math.min(6, ed.player.duration - ed.song.start)))]];
    },
  };
  PANELS.camera = PANELS.clips;

  function show() {
    const now = view();
    const state = now.ed && !now.busy ? stateOf(now) : '';
    if (state === shown && !root.hidden === Boolean(state)) return;
    shown = state;
    root.hidden = !state;
    document.body.classList.toggle('chosen', Boolean(state));
    if (!state) return;
    const [title, fields, buttons = []] = PANELS[now.chosen.lane](now, now.chosen.id);
    $('inspectTitle').textContent = title;
    const { ed, chosen: { lane, id } } = now;
    const part = laneOf(lane) === 'clips' ? ed.clips.find((c) => c.id === id) : lane === 'graphics' ? ed.texts[id] : lane === 'overlays' ? ed.overlays.find((o) => o.id === id) : null;
    $('inspectFields').replaceChildren(...fields, ...dressing(lane, id, part));
    $('inspectButtons').replaceChildren(...buttons);
    $('inspectButtons').hidden = !buttons.length;
  }
  // With points of movement the values are different at every moment.
  let last = -1;
  function follow(time) {
    const { ed, chosen, busy } = view();
    if (root.hidden || busy || ed.player.playing || Math.abs(time - last) < 0.02) return;
    last = time;
    const part = chosen && (chosen.lane === 'graphics' ? ed.texts[chosen.id] : ['clips', 'camera'].includes(chosen.lane) ? ed.clips.find((c) => c.id === chosen.id) : chosen.lane === 'overlays' && ed.overlays.find((o) => o.id === chosen.id));
    if (part?.keys?.length && !root.querySelector('textarea:focus')) again();
  }
  return { show, follow };
}
