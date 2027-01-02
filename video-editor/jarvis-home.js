// Jarvis on the home page: the same assistant as in the Nodes, and round it the pages of the site as the points of its net. It opens the page that is asked for, in writing or by voice,
// and carries the idea for a video to the Nodes. It is fetched when the page is at rest, and stops drawing when it is not seen.
import { taughtAct } from './teach.js';
import { canThink, readingTime, think } from './jarvis-brain.js';
import { createEar, wordsOf } from './jarvis-ear.js';
import { ACCENT } from './live-hud.js';
import { answerTo, meanOf, PLACES, placeOf } from './jarvis-mind.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const NET = [['chat', -0.98, -0.78], ['editor', -0.72, -0.3], ['live', -1, 0.12], ['photo', -0.74, 0.56], ['projects', -1, 0.95], ['nodes', 0.98, -0.78], ['office', 0.72, -0.3], ['box', 1, 0.12], ['calendar', 0.74, 0.56], ['youtube', 1, 0.95]];
const OPEN = [['chat', -0.98, -0.7], ['editor', -0.76, 0.05], ['projects', -1, 0.8], ['live', 0.98, -0.7], ['photo', 0.76, 0.05], ['record', 1, 0.8]]; // for who is not the owner
const PASSWORD = 'editor-password'; const TRY = ['Gawa ka ng video tungkol sa batang nawala sa palengke', 'Buksan ang Nodes', 'Ano ang kaya mo?'];

