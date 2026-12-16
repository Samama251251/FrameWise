import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
const dir = mkdtempSync("/tmp/cc-");
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const font = readFileSync(
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2",
).toString("base64");
const captions = [
  "Let’s implement binary search in Python.",
  "We start with a sorted list of numbers.",
  "Set the left and right boundaries.",
  "Keep searching while the bounds are valid.",
  "Find the middle index using integer division.",
  "Compare the middle value with our target.",
  "If they match, return the index.",
  "If the value is smaller, move left forward.",
  "Otherwise, move the right boundary back.",
  "Return minus one if the search fails.",
  "Let’s search for the number twenty three.",
  "The middle value is twelve.",
  "We can discard the entire left half.",
  "The new middle value is twenty three.",
  "We found our target at index five.",
  "Each step cuts the search space in half.",
];
const code = `def binary_search(arr, target):
    left, right = 0, len(arr) - 1

    while left <= right:
        mid = (left + right) // 2

        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1`.split("\n");
const lines = [0, 0, 1, 3, 4, 6, 7, 9, 11, 13, 0, 4, 9, 6, 7, 13];
let srt = "";
function stamp(i) {
  return new Date(i * 4000).toISOString().slice(11, 23).replace(".", ",");
}
for (let i = 0; i < captions.length; i++) {
  srt +=
    i +
    1 +
    "\n" +
    stamp(i) +
    " --> " +
    stamp(i + 1) +
    "\n" +
    captions[i] +
    "\n\n";
  let run = i >= 10 && i < 15;
  let mid = i >= 13 ? 5 : 3;
  await page.setContent(`<style>@font-face{font-family:jet;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#111621;color:#e3e8fa;font:28px/42px jet}header{background:#202635;display:flex;align-items:center;padding:0 24px;gap:12px;color:#cad2e7;font-size:21px;height:65px}i{border-radius:50%;width:18px;height:18px;background:#ff655e}b{color:#d698ff;font-weight:400}em{color:#ffb170;font-style:normal}u{text-decoration:none;color:#77d6ff}span{display:inline-block;width:64px;color:#626e87;text-align:right;margin-right:34px;font-size:23px}section{white-space:pre;height:42px}aside{position:absolute;top:185px;right:48px;width:505px;background:#1a2131;border:1px solid #343c51;border-radius:20px;padding:32px;font-size:23px}small{display:inline-block;border:2px solid #45516a;border-radius:9px;width:60px;text-align:center;margin:0 4px 0 0;line-height:64px;font-size:26px}footer{position:absolute;bottom:0;background:#0d111b;border-top:2px solid #3c465e;width:100%;padding:16px 38px;height:175px}</style>
 <header><i></i><i style="background:#ffc349"></i><i style="background:#35cf7c"></i><div style="margin:auto;padding-right:75px">binary_search.py</div>▷</header><div style="height:25px"></div>
 ${code
   .map(
     (line, j) =>
       '<section style="background:' +
       (lines[i] == j ? "#23304a" : "") +
       '"><span>' +
       (j + 1) +
       "</span>" +
       line
         .replace(/</g, "&lt;")
         .replace(/\b(def|while|if|return|elif|else)\b/g, "<b>$1</b>")
         .replace(/(binary_search|len)/g, "<u>$1</u>")
         .replace(/\d/g, "<em>$&</em>") +
       (lines[i] == j
         ? '<strong style="border-left:3px solid #9cc9ff"></strong>'
         : "") +
       "</section>",
   )
   .join("")}
 <aside><div style="color:#a7b3cd;margin-bottom:26px">arr <b>=</b> [ &nbsp;] <div style="float:right;color:#5ee3bc">target = 23</div></div>
 ${[2, 5, 8, 12, 16, 23, 38].map((x, j) => '<small style="' + (j == mid ? "background:#5446cb;border-color:#a193ff" : i >= 12 && j <= 3 ? "opacity:.3" : "") + '">' + x + "</small>").join("")}
 <div style="margin-left:${mid * 68 + 12}px;color:#b5a6ff"> ↑<br>mid</div>
 <div style="color:#9eadc5;border-top:1px solid #3c4559;padding-top:18px;margin-top:12px">left = <em>${i >= 12 ? 4 : 0}</em> &nbsp;&nbsp; right = <em>6</em></div></aside>
 ${run ? '<footer><u>TERMINAL</u><br>❯ python binary_search.py<br>Searching for 23 in [2, 5, 8, 12, 16, 23, 38]<br><div style="color:#6edfc0">' + ["Starting search ...", "mid = 3    arr[mid] = 12", "left = 4    right = 6", "mid = 5    arr[mid] = 23", "Target found at index 5"][i - 10] + "</div></footer>" : ""}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: dir + "/" + i + ".png" });
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "flite=voice=slt:text=" + captions[i].replace(/[,’]/g, ""),
    "-af",
    "adelay=150:all=1,apad",
    "-t",
    "4",
    dir + "/" + i + ".wav",
  ]);
}
await browser.close();
writeFileSync("public/tutorial.srt", srt);
writeFileSync(
  dir + "/audio",
  captions.map((_, i) => "file " + i + ".wav").join("\n"),
);
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-framerate",
  "1/4",
  "-i",
  dir + "/%d.png",
  "-f",
  "concat",
  "-i",
  dir + "/audio",
  "-vf",
  "fps=8,format=yuv420p",
  "-c:v",
  "libvpx-vp9",
  "-threads",
  "4",
  "-speed",
  "5",
  "-crf",
  "20",
  "-b:v",
  "0",
  "-c:a",
  "libopus",
  "public/tutorial.webm",
]);
