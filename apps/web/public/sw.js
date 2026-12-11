const cacheName='cercago-static-1'
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['/pin-192.png','/pin-512.png','/offline.html']))))
self.addEventListener('fetch',e=>{
const r=e.request,u=new URL(r.url)
if(u.origin!==location.origin||r.method!=='GET')return
if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match('/offline.html')))
else if(u.pathname.startsWith('/pin-'))e.respondWith(caches.match(r).then(v=>v||fetch(r)))
})
