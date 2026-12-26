// The panel with the 806 tools: groups, search, favourites, the choices of a tool, and what a tool needs before it starts. The Live editor and the Editor both use it.
import { PLAIN as NO_DETAIL } from './detail.js';
import { drawFrame } from './draw.js';
import { clearFaces, face, groupIcon } from './kit-face.js';
import { KIT } from './kit.js';
import { locate } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const ANY = 'video/*,image/*';

// The picture of the video alone at a time, small, as pixels. clip: other settings for the clip.
export const BARE = { captions: [], texts: [], overlays: [], introText: '', outroText: '', handle: '', logo: null, effect: 'none', bar: 'none', filter: 'none', brightness: 100, contrast: 100, saturate: 100, transition: 'none' };
const sheet = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
export function bareOf(ed, media, time, clip, short) {
  const { width, height } = ed.canvas;
  const times = short / Math.min(width, height);
  Object.assign(sheet.canvas, { width: Math.round(width * times), height: Math.round(height * times) });
  drawFrame(sheet, { ...media, clip: { ...clip, multi: '', edging: '' } }, { ...ed.sceneAt(time), ...BARE });
  return sheet.getImageData(0, 0, sheet.canvas.width, sheet.canvas.height);
}

// editor(): the project, or null. shown(): the canvas with the picture that is seen; view: the element around it. busy(). say(text).
// run(job): does the work of a tool; job: { tool, home, option, given, at, all, tell }. It returns false when it went wrong.
export function createKitPanel({ editor, shown: picture, view, busy, say, run }) {

  let group = KIT[0];
  let opened = null; // the tool whose choices are shown
  const underLine = () => { const ed = editor(); const at = locate(ed.clips, ed.player.time); return { ...at, clip: ed.clips[at.index] }; };
  function showKit() { // which tools are on for the clip under the line
    if (!editor() || !$('kit').offsetParent) return;
    $('kit').setAttribute('aria-busy', Boolean(busy()));
    const { clip } = underLine();
    for (const [button, tool] of shown) if (tool.on) button.setAttribute('aria-pressed', tool.on(clip));
  }
  const shown = new Map(); // button -> its tool
  // The tools with a star and the last ones that were used, kept on this device. The same id can be in two groups.
  const MINE = { name: '★ Sa akin', tools: [] };
  const TABS = [MINE, ...KIT];
  const keyOf = (tool, home) => `${home.name}/${tool.id}`;
  const kept = (name) => { try { const list = JSON.parse(localStorage.getItem(name)); return Array.isArray(list) ? list : []; } catch { return []; } };
  const keepList = (name, list) => { try { localStorage.setItem(name, JSON.stringify(list)); } catch { /* it works until the page is closed */ } };
  const stars = new Set(kept('kit-stars'));
  let recent = kept('kit-recent');
  const toolsOf = (keys) => [...keys].map((key) => { const g = KIT.find((k) => key.startsWith(`${k.name}/`)); return [g?.tools.find((t) => keyOf(t, g) === key), g]; }).filter(([t]) => t);
  let starring = false;
  function star(tool, home, button) {
    const key = keyOf(tool, home);
    if (!stars.delete(key)) stars.add(key);
    keepList('kit-stars', [...stars]);
    button.toggleAttribute('data-star', stars.has(key));
    $('kitSay').textContent = stars.has(key) ? `${tool.name}: nasa Sa akin na.` : `${tool.name}: inalis sa Sa akin.`;
    $('kitSay').classList.remove('bad');
  }
  $('kitStar').addEventListener('click', () => {
    starring = !starring;
    $('kitStar').setAttribute('aria-pressed', starring);
    $('kitStar').textContent = starring ? 'Tapos na' : '★ Pumili ng paborito';
    $('kitTools').classList.toggle('starring', starring);
    $('kitOptions').hidden = true;
    $('kitSay').textContent = starring ? 'Pindutin ang mga gamit na gusto mong lagyan ng bituin.' : `${stars.size} ang paborito mo. Nasa Sa akin ang mga ito.`;
    if (!starring && !$('kitFind').value) openKit(stars.size ? MINE : group);
  });
  function mineButtons() {
    const [own, last] = [toolsOf(stars), toolsOf(recent)];
    const buttons = (list) => list.map(([t, g]) => toolButton(t, g, true));
    return [
      ...(own.length ? buttons(own) : [make('p', 'none', 'Wala ka pang paborito. Pindutin ang Pumili ng paborito, tapos ang mga gamit na lagi mong ginagamit.')]),
      ...(last.length ? [make('p', 'none', 'Huling ginamit'), ...buttons(last)] : []),
    ];
  }
  // Before other tools are shown: the picture of this moment is on the samples of the camera moves.
  function freshFaces() {
    shown.clear();
    clearFaces();
    const { width, height } = picture();
    if (!width || !editor()) return;
    const small = Object.assign(make('canvas'), { width: 150, height: Math.round((150 * height) / width) });
    small.getContext('2d').drawImage(picture(), 0, 0, small.width, small.height);
    $('kitTools').style.setProperty('--still', `url("${small.toDataURL('image/jpeg', 0.8)}")`);
  }
  // where: the group is named under the tool, for what the search finds in all groups
  function toolButton(tool, home, where = false) {
    const button = Object.assign(make('button'), { type: 'button' });
    button.dataset.tool = tool.id;
    if (stars.has(keyOf(tool, home))) button.dataset.star = '';
    if (home.picture && picture().width) { // what the tool does to the picture that is shown now
      const { width, height } = picture();
      const small = Math.min(180, Math.round((180 * width) / height));
      const ctx = Object.assign(make('canvas'), { width: small, height: Math.round((small * height) / width) }).getContext('2d');
      ctx.drawImage(picture(), 0, 0, ctx.canvas.width, ctx.canvas.height);
      home.picture(ctx, tool.id, picture());
      ctx.canvas.setAttribute('aria-hidden', 'true');
      button.append(ctx.canvas);
    }
    if (!home.picture) button.append(face(tool.id, home.name));
    button.append(tool.name);
    if (where) button.append(make('small', '', home.name));
    if (tool.options) button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => (starring ? star(tool, home, button) : tool.options ? showOptions(tool, button, home) : useTool(tool, undefined, home)));
    shown.set(button, tool);
    return button;
  }
  const plainText = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function findTools() {
    const wanted = plainText($('kitFind').value).split(/\s+/).filter(Boolean);
    if (!wanted.length) return openKit(group);
    opened = null;
    $('kitOptions').hidden = true;
    for (const tab of $('kitTabs').children) tab.setAttribute('aria-selected', false);
    freshFaces();
    const found = KIT.flatMap((g) => g.tools.filter((t) => wanted.every((w) => plainText(`${t.name} ${g.name}`).includes(w))).map((t) => [t, g])).slice(0, 48);
    $('kitTools').replaceChildren(...(found.length ? found.map(([t, g]) => toolButton(t, g, true)) : [make('p', 'none', 'Walang ganyang gamit. Subukan ang ibang salita.')]));
    $('kitTools').scrollTop = 0;
    showKit();
  }
  $('kitFind').addEventListener('input', findTools);
  function openKit(next) {
    group = next;
    opened = null;
    $('kitFind').value = '';
    $('kitOptions').hidden = true;
    for (const tab of $('kitTabs').children) { const on = (window.asWritten?.(tab) ?? tab.textContent) === group.name; tab.setAttribute('aria-selected', on); tab.tabIndex = on ? 0 : -1; if (on && $('kit').offsetParent) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    freshFaces();
    $('kitTools').replaceChildren(...(group === MINE ? mineButtons() : group.tools.map((tool) => toolButton(tool, group))));
    $('kitTools').scrollTop = 0;
    showKit();
  }
  function showOptions(tool, button, home) {
    const same = opened === tool;
    opened = same ? null : tool;
    for (const b of $('kitTools').querySelectorAll('[aria-expanded]')) b.setAttribute('aria-expanded', !same && b === button);
    $('kitOptions').hidden = same;
    $('kitOptions').className = tool.id;
    $('kitOptions').replaceChildren(...tool.options.map(([value, name]) => {
      const choice = Object.assign(make('button', '', name), { type: 'button' });
      choice.addEventListener('click', () => useTool(tool, value, home));
      return choice;
    }));
  }
  // What a tool needs before it starts. Nothing is locked while it waits, so closing the list of files is fine.
  let waiting = null;
  function askFiles(tool) {
    const input = $('toolFile');
    input.accept = tool.only || ANY;
    input.multiple = tool.files > 1;
    input.click();
    return new Promise((done) => { waiting = done; });
  }
  $('toolFile').addEventListener('change', () => { const files = [...$('toolFile').files]; $('toolFile').value = ''; waiting?.(files); waiting = null; });
  // The colour under the next tap on the picture, or null. It is read from the footage itself, without filters.
  const RAW = { cut: 'none', mask: 'none', fx: '', grade: '', look: 'none', light: 100, contrast: 100, color: 100, warm: 0, tone: 'none', edge: 0, ...NO_DETAIL, transition: 'none' };
  let stopPointing = null;
  function askColour() {
    stopPointing?.();
    const canvas = picture();
    canvas.classList.add('pointing');
    view.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    return new Promise((done) => {
      const end = (colour) => {
        canvas.classList.remove('pointing');
        removeEventListener('pointerdown', tap, true);
        removeEventListener('keydown', leave, true);
        stopPointing = null;
        done(colour);
      };
      const leave = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(null); } };
      const tap = (e) => {
        if (e.target !== canvas) { if (e.target.closest('button')) end(null); return; }
        e.preventDefault();
        e.stopPropagation();
        const ed = editor();
        const media = ed.player.frame();
        const box = canvas.getBoundingClientRect();
        const fit = Math.min(box.width / canvas.width, box.height / canvas.height);
        const [x, y] = [(e.clientX - box.left - (box.width - canvas.width * fit) / 2) / (canvas.width * fit), (e.clientY - box.top - (box.height - canvas.height * fit) / 2) / (canvas.height * fit)];
        if (!media || x < 0 || y < 0 || x >= 1 || y >= 1) return void end(null);
        const { data, width, height } = bareOf(ed, media, ed.player.time, { ...media.clip, ...RAW }, 240);
        const sum = [0, 0, 0];
        let n = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const [px, py] = [Math.floor(x * width) + dx, Math.floor(y * height) + dy];
          if (px < 0 || py < 0 || px >= width || py >= height) continue;
          for (const i of [0, 1, 2]) sum[i] += data[(py * width + px) * 4 + i];
          n++;
        }
        end(`#${sum.map((c) => Math.round(c / n).toString(16).padStart(2, '0')).join('')}`);
      };
      stopPointing = () => end(null);
      addEventListener('pointerdown', tap, true);
      addEventListener('keydown', leave, true);
    });
  }
  async function useTool(tool, option, home = KIT.find((g) => g.tools.includes(tool))) {
    const ed = editor();
    if (busy() || !ed) return;
    const given = {};
    const ask = (text) => { $('kitSay').textContent = text; $('kitSay').classList.remove('bad'); say(text); };
    if (tool.files) {
      ed.player.pause();
      ask(tool.files > 1 ? `Pumili ng ${tool.files} video o larawan nang sabay. Kung kulang, uulitin ang mga ito.` : tool.only ? (tool.only.startsWith('video') ? 'Pumili ng video na gagayahin.' : 'Pumili ng larawan.') : 'Pumili ng video o larawan.');
      given.files = await askFiles(tool);
      if (!given.files.length || busy()) return;
    }
    if (tool.point) {
      ed.player.pause();
      ask('Pindutin sa video ang kulay na aalisin.');
      given.colour = await askColour();
      if (busy()) return;
      if (!given.colour) { ask('Hindi itinuloy ang pagturo ng kulay.'); return; }
    }
    const tell = (text, bad = false) => { $('kitSay').textContent = text; $('kitSay').classList.toggle('bad', bad); say(text); };
    $('kit').setAttribute('aria-busy', 'true');
    const well = await run({ tool, home, option, given, at: underLine(), all: $('kitAll').checked, tell });
    $('kit').setAttribute('aria-busy', 'false');
    if (well) { recent = [keyOf(tool, home), ...recent.filter((k) => k !== keyOf(tool, home))].slice(0, 12); keepList('kit-recent', recent); }
    showKit();
  }
  for (const g of TABS) {
    const tab = Object.assign(make('button', '', g.name), { type: 'button' });
    if (g !== MINE) tab.prepend(groupIcon(g.name)); // that one has a star in its name
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => openKit(g));
    $('kitTabs').append(tab);
  }
  $('kitTabs').addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    openKit(TABS[(TABS.indexOf(group) + step + TABS.length) % TABS.length]);
    $('kitTabs').querySelector('[aria-selected=true]').focus();
  });
  openKit(group);
  return {
    show: showKit, use: useTool, under: underLine,
    // The small pictures follow the line: they are drawn again when the line has moved.
    refresh() {
      if (busy() || !$('kit').offsetParent || !(group.picture || group.name === 'Galaw' || $('kitFind').value) || !$('kitOptions').hidden) return;
      const at = $('kitTools').scrollTop;
      findTools();
      $('kitTools').scrollTop = at;
    },
  };
}
