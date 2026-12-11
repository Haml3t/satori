// Tutor homework e2e (docs/parent-mode.md "Tutor homework") against a local `wrangler dev` with vars DEV_CODE_ECHO=1 and
// TUTOR_EMAILS=tutor-e2e@example.com, or the live site with LIVE=1 (then sign-in codes come from a callback: see below).
// Covers: student signs in + makes a link code; tutor links, opens the student, builds a set in the Assign homework
// form (preview counts), assigns it; student's dashboard shows the button with due date + note; she completes it with
// instant feedback; the tutor page shows "done" + score; withdraw; queueing behind an unfinished paper packet;
// non-tutor parent 403, unlinked tutor 403, signed out 401, bad data 400.
// Usage: PW=.../playwright-core CHROME=.../chrome WDIR=<wrangler dir> node tools/e2e_tutor_assign.cjs http://127.0.0.1:8800/ [shotDir]
const { chromium } = require(process.env.PW || "playwright-core");
const { execSync } = require("child_process");
const fs = require("fs");
const BASE = (process.argv[2] || "http://127.0.0.1:8800/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-tutor-shots";
const WDIR = process.env.WDIR;
fs.mkdirSync(OUT, { recursive: true });
const T = Date.now();
const EM = { kid: `tkid-${T}@example.com`, mom: `tmom-${T}@example.com`, tutor: "tutor-e2e@example.com", kid2: `tkid2-${T}@example.com` };
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info }); if (!cond) throw new Error(`FAIL ${name} ${info}`); };
const sql = (q) => execSync(`npx -y wrangler@4 d1 execute satori-logs --local --json --command ${JSON.stringify(q)}`, { cwd: WDIR, stdio: ["ignore", "pipe", "pipe"] }).toString();

