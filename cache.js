import { relative } from "node:path";
import { readdirSync, writeFileSync, copyFileSync } from "node:fs";
copyFileSync("dist/index.html", "dist/voice.html");
const urls = [
  "/",
  ...readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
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
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('getdhikr-')&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===location.origin&&urls.includes(u.pathname))
 {
 const cached=()=>caches.open(key).then(c=>c.match(u.pathname))
 e.respondWith(e.request.mode==='navigate'?fetch(e.request,{cache:"no-cache"}).catch(cached):cached().then(r=>r||fetch(e.request)))
 }
}
`,
);
