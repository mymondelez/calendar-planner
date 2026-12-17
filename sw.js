// Cache only the Planner shell, never calendar records, coordinates or third-party requests.
const shell = new URL('index.html', self.registration.scope).href;
const cacheName = 'calendar-planner-shell-v2';
async function networkFirst(request) {
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && response.type === 'basic' && response.headers.get('content-type')?.includes('text/html')) {
      try { await (await caches.open(cacheName)).put(shell, response.clone()); } catch {}
    }
    return response;
  } catch (error) {
    const cached = await caches.match(shell, {cacheName}) || await caches.match(shell, {cacheName:'calendar-planner-v1'});
    if (cached) return cached;
    throw error;
  }
}
self.addEventListener('install', event => {
  event.waitUntil(networkFirst(shell).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  const url = new URL(req.url);
  url.search = '';
  if (url.href === shell || url.href === self.registration.scope) event.respondWith(networkFirst(req));
});
