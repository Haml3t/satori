// Bluebook score import e2e (headless Chromium, static server is enough):
// manual-entry validation, PDF prefill from a SYNTHETIC practice score report (made here with Chrome's page.pdf,
// laid out like the public sample reports; no real student data), Score Details paste on a synthetic table,
// persistence across reload, dashboard display, recommender boost, delete, and screenshots (desktop + iPad, light + dark).
// Usage: PW=.../playwright-core CHROME=.../chrome node tools/e2e_bluebook.cjs [baseUrl] [shotDir]
const { chromium } = require(process.env.PW || "playwright-core");
const fs = require("fs");
const path = require("path");
const BASE = (process.argv[2] || "http://127.0.0.1:8765/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-bluebook-shots";
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info }); if (!cond) throw new Error(`FAIL ${name} ${info}`); };

// Synthetic report, same labels and two-column layout as College Board's practice score report PDF.
const REPORT_HTML = `<!DOCTYPE html><html><head><style>body{font:12px Arial;margin:30px} .cols{display:flex;gap:30px} .col{flex:1} h1{font-size:20px} .big{font-size:40px;font-weight:bold} .k{color:#555}</style></head><body>
<h1>Your Practice Score Report</h1><p>Name: Sample Student</p><p>This practice score report is provided by College Board for your personal use to help you prepare for test day. (Synthetic test document, not a real report.)</p>
<p><b>SAT Practice 8</b> &nbsp; November 22, 2026</p>
<div class="cols"><div class="col"><p class="k">TOTAL SCORE</p><p class="big">1180</p><p>Score Range: 400-1600</p><p class="k">This range reflects the minimum and maximum total score you can get with this assessment.</p></div>
<div class="col"><p class="k">SECTION SCORES</p><p>Reading and Writing</p><p class="big">610</p><p>Score Range: 200-800</p><p>Math</p><p class="big">570</p><p>Score Range: 200-800</p></div>
<div class="col"><p class="k">SCORE DETAILS</p><p>Questions Overview</p><p class="big">70</p><p>Correct Answers</p><p>Total Questions: 98</p><p>Total Incorrect: 28</p>
<div class="cols"><div><p>Reading and Writing</p><p class="big">40</p><p>Correct Answers</p><p>Total Questions: 54</p><p>Incorrect Answers: 14</p></div><div><p>Math</p><p class="big">30</p><p>Correct Answers</p><p>Total Questions: 44</p><p>Incorrect Answers: 14</p></div></div></div></div>
<p class="k">KNOWLEDGE AND SKILLS</p><p>View your performance across the 8 content domains measured on the SAT</p>
<p>Math</p><p>Algebra (35% of test section, 13 - 15 questions)</p><p>Advanced Math (35% of test section, 13 - 15 questions)</p><p>Problem-Solving and Data Analysis (15% of test section, 5 - 7 questions)</p><p>Geometry and Trigonometry (15% of test section, 5 - 7 questions)</p>
</body></html>`;

