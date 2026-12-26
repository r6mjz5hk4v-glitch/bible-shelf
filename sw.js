// Opens the app without a connection: the newest page when online, the saved one when not.
const C='bible-shelf';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(u.origin+u.pathname,c))}return r}).catch(()=>caches.match(u.origin+u.pathname).then(r=>r||Response.error())))});