export function startHome(role) {
  const box = document.getElementById('jh'); if (!box) return; let scene = null; let owner = false; let seen = false; let until = 0;
  const canvas = make('canvas'); canvas.setAttribute('aria-hidden', 'true'); const links = make('nav', 'jh-net'); links.setAttribute('aria-label', 'Mga page sa paligid ni Jarvis'); const bar = make('div', 'jh-bar'); const says = make('p'); says.setAttribute('role', 'status');
  const form = make('form'); const field = Object.assign(make('input'), { type: 'text', maxLength: 300, autocomplete: 'off', enterKeyHint: 'go', placeholder: 'Ano ang gagawin natin?' }); field.setAttribute('aria-label', 'Utos kay Jarvis'); const go = Object.assign(make('button', 'primary', 'Gawin'), { type: 'submit' }); const mic = Object.assign(make('button', 'jv-mic', 'Magsalita'), { type: 'button' }); mic.setAttribute('aria-pressed', 'false'); const wave = Object.assign(make('canvas', 'jv-wave'), { width: 440, height: 44 }); wave.setAttribute('aria-hidden', 'true'); wave.hidden = true; form.append(field, wave, mic, go); bar.append(says, form); box.append(canvas, links, bar);
  const hour = new Date().getHours(); const greeting = hour < 11 ? 'Magandang umaga. Ano ang gagawin natin?' : hour < 13 ? 'Magandang tanghali. Ano ang gagawin natin?' : hour < 18 ? 'Magandang hapon. Ano ang gagawin natin?' : 'Magandang gabi. Ano ang gagawin natin?'; says.textContent = greeting;
  const note = (text, seconds = 9) => { says.textContent = text; until = Date.now() + seconds * 1000; }; setInterval(() => { if (until && Date.now() > until && !ear.on()) { until = 0; says.textContent = greeting; } }, 1000);
  const leave = (href) => { scene?.act('nod'); setTimeout(() => { location.href = href; }, 650); };

  function order(text) {
    text = text.trim(); if (!text) return field.focus(); const own = taughtAct(text); if (own) { if (/^(sabihin|say)[: ]+/i.test(own.does)) { const say = own.does.replace(/^(sabihin|say)[: ]+/i, ''); scene?.act('nod'); return note(say, readingTime(say)); } text = own.does; } const { ask } = meanOf(text, () => false); const { place, idea } = placeOf(text, canThink());
    if (asking) return note('Sandali, sinasagot ko pa ang nauna.');
    if (idea) { if (!owner) { note('Bubuksan ko ang AI chat. Doon isulat ang ideya mo.'); return leave(PLACES.chat[0]); } try { sessionStorage.setItem('jarvis-wish', idea.replace(/^(?:(?:hey|hi|ok|okay|hoy)[ ,]+)?jarvis[ ,.!]*/i, '')); } catch { /* it is asked again there */ } note('Dadalhin ko sa Nodes ang ideya mo.'); return leave('nodes.html#utos'); }
    if (['hello', 'who', 'thanks', 'clock'].includes(ask)) { scene?.act('wave'); return note(answerTo(ask, { clock: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) })); }
    if (ask === 'can') { scene?.act('nod'); return note('Sabihin ang page na bubuksan, gaya ng Photo o Kalendaryo, o ang video na gusto mong gawin.', 14); }
    if (place) { const [href, name, mine] = PLACES[place]; if (mine && !owner) { scene?.act('no'); return note('Para sa may-ari ng site ang page na iyan. Mag-sign in muna.'); } note(`Bubuksan ko ang ${name}.`); return leave(href); }
    if (canThink() && !ask) return wonder(text);
    if (ask && owner) { note('Nasa Nodes ang sagot diyan. Bubuksan ko.'); return leave('nodes.html'); }
    scene?.act('no'); return note('Hindi ko naintindihan. Itanong: ano ang kaya mo?');
  }
  let asking = false;
  function wonder(text) { // what the rules do not know is asked of the AI
    asking = true; scene?.mood('think'); note('Sandali, iniisip ko.', 32);
    return think(text, `Page: Home. ${new Date().toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' })}. The user is ${owner ? 'the owner of the site and may open every page' : 'a guest who may open only live, editor, chat, photo, record, projects, settings and profile'}. Videos are made in the Nodes; what goes on there is not seen from here.`).then((got) => { note(got.reply, readingTime(got.reply)); scene?.act('nod');
      if (got.act === 'make') setTimeout(() => order(`gawa ka ng video: ${got.what}`), 1200); else if (Object.hasOwn(PLACES, got.act) && (owner || !PLACES[got.act][2])) setTimeout(() => leave(PLACES[got.act][0]), 1300); else if (owner && ['start', 'stop', 'fix', 'result', 'node'].includes(got.act)) setTimeout(() => leave('nodes.html'), 1300); }).catch((error) => { console.warn(error); scene?.act('no'); note(error.message); }).finally(() => { asking = false; scene?.mood('idle'); });
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); const text = field.value; field.value = ''; order(text); });
  const ear = createEar({ mic, wave, note, voice: (v) => scene?.voice(v), async hear(wav) { const word = sessionStorage.getItem(PASSWORD); if (!word) throw new Error('Mag-sign in muna para marinig kita. Puwede ring i-type ang utos.'); return wordsOf(wav, word); }, heard: (text) => { field.value = ''; order(text); }, changed: () => { const on = ear.on(); wave.hidden = !on; field.hidden = on; go.hidden = on; scene?.mood(on ? 'hear' : asking ? 'think' : 'idle'); } });
  mic.addEventListener('click', () => { if (!ear.on() && !sessionStorage.getItem(PASSWORD)) return note('Mag-sign in muna para marinig kita. Puwede ring i-type ang utos.'); return ear.listen(); });

  function pages() { // the net: each point is a link that can be reached with the keyboard too
    const net = owner ? NET : OPEN; links.replaceChildren(...net.map(([id, x]) => { const a = Object.assign(make('a', x < 0 ? 'to-left' : '', PLACES[id][1]), { href: PLACES[id][0] }); a.dataset.id = id; for (const [e, kind] of [['pointerenter', 'now'], ['focus', 'now'], ['pointerleave', 'wait'], ['blur', 'wait']]) a.addEventListener(e, () => scene?.setKinds(new Map([[id, kind]]))); return a; }));
    scene?.setNet(net.map(([id, x, y]) => ({ id, x, y, kind: 'wait' })), net.slice(1).flatMap(([id], i) => (net[i][1] < 0 === net[i + 1][1] < 0 ? [[net[i][0], id]] : [])).concat([[net[0][0], net[net.length / 2][0]], [net[net.length / 2 - 1][0], net[net.length - 1][0]], [net[2][0], net[net.length / 2 + 1][0]]]));
  }
  async function build() {
    if (scene || navigator.connection?.saveData) return; try { const { createStage } = await import('./jarvis-stage.js'); scene = createStage(canvas, { crew: Object.values(ACCENT), pick: (id) => leave(PLACES[id][0]), rests: true }); } catch (error) { console.warn(error); return; } // the rings stay in its place
    scene.each((spots, screen) => { for (const a of links.children) { const s = spots.find((p) => p.id === a.dataset.id); if (!s) continue; const [x, y] = screen(s); a.style.setProperty('transform', `translate(${Math.round(x)}px,${Math.round(y)}px) translate(${a.classList.contains('to-left') ? '-100%' : '0'},-50%)`); } }); new ResizeObserver(() => { if (canvas.clientWidth) scene.fit(0); }).observe(canvas); scene.fit(0); pages(); scene.show(seen); box.classList.add('ready'); setTimeout(() => scene.act('wave'), 1500);
  }
  pages(); role().then((state) => { if (Boolean(state.inside) !== owner) { owner = Boolean(state.inside); pages(); } }).catch(() => {});
  const rest = globalThis.requestIdleCallback || ((f) => setTimeout(f, 400)); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !scene) rest(build, { timeout: 2500 }); scene?.show(seen); if (!seen) ear.stop(); }, { threshold: 0.05 }).observe(box);
  let n = 0; setInterval(() => { if (!field.value && document.activeElement !== field) field.placeholder = TRY[n++ % TRY.length]; }, 5000);
}
