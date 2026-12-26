// Bundle a self-contained copy for users who open the counter from disk.
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const logo =
  "data:image/svg+xml;base64," +
  Buffer.from(read("logo.svg")).toString("base64");
const page = read("index.html")
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g, "")
  .replaceAll("/logo.svg", logo)
  .replace(
    /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/,
    (_, file) => "<style>" + read(file) + "</style>",
  )
  .replace(
    /<script type="module"[^>]*src="\/([^"]+)"><\/script>/,
    (_, file) =>
      '<script type="text/plain" id="frames-source">' +
      read("frames.js") +
      "</script>" +
      '<script type="module">' +
      read(file).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    "</body>",
    () =>
      '<template id="license">' +
      read("lucide.txt").replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
      "</template></body>",
  );
if (!page.includes('id="frames-source"') || page.includes("/assets/"))
  throw Error("Portable build incomplete");
writeFileSync("dist/GetDhikr.html", page);
