// Scratch-pad ink of a set that's still in progress survives a reload (task 132304, Dec 13 2026).
// Paper homework in the app: draw on Q1 and Q2, reload mid-set (no Exit), Continue: both pads still show the strokes;
// the progress record holds no strokes; finishing the set removes the draft ink keys and queues the ink for upload.
// Usage: PW=<playwright-core dir> node tools/test_ink_draft.cjs http://127.0.0.1:8765/
const { chromium } = require(process.env.PW || "playwright-core");
const fs = require("fs");
const BASE = process.argv[2] || "http://127.0.0.1:8765/";
const CHROME = process.env.CHROME || fs.readdirSync(process.env.HOME + "/.cache/ms-playwright").filter((d) => /^chromium-\d+/.test(d))
  .map((d) => `${process.env.HOME}/.cache/ms-playwright/${d}/chrome-linux64/chrome`)[0];
const checks = []; const ok = (name, v, info = "") => { checks.push({ name, ok: !!v, info }); };
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.route(/\/api\//, (r) => r.fulfill({ status: 204, body: "" }));
  await p.goto(BASE); await p.evaluate(() => localStorage.clear());
  await p.evaluate(async () => {
    const S = await import("/js/store.js"); const d = await (await fetch("/demo/paper-demo.json")).json();
    const st = S.create("Ink draft test"); st.assigned = { kind: "paper", title: d.title, at: 1765650000000, items: d.items.slice(0, 3) }; S.persist();
  });
  await p.goto(BASE); await p.waitForTimeout(800);
  const draw = async (yOff) => {
    const box = await p.locator("canvas.sp-canvas").boundingBox();
    await p.mouse.move(box.x + 30, box.y + yOff); await p.mouse.down();
    for (let i = 1; i <= 20; i++) await p.mouse.move(box.x + 30 + i * 8, box.y + yOff + (i % 3));
    await p.mouse.up();
  };
  const count = () => p.locator(".sp-count").innerText();
  const inked = () => p.evaluate(() => { const c = document.querySelector("canvas.sp-canvas"), x = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i + 3] > 0 && x[i] < 200) n++; return n; });
  await p.getByText("Do your homework here").click(); await p.waitForTimeout(500);
  // pen mode (the pad may default to typed on some devices)
  await p.locator('[data-mode="ink"]').click();
  await draw(40); await draw(100);
  const q1 = await count(); ok("Q1 has 2 lines drawn", /2/.test(q1), q1);
  await p.locator("#next").click(); await p.waitForTimeout(300);
  await draw(40);
  await p.waitForTimeout(1800); // debounce save, no move: simulates a tab killed right after writing
  const keys = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("satori.ink.draft.")));
  ok("draft ink keys for Q1 and Q2", keys.length === 2, keys.join(","));
  const blob = await p.evaluate(() => localStorage.getItem("satori.v1"));
  ok("progress record has no strokes", !/strokes/.test(blob));
  await p.reload(); await p.waitForTimeout(800);
  await p.getByText("Continue your homework").click(); await p.waitForTimeout(500);
  const q2 = await count(); const px2 = await inked();
  ok("after reload, Q2 pad shows its line", /1/.test(q2) && px2 > 20, `${q2} px=${px2}`);
  await p.locator("#back").click(); await p.waitForTimeout(300);
  const q1b = await count(); const px1 = await inked();
  ok("after reload, Q1 pad shows its 2 lines", /2/.test(q1b) && px1 > 40, `${q1b} px=${px1}`);
  const blob2 = await p.evaluate(() => localStorage.getItem("satori.v1"));
  ok("progress record still has no strokes after resume + move", !/strokes/.test(blob2));
  // erase Q1 fully, move, reload: the key must go away (no ghost ink)
  await p.locator('[data-act="clear"]').click(); await p.locator("#next").click(); await p.waitForTimeout(300);
  const keys2 = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("satori.ink.draft.")));
  ok("cleared pad removes its draft key", keys2.length === 1, keys2.join(","));
  // finish: answer everything, submit
  for (let i = 0; i < 6; i++) {
    const c = p.locator(".choice").first(); if (await c.count()) await c.click(); else { const s = p.locator("#spr"); if (await s.count()) await s.fill("1"); }
    const nx = p.locator("#next"); if (!(await nx.count())) break;
    await nx.click(); await p.waitForTimeout(250);
  }
  const sub = p.locator("button", { hasText: /submit|finish|turn in/i }).first();
  if (await sub.count()) { await sub.click(); await p.waitForTimeout(800); }
  const after = await p.evaluate(() => ({ drafts: Object.keys(localStorage).filter((k) => k.startsWith("satori.ink.draft.")).length,
    q: JSON.parse(localStorage.getItem("satori.inkq") || "[]"), ink: Object.keys(localStorage).filter((k) => /^satori\.ink\.[^d]/.test(k)) }));
  ok("finished: draft ink keys removed", after.drafts === 0, JSON.stringify(after));
  ok("finished: Q2 ink saved under the session and queued", after.ink.length >= 1 && after.q.length >= 1, JSON.stringify(after));
  ok("no page errors", !errors.length, errors.join(" | "));
  await b.close();
  for (const c of checks) console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name}${c.info ? "  (" + c.info + ")" : ""}`);
  const bad = checks.filter((c) => !c.ok).length; console.log(`${checks.length - bad}/${checks.length}`); process.exit(bad ? 1 : 0);
})();
