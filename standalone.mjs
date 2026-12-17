import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist" + path, "utf8");
const uri = (file, mime) =>
  "data:" + mime + ";base64," + readFileSync("dist" + file).toString("base64");
const page = read("/index.html")
  .replaceAll("/mark.svg", uri("/mark.svg", "image/svg+xml"))
  .replaceAll("/poster.jpg", uri("/poster.jpg", "image/jpeg"))
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, css) =>
      "<style>" +
      read(css).replace(/\/assets\/[\w-]+\.woff2/g, (f) =>
        uri(f, "font/woff2"),
      ) +
      "</style>",
  )
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, js) => '<script type="module">' + read(js) + "</script>",
  )
  .replace(
    "<body>",
    () => `<body><script>
 const library={};
 for(const [name,data] of Object.entries(${JSON.stringify(Object.fromEntries(["quick", "rowing", "tutorial", "route", "sort"].flatMap((key) => ["webm", "srt", "mp3"].map((ext) => [key + "." + ext, readFileSync("dist/" + key + "." + ext).toString("base64")]))))})){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 library[name]=URL.createObjectURL(new Blob([bytes],{type:{"webm":"video/webm","mp3":"audio/mpeg","srt":"text/plain"}[name.split('.')[1]]}));
 }
 document.body.dataset.library=JSON.stringify(library);
 </script>`,
  );
writeFileSync("FrameWise.html", page);
