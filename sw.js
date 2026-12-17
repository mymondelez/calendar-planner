// Cache only the Planner shell and versioned sound assets, never calendar records, coordinates or third-party requests.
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
const soundCache='days-ambience-v1';
const sounds=new Set(['days-ambience.js','days-ambience.js?v=2','days-ambience.js?v=3','days-ambience.js?v=4','days-ambience-128.mp3','days-base-32.mp3'].map(name=>new URL(name,self.registration.scope).href));
async function soundFirst(request){
  const cached=await caches.match(request,{cacheName:soundCache});
  if(cached)return cached;
  const response=await fetch(request);
  if(response.ok&&response.type==='basic'){
    try{await (await caches.open(soundCache)).put(request,response.clone())}catch{}
  }
  return response;
}
self.addEventListener('install', event => {
  event.waitUntil(networkFirst(shell).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (sounds.has(req.url) && !req.headers.has('range')) {event.respondWith(soundFirst(req));return;}
  if (req.mode !== 'navigate') return;
  const url = new URL(req.url);
  url.search = '';
  if (url.href === shell || url.href === self.registration.scope) event.respondWith(networkFirst(req));
});
