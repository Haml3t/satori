// Tutor assignments e2e (docs/parent-mode.md "Tutor homework") against a local `wrangler dev` with vars DEV_CODE_ECHO=1
// and TUTOR_EMAILS=tutor-e2e@example.com.
// Covers: student signs in + makes a link code; tutor links and builds an assignment in the form with one line of EVERY
// activity type (topic set x2, build-your-own, skill practice, recommended, mixed review, diagnostic, full section),
// assigns it; a second assignment (recommended set x3) stacks next to it; the student runs every line from her
// dashboard (practice lines with instant feedback, diagnostic/full test-style with 2 modules), sessions carry aid +
// line; reload mid-activity (practice + diagnostic, incl. the module break) resumes the same run; the tutor page shows
// per-line progress, done + scores; withdraw removes the open set; migration of an old single st.assigned /
// st.assignedNext set next to an unfinished paper packet; permissions (parent / unlinked tutor / student 403, signed
// out 401) and strict validation (400/413).
// Usage: PW=.../playwright-core CHROME=.../chrome WDIR=<wrangler dir> node tools/e2e_tutor_assign.cjs http://127.0.0.1:8799/ [shotDir]
const { chromium } = require(process.env.PW || "playwright-core");
const { execSync } = require("child_process");
const fs = require("fs");
const BASE = (process.argv[2] || "http://127.0.0.1:8799/").replace(/\/?$/, "/");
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
const local = (page) => page.evaluate(async () => { const S = await import("/js/store.js"); return JSON.parse(JSON.stringify(S.current())); });
const settle = (page) => page.waitForTimeout(2300); // debounced progress push (1.5 s)

