// Guarda todo el juego en el teléfono para que ande sin internet.
const CAJA = 'mariano-9a97065f07';
self.addEventListener('install', ev => ev.waitUntil((async () => { const c = await caches.open(CAJA), l = await (await fetch('archivos.json', { cache: 'no-store' })).json(); await c.addAll(l.map(u => new Request(u, { cache: 'reload' }))); await self.skipWaiting(); })()));
self.addEventListener('activate', ev => ev.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('mariano-') && k !== CAJA) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', ev => { if (ev.request.method !== 'GET' || new URL(ev.request.url).origin !== location.origin) return; ev.respondWith((async () => (await (await caches.open(CAJA)).match(ev.request, { ignoreSearch: true })) ?? fetch(ev.request))()); });
