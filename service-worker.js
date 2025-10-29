const VERSION='br-gh-v20-2025-10-29';
const CACHE=`br-precache-${VERSION}`;
const APP_SHELL=[
  './','index.html','manifest.webmanifest','service-worker.js',
  'assets/css/theme.css',
  'assets/js/br-qrpdf.js','assets/js/qrcode.bootstrap.js','assets/js/qrcode.placeholder.js','assets/js/jsqr.bootstrap.js','assets/vendor/qrcode.min.js','assets/vendor/jsQR.min.js',
  'assets/icons/icon-192.png','assets/icons/icon-512.png','assets/icons/maskable-192.png','assets/icons/maskable-512.png','assets/icons/apple-touch-180.png'
];
const QR_CDNS=[
  'https://unpkg.com/qrcodejs@1.0.0/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];
const JSQR_CDNS=[
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js',
  'https://unpkg.com/jsqr@1.4.0/dist/jsQR.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js'
];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await c.addAll(APP_SHELL.map(p=>new Request(p,{cache:'reload'})));
    for(const url of [...QR_CDNS, ...JSQR_CDNS]){
      try{ const res=await fetch(url,{mode:'cors'}); if(res.ok) await c.put(url,res.clone()); }catch(e){}
    }
    self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.map(k=>k!==CACHE?caches.delete(k):Promise.resolve()));
    self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const url=e.request.url;
  if([...QR_CDNS,...JSQR_CDNS].includes(url)){
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      const hit=await c.match(url);
      if(hit) return hit;
      try{ const res=await fetch(e.request); if(res.ok) await c.put(url,res.clone()); return res; }catch(_){
        const ph = url.includes('jsqr') ? new Response('// jsQR offline', {headers:{'Content-Type':'application/javascript'}})
                                        : await c.match('assets/js/qrcode.placeholder.js');
        return ph || new Response('// offline', {headers:{'Content-Type':'application/javascript'}});
      }
    })());
    return;
  }
  const u=new URL(url);
  if(APP_SHELL.includes(u.pathname)){
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      const hit=await c.match(e.request,{ignoreVary:true});
      if(hit) return hit;
      const res=await fetch(e.request); if(res.ok) c.put(e.request,res.clone()); return res;
    })());
    return;
  }
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try{ const res=await fetch(e.request); if(res.ok) c.put(e.request,res.clone()); return res; }
    catch(_){ const hit=await c.match(e.request); if(hit) return hit; return new Response('Offline',{status:503}); }
  })());
});