import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 950 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(e);
  });
  p.setDefaultTimeout(9000);
  await p.goto(
    process.env.APP_URL || new URL("../FrameWise.html", import.meta.url).href,
  );
  await p.waitForSelector("#status.done");
  await p.waitForFunction(
    () => document.querySelector("video").readyState >= 2,
  );
  await p.screenshot({ path: "/tmp/studio.png" });
  await p.click("#next");
  await p.click("#areas");
  await p.click("#compare");
  await p.click("#play");
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 4.1,
  );
  await p.click("#play");
  await p.click("#lab");
  console.log(await p.locator("tbody").innerText());
  await p.click("#forward");
  await p.screenshot({ path: "/tmp/lab.png" });
  await p.click("#studio");
  await p.click("#import");
  await p.setInputFiles("#video", "public/tutorial.webm");
  await p.setInputFiles("#subs", {
    name: "short.srt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "1\n00:00:00,000 --> 00:00:03,000\nHello & world\n\n2\n00:00:41,000 --> 00:00:45,000\nTerminal output",
    ),
  });
  await p.click("#go");
  await p.waitForSelector("dialog", { state: "hidden" });
  assert.equal(await p.locator("#count").innerText(), "2 subtitles");
  await p.click('[data-mode="2"]');
  const download = p.waitForEvent("download");
  await p.click("#export");
  const vtt = readFileSync(await (await download).path(), "utf8");
  assert.match(vtt, /Hello &amp; world/);
  assert.match(vtt, /position:50.00%/);
  const track = await p.evaluate(
    (text) =>
      new Promise((resolve, reject) => {
        const el = document.createElement("track");
        el.kind = "subtitles";
        el.onload = () =>
          resolve(
            Array.from(el.track.cues, (c) => [c.position, c.line, c.text]),
          );
        el.onerror = () => reject(Error("Track rejected"));
        el.src = URL.createObjectURL(new Blob([text], { type: "text/vtt" }));
        document.querySelector("video").append(el);
        el.track.mode = "hidden";
      }),
    vtt,
  );
  assert.equal(track.length, 2);
  assert.equal(track[0][0], 50);
  assert.ok(track[0][1] > 70);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForFunction(
    () => document.querySelectorAll("#ruler span").length <= 6,
  );
  await p.screenshot({ path: "/tmp/mobile.png", fullPage: true });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
