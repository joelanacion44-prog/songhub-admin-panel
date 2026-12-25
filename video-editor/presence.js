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
  const text = make('p', 'Ikaw ang pipili kung aling window o tab ang ipapakita. Hanggang 10 minuto lang ito, walang nire-record, at puwede mong itigil kahit kailan. Isara muna ang mga password at pribadong chat.'); const acts = make('div', '', 'actions'); let answered = false;
  const yes = Object.assign(make('button', 'Ipakita ang screen', 'primary'), { type: 'button' }); const no = Object.assign(make('button', 'Huwag'), { type: 'button' });
  yes.addEventListener('click', async () => { answered = true; try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 3 }, audio: false }); box.close(); await show(); } catch { box.close(); await tell('no'); } }); no.addEventListener('click', () => box.close());
  box.addEventListener('close', () => { asking = false; box.remove(); if (!answered) tell('no'); }); acts.append(yes, no); box.append(title, text, acts); document.body.append(box); box.showModal();
}
async function show() {
  const got = await tell('yes'); const end = got?.until || Date.now() + 60e3; const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream }); await video.play().catch(() => {});
  const bar = make('div', '', 'screen-bar'); bar.setAttribute('role', 'status'); const off = Object.assign(make('button', 'Itigil'), { type: 'button' }); bar.append(make('i'), make('span', 'Nakikita ng may-ari ang screen mo'), off); document.body.append(bar);
  const clock = new Worker('tick.js'); let on = true; const stop = (how = 'stop') => { if (!on) return; on = false; stream?.getTracks().forEach((t) => t.stop()); stream = null; bar.remove(); clock.terminate(); if (how) tell(how); };
  off.addEventListener('click', () => stop()); stream.getVideoTracks()[0].addEventListener('ended', () => stop()); addEventListener('pagehide', () => stop(), { once: true });
  const canvas = document.createElement('canvas'); let last = '';
  while (on) {
    if (Date.now() > end) { stop(); break; }
    const k = Math.min(1, 1120 / (video.videoWidth || 1120)); canvas.width = Math.round((video.videoWidth || 2) * k); canvas.height = Math.round((video.videoHeight || 2) * k); canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    let frame = canvas.toDataURL('image/jpeg', 0.55); if (frame.length > 380e3) frame = canvas.toDataURL('image/jpeg', 0.25);
    if (canvas.width > 10) { const said = await askBox({ action: 'personScreen', frame }).catch(() => null); if (said?.stop) { stop(''); break; } last = frame; }
    await new Promise((done) => { if (last) clock.onmessage = done; else setTimeout(done, 600); });
  }
}
setTimeout(beat, 900); setInterval(beat, 25e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