// Answer the current question; returns whether instant feedback showed. Practice: Check answer -> .fb -> Next.
async function answerOne(page, i) {
  if (await page.$(".choice")) await page.click(`.choice >> nth=${i % 4}`); else await page.fill("#spr", "2");
  await page.click("#next");
  const fb = !!(await page.$(".fb"));
  if (fb) await page.click("#next");
  return fb;
}
// Run the rest of the current module up to the review page; returns {n, fb}.
async function runModule(page) {
  let n = 0, fb = 0;
  for (let guard = 0; guard < 60; guard++) {
    if (await page.$(".revpage")) break;
    await page.waitForSelector(".qhead");
    const before = await page.textContent(".navbtn");
    if (await answerOne(page, n)) fb++;
    n++;
    if (await page.$(".revpage")) break;
    await page.waitForFunction((b) => document.querySelector(".revpage") || document.querySelector(".navbtn")?.textContent !== b, before);
  }
  await page.waitForSelector(".revpage");
  return { n, fb };
}
async function finishRun(page) { // review page -> Next -> (module 2 break | results)
  await page.click("#next");
  await page.waitForSelector(".rlist, #go");
}
const btn = (page, aid, line) => `[data-asg="${aid}"][data-line="${line}"]`;
const dash = async (page) => { await page.click("#home"); await page.waitForSelector(".stats"); };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  if (WDIR) sql("DELETE FROM auth_rate");

  // 0. signed out: every route 401
  const anon = await newPage(browser); await anon.page.goto(BASE);
  const s401 = [await call(anon.page, "GET", "/api/assignments"), await call(anon.page, "GET", "/api/tutor/assignments?student=x"),
    await call(anon.page, "POST", "/api/tutor/assign", { student_id: "x", data: {} }), await call(anon.page, "POST", "/api/tutor/withdraw", { id: "x" })];
  ok("signed out: all 4 routes 401", s401.every((r) => r.s === 401), s401.map((r) => r.s).join(","));

  // 1. student signs in, makes a link code
  const K = await newPage(browser, { width: 820, height: 1180 });
  await K.page.goto(BASE); await K.page.waitForSelector("#signin"); await K.page.click("#signin");
  await uiSignIn(K.page, EM.kid);
  await K.page.waitForSelector("#nf"); await K.page.fill("#nf input", "Cece Test"); await K.page.click("#nf button"); await K.page.waitForSelector(".stats");
  const kidId = (await call(K.page, "GET", "/api/me")).b.user.id;
  ok("student: no assignment card yet", !(await K.page.$(".asg-card")));
  const code1 = (await call(K.page, "POST", "/api/link/code")).b.code;

  // 2. tutor links, opens the student
  const TU = await newPage(browser);
  await TU.page.goto(BASE); await TU.page.waitForSelector("#parentlink"); await TU.page.click("#parentlink");
  await TU.page.waitForSelector(".pv #ef"); await uiSignIn(TU.page, EM.tutor);
  await TU.page.waitForSelector("#lf"); await TU.page.fill("#lf input", code1); await TU.page.click("#lf button");
  await TU.page.waitForSelector("#asgnew");
  ok("tutor view: Assign homework button", (await TU.page.textContent(".pv")).includes("Tutor view: you can assign homework"));

  // 3. build an assignment with one line of every type
  await TU.page.click("#asgnew"); await TU.page.waitForSelector("#af");
  const types = await TU.page.$$eval("#ltype option", (o) => o.map((x) => x.value));
  ok("form: activity types = all 7 student activities + more (flagged)", types.join() === "hw,custom,skill,focus,wide,diagnostic,full,more", types.join());
  await TU.page.fill("#af [name=title]", "Week 5: everything");
  await TU.page.fill("#af [name=note]", "Do the topic set twice.");
  await TU.page.fill("#af [name=due]", "2026-12-19");
  // 3a. topic set (the old builder), 4 questions E+M, twice
  await TU.page.selectOption("#ltype", "hw");
  await TU.page.check('#lparams [name=sk][value="H.lin1"]'); await TU.page.check('#lparams [name=sk][value="H.sys"]');
  await TU.page.check('#lparams [name=df][value="E"]'); await TU.page.uncheck('#lparams [name=df][value="H"]');
  await TU.page.fill("#lparams [name=n]", "4"); await TU.page.dispatchEvent("#lparams [name=n]", "change");
  const hwPrev = await TU.page.textContent("#lhwprev");
  ok("topic-set preview: 4 questions, 2 skills", /4 questions/.test(hwPrev) && /Linear equations in one variable: 2/.test(hwPrev) && /Systems of two linear equations in two variables: 2/.test(hwPrev), hwPrev.replace(/\s+/g, " "));
  await TU.page.fill("#lcount", "2"); await TU.page.click("#ladd");
  // 3b. build-your-own: 2 topics, Auto, 3 questions
  await TU.page.selectOption("#ltype", "custom");
  await TU.page.check('#lparams [name=sk][value="Q.pct"]'); await TU.page.check('#lparams [name=sk][value="S.circ"]');
  ok("custom: Auto on by default, E/M/H disabled", await TU.page.isChecked("#lparams [name=auto]") && await TU.page.isDisabled('#lparams [name=df][value="M"]'));
  await TU.page.fill("#lparams [name=n]", "3"); await TU.page.click("#ladd");
  // 3c. skill practice: Circles, 2 questions
  await TU.page.selectOption("#ltype", "skill"); await TU.page.selectOption("#lparams [name=skill]", "S.circ"); await TU.page.fill("#lparams [name=n]", "2"); await TU.page.click("#ladd");
  // 3d-g. no-parameter activities
  for (const t of ["focus", "wide", "diagnostic", "full"]) {
    await TU.page.selectOption("#ltype", t);
    ok(`form: ${t} has no settings`, (await TU.page.textContent("#lparams")).includes("No settings"));
    await TU.page.click("#ladd");
  }
  // add + remove an extra line
  await TU.page.selectOption("#ltype", "wide"); await TU.page.click("#ladd");
  ok("form: 8 lines listed", (await TU.page.$$("#llines li")).length === 8);
  await TU.page.click("#llines li:last-child [data-rm]");
  ok("form: Remove drops a line", (await TU.page.$$("#llines li")).length === 7);
  // validation in the form
  await TU.page.selectOption("#ltype", "custom"); await TU.page.click("#ladd");
  ok("form: custom without topics -> error", (await TU.page.textContent("#lerr")).includes("Pick at least one topic"));
  const prev = (await TU.page.textContent("#aprev")).replace(/\s+/g, " ");
  ok("preview: 7 activities, 8 runs, question total", /7 activities, 8 runs, about \d+ questions/.test(prev) && prev.includes("one button per activity"), prev);
  const listTxt = (await TU.page.textContent("#llines")).replace(/\s+/g, " ");
  ok("lines list names every activity", ["Topic set × 2", "Build-your-own set: Percentages + Circles", "Skill practice: Circles", "Recommended set", "Mixed review", "Diagnostic", "Full math section"].every((x) => listTxt.includes(x)), listTxt);
  await TU.page.screenshot({ path: `${OUT}/tutor-assign-form.png`, fullPage: true });
  await TU.page.click("#asgo"); await TU.page.waitForSelector(".asg-list");
  const tl = (await call(TU.page, "GET", `/api/tutor/assignments?student=${kidId}`)).b.assignments;
  const A1 = tl[0];
  ok("api: stored kind set with 7 strict lines", tl.length === 1 && A1.data.kind === "set" && A1.data.lines.map((l) => `${l.type}:${l.count}`).join() === "hw:2,custom:1,skill:1,focus:1,wide:1,diagnostic:1,full:1"
    && A1.data.lines[0].items.length === 4 && A1.data.lines[0].items.every((x) => Object.keys(x).join() === "tpl,diff" && ["E", "M"].includes(x.diff))
    && JSON.stringify(A1.data.lines[1]) === JSON.stringify({ type: "custom", skills: ["Q.pct", "S.circ"], diffs: [], auto: true, n: 3, count: 1 })
    && JSON.stringify(A1.data.lines[2]) === JSON.stringify({ type: "skill", skill: "S.circ", n: 2, count: 1 }), JSON.stringify(A1.data.lines.map((l) => ({ ...l, items: undefined }))));
  ok("tutor list: row with 7 lines, all 0 done, sent", (await TU.page.textContent(".asg-list tbody tr")).includes("sent") && (await TU.page.$$(".asg-list tbody tr .asg-lines li")).length === 7);
  // 3h. a second assignment (API) stacks: recommended set x3
  const a2 = await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: { title: "Extra recommended", lines: [{ type: "focus", count: 3 }] } });
  ok("assign #2 via api 200", a2.s === 200 && a2.b.id);
  const A2 = a2.b.id;

  // 4. student: both assignments stack on the dashboard
  await K.page.reload(); await K.page.waitForSelector(".asg-card");
  ok("student: 2 assignment cards (stacked)", (await K.page.$$(".asg-card")).length === 2);
  const card1 = (await K.page.textContent(`.asg-card[data-aid="${A1.id}"]`)).replace(/\s+/g, " ");
  ok("card 1: title, due, note, 7 buttons", card1.includes("Week 5: everything") && /due \w+, Dec 19/.test(card1) && card1.includes("Do the topic set twice.") && (await K.page.$$(`.asg-card[data-aid="${A1.id}"] [data-asg]`)).length === 7, card1);
  ok("buttons show progress: Topic set 1 of 2, Recommended set 1 of 3", (await K.page.textContent(btn(K.page, A1.id, 0))).includes("Topic set 1 of 2") && (await K.page.textContent(btn(K.page, A2, 0))).includes("Recommended set 1 of 3"));
  await K.page.screenshot({ path: `${OUT}/student-dashboard-stacked.png`, fullPage: true });
  await settle(K.page);
  const p1 = await progress(K.page);
  ok("progress synced: st.tutorSets has both, seenAssign, no st.assigned", p1.tutorSets?.length === 2 && p1.tutorSets.every((t) => t.lines.every((l) => Array.isArray(l.done))) && p1.seenAssign.includes(A1.id) && p1.seenAssign.includes(A2) && !p1.assigned);

  // 5. topic set run 1: instant feedback, 4 questions, stamped aid + line 0
  await K.page.click(btn(K.page, A1.id, 0)); await K.page.waitForSelector(".qhead");
  ok("topic set: title = assignment title", (await K.page.textContent(".bb-title b")) === "Week 5: everything");
  let r = await runModule(K.page);
  ok("topic set run 1: 4 questions, feedback on each", r.n === 4 && r.fb === 4, JSON.stringify(r));
  await finishRun(K.page); await dash(K.page);
  ok("button now: Topic set 2 of 2 · 1 of 2 done", /Topic set 2 of 2.*1 of 2 done/s.test(await K.page.textContent(btn(K.page, A1.id, 0))));

  // 6. build-your-own: reload mid-run resumes the same items + answers
  await K.page.click(btn(K.page, A1.id, 1)); await K.page.waitForSelector(".qhead");
  ok("custom line: 3 questions, Custom set title", /of 3/.test(await K.page.textContent(".navbtn")) && (await K.page.textContent(".bb-title b")) === "Custom set");
  const stem1 = await K.page.innerHTML(".stem");
  await answerOne(K.page, 0); await K.page.waitForFunction(() => /Question 2/.test(document.querySelector(".navbtn").textContent));
  const stem2 = await K.page.innerHTML(".stem");
  await K.page.reload(); await K.page.waitForSelector(".stats");
  const cont = await K.page.textContent(btn(K.page, A1.id, 1));
  ok("after reload: Continue button with 1 of 3 answered", cont.includes("Continue:") && cont.includes("1 of 3 answered"), cont);
  await K.page.click(btn(K.page, A1.id, 1)); await K.page.waitForSelector(".qhead");
  ok("resume: same question 2", (await K.page.innerHTML(".stem")) === stem2 && /Question 2 of 3/.test(await K.page.textContent(".navbtn")));
  await K.page.click("#back"); await K.page.waitForSelector(".fb");
  ok("resume: question 1 same + still checked (locked feedback)", (await K.page.innerHTML(".stem")) === stem1 && !!(await K.page.$(".choice[disabled], #spr[disabled]")));
  await K.page.click("#next");
  r = await runModule(K.page);
  ok("custom: rest answered with feedback", r.n === 2 && r.fb === 2, JSON.stringify(r));
  await finishRun(K.page); await dash(K.page);
  ok("custom line done (✓ chip)", !(await K.page.$(btn(K.page, A1.id, 1))) && (await K.page.textContent(`.asg-card[data-aid="${A1.id}"]`)).includes("✓ Build-your-own set"));

  // 7. skill practice, recommended, mixed review
  const sizes = {};
  for (const [line, want, title] of [[2, 2, "Circles"], [3, 10, "Recommended set"], [4, 15, "Mixed review"]]) {
    await K.page.click(btn(K.page, A1.id, line)); await K.page.waitForSelector(".qhead");
    const t = await K.page.textContent(".bb-title b"), of = +(await K.page.textContent(".navbtn")).match(/of (\d+)/)[1];
    r = await runModule(K.page); sizes[title] = r;
    // Mixed review uses buildModule(n: 15), which can come out a question short; the line must match the student's own flow
    ok(`${title}: ${want} questions (${of} built), instant feedback, same title as her own`, r.n === of && (of === want || (want === 15 && of >= 13)) && r.fb === of && t === title, `${t} ${of} ${JSON.stringify(r)}`);
    await finishRun(K.page); await dash(K.page);
  }

  // 8. diagnostic: test-style, reload in module 1 and during the module break, resume, finish
  await K.page.click(btn(K.page, A1.id, 5)); await K.page.waitForSelector(".qhead");
  ok("diagnostic: Module 1 title, timer, 22 questions", (await K.page.textContent(".bb-title b")).includes("Module 1") && /of 22/.test(await K.page.textContent(".navbtn")));
  for (let i = 0; i < 3; i++) { ok(`diagnostic q${i + 1}: no instant feedback`, !(await answerOne(K.page, i))); }
  await K.page.waitForTimeout(300);
  await K.page.reload(); await K.page.waitForSelector(".stats");
  ok("diagnostic after reload: Continue, 3 of 22 answered", /Continue: Diagnostic.*3 of 22 answered/s.test(await K.page.textContent(btn(K.page, A1.id, 5))));
  await K.page.click(btn(K.page, A1.id, 5)); await K.page.waitForSelector(".qhead");
  ok("diagnostic resumes at question 4 with time left", /Question 4 of 22/.test(await K.page.textContent(".navbtn")) && /^3[45]:\d\d$/.test(await K.page.textContent("#clock")), await K.page.textContent("#clock"));
  r = await runModule(K.page);
  await finishRun(K.page); await K.page.waitForSelector("#go");
  await K.page.reload(); await K.page.waitForSelector(".stats");
  ok("reload during module break: Continue ... in module 2", /Continue: Diagnostic.*in module 2/s.test(await K.page.textContent(btn(K.page, A1.id, 5))));
  await K.page.click(btn(K.page, A1.id, 5)); await K.page.waitForSelector("#go");
  ok("resume shows the module break", (await K.page.textContent("h2")).includes("Module 1 complete"));
  await K.page.click("#go"); await K.page.waitForSelector(".qhead");
  ok("module 2 starts", (await K.page.textContent(".bb-title b")).includes("Module 2"));
  r = await runModule(K.page);
  ok("module 2: 22 questions, no instant feedback", r.n === 22 && r.fb === 0, JSON.stringify(r));
  await finishRun(K.page);
  ok("diagnostic results: 44 questions, score estimate", /\/44/.test(await K.page.textContent(".stat.big")) && /est\. \d+/.test(await K.page.textContent(".stat.big")));
  await dash(K.page);
  // 9. full section
  await K.page.click(btn(K.page, A1.id, 6)); await K.page.waitForSelector(".qhead");
  r = await runModule(K.page); await finishRun(K.page); await K.page.click("#go");
  const r2 = await runModule(K.page); await finishRun(K.page);
  ok("full section: 22 + 22 test-style", r.n === 22 && r2.n === 22 && r.fb + r2.fb === 0);
  await dash(K.page);
  // 10. topic set run 2 -> assignment 1 complete -> card gone
  await K.page.click(btn(K.page, A1.id, 0)); await K.page.waitForSelector(".qhead");
  r = await runModule(K.page); await finishRun(K.page); await dash(K.page);
  ok("assignment 1 finished: its card is gone, #2 stays", !(await K.page.$(`.asg-card[data-aid="${A1.id}"]`)) && !!(await K.page.$(`.asg-card[data-aid="${A2}"]`)));
  // one run of assignment 2
  await K.page.click(btn(K.page, A2, 0)); await K.page.waitForSelector(".qhead");
  await runModule(K.page); await finishRun(K.page); await dash(K.page);
  ok("assignment 2: Recommended set 2 of 3, 1 of 3 done", /Recommended set 2 of 3.*1 of 3 done/s.test(await K.page.textContent(btn(K.page, A2, 0))));
  await settle(K.page);
  const p2 = await progress(K.page);
  const s1 = p2.sessions.filter((x) => x.aid === A1.id);
  ok("sessions stamped aid + line: 8 for #1, lines 0,0,1..6, right kinds", s1.length === 8 && s1.map((x) => x.line).sort().join() === "0,0,1,2,3,4,5,6"
    && s1.find((x) => x.line === 5).kind === "diagnostic" && s1.find((x) => x.line === 5).scale && s1.find((x) => x.line === 6).kind === "full"
    && s1.find((x) => x.line === 1).kind === "custom" && s1.find((x) => x.line === 2).kind === "custom" && s1.find((x) => x.line === 3).kind === "focus" && s1.find((x) => x.line === 4).kind === "wide" && s1.find((x) => x.line === 0).kind === "hw",
    JSON.stringify(s1.map((x) => [x.line, x.kind, x.total])));
  ok("no drafts left; #2 line done = 1", p2.tutorSets.every((t) => t.lines.every((l) => !l.draft)) && p2.tutorSets.find((t) => t.aid === A2).lines[0].done.length === 1);

  // 11. tutor: per-line progress, done + scores, withdraw #2
  await TU.page.reload(); await TU.page.waitForSelector(".asg-list");
  const rowA1 = (await TU.page.textContent(`.asg-list tr[data-aid="${A1.id}"]`)).replace(/\s+/g, " ");
  const rowA2 = (await TU.page.textContent(`.asg-list tr[data-aid="${A2}"]`)).replace(/\s+/g, " ");
  const diag = s1.find((x) => x.line === 5);
  ok("tutor: #1 done, Topic set 2 of 2 with 2 scores, diagnostic score + scale, no Withdraw", rowA1.includes("done") && /Topic set.*2 of 2 done · \d+\/4, \d+\/4/.test(rowA1) && rowA1.includes(`${diag.right}/44 ~${diag.scale}`) && !(await TU.page.$(`.asg-list tr[data-aid="${A1.id}"] [data-wd]`)), rowA1);
  ok("tutor: #2 on her dashboard, 1 of 3 done, Withdraw", rowA2.includes("on her dashboard") && rowA2.includes("1 of 3 done") && !!(await TU.page.$(`.asg-list tr[data-aid="${A2}"] [data-wd]`)), rowA2);
  await TU.page.screenshot({ path: `${OUT}/tutor-progress.png`, fullPage: true });
  await TU.page.click(`.asg-list tr[data-aid="${A2}"] [data-wd]`);
  await TU.page.waitForFunction((id) => /withdrawn/.test(document.querySelector(`.asg-list tr[data-aid="${id}"]`)?.textContent || ""), A2);
  await K.page.reload(); await K.page.waitForSelector(".stats"); await K.page.waitForTimeout(800);
  ok("student: withdrawn card gone", !(await K.page.$(".asg-card")));
  await settle(K.page);
  const p3 = await progress(K.page);
  ok("withdrawn removed from tutorSets, finished #1 kept, its run keeps aid", !p3.tutorSets.some((t) => t.aid === A2) && p3.tutorSets.some((t) => t.aid === A1.id) && p3.sessions.some((x) => x.aid === A2));

  // 12. migration: unfinished paper packet + old single set in st.assignedNext (tutor, with aid), then a hand-written st.assigned set
  await K.page.evaluate(async () => {
    const S = await import("/js/store.js"); const st = S.current();
    st.assigned = { kind: "paper", title: "Paper packet", at: Date.now(), items: [{ id: "x1", skill: "H.lin1", diff: "M", fmt: "spr", stem: "1+1?", accepted: ["2"] }] };
    st.assignedNext = { kind: "hw", aid: "oldaid0001", at: Date.now() - 5000, title: "Old tutor set", note: "", due: "2026-12-20", items: [{ tpl: "H.lin1.slope", diff: "M" }] };
    st.seenAssign = [...(st.seenAssign || []), "oldaid0001"];
    S.persist();
  });
  const tplReal = A1.data.lines[0].items[0];
  await K.page.evaluate(async (t) => { const S = await import("/js/store.js"); const st = S.current(); st.assignedNext.items = [t]; S.persist(); }, tplReal);
  await settle(K.page);
  await K.page.reload(); await K.page.waitForSelector(".asg-card");
  const acts = (await K.page.textContent(".page")).replace(/\s+/g, " ");
  ok("migration: paper buttons kept + old set as a card", acts.includes("Do your homework here") && acts.includes("Already did it on paper") && (await K.page.textContent(".asg-card")).includes("Old tutor set"));
  await settle(K.page);
  const p4 = await local(K.page);
  ok("migration: st.assignedNext moved into tutorSets, paper stays in st.assigned", !p4.assignedNext && p4.assigned.kind === "paper" && p4.tutorSets.find((t) => t.aid === "oldaid0001")?.lines[0].type === "hw");
  await K.page.screenshot({ path: `${OUT}/student-paper-plus-migrated.png`, fullPage: true });
  // old finished set (doneAt + session with aid) migrates as done; a hand-written set without aid migrates as open
  await K.page.evaluate(async (t) => {
    const S = await import("/js/store.js"); const st = S.current();
    st.tutorSets = st.tutorSets.filter((x) => x.aid !== "oldaid0001");
    st.sessions.push({ id: "oldses1", kind: "hw", start: Date.now() - 9000, end: Date.now() - 8000, total: 1, right: 1, snapshot: [], aid: "olddone001" });
    st.assignedNext = { kind: "hw", aid: "olddone001", at: Date.now() - 10000, title: "Old finished", items: [t], doneAt: Date.now() - 8000 };
    st.assigned = { title: "Hand-written set", at: Date.now() - 3000, items: [t, t] }; // no kind = hw (profile written by hand)
    S.persist();
  }, tplReal);
  await K.page.reload(); await K.page.waitForSelector(".asg-card");
  const p5 = await local(K.page);
  const hand = p5.tutorSets.find((t) => t.local);
  ok("migration: finished old set is done (no card), hand-written set is a local open card", !p5.assigned && !p5.assignedNext && p5.tutorSets.find((t) => t.aid === "olddone001")?.lines[0].done.join() === "oldses1"
    && hand?.title === "Hand-written set" && (await K.page.$$(".asg-card")).length === 1 && (await K.page.textContent(".asg-card")).includes("Hand-written set"));
  await K.page.click(`.asg-card [data-asg]`); await K.page.waitForSelector(".qhead");
  r = await runModule(K.page); await finishRun(K.page); await dash(K.page);
  ok("hand-written set runs (2 questions) and finishes", r.n === 2 && !(await K.page.$(".asg-card")));
  await K.page.reload(); await K.page.waitForSelector(".stats"); await K.page.waitForTimeout(800);
  ok("migration idempotent: nothing re-added after reload", !(await K.page.$(".asg-card")));

  // 13. permissions + strict validation
  const code2 = (await call(K.page, "POST", "/api/link/code")).b.code;
  const P = await newPage(browser); await P.page.goto(BASE); await apiSignIn(P.page, EM.mom);
  ok("parent links", (await call(P.page, "POST", "/api/parent/link", { code: code2 })).s === 200);
  const good = { title: "x", lines: [{ type: "focus", count: 1 }] };
  ok("non-tutor parent: assign/list/withdraw 403", (await call(P.page, "POST", "/api/tutor/assign", { student_id: kidId, data: good })).s === 403
    && (await call(P.page, "GET", `/api/tutor/assignments?student=${kidId}`)).s === 403 && (await call(P.page, "POST", "/api/tutor/withdraw", { id: A1.id })).s === 403);
  await P.page.evaluate(() => localStorage.setItem("satori.parentMode", "1")); await P.page.reload();
  await P.page.waitForSelector(".pv .card"); await P.page.click(".pv .card"); await P.page.waitForSelector(".pv-name");
  ok("parent view: no assign UI", !(await P.page.$("#asgnew")) && (await P.page.textContent(".pv")).includes("Read-only."));
  ok("student can't use tutor routes", (await call(K.page, "POST", "/api/tutor/assign", { student_id: kidId, data: good })).s === 403);
  const K2 = await newPage(browser); await K2.page.goto(BASE); await apiSignIn(K2.page, EM.kid2);
  const kid2Id = (await call(K2.page, "GET", "/api/me")).b.user.id;
  ok("tutor: unlinked student 403", (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kid2Id, data: good })).s === 403
    && (await call(TU.page, "GET", `/api/tutor/assignments?student=${kid2Id}`)).s === 403);
  const bad = async (data) => (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data })).s;
  const L = (x) => ({ title: "x", lines: [x] });
  const cases = {
    "no title": { title: "", lines: good.lines }, "no lines": { title: "x", lines: [] }, "13 lines": { title: "x", lines: Array(13).fill(good.lines[0]) },
    "unknown type": L({ type: "paper", count: 1 }), "count 0": L({ type: "focus", count: 0 }), "count 21": L({ type: "focus", count: 21 }), "count 1.5": L({ type: "focus", count: 1.5 }),
    "extra field": L({ type: "focus", count: 1, n: 5 }), "hw bad tpl": L({ type: "hw", items: [{ tpl: "a b", diff: "M" }], count: 1 }), "hw bad diff": L({ type: "hw", items: [{ tpl: "a", diff: "X" }], count: 1 }),
    "hw 45 items": L({ type: "hw", items: Array(45).fill({ tpl: "a", diff: "M" }), count: 1 }), "hw item extra key": L({ type: "hw", items: [{ tpl: "a", diff: "M", match: ".*" }], count: 1 }),
    "custom bad skill": L({ type: "custom", skills: ["X.y"], diffs: ["E"], auto: false, n: 5, count: 1 }), "custom no diff no auto": L({ type: "custom", skills: ["Q.pct"], diffs: [], auto: false, n: 5, count: 1 }),
    "custom n 45": L({ type: "custom", skills: ["Q.pct"], diffs: ["E"], auto: false, n: 45, count: 1 }), "custom dup skill": L({ type: "custom", skills: ["Q.pct", "Q.pct"], diffs: ["E"], auto: false, n: 5, count: 1 }),
    "skill bad": L({ type: "skill", skill: "nope", n: 5, count: 1 }), "skill no n": L({ type: "skill", skill: "S.circ", count: 1 }), "bad due": { ...good, due: "next week" }, "lines not array": { title: "x", lines: "focus" },
  };
  const got = {}; for (const [k, v] of Object.entries(cases)) got[k] = await bad(v);
  ok("strict validation: every bad body 400", Object.values(got).every((s) => s === 400), JSON.stringify(got));
  ok("oversized body 413", (await bad({ title: "x", note: "n".repeat(20000), lines: good.lines })) === 413);
  const legacy = await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: { title: "Old body", items: [tplReal] } });
  const legacyRow = (await call(TU.page, "GET", `/api/tutor/assignments?student=${kidId}`)).b.assignments.find((a) => a.id === legacy.b.id);
  ok("old body {items} accepted, stored as one topic-set line", legacy.s === 200 && JSON.stringify(legacyRow.data.lines) === JSON.stringify([{ type: "hw", items: [tplReal], count: 1 }]));
  // 13b. an activity filled in under "Add an activity" but not added: Assign adds it even when the list has lines;
  // an incomplete one asks (dialog auto-accepted here = assign without it)
  const mine = async (title) => (await call(TU.page, "GET", `/api/tutor/assignments?student=${kidId}`)).b.assignments.find((a) => a.data.title === title);
  await TU.page.click("#asgnew"); await TU.page.waitForSelector("#af");
  await TU.page.fill("#af [name=title]", "Pending line");
  await TU.page.selectOption("#ltype", "focus"); await TU.page.click("#ladd");
  ok("pending: no note right after Add", (await TU.page.textContent("#lpend")) === "");
  await TU.page.selectOption("#ltype", "diagnostic");
  ok("pending: 'Not added yet' note", (await TU.page.textContent("#lpend")).includes("Not added yet"));
  await TU.page.click("#asgo"); await TU.page.waitForSelector("#af", { state: "detached" });
  const pend1 = await mine("Pending line");
  ok("pending: Assign added the filled-in activity (focus + diagnostic)", pend1?.data.lines.map((l) => l.type).join() === "focus,diagnostic", JSON.stringify(pend1?.data.lines));
  await TU.page.click("#asgnew"); await TU.page.waitForSelector("#af");
  await TU.page.fill("#af [name=title]", "Pending incomplete");
  await TU.page.selectOption("#ltype", "wide"); await TU.page.click("#ladd");
  await TU.page.selectOption("#ltype", "custom");
  await TU.page.click("#asgo"); await TU.page.waitForSelector("#af", { state: "detached" });
  const pend2 = await mine("Pending incomplete");
  ok("pending incomplete: confirm, then assigned without it", pend2?.data.lines.map((l) => l.type).join() === "wide", JSON.stringify(pend2?.data.lines));
  for (const a of [pend1, pend2]) if (a) await call(TU.page, "POST", "/api/tutor/withdraw", { id: a.id });
  ok("withdraw unknown id 404", (await call(TU.page, "POST", "/api/tutor/withdraw", { id: "nope" })).s === 404);
  await call(TU.page, "POST", "/api/link/revoke", { student_id: kidId });
  ok("tutor unlinked after revoke: 403", (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: good })).s === 403);

  ok("no page errors", errors.length === 0, errors.join(" | "));
  console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name}${r.info ? " (" + r.info + ")" : ""}`), passed: results.filter((r) => r.pass).length, errors, ids: { kidId, kid2Id } }, null, 1));
  await browser.close();
})().catch((e) => { console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name} ${r.info}`), errors }, null, 1)); console.error("E2E TUTOR FAIL", e.message); process.exit(1); });
