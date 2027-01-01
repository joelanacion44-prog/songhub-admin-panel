// Keeps the files of the site on the device, so that a page opens at once, and receives videos that are shared to the installed app from the gallery, the file manager or another app.
import { write } from './store.js';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET') { const key = keyOf(event.request); if (key) event.respondWith(kept(event.request, key)); return; }
  if (event.request.method !== 'POST' || new URL(event.request.url).pathname !== '/share') return; // everything else goes to the network
  event.respondWith((async () => {
    const files = (await event.request.formData()).getAll('files').filter((f) => f.size);
    await write('shared', files);
    return Response.redirect('/office.html#shared', 303);
  })());
});

/* ---------- the files of the site ---------- */
// A file that was seen once comes from the device. A few seconds after a page was opened lang.js asks for a check: every file of that page is compared with the server, and when one is new all of them change together,
// so that a page never runs with parts of two versions. Answers of the server (/api), videos and anything from outside are never kept.
const SHELF = 'site-1'; const MAX = 3e6;
function keyOf(request) {
  const url = new URL(request.url); if (url.origin !== self.location.origin || request.headers.has('range') || /^\/(api|oauth|share)\b/.test(url.pathname) || /\/sw\.js$|\.(mp4|webm|mov|mp3|wav|zip|apk)$/i.test(url.pathname)) return '';
  return request.mode === 'navigate' ? url.origin + url.pathname : url.href;
}
const fit = (r) => r.ok && r.status === 200 && r.type === 'basic' && !r.redirected && Number(r.headers.get('content-length') || 0) < MAX;
async function kept(request, key) {
  const shelf = await caches.open(SHELF); const old = await shelf.match(key); if (old) return old;
  const fresh = await fetch(request); if (fit(fresh)) shelf.put(key, fresh.clone()).catch(() => { /* the device is full: it works as before */ }); return fresh;
}
let checked = 0;
async function check(list, page) {
  if (Date.now() - checked < 20000) return; checked = Date.now(); const shelf = await caches.open(SHELF); const next = new Map(); let changed = false; const waits = [...new Set(list)].filter((u) => keyOf(new Request(u))).slice(0, 500);
  const look = async () => { for (let u = waits.pop(); u; u = waits.pop()) { const r = await fetch(u, { cache: 'no-cache' }); if (!fit(r)) { if (r.status === 404) continue; throw new Error(String(r.status)); } const old = await shelf.match(u); const sign = (x) => x.headers.get('etag') || x.headers.get('last-modified'); if (old && sign(old) === sign(r) && sign(r)) continue; if (old && !sign(r) && await old.clone().text() === await r.clone().text()) continue; if (old) changed = true; next.set(u, r); } };
  await Promise.all(Array.from({ length: 6 }, look)); // one that fails ends it: then everything stays as it was
  if (changed) for (const old of await shelf.keys()) if (!list.includes(old.url)) await shelf.delete(old); // the other pages are fetched anew
  for (const [u, r] of next) await shelf.put(u, r); if (changed) page?.postMessage({ fresh: true });
}
self.addEventListener('message', (event) => { if (Array.isArray(event.data?.check)) event.waitUntil(check(event.data.check, event.source).catch((error) => { console.warn(error); checked = 0; })); });

/* The alarm of the Security bot (api/_push.js). An alarm is shown again and again, because every time makes the phone sound; closing it stops that. */
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
async function alarm({ title = 'Security bot', text = '', level = 'warn', tag = 'alarma', url = '/security.html' }) {
  const loud = level === 'alarm';
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const page of pages) page.postMessage({ alarm: { title, text, level } });
  for (let time = 0; time < (loud ? 6 : 1); time++) {
    if (time) {
      await wait(4000);
      if (!(await self.registration.getNotifications({ tag })).length) return;
    }
    await self.registration.showNotification(title, { body: text, tag, renotify: true, requireInteraction: loud, silent: false, icon: 'logo-192.png', vibrate: loud ? [600, 200, 600, 200, 600, 200, 900] : [250], data: { url } });
  }
}
self.addEventListener('push', (event) => {
  let message = {};
  try { message = event.data?.json() || {}; } catch { /* unreadable: still say that something came */ }
  event.waitUntil(alarm(message));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const to = new URL(event.notification.data?.url || '/security.html', self.location.origin);
    const open = (await self.clients.matchAll({ type: 'window' })).find((page) => new URL(page.url).pathname === to.pathname);
    return open ? open.focus() : self.clients.openWindow(to.origin === self.location.origin ? to.href : '/security.html');
  })());
});