// Synthetic Score Details copy (Question | Section | Correct Answer | Your Answer | Actions), numbering restarts per module.
function scoreDetails() {
  const A = "ABCD", L = ["Score Details", "SAT Practice 9  December 1, 2026", "Question\tSection\tCorrect Answer\tYour Answer\tActions"];
  for (let i = 1; i <= 27; i++) L.push(`${i}\tReading and Writing\t${A[i % 4]}\t${A[i % 4]}; Correct\tReview`);
  const miss = { 1: [2, 7, 15], 2: [4, 11, 19, 22] };
  for (const m of [1, 2]) for (let i = 1; i <= 22; i++) {
    const c = A[(i + m) % 4], bad = miss[m].includes(i);
    L.push(`${i}\tMath\t${c}\t${bad ? A[(i + m + 1) % 4] : c}; ${bad ? "Incorrect" : "Correct"}\tReview`);
  }
  return L.join("\n");
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  // make the synthetic PDF
  const gen = await browser.newPage();
  await gen.setContent(REPORT_HTML);
  const pdfPath = path.join(OUT, "synthetic-practice-score-report.pdf");
  await gen.pdf({ path: pdfPath, format: "Letter", landscape: true, printBackground: true }); await gen.close();

  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const errors = [], logs = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/desmos|Failed to load resource/i.test(m.text()) && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  await page.route(/desmos\.com/, (r) => r.fulfill({ status: 200, body: "stub", contentType: "text/html" }));
  await page.route(/\/api\/log$/, async (r) => { try { logs.push(...JSON.parse(r.request().postData() || "[]")); } catch {} r.fulfill({ status: 200, body: '{"ok":true}', contentType: "application/json" }); });
  await page.goto(BASE); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForSelector("#new input"); await page.fill("#new input", "BB Test"); await page.click("#new button"); await page.waitForSelector("#bbadd");
  ok("dashboard: empty Bluebook section with add button", (await page.textContent("#bbsec")).includes("Add your score") || (await page.textContent("#bbsec")).includes("Took an official practice test"));

  // ---- 1. manual entry validation
  await page.click("#bbadd"); await page.waitForSelector("#bbf");
  ok("'Test name' field hidden until Other is picked", !(await page.isVisible("#otherwrap")));
  await page.selectOption("#bbtest", "other"); ok("'Test name' field shown for Other", await page.isVisible("#otherwrap")); await page.selectOption("#bbtest", "Practice Test 4");
  await page.click("#bbf button.primary");
  let errs = await page.$$eval("#bberr li", (l) => l.map((x) => x.textContent));
  ok("empty form: errors for all three scores", errs.length >= 3 && errs.some((e) => /total/i.test(e)), errs.join(" | "));
  await page.fill("#bbf [name=total]", "1300"); await page.fill("#bbf [name=rw]", "650"); await page.fill("#bbf [name=math]", "640");
  ok("sum hint shown", /1290/.test(await page.textContent("#sumhint")));
  await page.click("#bbf button.primary");
  errs = await page.$$eval("#bberr li", (l) => l.map((x) => x.textContent));
  ok("total != rw + math rejected", errs.some((e) => /should equal/.test(e)), errs.join(" | "));
  await page.fill("#bbf [name=total]", "1295"); await page.fill("#bbf [name=math]", "645"); await page.click("#bbf button.primary");
  errs = await page.$$eval("#bberr li", (l) => l.map((x) => x.textContent));
  ok("steps of 10 enforced", errs.some((e) => /steps of 10/.test(e)), errs.join(" | "));
  await page.fill("#bbf [name=total]", "1290"); await page.fill("#bbf [name=math]", "850"); await page.click("#bbf button.primary");
  errs = await page.$$eval("#bberr li", (l) => l.map((x) => x.textContent));
  ok("section range enforced", errs.some((e) => /between 200 and 800/.test(e)), errs.join(" | "));
  await page.fill("#bbf [name=date]", "2026-11-01"); await page.selectOption("#bbtest", "Practice Test 6");
  await page.fill("#bbf [name=total]", "1150"); await page.fill("#bbf [name=rw]", "610"); await page.fill("#bbf [name=math]", "540");
  for (const [d, v] of [["H", "5"], ["P", "4"], ["Q", "5"], ["S", "2"]]) await page.selectOption(`#bbf [name=dom_${d}]`, v);
  await page.screenshot({ path: `${OUT}/form-manual-light-desktop.png`, fullPage: true });
  await page.click("#bbf button.primary"); await page.waitForSelector("#bbsec .bb-latest");
  ok("manual entry saved -> dashboard latest", (await page.textContent("#bbsec")).includes("Practice Test 6") && (await page.textContent("#bbsec .bb-scores")).includes("540"));

  // ---- 2. PDF prefill (beta parser) on the synthetic report
  await page.click("#bbadd"); await page.waitForSelector("#bbf");
  await page.click("#pdfbox summary"); await page.setInputFiles("#bbpdf", pdfPath);
  await page.waitForSelector("#pdfmsg.bb-read, #pdfmsg.bad", { timeout: 20000 });
  const pdfMsg = await page.textContent("#pdfmsg");
  const vals = await page.evaluate(() => { const f = document.querySelector("#bbf"); return [document.querySelector("#bbtest").value, f.date.value, f.total.value, f.rw.value, f.math.value]; });
  ok("PDF: fields prefilled", JSON.stringify(vals) === JSON.stringify(["Practice Test 8", "2026-11-22", "1180", "610", "570"]), JSON.stringify(vals) + " " + pdfMsg);
  ok("PDF: shows what was read + not found", /Read from the PDF/.test(pdfMsg) && /domain bars/.test(pdfMsg), pdfMsg);
  ok("PDF: questions-correct note", /Math 30\/44/.test(await page.textContent("#bbextra")));
  await page.screenshot({ path: `${OUT}/form-pdf-light-desktop.png`, fullPage: true });
  await page.selectOption("#bbf [name=dom_S]", "1"); await page.selectOption("#bbf [name=dom_P]", "3");
  await page.click("#bbf button.primary"); await page.waitForSelector("#bbsec .bb-latest");

  // ---- 3. Score Details paste
  await page.click("#bbadd"); await page.waitForSelector("#bbf");
  await page.click("#pastebox summary"); await page.fill("#bbpaste", scoreDetails()); await page.click("#bbread");
  await page.waitForSelector("#pastemsg.bb-read");
  const pm = await page.textContent("#pastemsg");
  ok("paste: 71 rows, math 37/44, modules 1 and 2", /Read 71 questions/.test(pm) && /Math 37\/44/.test(pm) && /modules 1 and 2/.test(pm), pm);
  ok("paste: says per-skill mapping isn't available", /isn't available/.test(pm), pm);
  const pv = await page.evaluate(() => { const f = document.querySelector("#bbf"); return [document.querySelector("#bbtest").value, f.date.value]; });
  ok("paste: test + date picked up from the page header", JSON.stringify(pv) === '["Practice Test 9","2026-12-01"]', JSON.stringify(pv));
  await page.fill("#bbf [name=total]", "1240"); await page.fill("#bbf [name=rw]", "630"); await page.fill("#bbf [name=math]", "610");
  await page.screenshot({ path: `${OUT}/form-paste-light-desktop.png`, fullPage: true });
  await page.click("#bbf button.primary"); await page.waitForSelector("#bbsec .bb-latest");

  // ---- 4. persistence + dashboard
  await page.reload(); await page.waitForSelector("#bbsec .bb-latest");
  const saved = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("satori.v1")).students)[0].bluebook);
  ok("persisted: 3 entries sorted by date", saved.length === 3 && saved.map((e) => e.test).join() === "Practice Test 6,Practice Test 8,Practice Test 9", saved.map((e) => e.test).join());
  ok("persisted: sources + questions", saved.map((e) => e.source).join() === "manual,pdf,paste" && saved[2].questions.length === 71 && saved[1].correct.math === 30);
  const dash = await page.textContent("#bbsec");
  ok("dashboard: latest + trend + missed list", dash.includes("Practice Test 9") && dash.includes("540 → 570 → 610") && /M1 #2, M1 #7, M1 #15, M2 #4/.test(dash) && !!(await page.$("#bbsec svg.bb-trend")), dash.slice(0, 300));
  ok("dashboard: math delta +40", (await page.textContent("#bbsec .bb-scores .m")).includes("+40"));
  ok("dashboard: domain bars from the latest test that has them (PT8)", dash.includes("domain bars from Practice Test 8") && (await page.$$("#bbsec .bb-doms tr:last-child .bb-segs i.on")).length === 1);
  ok("score estimate shows latest Bluebook math", /latest Bluebook math: 610/.test(await page.textContent(".stat.big")));
  const pri = await page.evaluate(async () => { const M = await import("./js/model.js"); const S = await import("./js/store.js"); return M.priorities(S.current()).slice(0, 5).map((p) => [p.skill, +p.bluebook.toFixed(2)]); });
  ok("recommender: geometry (band 1 on PT8) leads", pri.slice(0, 4).every(([k, b]) => k.startsWith("S.") && b > 0.4), JSON.stringify(pri));
  ok("recommended-set label names a geometry skill", /Area|Lines|triangles|Circles|trig/i.test(await page.textContent("[data-go=focus] small")));
  for (let i = 0; i < 40 && logs.filter((l) => l.kind === "bluebook_add").length < 3; i++) await page.waitForTimeout(150); // queue flushes ~2 s after load
  const bl = logs.filter((l) => l.kind === "bluebook_add");
  ok("log: bluebook_add events", bl.length === 3 && bl[2].data.mathRows === 44 && bl[2].data.mathMissed.length === 7, JSON.stringify(bl.map((l) => l.data.test)));

  // ---- 5. screenshots: dashboard + form, desktop/iPad x light/dark
  for (const theme of ["light", "dark"]) for (const [w, h, tag] of [[1366, 900, "desktop"], [820, 1180, "ipad"]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((t) => localStorage.setItem("satori.theme", t), theme); await page.reload(); await page.waitForSelector("#bbsec .bb-latest");
    await page.click("#bbsec .bb-more summary");
    await page.locator("#bbsec").screenshot({ path: `${OUT}/dashboard-${theme}-${tag}.png` });
    await page.screenshot({ path: `${OUT}/dashboard-full-${theme}-${tag}.png`, fullPage: true });
    await page.click("#bbadd"); await page.waitForSelector("#bbf"); await page.click("#pastebox summary");
    await page.screenshot({ path: `${OUT}/form-${theme}-${tag}.png`, fullPage: true });
    await page.click("#bbback"); await page.waitForSelector("#bbsec");
  }

  // ---- 6. delete
  await page.click("#bbsec .bb-more summary"); await page.click("[data-bbdel] >> nth=0"); await page.waitForSelector("#bbsec .bb-latest");
  const after = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("satori.v1")).students)[0].bluebook.map((e) => e.test));
  ok("delete removes the newest row (table is newest first)", after.join() === "Practice Test 6,Practice Test 8", after.join());

  ok("no page errors", errors.length === 0, errors.join(" | "));
  console.log(JSON.stringify({ passed: results.filter((r) => r.pass).length, total: results.length, errors }, null, 1));
  await browser.close();
})().catch((e) => { console.error("E2E FAIL", e.message, JSON.stringify(results.filter((r) => !r.pass))); process.exit(1); });
