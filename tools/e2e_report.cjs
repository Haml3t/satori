// "Report a problem" + seed-logging e2e against a local `wrangler dev --local` (see tools/e2e_parent.cjs for the setup).
// Covers: report button on every question of a set (runner) and on every reviewed question (results); the form needs a
// kind; a report lands in the LOCAL D1 `reports` table with template/seed/difficulty/stem/choices/kind/note/given/session;
// template+seed+difficulty rebuild the exact item (tools/regen_item.mjs: same id, stem, choices); every served item in the
// event log (session_start, answer, session_end, module_start for the diagnostic's module 2) carries tpl+seed+diff and
// rebuilds to the logged id; API validation (bad kind, missing item, oversize -> 400/413, cross-origin -> 403);
// per-IP rate limit (20/hour -> 429); no read endpoint (GET -> 404). Also: the button on the diagnostic (both modules),
// full section, a tutor-assigned run, in-app homework and the paper-entry screen (#demo-paper); the general Feedback
// dialog on home, dashboard, builder, settings, runner footer, results, supporter sign-in; general rows (type general,
// screen/version/ua/viewport, no email unless ticked; signed in + ticked -> the session's email); general validation.
// Usage: PW=.../playwright-core CHROME=.../chrome WDIR=<wrangler dir> node tools/e2e_report.cjs http://127.0.0.1:8799/ [shotDir]
const { chromium } = require(process.env.PW || "playwright-core");
const { execSync, execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const BASE = (process.argv[2] || "http://127.0.0.1:8799/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-report-shots";
const WDIR = process.env.WDIR;
const ROOT = path.join(__dirname, "..");
fs.mkdirSync(OUT, { recursive: true });
const NAME = `RTest ${Date.now()}`;
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info: String(info).slice(0, 300) }); if (!cond) throw new Error(`FAIL ${name} ${info}`); };
const sql = (q) => { if (!WDIR) throw new Error("WDIR not set");
  const out = execSync(`npx wrangler d1 execute satori-logs --local --json --command ${JSON.stringify(q)}`, { cwd: WDIR, stdio: ["ignore", "pipe", "pipe"] }).toString();
  return JSON.parse(out)[0].results; };
const regen = (tpl, diff, seed) => JSON.parse(execFileSync("node", [path.join(ROOT, "tools/regen_item.mjs"), tpl, diff, seed, "--json"], { cwd: ROOT }).toString());

