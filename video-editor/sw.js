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
