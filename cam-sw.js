const C='cam-v4',A=['/cam.html','/cam/style.css','/cam/app.js','/cam/manifest.webmanifest','/cam/tex/leather.png','/cam/tex/metal.png','/cam/icons/icon-180.png','/cam/icons/icon-192.png','/cam/icons/icon-512.png'];
self.oninstall=e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()};
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim()));
// offline-first com atualização em segundo plano; só toca nos arquivos da câmera
self.onfetch=e=>{const u=new URL(e.request.url);
 if(u.origin!==location.origin||!(A.includes(u.pathname)))return;
 e.respondWith(caches.open(C).then(async c=>{const r=await c.match(u.pathname);
  const n=fetch(e.request).then(x=>{if(x.ok)c.put(u.pathname,x.clone());return x}).catch(()=>r);return r||n}))};
