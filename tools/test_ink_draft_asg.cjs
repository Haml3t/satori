// Same as test_ink_draft.cjs for a tutor-assigned activity line (draft in st.tutorSets[].lines[].draft, run key a<sid>).
// Usage: PW=<playwright-core dir> node tools/test_ink_draft_asg.cjs http://127.0.0.1:8765/
const { chromium } = require(process.env.PW || "playwright-core");
const fs = require("fs");
const BASE = process.argv[2] || "http://127.0.0.1:8765/";
const CHROME = process.env.CHROME || fs.readdirSync(process.env.HOME + "/.cache/ms-playwright").filter((d) => /^chromium-\d+/.test(d))
  .map((d) => `${process.env.HOME}/.cache/ms-playwright/${d}/chrome-linux64/chrome`)[0];
const checks = []; const ok = (name, v, info = "") => { checks.push({ name, ok: !!v, info }); };
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errors = [];
  p.on("pageerror", (e) => errors.push(e.message)); p.on("dialog", (d) => d.accept());
  await p.route(/\/api\//, (r) => r.fulfill({ status: 204, body: "" }));
  await p.goto(BASE); await p.evaluate(() => localStorage.clear());
  await p.evaluate(async () => {
    const S = await import("/js/store.js");
    const st = S.create("Ink asg test"); st.tutorSets = [{ aid: "local-1", at: Date.now(), title: "Tutor set", note: "", due: null, lines: [{ type: "skill", skill: "H.lin1", n: 3, count: 1 }] }]; S.persist();
  });
  await p.goto(BASE); await p.waitForTimeout(800);
  const draw = async (yOff) => { const box = await p.locator("canvas.sp-canvas").boundingBox();
    await p.mouse.move(box.x + 30, box.y + yOff); await p.mouse.down(); for (let i = 1; i <= 20; i++) await p.mouse.move(box.x + 30 + i * 8, box.y + yOff + (i % 3)); await p.mouse.up(); };
  const inked = () => p.evaluate(() => { const c = document.querySelector("canvas.sp-canvas"), x = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i + 3] > 0 && x[i] < 200) n++; return n; });
  await p.locator("[data-asg]").first().click(); await p.waitForTimeout(500);
  await p.locator('[data-mode="ink"]').click();
  await draw(40); await draw(100);
  await p.waitForTimeout(1800);
  const keys = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("satori.ink.draft.")));
  ok("draft ink key for Q1 (run a<sid>)", keys.length === 1 && /draft\.a/.test(keys[0]), keys.join(","));
  ok("progress record has no strokes", !/strokes/.test(await p.evaluate(() => localStorage.getItem("satori.v1"))));
  await p.reload(); await p.waitForTimeout(800);
  await p.locator("[data-asg]").first().click(); await p.waitForTimeout(500);
  const c = await p.locator(".sp-count").innerText(), px = await inked();
  ok("after reload, Continue shows Q1's 2 lines", /2/.test(c) && px > 40, `${c} px=${px}`);
  ok("no page errors", !errors.length, errors.join(" | "));
  await b.close();
  for (const x of checks) console.log(`${x.ok ? "PASS" : "FAIL"} ${x.name}${x.info ? "  (" + x.info + ")" : ""}`);
  const bad = checks.filter((x) => !x.ok).length; console.log(`${checks.length - bad}/${checks.length}`); process.exit(bad ? 1 : 0);
})();
