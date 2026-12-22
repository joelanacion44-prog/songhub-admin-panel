// The settings of what is chosen on the timeline of the Live editor.
import { setText, textOf } from './captions.js';
import { GRAPHICS } from './graphics.js';
import { designs, palettes } from './styles.js';
import { lengthOf, locate, poseAt, startOf, withKey } from './timeline.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const SHAPES = [['none', 'Buo'], ['rounded', 'Bilugang kanto'], ['circle', 'Bilog']];
const ENTRANCES = [['pop', 'Biglang litaw'], ['fade', 'Dahan-dahan'], ['slide', 'Dudulas'], ['none', 'Wala']];
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const percent = (v) => `${Math.round(v)}%`;
const seconds = (v) => `${Number(v.toFixed(1))}s`;

// root: the panel; view(): { ed, desk, chosen, busy }; tell(text); swap(id): asks for another file for a clip
export function createInspector({ root, view, tell, swap }) {
  const $ = (id) => root.querySelector(`#${id}`);
  let shown = ''; // what the fields were made for
  const stateOf = ({ ed, chosen }) => {
    if (!chosen) return '';
    const { lane, id } = chosen;
    const part = lane === 'clips' || lane === 'camera' ? ed.clips.find((c) => c.id === id) : lane === 'graphics' ? ed.texts[id] : lane === 'captions' ? [ed.captions[id] && textOf(ed.captions[id]), ed.styleId, ed.value('size'), ed.value('position'), ed.value('font'), ed.value('color'), ed.value('highlight')]
      : lane === 'sounds' || lane === 'overlays' ? ed[lane].find((p) => p.id === id) : lane === 'music' ? [ed.music?.name, ed.value('musicVolume')] : null;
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
    ed.sketch({ [kind]: ed[kind].map((p, i) => (same(p, i) ? { ...p, ...(typeof values === 'function' ? values(p) : values) } : p)) });
    if (last) { ed.commit(); shown = stateOf(view()); }
  };

  const PANELS = {
    clips({ ed, desk }, id) {
      const clip = ed.clips.find((c) => c.id === id);
      const index = ed.clips.indexOf(clip);
      const set = change('clips', (c) => c.id === id);
      const at = locate(ed.clips, ed.player.time);
      const source = at.index === index ? at.source : clip.in;
      const pose = poseAt(clip, source);
      const posed = (key, unit = 1) => (v, last) => set((c) => (c.keys?.length ? withKey(c, source, { ...poseAt(c, source), [key]: v / unit }) : { [key]: v / unit }), last);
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
        select('Filter', clip.look || 'none', optionsOf(desk, 'look'), (v) => set({ look: v }, true)),
        tone('Liwanag', 'light', 50, 150, 100), tone('Contrast', 'contrast', 50, 150, 100), tone('Kulay', 'color', 0, 200, 100), tone('Init', 'warm', -100, 100, 0),
        ...(index ? [select('Transition bago ito', clip.transition || '', optionsOf(desk, 'clipTransition'), (v) => { set({ transition: v }, true); ed.watch(Math.max(0, startOf(ed.clips, index) - 0.7), 1.8); })] : []),
      ], [button('Palitan ang video', () => swap(id)), button('Ibalik sa dati', () => {
        set({ zoom: 1, x: 0, y: 0, angle: 0, opacity: 1, look: 'none', light: 100, contrast: 100, color: 100, warm: 0, keys: [], ...(film && { volume: 1 }) }, true);
        shown = '';
        show();
      })]];
    },
    graphics({ ed, desk }, id) {
      const i = Number(id);
      const t = ed.texts[i];
      const set = change('texts', (_, n) => n === i);
      const words = Object.assign(make('textarea'), { value: t.text, rows: Math.min(4, t.text.split('\n').length + (t.kind ? 0 : 1)), maxLength: 400, id: 'inspectWords' });
      words.addEventListener('input', () => { if (words.value.trim()) set({ text: words.value }, false); });
      words.addEventListener('change', () => { if (words.value.trim()) set({ text: words.value }, true); else words.value = view().ed.texts[i].text; });
      return [t.kind ? GRAPHICS.find(([k]) => k === t.kind)?.[1] || 'Graphic' : 'Text', [
        wrap(t.kind ? 'Text, isang bahagi bawat linya' : 'Text', words),
        range('Laki', t.size, [3, 40, 0.5], String, (v, last) => set({ size: v }, last)),
        range('Kaliwa o kanan', t.x ?? 50, [0, 100], percent, (v, last) => set({ x: v }, last)),
        range('Taas o baba', t.y, [0, 100], percent, (v, last) => set({ y: v }, last)),
        color('Kulay', t.color, (v, last) => set({ color: v }, last)),
        select('Font', t.font || '', [['', 'Gaya ng captions'], ...optionsOf(desk, 'font')], (v) => set({ font: v }, true)),
        ...(t.kind ? [color('Pangalawang kulay', t.accent || ed.value('highlight'), (v, last) => set({ accent: v }, last))] : [
          select('Galaw', t.enter || 'fade', ed.textMoves, (v) => { set({ enter: v }, true); ed.watch(t.start, Math.min(2, t.end - t.start)); }),
          check('May kulay sa likod', t.back, (v) => set({ back: v }, true)),
          color('Kulay sa likod', t.backColor || '#140a20', (v, last) => set({ back: true, backColor: v }, last)),
        ]),
        check('Nasa likod ng tao (AI)', t.behind, (v) => set({ behind: v }, true)),
      ]];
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
      return ['Captions', [
        own, make('p', 'wide', 'Para sa lahat ng captions:'),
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
      const o = ed.overlays.find((p) => p.id === id);
      const set = change('overlays', (p) => p.id === id);
      return ['Nasa ibabaw', [
        ...(o.tall ? [] : [
          range('Laki', o.size, [5, 150], percent, (v, last) => set({ size: v }, last)),
          range('Ikot', o.angle, [-180, 180], (v) => `${v}°`, (v, last) => set({ angle: v }, last)),
          range('Kaliwa o kanan', o.x, [0, 100], percent, (v, last) => set({ x: v }, last)),
          range('Taas o baba', o.y, [0, 100], percent, (v, last) => set({ y: v }, last)),
        ]),
        range('Linaw', o.opacity * 100, [0, 100], percent, (v, last) => set({ opacity: v / 100 }, last)),
        ...(o.kind === 'video' ? [range('Lakas ng tunog', o.volume * 100, [0, 100], percent, (v, last) => set({ volume: v / 100 }, last))] : []),
        ...(o.tall ? [] : [select('Hugis', o.shape, SHAPES, (v) => set({ shape: v }, true)), select('Paglabas', o.enter, ENTRANCES, (v) => { set({ enter: v }, true); ed.watch(o.start, Math.min(1.5, o.end - o.start)); })]),
        check('May gilid', o.border, (v) => set({ border: v }, true)),
      ], ed.overlays.at(-1) === o ? [] : [button('Ilagay sa pinakaibabaw', () => { ed.put({ overlays: [...ed.overlays.filter((p) => p !== ed.overlays.find((q) => q.id === id)), ed.overlays.find((q) => q.id === id)] }); tell('Nasa pinakaibabaw na.'); })]];
    },
    sounds({ ed }, id) {
      const s = ed.sounds.find((p) => p.id === id);
      const set = change('sounds', (p) => p.id === id);
      return [s.name, [range('Lakas', (s.volume ?? 1) * 100, [0, 200], percent, (v, last) => set({ volume: v / 100 }, last))], [button('Pakinggan', () => ed.hear(s.key))]];
    },
    music({ ed }) {
      return [ed.music.name, [range('Lakas ng musika', ed.value('musicVolume'), [0, 100], percent, (v, last) => { ed.set({ musicVolume: v }); if (last) shown = stateOf(view()); })]];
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
    $('inspectFields').replaceChildren(...fields);
    $('inspectButtons').replaceChildren(...buttons);
    $('inspectButtons').hidden = !buttons.length;
  }
  return { show };
}
