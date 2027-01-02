// What Eksena asks of Android when it runs as the app: saving to the Gallery, sharing, copying, a screen that stays on, and files shared from other apps. It is the first script of every page in the app; the site itself does not have it.
(() => {
  const native = window.EksenaNative; if (!native) return; const waiting = new Map(); let count = 0; const PART = 768 * 1024;
  native.onmessage = ({ data }) => { const { id, error, value, tell } = JSON.parse(data); if (tell) { notice(tell); return; } const w = waiting.get(id); if (!w) return; waiting.delete(id); if (error) w[1](Object.assign(new Error(error), { name: error === 'AbortError' ? 'AbortError' : 'Error' })); else w[0](value); };
  const call = (op, values = {}) => new Promise((...w) => { count += 1; waiting.set(count, w); native.postMessage(JSON.stringify({ id: count, op, ...values })); });
  document.documentElement.classList.add('in-app');

  let box = null; let hide = 0;
  function notice(text, stays = false) { if (window.top !== window) { window.top.postMessage({ eksenaNotice: text, stays }, location.origin); return; } if (!box) { box = document.createElement('div'); box.setAttribute('role', 'status'); for (const [k, v] of Object.entries({ position: 'fixed', left: '50%', bottom: '92px', transform: 'translateX(-50%)', 'z-index': '2147483647', 'max-width': '86vw', padding: '12px 18px', 'border-radius': '10px', background: '#06283b', color: '#eafaff', font: '600 15px/1.4 system-ui,sans-serif', 'box-shadow': '0 6px 24px #000a', 'text-align': 'center' })) box.style.setProperty(k, v); } (document.querySelector('dialog[open]') || document.body || document.documentElement).append(box); box.textContent = text; clearTimeout(hide); if (!stays) hide = setTimeout(() => box.remove(), 3800); }
  if (window.top === window) addEventListener('message', (e) => { if (e.origin === location.origin && e.data?.eksenaNotice) notice(String(e.data.eksenaNotice), e.data.stays); });
  const tagalog = () => { try { return localStorage.getItem('site-lang') !== 'en'; } catch { return true; } }; const say = (tl, en) => (tagalog() ? tl : en);

  /* ---------- files go to Android in parts, so that a long video does not fill the memory ---------- */
  const text64 = (blob) => new Promise((done, no) => { const r = new FileReader(); r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  async function send(blob, name, use) { const key = await call('open', { name, type: blob.type || '', size: blob.size, use }); try { for (let at = 0; at < blob.size; at += PART) { await call('part', { key, data: await text64(blob.slice(at, at + PART)) }); if (blob.size > PART * 12 && use === 'save') notice(`${say('Sine-save', 'Saving')}… ${Math.round((Math.min(blob.size, at + PART) / blob.size) * 100)}%`, true); } } catch (error) { await call('drop', { key }).catch(() => {}); throw error; } return key; }
  let line = Promise.resolve(); // one after the other, also when ten pictures are saved together
  function save(href, name) { const got = fetch(href).then((r) => r.blob()); got.catch(() => {}); line = line.then(async () => { const blob = await got; const key = await send(blob, name || 'eksena', 'save'); const place = await call('keep', { key }); notice(`${say('Naka-save na sa', 'Saved to')} ${place}`); }).catch((error) => { console.warn(error); notice(`${say('Hindi na-save.', 'It was not saved.')} ${error.message}`); }); return line; }
  const ours = (a) => a.hasAttribute('download') && /^(blob|data):/.test(a.href); const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function press() { if (ours(this) && !this.isConnected) save(this.href, this.download); else click.call(this); };
  addEventListener('click', (e) => { const a = e.target.closest?.('a[download]'); if (!a || e.defaultPrevented || !ours(a)) return; e.preventDefault(); save(a.href, a.download); });

  /* ---------- share, copy, screen on ---------- */
  let awake = 0; // how many works ask for a screen that stays on: then a video is being made
  const put = (on, name, value) => { try { Object.defineProperty(on, name, { value, configurable: true, writable: true }); } catch (error) { console.warn(error); } };
  put(navigator, 'canShare', (what = {}) => Boolean(what.files?.length || what.text || what.url || what.title));
  put(navigator, 'share', async ({ files = [], text = '', title = '', url = '' } = {}) => { const keys = []; for (const f of files) keys.push(await send(f, f.name, 'share')); await call('share', { keys, title, text: [text, url].filter(Boolean).join('\n') }); });
  if (navigator.clipboard) put(navigator.clipboard, 'writeText', (text) => call('copy', { text: String(text) }));
  put(navigator, 'wakeLock', { async request() { awake += 1; await call('awake', { on: true }); const lock = new EventTarget(); lock.released = false; lock.type = 'screen'; lock.release = async () => { if (lock.released) return; lock.released = true; awake -= 1; await call('awake', { on: false }); lock.dispatchEvent(new Event('release')); }; return lock; } });
  // The files of the site are in the app already, so the keeper of files of the site is not needed.
  if (navigator.serviceWorker) put(navigator.serviceWorker, 'register', () => new Promise(() => {}));

  /* ---------- videos shared from the Gallery or another app ---------- */
  if (window.top === window && /\/office(\.html)?$/.test(location.pathname)) call('given').then(async (list) => { if (!list?.length) return; notice(say('Kinukuha ang ibinahagi mo…', 'Getting what you shared…'), true); const files = []; for (const { at, name, type } of list) { const r = await fetch(`/__given/${at}`); if (!r.ok) throw new Error(String(r.status)); files.push(new File([await r.blob()], name, { type })); } const { write } = await import('/store.js'); await write('shared', files); await call('taken'); notice(say('Nakuha na.', 'Got it.')); if (location.hash === '#shared') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = '#shared'; }).catch((error) => { console.warn(error); notice(say('Hindi makuha ang ibinahagi.', 'Could not get what was shared.')); });
  /* ---------- what the native part wants to know, and what it hands over ---------- */
  // How far the work is, for the notification and the native Home.
  function progress() {
    const cards = [...document.querySelectorAll('.node.card:not(.resting,.loose,.skip)')]; if (cards.length) { const now = cards.find((c) => c.classList.contains('now')); const name = now?.querySelector('.title .open')?.textContent.trim(); const done = cards.filter((c) => c.classList.contains('done')).length; return `${done} ${say('sa', 'of')} ${cards.length}${name ? `: ${name}` : ''}`; }
    const bar = [...document.querySelectorAll('progress')].find((p) => p.getClientRects().length && p.value > 0); return bar ? `${Math.round((bar.value / (bar.max || 1)) * 100)}%` : '';
  }
  if (window.top === window) {
    const tellLang = () => { call('lang', { english: !tagalog() }).catch(() => {}); }; tellLang(); addEventListener('load', () => setTimeout(tellLang, 1500));
    let told = ''; setInterval(() => { if (!awake) { told = ''; return; } const text = progress(); if (text && text !== told) { told = text; call('doing', { text }).catch(() => {}); } }, 2500);
    // A wish from the native Home: it is put where the Nodes look for it, and they are told to look, also when they were open already.
    const takeWish = () => { if (location.hash !== '#utos' || sessionStorage.getItem('jarvis-wish')) return; call('wish').then((words) => { if (!words) return; sessionStorage.setItem('jarvis-wish', words); const go = () => { history.replaceState(null, '', `${location.pathname}#utos`); dispatchEvent(new HashChangeEvent('hashchange')); }; if (document.readyState === 'complete') go(); else addEventListener('load', () => setTimeout(go, 300)); }).catch(() => {}); };
    if (/\/nodes(\.html)?$/.test(location.pathname)) { takeWish(); addEventListener('hashchange', takeWish); }
  }
  /* ---------- a script from the native chat ---------- */
  if (/\/app-hand\.html$/.test(location.pathname)) call('hand').then(async (got) => {
    if (!got) { await call('home'); return; } if (got.what === 'takes') { const files = []; for (const { at, name, type } of await call('given')) { const r = await fetch(`/__given/${at}`); if (!r.ok) throw new Error(say('Hindi nabuksan ang kuha.', 'The take did not open.')); files.push(new File([await r.blob()], name, { type })); } const { write } = await import('/store.js'); await write('recorded', files); await call('taken'); location.replace(got.script); return; }
    if (!sessionStorage.getItem('editor-password')) sessionStorage.setItem('editor-password', '@owner'); const offline = { ok: true, json: async () => ({ scenes: scenesOf(got.script) }) }; const r = !navigator.onLine ? offline : await fetch('/api/script', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem('editor-password')) }, body: JSON.stringify({ scenes: got.script }) }).catch(() => { throw new Error(say('Hindi maabot ang server. I-check ang internet.', 'The server cannot be reached. Check the internet.')); });
    const back = await r.json().catch(() => ({})); if (!r.ok || !back.scenes) throw new Error(back.error || `Server ${r.status}`); const [{ EXAMPLES }, { write }] = await Promise.all([import('/graph.js'), import('/store.js')]); const graph = EXAMPLES.ideya[1](); graph.nodes.find((n) => n.type === 'idea').values.topic = (got.title || got.script).slice(0, 500); await write('chatPlan', { ...graph, scenes: back.scenes }); location.replace('/nodes.html#chat');
  }).catch((error) => { console.warn(error); call('wrong', { text: error.message }).catch(() => {}); });
  // The talks and the usual subject of the pages, for the native chat.
  if (window.top === window) { const list = (key) => { try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : []; } catch { return []; } }; let niche = ''; try { niche = String(JSON.parse(localStorage.getItem('editor-settings'))?.niche || ''); } catch { /* none */ } call('talks', { chats: list('editor-chats'), stars: list('chat-saved'), niche }).then((until) => { if (Number(until) > Date.now()) localStorage.setItem('editor-device', String(until)); }).catch(() => {}); }

  /* ---------- without internet ---------- */
  let offBar = null; const netNow = () => { document.documentElement.classList.toggle('app-offline', !navigator.onLine); if (navigator.onLine) { offBar?.remove(); offBar = null; return; } if (offBar || window.top !== window || !document.body || /app-hand/.test(location.pathname)) return; offBar = document.createElement('div'); offBar.setAttribute('role', 'status'); offBar.textContent = say('Offline. Kailangan ng internet ang AI, account at pag-post.', 'Offline. AI, accounts and posting need internet.'); for (const [k, v] of Object.entries({ padding: '8px 14px', background: '#ffc45a', color: '#2a1c00', font: '700 14px/1.35 Rajdhani,system-ui,sans-serif', 'text-align': 'center' })) offBar.style.setProperty(k, v); document.body.prepend(offBar); };
  addEventListener('online', netNow); addEventListener('offline', netNow); if (document.readyState === 'loading') addEventListener('DOMContentLoaded', netNow); else netNow();
  // The voice of the phone: a WAV file of a line (phone-voice.js).
  const speak = async (what) => { const name = await call('speak', what); const r = await fetch(`/__voice/${name}`); if (!r.ok) throw new Error(say('Hindi nakuha ang boses ng phone.', 'The voice of the phone did not come.')); return r.blob(); };
  // A script as the lines of its scenes: whole sentences, about six seconds each, twelve at most. The same as on the server (api/_chat.js), for when it cannot be reached.
  const scenesOf = (script) => { const all = script.replace(/\s*\n+\s*/g, '\n').split(/(?<=[.!?…]["”’)]?)\s+|\n/).map((s) => s.trim()).filter(Boolean).flatMap((s) => { const out = []; while (s.length > 300) { const at = s.lastIndexOf(' ', 300); out.push(s.slice(0, at > 0 ? at : 300).trim()); s = s.slice(at > 0 ? at : 300).trim(); } return s ? [...out, s] : out; }); for (let size = 90; size <= 300; size += 15) { const lines = []; for (const s of all) { if (lines.length && lines.at(-1).length + s.length < size) lines[lines.length - 1] += ` ${s}`; else lines.push(s); } if (lines.length <= 12) return lines.map((l) => ({ say: l, picture: '', motion: '' })); } throw new Error(say('Masyadong mahaba ang script para sa isang video.', 'The script is too long for one video.')); };
  window.eksenaApp = { call, speak };
})();
