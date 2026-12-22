// Receives videos that are shared to the installed app from the gallery, the file manager or another app.
import { write } from './store.js';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'POST' || new URL(event.request.url).pathname !== '/share') return; // everything else goes to the network
  event.respondWith((async () => {
    const files = (await event.request.formData()).getAll('files').filter((f) => f.size);
    await write('shared', files);
    return Response.redirect('/office.html#shared', 303);
  })());
});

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
    await self.registration.showNotification(title, { body: text, tag, renotify: true, requireInteraction: loud, silent: false, icon: 'icon-192.png', vibrate: loud ? [600, 200, 600, 200, 600, 200, 900] : [250], data: { url } });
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
