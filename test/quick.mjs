import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 940 } });
  await p.goto(
    process.env.APP_URL || new URL("../FrameWise.html", import.meta.url).href,
  );
  const studio = process.env.SLIDES ? p.frameLocator("iframe") : p;
  if (process.env.SLIDES) await p.locator("#stage .demo .pill").click();
  await studio.locator("#status.done").waitFor();
  const v = studio.locator("video");
  await v.evaluate(async (v) => {
    if (v.readyState < 2)
      await new Promise((r) =>
        v.addEventListener("loadeddata", r, { once: true }),
      );
  });
  assert.ok(Math.abs((await v.evaluate(v=>v.duration))-24)<0.1);
  const path = [];
  for (const t of [0.2, 4.1, 8.1, 12.1, 16.1, 20.1]) {
    await v.evaluate(
      (v, t) =>
        new Promise((resolve) => {
          v.addEventListener(
            "seeked",
            () => requestAnimationFrame(() => resolve(true)),
            { once: true },
          );
          v.currentTime = t;
        }),
      t,
    );
    await p.waitForTimeout(100);
    path.push(await studio.locator("#location").textContent());
    if (!process.env.SLIDES)
      await p.screenshot({ path: "/tmp/fwdeck/demo" + Math.floor(t) + ".png" });
  }
  console.log(path);
  assert.equal(
    await studio.locator("#compare").getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(
    path.map((p) => p.split(" ")[0]),
    ["Top", "Bottom", "Bottom", "Top", "Top", "Top"],
  );
} finally {
  await browser.close();
}
