// The page "Mga tauhan": make a stick figure or a 3D person, see him walk, run and talk, and keep him for the stories.
import { TTS_CHOICES, TTS_VOICES } from './tts-voices.js';
import { asText, characters, cleanCharacter, fromText, dropCharacter, keepCharacter, newId, pack, PANTS, PERSONS, surprise } from './characters.js';
import { CLOTH, HAIRS, SKINS } from './komiks-cast.js';
import { cleanLook } from './scene-words.js';
import { loadArt } from './art.js';
import { aheadToon, drawToon, planScene, readyScene, setLive } from './toon.js';

const $ = (id) => document.getElementById(id); const make = (tag, text = '', kind = '') => Object.assign(document.createElement(tag), { textContent: text, className: kind });
const STYLES = [['stick', 'Stickman'], ['piksel', '3D pixel'], ['block', 'Cinematic block'], ['roblox', 'Roblox'], ['craft', 'Cinematic craft'], ['komiks', 'Komiks']];
const ACTS = [['talk', 'Magsalita'], ['walk', 'Lakad'], ['run', 'Takbo'], ['punch', 'Suntok'], ['dance', 'Sayaw'], ['laugh', 'Tawa'], ['cry', 'Iyak'], ['sit', 'Upo'], ['carry', 'Buhat'], ['phone', 'Cellphone']];
const first = (pair) => Object.fromEntries(Object.entries(pair).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
const COLOURS = { red: 'Pula', orange: 'Orange', yellow: 'Dilaw', green: 'Berde', teal: 'Teal', blue: 'Asul', navy: 'Navy', purple: 'Lila', pink: 'Pink', brown: 'Kayumanggi', white: 'Puti', grey: 'Abo', black: 'Itim' };
const PARTS = [
  ['who', 'Sino siya', PERSONS],
  ['skin', 'Balat', { fair: 'Maputi', tan: 'Morena', brown: 'Kayumanggi', dark: 'Maitim' }, first(SKINS)],
  ['hair', 'Buhok', { short: 'Maikli', side: 'Hati sa gilid', spiky: 'Tusok-tusok', curly: 'Kulot', long: 'Mahaba', wavy: 'Maalon', bob: 'Bob', ponytail: 'Ponytail', pigtails: 'Dalawang tali', bun: 'Pusod', bald: 'Kalbo' }],
  ['hair_colour', 'Kulay ng buhok', { black: 'Itim', brown: 'Kayumanggi', red: 'Pula', blond: 'Blonde', grey: 'Abo', white: 'Puti', blue: 'Asul', pink: 'Pink' }, first(HAIRS)],
  ['clothes', 'Suot na damit', { shirt: 'T-shirt', striped: 'May guhit', checkered: 'Checkered', polo: 'Polo', uniform: 'Uniporme', hoodie: 'Hoodie', jacket: 'Jacket', coat: 'Coat', barong: 'Barong', dress: 'Bestida', duster: 'Duster' }],
  ['colour', 'Kulay ng damit', COLOURS, CLOTH],
  ['pants', 'Kulay ng pantalon', { navy: 'Navy', brown: 'Kayumanggi', grey: 'Abo', black: 'Itim', green: 'Berde', red: 'Pula' }, PANTS],
  ['wear', 'Mga suot', { glasses: 'Salamin sa mata', cap: 'Sumbrero', straw_hat: 'Salakot', headscarf: 'Bandana', hood: 'Talukbong', crown: 'Korona', headphones: 'Headphones', earrings: 'Hikaw', bow: 'Ribbon', beard: 'Balbas', moustache: 'Bigote', eyepatch: 'Takip sa mata' }],
];
const HATS = ['cap', 'straw_hat', 'headscarf', 'hood', 'crown'];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let now = { id: newId(), name: '', ...surprise('man'), look: cleanLook({ wear: [] }, 'man'), pants: 'navy' }; let kept = false; let act = 'talk'; let dirty = false;
let style = 'stick'; try { const was = localStorage.getItem('character-style'); if (STYLES.some(([id]) => id === was)) style = was; } catch { /* the usual one */ }
const tell = (say, bad = false) => { $('note').textContent = say; $('note').classList.toggle('bad', bad); };

/* ---------- the picture that moves ---------- */
const planOf = (c, doing) => { const plan = planScene({ say: '', picture: '', draw: { show: doing === 'carry' ? ['📦'] : [], place: 'village', time: 'day', weather: 'clear', who: c.who, act: doing, own: true, look: c.look } }, 0, 2, '', pack(c), style); plan.person = { ...plan.person, legs: PANTS[c.pants] }; plan.engine = null; if (!['punch'].includes(doing)) plan.pair = false; plan.shots = new Proxy({}, { get: () => [{ view: 'full', kind: 'wide', n: 0, from: 0, to: 6 }], set: () => true }); return plan; };
let plan = null; let turn = 0; let began = 0; let last = 0; let gap = 40; let wait = 0;
async function redraw() {
  const mine = ++turn; $('wait').hidden = false; $('wait').textContent = 'Iginuguhit…';
  try { await loadArt(); const next = planOf(now, act); await readyScene(next); if (mine !== turn) return; await aheadToon(640, 500, 0.4, 6, next); if (mine !== turn) return; plan = next; began = performance.now(); last = 0; $('wait').hidden = true; } catch (error) { console.warn(error); if (mine === turn) $('wait').textContent = 'Hindi maiguhit ang style na ito sa device mo. Pumili ng ibang style.'; }
}
const later = () => { clearTimeout(wait); wait = setTimeout(redraw, 120); };
function loop(at) {
  requestAnimationFrame(loop); if (!plan || document.hidden || at - last < gap || (calm.matches && last) || $('stage').getBoundingClientRect().bottom < 0) return; last = at; const from = performance.now();
  try { setLive(true); drawToon($('stage').getContext('2d'), 640, 500, calm.matches ? 0.8 : ((at - began) / 1000) % 6, 6, plan); } catch (error) { console.warn(error); plan = null; }
  gap = Math.min(200, Math.max(33, (performance.now() - from) * 2)); // a slow device keeps time for the buttons
}

/* ---------- what can be chosen ---------- */
const valueOf = (key) => (key === 'who' ? now.who : key === 'pants' ? now.pants : now.look[key]);
function choose(key, value) {
  if (key === 'who') { now.who = value; if (['grandfather', 'grandmother'].includes(value) && now.look.hair_colour === 'black') now.look.hair_colour = 'grey'; } else if (key === 'pants') now.pants = value; else if (key === 'wear') { const has = now.look.wear.includes(value); let wear = has ? now.look.wear.filter((w) => w !== value) : [...now.look.wear.filter((w) => !(HATS.includes(value) && HATS.includes(w))), value]; if (wear.length > 4) { wear = wear.slice(-4); tell('Hanggang 4 ang suot. Inalis ang una.'); } now.look.wear = wear; } else now.look[key] = value;
  dirty = true; marks(); later();
}
function marks() { for (const b of $('parts').querySelectorAll('button')) { const { key, value } = b.dataset; const v = valueOf(key); b.setAttribute('aria-pressed', String(Array.isArray(v) ? v.includes(value) : v === value)); } for (const b of $('acts').children) b.setAttribute('aria-pressed', String(b.value === act)); $('makerTitle').textContent = kept ? `Binabago si ${now.name}` : 'Bagong tauhan'; $('save').textContent = kept ? 'I-save ang binago' : 'I-save ang tauhan'; $('copy').hidden = !kept; }
for (const [key, label, list, colours] of PARTS) {
  const box = make('fieldset', '', colours ? 'dots' : ''); box.append(make('legend', label)); const row = make('div');
  for (const [value, name] of Object.entries(list)) { const b = Object.assign(make('button', colours ? '' : name), { type: 'button' }); Object.assign(b.dataset, { key, value }); if (colours) { b.style.setProperty('--dot', colours[value]); b.setAttribute('aria-label', name); b.title = name; } b.addEventListener('click', () => choose(key, value)); row.append(b); }
  box.append(row); $('parts').append(box);
}
$('acts').append(...ACTS.map(([id, name]) => { const b = Object.assign(make('button', name), { type: 'button', value: id }); b.addEventListener('click', () => { act = id; marks(); redraw(); }); return b; }));
$('style').append(...STYLES.map(([id, name]) => new Option(name, id))); $('style').value = style;
$('style').addEventListener('change', () => { style = $('style').value; try { localStorage.setItem('character-style', style); } catch { /* until the page is closed */ } redraw(); });
$('voice').append(new Option('Kusa, ayon sa edad at kasarian', ''), ...TTS_CHOICES.filter(([id]) => TTS_VOICES.some(([v]) => v === id)).map(([id, name]) => new Option(name, id))); $('voice').addEventListener('change', () => { now.voice = $('voice').value; dirty = true; });
$('name').addEventListener('input', () => { now.name = $('name').value; dirty = true; });

/* ---------- the library ---------- */
async function portrait(c) { // a small picture for the list, in the style that is chosen now
  const p = planOf(c, 'talk'); await readyScene(p); const big = Object.assign(make('canvas'), { width: 360, height: 480 }); await aheadToon(360, 480, 1, 6, p); drawToon(big.getContext('2d'), 360, 480, 1, 6, p); const small = Object.assign(make('canvas'), { width: 180, height: 240 }); small.getContext('2d').drawImage(big, 0, 0, 180, 240); return small.toDataURL('image/webp', 0.8);
}
function load(c, asNew = false) { const { face, ...one } = structuredClone(c); void face; now = asNew ? { ...one, id: newId(), name: `${one.name} 2`.slice(0, 24) } : one; kept = !asNew; dirty = asNew; $('name').value = now.name; $('voice').value = now.voice || ''; marks(); redraw(); }
function show() {
  const all = characters(); $('none').hidden = all.length > 0;
  $('list').replaceChildren(...all.map((c) => {
    const li = make('li'); const open = Object.assign(make('button', '', 'face'), { type: 'button' }); if (c.face) open.append(Object.assign(make('img'), { src: c.face, alt: '', width: 120, height: 160 })); const name = make('strong', c.name); name.translate = false; open.append(name, make('small', PERSONS[c.who])); open.setAttribute('aria-current', String(kept && now.id === c.id));
    open.addEventListener('click', () => { load(c); show(); $('maker').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); tell(''); });
    const drop = Object.assign(make('button', '×', 'drop'), { type: 'button' }); drop.setAttribute('aria-label', `Burahin si ${c.name}`); drop.addEventListener('click', () => { $('sureTitle').textContent = `Burahin si ${c.name}?`; $('sure').returnValue = ''; $('sure').onclose = () => { if ($('sure').returnValue !== 'yes') return; dropCharacter(c.id); told(); if (now.id === c.id) { kept = false; now.id = newId(); marks(); } show(); tell(`Binura si ${c.name}.`); }; $('sure').showModal(); });
    li.append(open, drop); return li;
  }), ...(all.length ? [(() => { const li = make('li'); const b = Object.assign(make('button', 'Gumawa ng bago', 'face more'), { type: 'button' }); b.addEventListener('click', () => { now = { id: newId(), name: '', ...surprise() }; kept = false; dirty = false; $('name').value = $('voice').value = ''; marks(); redraw(); show(); $('maker').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); }); li.append(b); return li; })()] : []));
}
async function keep() {
  now.name = $('name').value.trim(); if (!now.name) { tell('Bigyan muna siya ng pangalan.', true); $('name').focus(); return null; }
  $('save').disabled = true; try { await loadArt(); let face = ''; try { face = await portrait(now); } catch (error) { console.warn(error); } const c = keepCharacter({ ...cleanCharacter(now), face }); now.name = c.name; kept = true; dirty = false; marks(); show(); tell(`Naka-save na si ${c.name}. Lalabas siya kapag nasa simula ng kuwento ang pangalan niya, o kapag pinili mo siya sa Nodes.`); return c; } catch (error) { tell(error.message, true); return null; } finally { $('save').disabled = false; told(); }
}
$('form').addEventListener('submit', (e) => { e.preventDefault(); keep(); });
$('use').addEventListener('click', async () => { if ((kept && !dirty) || await keep()) location.href = `nodes.html#tauhan=${now.id}`; });
$('copy').addEventListener('click', () => { load(now, true); show(); tell('Kopya ito. Baguhin, tapos i-save.'); });
/* ---------- to another device, or from the app to the website ---------- */
$('carry').addEventListener('click', () => { $('carryText').value = ''; $('carrySay').textContent = ''; $('carryOut').disabled = !characters().length; $('carryBox').showModal(); });
$('carryOut').addEventListener('click', async () => { const text = asText(); $('carryText').value = text; try { await navigator.clipboard.writeText(text); $('carrySay').textContent = `Nakopya ang ${characters().length} tauhan. Buksan ang Mga tauhan sa kabila, tapos i-paste.`; } catch { $('carryText').select(); $('carrySay').textContent = 'Kopyahin ang nasa kahon, tapos i-paste sa kabila.'; } });
$('carryIn').addEventListener('click', async () => {
  let list = fromText($('carryText').value); if (!list.length) { try { list = fromText(await navigator.clipboard.readText()); } catch { /* it has to be pasted by hand */ } } if (!list.length) { $('carrySay').textContent = 'I-paste muna sa kahon ang kinopya mo sa kabila.'; return; }
  $('carryIn').disabled = true; let n = 0; try { await loadArt(); for (const c of list) { $('carrySay').textContent = `Iginuguhit si ${c.name}… ${n + 1} ng ${list.length}`; let face = ''; try { face = await portrait(c); } catch (error) { console.warn(error); } keepCharacter({ ...c, face }); n++; } $('carryBox').close(); tell(`Nailipat ang ${n} tauhan.`); } catch (error) { $('carrySay').textContent = error.message; } $('carryIn').disabled = false; show(); told();
});
const told = () => window.eksenaCharacters?.(); // the app lists them on its own screen
$('random').addEventListener('click', () => { Object.assign(now, surprise()); dirty = true; marks(); redraw(); });
function asked() { const id = location.hash.match(/^#buksan=([a-z0-9]{4,20})$/)?.[1]; if (!id) return false; history.replaceState(null, '', location.pathname); const c = characters().find((x) => x.id === id); if (!c) return false; load(c); show(); return true; }
if (!asked()) { marks(); show(); redraw(); } addEventListener('hashchange', asked); requestAnimationFrame(loop);
addEventListener('storage', (e) => { if (e.key === 'my-characters') show(); });
