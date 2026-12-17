import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  p.on("pageerror", (err) => console.error(err));
  await p.goto(
    process.env.APP_URL || new URL("../FrameWise.html", import.meta.url).href,
  );
  for (const key of ["quick", "rowing", "tutorial", "route", "sort"]) {
    if (key === "rowing") await p.click("[data-demo=rowing]");
    else if (key !== "quick") await p.selectOption("#sample", key);
    await p.waitForSelector("#status.done");
    await p.waitForFunction(
      () => document.querySelector("video").readyState >= 2,
    );
    if (!["quick", "rowing"].includes(key)) await p.click("#compare");
    await p.evaluate(() => (document.querySelector("video").currentTime = 5));
    await p.waitForFunction(
      () =>
        document.querySelector("video").currentTime === 5 &&
        !document.querySelector("video").seeking,
    );
    await p.screenshot({ path: "/tmp/clearshow/" + key + "-screen.png" });
    await p.click("#files summary");
    const event = p.waitForEvent("download");
    await p.click("#downloadAudio");
    assert.equal((await event).suggestedFilename(), key + ".mp3");
    await p.click("#lab");
    console.log(key, await p.locator("tbody").innerText());
    await p.click("#studio");
  }
} finally {
  await browser.close();
}
