const CACHE='eauto-direct-v0410';
const ASSETS=['./','./index.html','./drive-config.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'].map(x=>new URL(x,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('eauto-direct-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!ASSETS.includes(e.request.url))return;
 if(e.request.mode==='navigate'||e.request.url.endsWith('/drive-config.js')){e.respondWith((async()=>{try{const r=await fetch(e.request);if(r.ok){let c=await caches.open(CACHE);await c.put(e.request,r.clone());return r}throw Error('offline')}catch{let cached=await caches.match(e.request);return cached||(e.request.mode==='navigate'?await caches.match(ASSETS[1]):new Response('window.EAUTO_DRIVE_CLIENT_ID = "";', {headers:{'Content-Type':'application/javascript'}}))}})());return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
