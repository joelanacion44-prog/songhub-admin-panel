// The tab Template of the Editor: thirty whole edits of professionals. One press puts captions, colours, camera, music and skills on the video; one press takes it all back. Made on this device.
import { drawSkill } from './skill-draw.js';
import { asksOf, chaptersOf, GROUPS, kitFor, PRO_TEMPLATES, WORDS } from './pro-templates.js';
import { SKILLS, skillText } from './skills.js';
import { applyEdit } from './style-edit.js';
import { totalOf } from './timeline.js';
import { next as nextPicture } from './pace.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', act); return b; };
const KEPT = 'template-words'; const PARTS = [['gaps', 'Alisin ang patlang'], ['captions', 'Captions'], ['camera', 'Galaw ng kamera'], ['joins', 'Transition'], ['look', 'Kulay'], ['music', 'Musika'], ['skills', 'Mga title at skill'], ['aspect', 'Sukat ng video']];

export function createTemplates({ ed, status, busy, home }) {
  let group = 'youtube'; let open = ''; let before = null; let control = null; let live = null; let drawn = false; const given = (() => { try { return JSON.parse(localStorage.getItem(KEPT)) || {}; } catch { return {}; } })(); const parts = new Set(PARTS.map(([id]) => id)); const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const still = Object.assign(document.createElement('canvas'), { width: 480, height: 480 });
  // The picture under the samples: the video as it stands, without the skills, or a quiet ground.
  function snap() { const x = still.getContext('2d'); const v = ed.canvas; const g = x.createLinearGradient(0, 0, 480, 480); g.addColorStop(0, '#50677f'); g.addColorStop(1, '#1b2633'); if (!still.ready) { x.fillStyle = g; x.fillRect(0, 0, 480, 480); } if (!ed.clips.length || !v.width || ed.texts.some((t) => ed.player.time >= t.start && ed.player.time < t.end)) return; const k = Math.max(480 / v.width, 480 / v.height); x.drawImage(v, (480 - v.width * k) / 2, (480 - v.height * k) / 2, v.width * k, v.height * k); still.ready = true; }
  const shapeOf = (t) => ({ '16:9': [320, 180], '9:16': [180, 320], '4:5': [224, 280] }[t.aspect] || (ed.canvas.width > ed.canvas.height ? [320, 180] : [180, 320]));
  const sampleOf = (t, words) => { const [id, , say] = t.kit[0]; const usual = SKILLS.find(([s]) => s === id)[3].split('\n'); const lines = say ? say.split('\n').map((l, i) => l.replace(/\{(\w+)\}/g, (_, w) => words[w]?.trim() || WORDS[w][1]) || usual[i] || '') : usual; return skillText(id, 0, 99, { words: lines.join('\n'), tint: t.tone === '#f2b84b' ? '' : t.tone }); };
  const paint = (canvas, t, words, part = 0.6) => { const x = canvas.getContext('2d'); const { width: w, height: h } = canvas; const k = Math.max(w, h) / 480; x.drawImage(still, (w - 480 * k) / 2, (h - 480 * k) / 2, 480 * k, 480 * k); const { light = 0, color = 0, warm = 0 } = t.style.grade; x.save(); if (color < -5) { x.globalCompositeOperation = 'saturation'; x.globalAlpha = Math.min(1, -color / 60); x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); } if (warm) { x.globalCompositeOperation = 'soft-light'; x.globalAlpha = Math.min(0.5, Math.abs(warm) / 30); x.fillStyle = warm > 0 ? '#ffb46a' : '#6aa9ff'; x.fillRect(0, 0, w, h); } if (light < 0) { x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.4; x.fillStyle = '#556'; x.fillRect(0, 0, w, h); } x.restore(); const s = sampleOf(t, words); drawSkill(x, s, s.end * part); };
  const may = () => { if (control || busy()) { status('Tapusin muna ang ginagawa.'); return false; } if (!ed.clips.length) { status('Magdagdag muna ng video.', true); return false; } return true; };

  // A video that stands is not cut to one that lies, and the other way round, unless the owner wants it.
  const fits = (t) => t.aspect !== 'original' && (!ed.clips.length || (t.aspect === '16:9') === (ed.canvas.width > ed.canvas.height));

  async function put(t, button) {
    if (control) { control.abort(); return; } if (!may()) return; control = new AbortController(); const { signal } = control; button.textContent = 'Itigil'; ed.player.pause(); const step = ed.step; let did = []; let wrong = '';
    try {
      await ed.together(async () => {
        if (parts.has('aspect') && t.aspect !== 'original') ed.set({ aspect: t.aspect });
        if (parts.has('captions') && !ed.captions.length) { status('Isinusulat ng AI ang sinasabi…'); try { await ed.makeCaptions(); } catch (error) { console.warn(error); wrong = ` Walang captions: ${error.message}`; } } signal.throwIfAborted();
        const own = new Set([...parts].filter((p) => !['skills', 'aspect'].includes(p))); did = await applyEdit(ed, { name: t.name, about: '', ...t.style }, { parts: own, strength: 60, tell: (say) => status(`${say}…`), signal });
        if (parts.has('skills')) { const list = kitFor(t, { given, captions: ed.captions, total: totalOf(ed.clips) }); ed.put({ texts: [...ed.texts.filter((x) => x.from !== 'template'), ...list.map(({ by, ...x }) => ({ ...x, from: 'template' }))] }); did.push(`${list.length} title at skill`); }
      });
      before = step; status(`${t.name}: ${did.join(', ') || 'walang nabago'}.${wrong} I-play para makita.`); ed.player.seek(Math.min(1.4, totalOf(ed.clips) / 3));
    } catch (error) { if (signal.aborted) status('Itinigil. Pindutin ang Undo para ibalik ang dati.'); else { console.warn(error); status(error.message, true); } }
    control = null; if (!home.hidden) draw();
  }

  function card(t) {
    const on = open === t.id; const li = make('li', on ? 'on' : ''); li.style.setProperty('--tone', t.tone); const face = key('', () => { if (control) return; open = on ? '' : t.id; if (fits(t)) parts.add('aspect'); else parts.delete('aspect'); draw(); home.querySelector('li.on')?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }, 'tpl-open'); face.setAttribute('aria-expanded', String(on)); const [w, h] = shapeOf(t); const c = Object.assign(make('canvas'), { width: w, height: h }); paint(c, t, given); const words = make('span'); words.append(make('strong', '', t.name), make('small', '', t.about), make('em', '', { original: 'Kahit anong sukat', '16:9': '16:9 pahiga', '9:16': '9:16 patayo', '4:5': '4:5 feed' }[t.aspect])); face.append(c, words); li.append(face); if (!on) return li;
    live = { canvas: c, t }; const box = make('div', 'tpl-box'); for (const id of asksOf(t)) { const [name, usual] = WORDS[id]; const l = make('label', '', `${name} `); const f = Object.assign(make('input'), { type: 'text', maxLength: 70, value: given[id] || '', placeholder: `Hal. ${usual}`, autocomplete: 'off' }); f.addEventListener('input', () => { given[id] = f.value; try { localStorage.setItem(KEPT, JSON.stringify(given)); } catch { /* until the page is closed */ } }); l.append(f); box.append(l); }
    const more = make('details'); more.append(make('summary', '', 'Ano ang isasama')); const checks = make('div', 'tpl-parts'); for (const [id, name] of PARTS) { if (id === 'aspect' && t.aspect === 'original') continue; const l = make('label', 'check'); const b = Object.assign(make('input'), { type: 'checkbox', checked: parts.has(id) }); b.addEventListener('change', () => { if (b.checked) parts.add(id); else parts.delete(id); }); l.append(b, ` ${name}`); checks.append(l); } more.append(checks); box.append(more); if (!fits(t) && t.aspect !== 'original' && ed.clips.length) box.append(make('p', 'hint', `Pang-${t.aspect} ang template na ito. Hindi babaguhin ang sukat ng video mo; i-on ang "Sukat ng video" kung gusto mo.`));
    const go = key('Ilagay ang template', () => put(t, go), 'primary'); const acts = make('div', 'actions'); acts.append(go); if (t.recipe) { const a = Object.assign(make('a', 'button', 'Gawing automatic sa Nodes'), { href: `nodes.html#ayos=${t.recipe}` }); acts.append(a); } box.append(acts); if (t.recipe) box.append(make('p', 'hint', 'Sa Nodes, AI ang gagawa ng script, boses, video at post. Dito, ang video mo ang ie-edit.')); li.append(box); return li;
  }
  function draw() {
    live = null; snap(); const top = make('section', 'tpl-top'); top.append(make('h2', '', `${PRO_TEMPLATES.length} template`), make('p', 'hint', 'Isang pindot: captions, kulay, kamera, musika, title at skill na bagay sa sinasabi.')); const tabs = make('div', 'tpl-groups'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Uri ng template');
    for (const [id, name] of GROUPS) { const b = key(name, () => { if (control) return; group = id; open = ''; draw(); }); b.setAttribute('aria-pressed', String(group === id)); tabs.append(b); } top.append(tabs, make('p', 'hint', GROUPS.find(([id]) => id === group)[2])); if (before !== null && ed.canUndo) top.append(key('Ibalik ang dati', () => { if (control) return; ed.undo(); before = null; draw(); status('Naibalik ang dati.'); }));
    const list = make('ul', 'tpl-list'); list.append(...PRO_TEMPLATES.filter((t) => t.group === group).map(card));
    const end = make('section', 'tpl-more'); end.append(make('h2', '', 'Chapters para sa YouTube'), make('p', 'hint', 'Kukunin sa captions ang mga oras at pamagat. I-paste sa description ng video.')); const out = Object.assign(make('textarea'), { rows: 5, readOnly: true, hidden: true }); out.setAttribute('aria-label', 'Chapters'); const say = make('p', 'hint'); say.setAttribute('role', 'status'); end.append(key('Gumawa ng chapters', async () => { const text = chaptersOf(ed.captions, totalOf(ed.clips)); if (!text) { say.textContent = ed.captions.length ? 'Kailangan ng video na 40 segundo pataas at may sinasabi.' : 'Gumawa muna ng captions.'; out.hidden = true; return; } out.value = text; out.hidden = false; try { await navigator.clipboard.writeText(text); say.textContent = 'Nakopya na. Baguhin ang pamagat kung gusto mo.'; out.readOnly = false; } catch { out.readOnly = false; out.select(); say.textContent = 'Kopyahin ang nasa kahon.'; } }), out, say);
    home.replaceChildren(top, list, ...(group === 'youtube' ? [end] : []));
  }
  let last = 0; function loop(stamp) { nextPicture(loop, 50, home); if (!live || home.hidden || control || ed.player.playing || busy() || calm.matches || stamp - last < 45) return; last = stamp; const s = sampleOf(live.t, given); paint(live.canvas, live.t, given, Math.min(0.98, ((stamp / 1000) % (s.end + 0.6)) / s.end)); }
  return { open() { if (!drawn) { drawn = true; requestAnimationFrame(loop); } if (!control) draw(); }, busy: () => Boolean(control), wish(id) { const t = PRO_TEMPLATES.find((x) => x.id === id); if (!t) return; group = t.group; open = t.id; if (fits(t)) parts.add('aspect'); else parts.delete('aspect'); if (!drawn) { drawn = true; requestAnimationFrame(loop); } draw(); home.querySelector('li.on')?.scrollIntoView({ block: 'start' }); } };
}
