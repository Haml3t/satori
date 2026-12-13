// End-to-end smoke test in headless Chromium: create student, take a focus set (answers + scratch ink
// with a simulated pen), take the diagnostic (both modules), check results + dashboard. Screenshots to OUT.
// Usage: node tools/e2e.cjs [baseUrl] [outDir]
const { chromium } = require(process.env.PW || "playwright-core");
const fs = require("fs");
const BASE = process.argv[2] || "http://127.0.0.1:8765/";
const OUT = process.argv[3] || "/tmp/satori-shots";
fs.mkdirSync(OUT, { recursive: true });
const CH = process.env.CHROME;

(async () => {
  const browser = await chromium.launch({ executablePath: CH, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/desmos|Failed to load resource/i.test(m.text()) && errors.push("console: " + m.text()));
  page.route(/desmos\.com/, (r) => r.fulfill({ status: 200, body: "<html><body>desmos stub</body></html>", contentType: "text/html" }));
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });

  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#new input");
  await shot("01-home");
  await page.fill("#new input", "Test Kid");
  await page.click("#new button");
  await page.waitForSelector(".stats");
  await shot("02-dashboard-empty");

  // ---- focus set: answer all, draw 3 lines of ink on q1, type 2 lines on q2, mark guesses
  await page.click("[data-go=focus]");
  await page.waitForSelector(".qhead");
  const n = await page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]);
  for (let i = 0; i < +n; i++) {
    if (i === 0) { // pen strokes on 3 rows
      const box = await page.locator(".sp-canvas").boundingBox();
      for (const row of [40, 100, 160]) {
        await page.mouse.move(box.x + 30, box.y + row); await page.mouse.down();
        for (let k = 1; k < 12; k++) await page.mouse.move(box.x + 30 + k * 12, box.y + row + (k % 3) * 4);
        await page.mouse.up();
      }
      // a lone short mark ("=") on a 4th line must NOT count as a step
      await page.mouse.move(box.x + 100, box.y + 230); await page.mouse.down(); await page.mouse.move(box.x + 115, box.y + 230); await page.mouse.up();
      const cnt = await page.textContent(".sp-count"); const mm = cnt.match(/steps (\d+)\/(\d+)/); if (mm ? +mm[1] !== Math.min(3, +mm[2]) : cnt !== "3 lines") throw new Error("ink line count wrong: " + cnt);
    }
    if (i === 1) { await page.click("[data-mode=type]"); await page.fill(".sp-text", "3x + 5 = 20\n3x = 15\nx = 5"); }
    if (i === 2) await page.click("[data-conf=educated]");
    if (i === 3) await page.click("[data-conf=weak]");
    if (await page.$(".choice")) {
      // answer correctly on even questions using the app's own key (test-only peek), wrong on odd
      await page.click(`.choice >> nth=${i % 4}`);
    } else {
      await page.fill("#spr", i % 2 ? "1" : "999");
    }
    if (i === 0) { await page.click("#flag"); await shot("03-question-ink"); }
    if (i === 1) await shot("04-question-typed");
    if (i === 4 && await page.$("#elimmode")) { await page.click("#elimmode"); await page.click(".x >> nth=1"); await shot("05-eliminator"); }
    await page.click("#next");
    if (await page.$(".fb")) await page.click("#next"); // practice sets: first click = Check answer (instant feedback)
  }
  await page.waitForSelector(".revpage"); await shot("06-review-page");
  await page.click("#next");
  await page.waitForSelector(".rlist"); await shot("07-results");
  await page.click(".rlist .rrow >> nth=0"); await page.waitForSelector(".rdetail"); await shot("08-results-open");
  await page.click("#home"); await page.waitForSelector(".stats"); await shot("09-dashboard-after-focus");

  // ---- tools
  await page.click("[data-go=diagnostic]"); await page.waitForSelector(".qhead");
  await page.click("#calc"); await page.click("#ref"); await shot("10-calc-ref"); await page.click("#close"); await page.click("#calcx");
  await page.click("#nav"); await shot("11-navigator"); await page.click(".grid button >> nth=0");
  // ---- diagnostic: answer all module 1 questions with choice A / "2"
  for (let mod = 1; mod <= 2; mod++) {
    const m = +(await page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]));
    for (let i = 0; i < m; i++) {
      if (await page.$(".choice")) await page.click(".choice >> nth=0"); else await page.fill("#spr", "2");
      await page.click("#next");
    }
    await page.waitForSelector(".revpage"); await page.click("#next");
    if (mod === 1) { await page.waitForSelector("#go"); await shot("12-between-modules"); await page.click("#go"); await page.waitForSelector(".qhead"); }
  }
  await page.waitForSelector(".rlist"); await shot("13-diagnostic-results");
  await page.click("#home"); await page.waitForSelector(".stats"); await shot("14-dashboard-after-diag");
  const summary = await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("satori.v1")); const s = Object.values(st.students)[0];
    return { attempts: s.attempts.length, sessions: s.sessions.map((x) => [x.kind, x.right, x.total, x.route, x.scale]),
      inkKeys: Object.keys(localStorage).filter((k) => k.startsWith("satori.ink")).length,
      first: s.attempts.slice(0, 4).map((a) => [a.skill, a.ok, a.conf, a.shown, a.req, a.pts]) };
  });
  // mobile/tablet layout
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.click("[data-go=wide]"); await page.waitForSelector(".qhead"); await shot("15-tablet-portrait");
  console.log(JSON.stringify({ summary, errors }, null, 1));
  await browser.close();
})().catch((e) => { console.error("E2E FAIL", e); process.exit(1); });
