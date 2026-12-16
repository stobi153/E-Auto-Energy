// E-Auto Energie PC only. No global cache fallback, no weather cache changes.
const VERSION='0.4.10.1';
const SCOPE=new URL(self.registration.scope);
const PREFIX='eauto-pc:'+SCOPE.href+':';
const CACHE=PREFIX+VERSION;
const url=p=>new URL(p,SCOPE).href;
const INDEX=url('index.html');
const MANIFEST=url('eauto-pc.webmanifest');
const CONFIG=url('drive-config.js');
const ASSETS=[INDEX,MANIFEST,url('eauto-pc-icon-192.png'),url('eauto-pc-icon-512.png')];
const marker='name="eauto-pc-release" content="'+VERSION+'"';
async function checked(u,r){
 if(!r.ok||r.redirected)throw Error('E-Auto resource unavailable: '+u);
 if(u===INDEX&&!(await r.clone().text()).includes(marker))throw Error('E-Auto release mismatch');
 if(u===MANIFEST&&(await r.clone().json()).id!=='/e-auto-energie-pc')throw Error('E-Auto manifest mismatch');
 return r;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 try{
  const responses=await Promise.all(ASSETS.map(async u=>[u,await checked(u,await fetch(u,{cache:'reload'}))]));
  await Promise.all(responses.map(([u,r])=>c.put(u,r)));
  try{const r=await fetch(CONFIG,{cache:'reload'});if(r.ok&&!r.redirected&&(await r.clone().text()).includes('EAUTO_DRIVE_CLIENT_ID'))await c.put(CONFIG,r)}catch{}
  await self.skipWaiting();
 }catch(err){await caches.delete(CACHE);throw err}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
 const isApp=r.mode==='navigate'&&(u.pathname===SCOPE.pathname||u.pathname===new URL(INDEX).pathname);
 const key=isApp?INDEX:u.href;
 if(!isApp&&key!==CONFIG&&!ASSETS.includes(key))return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  if(key===INDEX||key===CONFIG){
   try{
    const response=await fetch(r,{cache:'no-cache'});
    if(key===INDEX)await checked(INDEX,response);
    else if(!response.ok||response.redirected||!(await response.clone().text()).includes('EAUTO_DRIVE_CLIENT_ID'))throw Error('E-Auto configuration unavailable');
    await c.put(key,response.clone());return response;
   }catch{
    const cached=await c.match(key);if(cached)return cached;
    if(key===CONFIG)return new Response('window.EAUTO_DRIVE_CLIENT_ID="";', {headers:{'Content-Type':'application/javascript'}});
    return new Response('E-Auto Energie PC: Bitte die richtige GitHub-Pages-Adresse öffnen und die App online aktualisieren.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   }
  }
  return (await c.match(key))||checked(key,await fetch(r));
 })());
});