const errors = [];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/desmos|Failed to load resource/i.test(m.text()) && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  await page.route(/desmos\.com/, (r) => r.fulfill({ status: 200, body: "stub", contentType: "text/html" }));
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
  const call = (method, p, body, headers = {}) => page.evaluate(async ([method, p, body, headers]) => {
    const r = await fetch(p, { method, headers: { ...(body != null ? { "content-type": "application/json" } : {}), ...headers }, body: body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    let b = null; try { b = await r.json(); } catch {} return { s: r.status, b };
  }, [method, p, body ?? null, headers]);

  sql("DELETE FROM auth_rate WHERE k LIKE 'rp:%'");
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.fill("#new input", NAME); await page.click("#new button"); await page.waitForSelector(".stats");

  // ---- runner: a report button on every question
  await page.click("[data-go=focus]"); await page.waitForSelector(".qhead");
  const n = +(await page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]));
  const served = []; let r;
  for (let i = 0; i < n; i++) {
    ok(`runner q${i + 1} has report button`, await page.$("#report"));
    if (await page.$(".choice")) await page.click(`.choice >> nth=${i % 4}`); else await page.fill("#spr", "3");
    if (i < n - 1) { await page.click("#next"); if (await page.$(".fb")) await page.click("#next"); } // instant feedback: Check, then Next
  }
  // report the last question (answered) from the runner
  await page.click("#report"); await page.waitForSelector("#rpmodal #rpf");
  await shot("01-report-form");
  await page.click("#rpsend"); // no kind chosen: the browser's required check blocks the send
  ok("form needs a kind", (await page.textContent("#rpmsg")) === "" && !(await page.$("#rpmodal #rpok")));
  await page.check("#rpmodal input[value=answer_key]");
  await page.fill("#rpmodal textarea", "e2e: I think the key is wrong");
  await page.click("#rpsend"); await page.waitForSelector("#rpmodal #rpok");
  await shot("02-report-sent");
  await page.click("#rpok");
  ok("button shows reported", (await page.textContent("#report")).includes("Reported"));
  const rows1 = sql(`SELECT * FROM reports WHERE student = '${NAME}' ORDER BY id`);
  ok("runner report stored", rows1.length === 1, JSON.stringify(rows1).slice(0, 200));
  const r1 = rows1[0];
  ok("runner report fields", r1.kind === "answer_key" && r1.note === "e2e: I think the key is wrong" && r1.place === "test" && r1.item_id && r1.stem && r1.difficulty && r1.session && r1.student_id && r1.given != null, JSON.stringify({ ...r1, passage: undefined }));
  if (r1.template) {
    const it = regen(r1.template, r1.difficulty, r1.seed);
    ok("runner report rebuilds exactly", it.id === r1.item_id && it.stem === r1.stem && JSON.stringify(it.choices || null) === (r1.choices ?? "null") && (it.passage || null) === r1.passage,
      `${it.id} vs ${r1.item_id}`);
    ok("answer_key matches regenerated key", r1.answer_key === JSON.stringify(it.fmt === "mcq" ? it.answer : it.accepted));
  }

  // phone width: the header row with Mark for Review + ABC + Report must not overflow, and the form must fit
  await page.setViewportSize({ width: 390, height: 844 });
  const ov = await page.evaluate(() => { const q = document.querySelector(".qhead"), b = document.querySelector("#report").getBoundingClientRect();
    return { over: q.scrollWidth > q.clientWidth + 1, right: b.right, vw: innerWidth }; });
  ok("390px: report button visible, no header overflow", !ov.over && ov.right <= ov.vw, JSON.stringify(ov));
  await page.click("#report"); await page.waitForSelector("#rpmodal #rpf");
  const fw = await page.evaluate(() => { const m = document.querySelector("#rpmodal .modal-in").getBoundingClientRect(); return m.left >= 0 && m.right <= innerWidth; });
  ok("390px: form fits", fw); await shot("01b-report-form-390");
  await page.click("#rpcancel"); ok("cancel closes the form", !(await page.$("#rpmodal")));
  ok("390px: fixed Feedback button hidden in the runner (footer link instead)", !(await page.isVisible("#fbbtn")) && await page.isVisible("#fblink"));
  await shot("04-question-report-button-390");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.click("#next"); if (await page.$(".fb")) await page.click("#next");
  await page.waitForSelector(".revpage"); await page.click("#next");
  await page.waitForSelector(".rlist");
  // ---- results: a report button on every reviewed question
  const nrow = await page.$$eval(".rlist .rrow", (b) => b.length);
  ok("review: every question listed (each opens with a report button)", nrow === n, `${nrow}/${n}`);
  await page.click(".rlist .rrow >> nth=1"); await page.waitForSelector(".rdetail");
  await page.click("[data-rep='1']"); await page.waitForSelector("#rpmodal #rpf");
  await page.check("#rpmodal input[value=figure]"); await page.click("#rpsend"); await page.waitForSelector("#rpmodal #rpok");
  await page.click("#rpok");
  ok("review button shows reported", (await page.textContent("[data-rep='1']")).includes("Reported"));
  const rows2 = sql(`SELECT * FROM reports WHERE student = '${NAME}' ORDER BY id`);
  ok("review report stored", rows2.length === 2 && rows2[1].kind === "figure" && rows2[1].place === "review" && rows2[1].note === null);
  ok("review report links to the event-log session", rows2[1].session === r1.session, `${rows2[1].session} vs ${r1.session}`);
  await shot("03-review-reported");

  // ---- seed logging: every served item in the event log rebuilds to its logged id
  await page.waitForTimeout(800); await page.evaluate(() => import("./js/log.js").then((m) => m.flush())); await page.waitForTimeout(800);
  const evs = sql(`SELECT kind, data FROM events WHERE student = '${NAME}' ORDER BY id`).map((e) => ({ kind: e.kind, data: JSON.parse(e.data) }));
  const start = evs.find((e) => e.kind === "session_start"), end = evs.find((e) => e.kind === "session_end"), answers = evs.filter((e) => e.kind === "answer");
  ok("session_start logged with set seed", start && start.data.set && start.data.items.length === n);
  ok("every served item has tpl+seed+diff", start.data.items.every((x) => !x.id.startsWith("g:") || (x.tpl && x.seed && x.diff)), JSON.stringify(start.data.items.slice(0, 2)));
  ok("answer events carry seed", answers.length >= n - 1 && answers.every((a) => !a.data.id.startsWith("g:") || a.data.seed));
  ok("session_end rows carry seed", end && end.data.rows.every((x) => !x.id.startsWith("g:") || x.seed));
  let rebuilt = 0;
  for (const x of start.data.items.filter((x) => x.tpl)) {
    const it = regen(x.tpl, x.diff, x.seed); ok(`rebuild ${x.id}`, it.id === x.id, it.id); rebuilt++;
    const a = answers.find((e) => e.data.id === x.id); if (a) ok(`rebuild ${x.id} stem == logged stem`, it.stem === a.data.stem);
  }
  ok("rebuilt every generated item", rebuilt > 0, rebuilt);

  // ---- diagnostic: module 2 items are logged too (module_start)
  await page.click("#home"); await page.waitForSelector(".stats");
  await page.click("[data-go=diagnostic]"); await page.waitForSelector(".qhead");
  const m1 = +(await page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]));
  ok("diagnostic module 1 has report button", await page.$("#report"));
  await page.evaluate(() => document.querySelector("#nav").click()); await page.click("#gorev"); await page.click("#next");
  await page.waitForSelector("#go"); await page.click("#go"); await page.waitForSelector(".qhead");
  ok("module 2 runner has report button", await page.$("#report"));
  await page.waitForTimeout(500); await page.evaluate(() => import("./js/log.js").then((m) => m.flush())); await page.waitForTimeout(800);
  const ms = sql(`SELECT data FROM events WHERE student = '${NAME}' AND kind = 'module_start'`).map((e) => JSON.parse(e.data));
  ok("module_start logged for module 2", ms.length === 1 && ms[0].module === 2 && ms[0].items.length > 0 && ms[0].items.every((x) => !x.tpl || x.seed), JSON.stringify(ms).slice(0, 200));
  const x2 = ms[0].items.find((x) => x.tpl); ok("module 2 item rebuilds", regen(x2.tpl, x2.diff, x2.seed).id === x2.id);
  ok("diagnostic module 1 size", m1 === 22, m1);
  await page.click("#quit"); await page.waitForSelector(".stats");

  // ---- full section + tutor-assigned run + in-app homework + paper entry: report button on the question screen
  await page.click("[data-go=full]"); await page.waitForSelector(".qhead");
  ok("full section has report button", await page.$("#report")); await page.click("#quit"); await page.waitForSelector(".stats");
  await page.evaluate(() => { const db = JSON.parse(localStorage.getItem("satori.v1")); const st = db.students[db.current];
    st.tutorSets = [{ aid: "local-rep", title: "Report test", at: Date.now(), lines: [{ type: "wide", count: 1 }] }]; localStorage.setItem("satori.v1", JSON.stringify(db)); });
  await page.reload(); await page.waitForSelector("[data-asg]"); await page.click("[data-asg]"); await page.waitForSelector(".qhead");
  ok("tutor-assigned run has report button", await page.$("#report")); await page.click("#quit"); await page.waitForSelector(".stats");
  { const dp = await ctx.newPage(); dp.on("pageerror", (e) => errors.push("pageerror: " + e.message)); dp.on("dialog", (d) => d.accept());
    await dp.goto(BASE + "#demo-paper"); await dp.waitForSelector("[data-go=paper]");
    await dp.click("[data-go=paper]"); await dp.waitForSelector(".qhead");
    ok("in-app homework has report button", await dp.$("#report")); await dp.click("#quit"); await dp.waitForSelector("#paperbtn");
    await dp.click("#paperbtn"); await dp.waitForSelector(".pgrid"); await dp.click(".pcell >> nth=2"); await dp.waitForSelector("#pedit");
    ok("paper entry: report button on the opened question", await dp.$("#prep"));
    await dp.click("#prep"); await dp.waitForSelector("#rpmodal #rpf"); await dp.check("#rpmodal input[value=typo]");
    await dp.fill("#rpmodal textarea", "e2e paper " + NAME); await dp.click("#rpsend"); await dp.waitForSelector("#rpmodal #rpok"); await dp.click("#rpok");
    ok("paper entry: shows reported", (await dp.textContent("#prep")).includes("Reported"));
    const pr = sql(`SELECT * FROM reports WHERE note = 'e2e paper ${NAME}'`);
    ok("paper entry report stored (place paper)", pr.length === 1 && pr[0].place === "paper" && pr[0].type === "question" && pr[0].screen === "paperMark", JSON.stringify(pr.map((x) => ({ ...x, passage: undefined }))));
    sql(`DELETE FROM reports WHERE note = 'e2e paper ${NAME}'`); await dp.close(); }

  // ---- general Feedback dialog on several pages (signed out)
  const fbOpenClose = async (label, opener = "#fbbtn") => {
    ok(`${label}: Feedback button visible`, await page.isVisible(opener));
    await page.click(opener); await page.waitForSelector("#rpmodal #fbf");
    ok(`${label}: dialog has 4 categories + text`, (await page.$$("#fbf input[name=kind]")).length === 4 && await page.$("#fbf textarea[maxlength='2000']"));
    await page.click("#rpcancel");
  };
  await fbOpenClose("dashboard");
  await page.click("#custombtn"); await page.waitForSelector("#cf"); await fbOpenClose("builder");
  await page.click("#back"); await page.waitForSelector(".stats");
  await page.click("#set"); await page.waitForSelector(".setsec"); await fbOpenClose("settings"); await page.click("#back"); await page.waitForSelector(".stats");
  await page.click(".hist >> nth=0"); await page.waitForSelector(".rlist"); await fbOpenClose("results"); await page.click("#home"); await page.waitForSelector(".stats");
  await page.click("[data-go=focus]"); await page.waitForSelector(".qhead"); await fbOpenClose("runner footer", "#fblink"); await page.click("#quit"); await page.waitForSelector(".stats");
  await page.click("#switch"); await page.waitForSelector("#new"); await fbOpenClose("home");
  await page.click("#parentlink"); await page.waitForSelector(".pv #ef"); await fbOpenClose("supporter sign-in");
  // send one from the supporter sign-in page
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click("#fbbtn"); await page.waitForSelector("#rpmodal #fbf");
  ok("390px: feedback dialog fits", await page.evaluate(() => { const m = document.querySelector("#rpmodal .modal-in").getBoundingClientRect(); return m.left >= 0 && m.right <= innerWidth; }));
  ok("signed out: no include-email box", !(await page.$("#fbf input[name=mail]")));
  await page.check("#fbf input[value=idea]"); await page.fill("#fbf textarea", "e2e general " + NAME);
  await shot("05-feedback-dialog-390");
  await page.click("#rpsend"); await page.waitForSelector("#rpmodal #rpok"); await page.click("#rpok");
  await page.setViewportSize({ width: 1280, height: 900 });
  const g1 = sql(`SELECT * FROM reports WHERE note = 'e2e general ${NAME}'`);
  ok("general report stored", g1.length === 1 && g1[0].type === "general" && g1[0].kind === "idea" && g1[0].item_id === null && g1[0].stem === null, JSON.stringify(g1));
  ok("general report context", /^supporter:signin$/.test(g1[0].screen) && g1[0].version && /HeadlessChrome|Chrome/.test(g1[0].ua || "") && g1[0].viewport === "390x844" && g1[0].email === null && g1[0].uid === null, JSON.stringify(g1[0]));
  // general validation
  r = await call("POST", "/api/report", { type: "general", kind: "idea", note: "  " }); ok("general without text -> 400", r.s === 400, r.s);
  r = await call("POST", "/api/report", { type: "general", kind: "answer_key", note: "x" }); ok("general bad category -> 400", r.s === 400, r.s);
  r = await call("POST", "/api/report", { type: "general", kind: "bug", note: "z".repeat(3000), student: NAME, include_email: true, email: "spoof@example.com" });
  ok("general: 2000-char cap, no email when signed out (body email ignored)", r.s === 200 && sql(`SELECT length(note) AS n, email FROM reports WHERE id = ${r.b.id}`)[0].n === 2000 && sql(`SELECT email FROM reports WHERE id = ${r.b.id}`)[0].email === null);
  // signed in (DEV_CODE_ECHO): include-email box -> the session's email is stored
  { const em = `rtest-${Date.now()}@example.com`;
    const st1 = await call("POST", "/api/auth/start", { email: em }); const v = await call("POST", "/api/auth/verify", { email: em, code: st1.b.dev_code });
    ok("signed in for feedback", v.s === 200, JSON.stringify(v));
    await page.goto(BASE); await page.waitForSelector("#fbbtn");
    await page.click("#fbbtn"); await page.waitForSelector("#fbf input[name=mail]");
    await page.check("#fbf input[value=bug]"); await page.check("#fbf input[name=mail]"); await page.fill("#fbf textarea", "e2e signed " + NAME);
    await page.click("#rpsend"); await page.waitForSelector("#rpmodal #rpok"); await page.click("#rpok");
    const g2 = sql(`SELECT * FROM reports WHERE note = 'e2e signed ${NAME}'`);
    ok("signed in + ticked: email + uid stored", g2.length === 1 && g2[0].email === em && g2[0].uid, JSON.stringify(g2));
    await call("POST", "/api/auth/logout", {});
    sql(`DELETE FROM reports WHERE note = 'e2e signed ${NAME}'`);
    const uid = sql(`SELECT id FROM users WHERE email = '${em}'`)[0]?.id;
    if (uid) { sql(`DELETE FROM sessions WHERE user_id = '${uid}'`); sql(`DELETE FROM progress WHERE user_id = '${uid}'`); sql(`DELETE FROM users WHERE id = '${uid}'`); }
    sql(`DELETE FROM codes WHERE email = '${em}'`); sql("DELETE FROM auth_rate WHERE k NOT LIKE 'rp:%'"); }
  sql(`DELETE FROM reports WHERE note LIKE 'e2e general %' OR note LIKE 'zzzz%'`);

  // ---- API validation
  const good = { item_id: "g:x:M:1", template: "x", seed: "1", difficulty: "M", stem: "s", kind: "typo", student: NAME };
  r = await call("POST", "/api/report", { ...good, kind: "nope" }); ok("bad kind -> 400", r.s === 400, r.s);
  r = await call("POST", "/api/report", { ...good, item_id: "" }); ok("missing item -> 400", r.s === 400, r.s);
  r = await call("POST", "/api/report", "not json"); ok("bad json -> 400", r.s === 400, r.s);
  r = await call("POST", "/api/report", { ...good, note: "x".repeat(200 * 1024) }); ok("oversize -> 413", r.s === 413, r.s);
  r = await call("GET", "/api/report"); ok("no read endpoint", r.s === 404, r.s);
  r = await call("POST", "/api/report", { ...good, note: "y".repeat(5000) }); ok("long note accepted + truncated", r.s === 200, r.s);
  ok("note truncated to 1000", sql(`SELECT length(note) AS n FROM reports WHERE id = ${r.b.id}`)[0].n === 1000);
  const xo = await page.evaluate(async () => (await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status);
  ok("same-origin empty body -> 400", xo === 400, xo);
  // ---- rate limit: 20/hour per IP (3 used so far + 1 truncated note = 4 stored; failed validations don't count)
  const used = sql("SELECT COUNT(*) AS n FROM auth_rate WHERE k LIKE 'rp:%'")[0].n;
  let last = null;
  for (let i = used; i < 20; i++) { last = await call("POST", "/api/report", good); if (last.s !== 200) break; }
  ok("under the limit -> 200", last.s === 200, last.s);
  r = await call("POST", "/api/report", good); ok("21st report in an hour -> 429", r.s === 429, r.s);
  // cross-origin POST is refused by the worker's origin check (before the rate limit)
  const co = execSync(`curl -s -o /dev/null -w '%{http_code}' -X POST -H 'origin: https://evil.example' -H 'content-type: application/json' --data '{}' ${BASE}api/report`).toString();
  ok("cross-origin -> 403", co === "403", co);

  ok("no page errors", errors.length === 0, errors.join(" | "));
  // cleanup local rows
  sql(`DELETE FROM reports WHERE student = '${NAME}'`); sql(`DELETE FROM events WHERE student = '${NAME}'`); sql("DELETE FROM auth_rate WHERE k LIKE 'rp:%'");
  await browser.close();
  if (process.env.VERBOSE) results.forEach((x) => console.log(`${x.pass ? "ok  " : "FAIL"} ${x.name}${x.info ? ` (${x.info})` : ""}`));
  console.log(JSON.stringify({ pass: results.filter((x) => x.pass).length, total: results.length, errors }, null, 1));
})().catch(async (e) => {
  console.log(JSON.stringify({ fatal: e.message, results: results.slice(-5), errors }, null, 1)); process.exit(1);
});
