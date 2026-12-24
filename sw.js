// Opens from the copy on the phone at once, then looks for a newer one in the background.
const C="gymlog-v1",PAGE="index.html",FILES=[PAGE,"manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));

// Fetches a file and keeps it. Error pages and redirects (a Wi-Fi sign-in page) never replace the good copy.
async function renew(key,old){
  const r=await fetch(key,{cache:"no-cache"});
  if(!r.ok||r.redirected)return r;
  const c=await caches.open(C),before=key===PAGE&&old?await old.text():null,now=before===null?null:await r.clone().text();
  if(before===null||before!==now)await c.put(key,r.clone());
  if(before!==null&&before!==now){
    await new Promise(d=>setTimeout(d,2500));
    for(const w of await self.clients.matchAll({type:"window"}))w.postMessage("split-new");
  }
  return r;
}
async function own(e,key){
  const c=await caches.open(C),m=await c.match(key);
  if(!m)return renew(key);
  e.waitUntil(renew(key,m.clone()).catch(()=>{}));
  return m;
}
// Fonts: the copy on the phone first, the network only when there is none.
async function font(e){
  const c=await caches.open(C),m=await c.match(e.request);if(m)return m;
  const r=await fetch(e.request);if(r.ok||r.type==="opaque")await c.put(e.request,r.clone());return r;
}
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url),base=new URL("./",self.location).href,f=u.origin===self.location.origin&&u.href.startsWith(base)?u.pathname.slice(new URL(base).pathname.length):null;
  if(f===""||f===PAGE)e.respondWith(own(e,PAGE));
  else if(FILES.includes(f))e.respondWith(own(e,f));
  else if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com")e.respondWith(font(e));
});
