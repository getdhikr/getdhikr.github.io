import { relative } from "node:path";
import { readdirSync, writeFileSync, copyFileSync } from "node:fs";
copyFileSync("dist/index.html", "dist/voice.html");
const urls = [
  "/",
  ...readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !f.parentPath.endsWith("nvidia-v1"))
    .map(
      (f) =>
        "/" +
        relative("dist", f.parentPath + "/" + f.name).replaceAll("\\", "/"),
    ),
];
writeFileSync(
  "dist/sw.js",
  `
const key='getdhikr-${Date.now()}'
const urls=${JSON.stringify(urls)}
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('getdhikr-')&&k!==key)||k==='dhikr-ai-v1').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin) return
 if(u.pathname.startsWith('/nvidia-v1/')){
   e.respondWith((async()=>{
     const cache=await caches.open('dhikr-nvidia-v1')
     const saved=await cache.match(e.request)
     if(saved) return saved
     const response=await fetch(e.request)
     if(response.ok) await cache.put(e.request,response.clone()).catch(()=>{})
     return response
   })())
   return
 }
 if(urls.includes(u.pathname))
 {
 const cached=()=>caches.open(key).then(c=>c.match(u.pathname))
 e.respondWith(e.request.mode==='navigate'?fetch(e.request,{cache:"no-cache"}).catch(cached):cached().then(r=>r||fetch(e.request)))
 }
}
`,
);
