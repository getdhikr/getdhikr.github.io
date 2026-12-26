import { readdirSync, writeFileSync } from "node:fs";
const urls = [
  "/",
  ...readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => f.parentPath.replace(/^dist/, "") + "/" + f.name),
];
writeFileSync(
  "dist/sw.js",
  `
const key='getdhikr-${Date.now()}'
const urls=${JSON.stringify(urls)}
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('getdhikr-')&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===location.origin&&urls.includes(u.pathname))
 e.respondWith(caches.open(key).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)))
}
`,
);
