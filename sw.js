/* Service worker – păstrează aplicația pentru lucru fără internet. Versiunea se schimbă automat la fiecare actualizare.
   Acces cu invitație: dacă serverul răspunde 401 cu antetul x-gate, copia salvată se șterge (licență lipsă / revocată / expirată). */
const V='20fc008fe0';
const CACHE='contraventii-'+V;
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon.png'];
const isGate=r=>!!r&&r.status===401&&r.headers.get('x-gate')==='1';
const purge=()=>caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('contraventii-')===0).map(k=>caches.delete(k))));
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const probe=await fetch(new Request('index.html',{cache:'reload'})).catch(()=>null);
    if(isGate(probe)){ await self.skipWaiting(); return; }
    if(!probe||!probe.ok) throw new Error('shell');
    const c=await caches.open(CACHE);
    await Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const probe=await fetch(new Request('index.html',{cache:'reload'})).catch(()=>null);
    if(isGate(probe)) await purge();
    else await caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('contraventii-')===0&&k!==CACHE).map(k=>caches.delete(k))));
    await self.clients.claim();
  })());
});
/* din cache imediat; în fundal, dacă e internet, se reîmprospătează */
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url); if(u.origin!==location.origin) return;
  if(u.pathname.indexOf('/api/')===0||u.pathname==='/admin'||u.pathname==='/admin/'||u.pathname==='/apk'||u.pathname.indexOf('/downloads/')===0) return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=(await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('index.html'):null);
    const net=fetch(r).then(res=>{ if(isGate(res)) purge(); else if(res&&res.ok&&res.type==='basic') c.put(r,res.clone()); return res; }).catch(()=>null);
    if(hit){ e.waitUntil(net); return hit; }
    return (await net)||new Response('Fără internet și fără copie salvată.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
  }));
});
