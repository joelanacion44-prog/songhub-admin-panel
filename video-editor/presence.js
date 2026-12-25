// For somebody with an account: tells the owner that the page is open (that was said when the account was made), and asks before a screen is shown.
import { deviceName } from './account.js';
import { askBox } from './publish.js';

const PLACE = 'editor-share-place'; // the switch "exact place" of this device
const page = () => location.pathname.split('/').pop().replace('.html', '') || 'home';
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
let gps = null; let watch = 0; let stream = null; let asking = false; let device = '';
function follow() {
  const on = localStorage.getItem(PLACE) === '1' && navigator.geolocation;
  if (on && !watch) watch = navigator.geolocation.watchPosition(({ coords }) => { gps = { lat: coords.latitude, lon: coords.longitude, within: coords.accuracy }; }, () => { gps = null; }, { enableHighAccuracy: true, maximumAge: 15e3 });
  if (!on && watch) { navigator.geolocation.clearWatch(watch); watch = 0; gps = null; }
}
async function beat() {
  if (document.hidden && !stream) return; follow(); device ||= await deviceName();
  const said = await askBox({ action: 'personHere', device, page: page(), screen: `${screen.width}x${screen.height}`, ...(gps && { gps }) }).catch(() => null);
  if (said?.ask && !asking && !stream) ask();
}
const tell = (how) => askBox({ action: 'personShow', how }).catch(() => null);
function ask() {
  if (!navigator.mediaDevices?.getDisplayMedia) { tell('cannot'); return; }
  asking = true; const box = make('dialog', '', 'screen-ask'); const title = make('h2', 'Gustong makita ng may-ari ang screen mo'); title.id = 'askTitle'; box.setAttribute('aria-labelledby', title.id);
  const hold = Object.assign(make('input'), { type: 'checkbox' }); const holdL = make('label', '', 'check'); holdL.append(hold, ' Payagan din siyang pumindot, mag-scroll at magsulat sa page na ito. Piliin ang tab na ito sa susunod na tanong.'); const text = make('p', 'Ikaw ang pipili kung aling window o tab ang ipapakita. Hanggang 10 minuto lang ito, walang nire-record, at puwede mong itigil kahit kailan. Isara muna ang mga password at pribadong chat.'); const acts = make('div', '', 'actions'); let answered = false;
  const yes = Object.assign(make('button', 'Ipakita ang screen', 'primary'), { type: 'button' }); const no = Object.assign(make('button', 'Huwag'), { type: 'button' });
  yes.addEventListener('click', async () => { answered = true; try { const mark_ = crypto.randomUUID(); try { navigator.mediaDevices.setCaptureHandleConfig?.({ handle: mark_, permittedOrigins: [location.origin] }); } catch { /* an older browser */ } stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false, ...(hold.checked && { preferCurrentTab: true }) }); box.close(); await show(hold.checked && stream.getVideoTracks()[0].getCaptureHandle?.()?.handle === mark_ && page() !== 'profile'); } catch { box.close(); await tell('no'); } }); no.addEventListener('click', () => box.close());
  box.addEventListener('close', () => { asking = false; box.remove(); if (!answered) tell('no'); }); acts.append(yes, no); box.append(title, text, ...(navigator.mediaDevices.setCaptureHandleConfig && page() !== 'profile' ? [holdL] : []), acts); document.body.append(box); box.showModal();
}
async function show(hold = false) {
  const got = await askBox({ action: 'personShow', how: 'yes', hold }).catch(() => null); const end = got?.until || Date.now() + 60e3; const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream }); await video.play().catch(() => {});
  const bar = make('div', '', 'screen-bar'); bar.setAttribute('role', 'status'); const off = Object.assign(make('button', 'Itigil'), { type: 'button' }); bar.append(make('i'), make('span', hold ? 'Nakikita at kinokontrol ng may-ari ang page na ito' : 'Nakikita ng may-ari ang screen mo'), off); document.body.append(bar);
  const clock = new Worker('tick.js'); let on = true; const stop = (how = 'stop') => { if (!on) return; on = false; stream?.getTracks().forEach((t) => t.stop()); stream = null; bar.remove(); clock.terminate(); if (how) tell(how); };
  off.addEventListener('click', () => stop()); stream.getVideoTracks()[0].addEventListener('ended', () => stop()); addEventListener('pagehide', () => stop(), { once: true });
  const canvas = document.createElement('canvas'); let last = '';
  while (on) {
    if (Date.now() > end) { stop(); break; }
    const k = Math.min(1, 1120 / (video.videoWidth || 1120)); canvas.width = Math.round((video.videoWidth || 2) * k); canvas.height = Math.round((video.videoHeight || 2) * k); canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    let frame = canvas.toDataURL('image/jpeg', 0.55); if (frame.length > 380e3) frame = canvas.toDataURL('image/jpeg', 0.25);
    if (canvas.width > 10) { const said = await askBox({ action: 'personScreen', frame }).catch(() => null); if (said?.stop) { stop(''); break; } last = frame; if (hold && on) act(said?.todo); }
    if (hold && last && on) { for (let i = 0; i < 2 && on; i++) { await new Promise((done) => { setTimeout(done, 700); }); if (!on) break; const said = await askBox({ action: 'personTodo' }).catch(() => null); if (said?.stop) { stop(''); break; } if (on) act(said?.todo); } continue; }
    await new Promise((done) => { if (last) clock.onmessage = done; else setTimeout(done, 600); });
  }
}
// What the owner does, only on this page and only while the bar is there. Passwords, files and the bar itself are left alone.
const PRIVATE_ = 'input[type=password],input[type=file],.screen-bar,.screen-bar *,[autocomplete=one-time-code]';
let field = null;
function at(x, y) { let [px, py] = [x * innerWidth, y * innerHeight]; let el = document.elementFromPoint(px, py); while (el?.tagName === 'IFRAME') { let inside = null; try { inside = el.contentDocument; } catch { /* another site */ } if (!inside) return null; const r = el.getBoundingClientRect(); [px, py] = [px - r.left, py - r.top]; const next = inside.elementFromPoint(px, py); if (!next) return el; el = next; } return el; }
function act(todo) {
  for (const t of todo || []) {
    if (t.kind === 'tap') {
      const ring = Object.assign(make('i', '', 'screen-tap')); ring.style.left = `${t.x * innerWidth}px`; ring.style.top = `${t.y * innerHeight}px`; document.body.append(ring); setTimeout(() => ring.remove(), 700);
      const el = at(t.x, t.y); if (!el || el.matches(PRIVATE_)) continue; const target = el.closest('input,textarea,select,[contenteditable=true]'); field = target; target?.focus(); (el.click ? el : el.parentElement)?.click?.();
    } else if (t.kind === 'scroll') { let el = at(t.x, t.y); while (el && !(el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement; (el || document.scrollingElement).scrollBy({ top: t.dy * innerHeight }); }
    else if (field?.isConnected && !field.matches(PRIVATE_)) {
      if (t.kind === 'key' && t.text === 'Enter' && field.form) { field.form.requestSubmit(); continue; }
      if (t.kind === 'key' && t.text === 'Tab') { field.blur(); field = null; continue; }
      if (typeof field.value !== 'string' || field.readOnly || field.disabled) continue;
      const next = t.kind === 'type' ? field.value + t.text : t.text === 'Backspace' ? field.value.slice(0, -1) : field.value; const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value'); set.call(field, next); field.dispatchEvent(new Event('input', { bubbles: true })); field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
}
setTimeout(beat, 900); setInterval(beat, 25e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