const errors = [];
async function newPage(browser, { width = 1280, height = 900 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/desmos|Failed to load resource/i.test(m.text()) && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  await page.route(/desmos\.com/, (r) => r.fulfill({ status: 200, body: "stub", contentType: "text/html" }));
  return { ctx, page };
}
const call = (page, method, path, body) => page.evaluate(async ([method, path, body]) => {
  const r = await fetch(path, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  let b = null; try { b = await r.json(); } catch {} return { s: r.status, b };
}, [method, path, body || null]);
async function apiSignIn(page, email) {
  const st = await call(page, "POST", "/api/auth/start", { email });
  const v = await call(page, "POST", "/api/auth/verify", { email, code: st.b.dev_code });
  if (v.s !== 200) throw new Error("apiSignIn " + JSON.stringify(v));
  return v.b.user;
}
async function uiSignIn(page, email, formSel = "") {
  await page.fill(`${formSel}#ef input`, email); await page.click(`${formSel}#ef button`);
  await page.waitForSelector("#cf:not([hidden]) input");
  await page.fill("#cf input", await page.getAttribute("#cf input", "data-dev")); await page.click("#cf button");
}
const progress = async (page) => (await call(page, "GET", "/api/progress")).b.data;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  if (WDIR) sql("DELETE FROM auth_rate");

  // 0. signed out: every new route 401
  const anon = await newPage(browser); await anon.page.goto(BASE);
  const s401 = [await call(anon.page, "GET", "/api/assignments"), await call(anon.page, "GET", "/api/tutor/assignments?student=x"),
    await call(anon.page, "POST", "/api/tutor/assign", { student_id: "x", data: {} }), await call(anon.page, "POST", "/api/tutor/withdraw", { id: "x" })];
  ok("signed out: all 4 routes 401", s401.every((r) => r.s === 401), s401.map((r) => r.s).join(","));

  // 1. student signs in, answers nothing yet, makes a link code
  const K = await newPage(browser, { width: 820, height: 1180 });
  await K.page.goto(BASE); await K.page.waitForSelector("#signin"); await K.page.click("#signin");
  await uiSignIn(K.page, EM.kid);
  await K.page.waitForSelector("#nf"); await K.page.fill("#nf input", "Cece Test"); await K.page.click("#nf button"); await K.page.waitForSelector(".stats");
  const kidId = (await call(K.page, "GET", "/api/me")).b.user.id;
  ok("student: no hw button yet", !(await K.page.$("[data-go=hw]")));
  ok("student: /api/assignments empty", (await call(K.page, "GET", "/api/assignments")).b.assignments.length === 0);
  const code1 = (await call(K.page, "POST", "/api/link/code")).b.code;

  // 2. tutor signs in on the parent page, links, opens the student
  const TU = await newPage(browser);
  await TU.page.goto(BASE); await TU.page.waitForSelector("#parentlink"); await TU.page.click("#parentlink");
  await TU.page.waitForSelector(".pv #ef"); await uiSignIn(TU.page, EM.tutor);
  await TU.page.waitForSelector("#lf"); await TU.page.fill("#lf input", code1); await TU.page.click("#lf button");
  await TU.page.waitForSelector("#asgnew");
  ok("tutor view: Assign homework button + tutor note", (await TU.page.textContent(".pv")).includes("Tutor view: you can assign homework"));
  ok("tutor view: nothing assigned yet", (await TU.page.textContent("#tutorhw")).includes("Nothing assigned from here yet"));

  // 3. build a set in the form
  await TU.page.click("#asgnew"); await TU.page.waitForSelector("#af");
  ok("form: no Auto difficulty", !(await TU.page.$("#af [name=auto]")) && (await TU.page.$$("#af [name=df]")).length === 3);
  await TU.page.check('#af [name=sk][value="H.lin1"]'); await TU.page.check('#af [name=sk][value="H.sys"]');
  await TU.page.check('#af [name=df][value="E"]'); await TU.page.uncheck('#af [name=df][value="H"]'); // E + M
  await TU.page.fill("#af [name=n]", "6"); await TU.page.dispatchEvent("#af [name=n]", "change");
  await TU.page.fill("#af [name=title]", "Week 4: linear equations + systems");
  await TU.page.fill("#af [name=note]", "Show every step.");
  await TU.page.fill("#af [name=due]", "2026-12-18");
  const prev = await TU.page.textContent("#aprev");
  ok("preview: 6 questions, both skills, E+M counts", /6 questions/.test(prev) && /Linear equations in one variable: 3 \(Easy \d, Medium \d\)/.test(prev) && /Systems of two linear equations in two variables: 3/.test(prev), prev.replace(/\s+/g, " "));
  await TU.page.screenshot({ path: `${OUT}/tutor-assign-form.png`, fullPage: true });
  await TU.page.click("#asgo"); await TU.page.waitForSelector(".asg-list");
  const row1 = await TU.page.textContent(".asg-list tbody tr");
  ok("tutor list: assigned row, status sent", row1.includes("Week 4: linear equations + systems") && row1.includes("6 questions") && row1.includes("2026-12-18") && row1.includes("sent"), row1);
  const tl = (await call(TU.page, "GET", `/api/tutor/assignments?student=${kidId}`)).b.assignments;
  ok("api: stored items are {tpl, diff} E/M only", tl.length === 1 && tl[0].data.items.length === 6 && tl[0].data.items.every((x) => Object.keys(x).join() === "tpl,diff" && ["E", "M"].includes(x.diff)), JSON.stringify(tl[0].data.items));
  const aid1 = tl[0].id;

  // 4. student: reload -> button with title, due, note; not written into progress until her app applies it
  await K.page.reload(); await K.page.waitForSelector("[data-go=hw]");
  const btn = await K.page.textContent("[data-go=hw]");
  ok("student: hw button with title, 6 questions, due date, note", btn.includes("Week 4: linear equations + systems") && btn.includes("6 questions") && /due \w+, Dec 18/.test(btn) && btn.includes("Show every step."), btn);
  await K.page.screenshot({ path: `${OUT}/student-dashboard-hw.png`, fullPage: true });
  await K.page.waitForTimeout(2500);
  const p1 = await progress(K.page);
  ok("student progress synced with st.assigned (aid, kind hw, due)", p1.assigned?.aid === aid1 && p1.assigned.kind === "hw" && p1.assigned.due === "2026-12-18" && p1.seenAssign?.includes(aid1));

  // 5. she does it: instant feedback per question
  await K.page.click("[data-go=hw]"); await K.page.waitForSelector(".qhead");
  const n = +(await K.page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]));
  ok("hw set has 6 questions", n === 6, String(n));
  let sawFb = 0;
  for (let i = 0; i < n; i++) {
    if (await K.page.$(".choice")) await K.page.click(`.choice >> nth=${i % 4}`); else await K.page.fill("#spr", "2");
    await K.page.click("#next"); // Check answer
    if (await K.page.$(".fb")) sawFb++;
    await K.page.click("#next"); // Next
  }
  ok("instant feedback on every hw question", sawFb === n, `${sawFb}/${n}`);
  await K.page.waitForSelector(".revpage"); await K.page.click("#next");
  await K.page.waitForSelector(".rlist"); await K.page.click("#home"); await K.page.waitForSelector(".stats");
  ok("student: button now says done", (await K.page.textContent("[data-go=hw]")).includes("done"));
  await K.page.waitForTimeout(2500);
  const p2 = await progress(K.page);
  const ses = p2.sessions.find((x) => x.aid === aid1);
  ok("session tagged with aid, doneAt set", ses && ses.kind === "hw" && ses.total === 6 && p2.assigned.doneAt);

  // 6. tutor sees done + score
  await TU.page.reload(); await TU.page.waitForSelector(".asg-list");
  const row2 = await TU.page.textContent(".asg-list tbody tr");
  ok("tutor: done + score", row2.includes("done") && row2.includes(`${ses.right}/6`) && !(await TU.page.$(".asg-list [data-wd]")), row2);
  await TU.page.screenshot({ path: `${OUT}/tutor-done.png`, fullPage: true });

  // 7. second assignment, then withdraw -> disappears from her dashboard
  const a2 = await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: { title: "Extra", items: [{ tpl: tl[0].data.items[0].tpl, diff: "M" }] } });
  ok("assign via api 200", a2.s === 200 && a2.b.id);
  await K.page.reload(); await K.page.waitForSelector("[data-go=hw]");
  ok("student: newer assignment replaces the done one", (await K.page.textContent("[data-go=hw]")).includes("Extra"));
  await K.page.waitForTimeout(2500);
  await TU.page.reload(); await TU.page.waitForSelector(".asg-list [data-wd]");
  ok("tutor: second shows on her dashboard", (await TU.page.textContent(".asg-list tbody tr")).includes("on her dashboard"));
  await TU.page.click(".asg-list [data-wd]"); await TU.page.waitForFunction(() => /withdrawn/.test(document.querySelector(".asg-list tbody tr").textContent));
  await K.page.reload(); await K.page.waitForSelector(".stats"); await K.page.waitForTimeout(800);
  ok("student: withdrawn set gone (first stays done in history)", !(await K.page.$("[data-go=hw]")) || !(await K.page.textContent("[data-go=hw]")).includes("Extra"));
  await K.page.waitForTimeout(2500);
  ok("student: withdrawn not re-applied, older one not resurrected", !(await progress(K.page)).assigned);

  // 8. unfinished paper packet is never replaced: new set queues as a second button
  await K.page.evaluate(async () => {
    const S = await import("/js/store.js"); const st = S.current();
    st.assigned = { kind: "paper", title: "Paper packet", at: Date.now(), items: [{ id: "x1", skill: "H.lin1", diff: "M", fmt: "spr", stem: "1+1?", accepted: ["2"] }] };
    S.persist();
  });
  await K.page.waitForTimeout(2500);
  await new Promise((r) => setTimeout(r, 20));
  await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: { title: "After the packet", due: "2026-12-20", items: [{ tpl: tl[0].data.items[0].tpl, diff: "E" }] } });
  await K.page.reload(); await K.page.waitForSelector("[data-go=hw]");
  const p3dash = await K.page.textContent(".actions");
  ok("paper kept + new set as second button", p3dash.includes("Do your homework here") && (await K.page.textContent("[data-go=hw]")).includes("After the packet"));
  await K.page.waitForTimeout(2500);
  const p3 = await progress(K.page);
  ok("queued in st.assignedNext", p3.assigned.kind === "paper" && p3.assignedNext?.title === "After the packet");
  await K.page.screenshot({ path: `${OUT}/student-paper-plus-hw.png`, fullPage: true });

  // 9. permissions: parent (non-tutor) 403, unlinked tutor 403, student 403, bad data 400, foreign withdraw 404
  const code2 = (await call(K.page, "POST", "/api/link/code")).b.code;
  const P = await newPage(browser); await P.page.goto(BASE); await apiSignIn(P.page, EM.mom);
  ok("parent links", (await call(P.page, "POST", "/api/parent/link", { code: code2 })).s === 200);
  const good = { title: "x", items: [{ tpl: "a", diff: "M" }] };
  ok("non-tutor parent: assign 403", (await call(P.page, "POST", "/api/tutor/assign", { student_id: kidId, data: good })).s === 403);
  ok("non-tutor parent: list 403", (await call(P.page, "GET", `/api/tutor/assignments?student=${kidId}`)).s === 403);
  ok("non-tutor parent: withdraw 403", (await call(P.page, "POST", "/api/tutor/withdraw", { id: aid1 })).s === 403);
  await P.page.goto(BASE); await P.page.evaluate(() => localStorage.setItem("satori.parentMode", "1")); await P.page.reload();
  await P.page.waitForSelector(".pv .card"); await P.page.click(".pv .card"); await P.page.waitForSelector(".pv-name");
  ok("parent view: no assign UI, read-only homework block", !(await P.page.$("#asgnew")) && (await P.page.textContent(".pv")).includes("Read-only."));
  ok("student can't use tutor routes", (await call(K.page, "POST", "/api/tutor/assign", { student_id: kidId, data: good })).s === 403);
  // unlinked tutor: link to kid2 only, then try kid
  const K2 = await newPage(browser); await K2.page.goto(BASE); await apiSignIn(K2.page, EM.kid2);
  const kid2Id = (await call(K2.page, "GET", "/api/me")).b.user.id;
  ok("tutor: assign to unlinked student 403", (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kid2Id, data: good })).s === 403);
  ok("tutor: list unlinked 403", (await call(TU.page, "GET", `/api/tutor/assignments?student=${kid2Id}`)).s === 403);
  const bad = async (data) => (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data })).s;
  ok("bad data 400s", (await bad({ title: "", items: good.items })) === 400 && (await bad({ title: "x", items: [] })) === 400
    && (await bad({ title: "x", items: [{ tpl: "a b", diff: "M" }] })) === 400 && (await bad({ title: "x", items: [{ tpl: "a", diff: "X" }] })) === 400
    && (await bad({ title: "x", due: "next week", items: good.items })) === 400 && (await bad({ title: "x", items: Array(45).fill(good.items[0]) })) === 400);
  ok("oversized body 413", (await bad({ title: "x", note: "n".repeat(20000), items: good.items })) === 413);
  ok("withdraw unknown id 404", (await call(TU.page, "POST", "/api/tutor/withdraw", { id: "nope" })).s === 404);
  // revoked tutor link -> 403
  await call(TU.page, "POST", "/api/link/revoke", { student_id: kidId });
  ok("tutor unlinked after revoke: 403", (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: good })).s === 403);
  ok("student still sees assignments list", (await call(K.page, "GET", "/api/assignments")).b.assignments.length === 3);

  ok("no page errors", errors.length === 0, errors.join(" | "));
  console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name}${r.info ? " (" + r.info + ")" : ""}`), passed: results.filter((r) => r.pass).length, errors, ids: { kidId, kid2Id } }, null, 1));
  await browser.close();
})().catch((e) => { console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name} ${r.info}`), errors }, null, 1)); console.error("E2E TUTOR FAIL", e.message); process.exit(1); });
