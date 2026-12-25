/* Keeps the app in the device: it opens without the internet. */
const V="tech-with-ada-6cff0af1",BIG="tech-with-ada-pyodide",FILES=["./","index.html","manifest.webmanifest","style.css","polices.css","cours.js","projets.js","exercices.js","coeur.js","dessins.js","app.js","atelier.js","labos.js","entretien.js","mescours.js","progression.js","appli.js","ia.js","start.js","moteurs/python.js","moteurs/micropython.js","moteurs/micropython-wasm.js","moteurs/sql.js","moteurs/sql-asm.js","polices/figtree-latin-ext.woff2","polices/figtree-latin.woff2","polices/jetbrains-mono-latin-ext.woff2","polices/jetbrains-mono-latin.woff2","icones/icone-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"}))))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith("tech-with-ada-")&&k!==V&&k!==BIG).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("message",e=>{if(e.data==="update")self.skipWaiting()});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);if(e.request.method!=="GET")return;
  /* numpy and pandas come from the internet the first time, then stay in the device */
  if(u.origin==="https://cdn.jsdelivr.net"&&u.pathname.startsWith("/pyodide/")){
    e.respondWith(caches.open(BIG).then(async c=>{const old=await c.match(e.request);if(old)return old;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone()).catch(()=>{});return r}));return}
  if(u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>(e.request.mode==="navigate"?await c.match("index.html"):await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)));
});
