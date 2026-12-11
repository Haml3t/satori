// Parent-mode e2e against a local `wrangler dev` with vars DEV_CODE_ECHO=1 and TUTOR_EMAILS=tutor-e2e@example.com.
// Covers: anonymous use; student signs in, answers a set, makes a link code; parent signs in and links; parent's numbers
// match the student's dashboard; homework/diagnostic/sessions shown; consent toggle shows in the student's /api/me;
// unlinked parent / other student / signed-out get 403/401; wrong, reused and expired codes fail; link-code rate limit;
// tutor link (read-only, can't set consent); student with no server data; student revokes -> parent loses access.
// Usage: PW=.../playwright-core CHROME=.../chrome WDIR=<wrangler dir> node tools/e2e_parent.cjs http://127.0.0.1:8799/ [shotDir]
// WDIR (the dir wrangler dev runs in) is used to expire a code and reset link rate limits in the LOCAL D1.
const { chromium } = require(process.env.PW || "playwright-core");
const { execSync } = require("child_process");
const fs = require("fs");
const BASE = (process.argv[2] || "http://127.0.0.1:8799/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-parent-shots";
const WDIR = process.env.WDIR;
fs.mkdirSync(OUT, { recursive: true });
const T = Date.now();
const EM = { kid: `kid-${T}@example.com`, mom: `mom-${T}@example.com`, dad: `dad-${T}@example.com`, other: `stranger-${T}@example.com`,
  empty: `newkid-${T}@example.com`, tutor: "tutor-e2e@example.com", spam: `spam-${T}@example.com` };
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info }); if (!cond) throw new Error(`FAIL ${name} ${info}`); };
const sql = (q) => { if (!WDIR) throw new Error("WDIR not set"); return execSync(`npx -y wrangler@4 d1 execute satori-logs --local --json --command ${JSON.stringify(q)}`, { cwd: WDIR, stdio: ["ignore", "pipe", "pipe"] }).toString(); };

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
// in-page API helpers
const call = (page, method, path, body) => page.evaluate(async ([method, path, body]) => {
  const r = await fetch(path, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  let b = null; try { b = await r.json(); } catch {} return { s: r.status, b };
}, [method, path, body || null]);
async function apiSignIn(page, email) { // sign in without the UI (cookie lands in this context)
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
async function answerSet(page, go = "focus") {
  await page.click(`[data-go=${go}]`); await page.waitForSelector(".qhead");
  const n = +(await page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]));
  for (let i = 0; i < n; i++) {
    if (await page.$(".choice")) await page.click(`.choice >> nth=${i % 4}`); else await page.fill("#spr", "2");
    if (i % 3 === 1) await page.click("[data-conf=educated]");
    await page.click("#next");
    if (await page.$(".fb")) await page.click("#next"); // practice sets: first click = Check answer (instant feedback)
  }
  await page.waitForSelector(".revpage"); await page.click("#next");
  await page.waitForSelector(".rlist"); await page.click("#home"); await page.waitForSelector(".stats");
  return n;
}
const masteryTable = (page) => page.$$eval("table.skills tbody tr:not(.dom)", (rows) => rows.map((r) => [r.cells[0].textContent.replace(/bank only/, "").trim(), r.cells[1].textContent.trim()]));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  if (WDIR) sql("DELETE FROM auth_rate"); // local D1 only: repeated runs share one IP (20 codes/hour)

  // 1. anonymous: still works, and the home page offers the parent entry
  const anon = await newPage(browser);
  await anon.page.goto(BASE); await anon.page.evaluate(() => localStorage.clear()); await anon.page.reload();
  await anon.page.waitForSelector("#new input");
  ok("anon: home has parent link", await anon.page.$("#parentlink"));
  await anon.page.fill("#new input", "Anon Kid"); await anon.page.click("#new button"); await anon.page.waitForSelector(".stats");
  await answerSet(anon.page);
  const anonSt = await anon.page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("satori.v1")).students)[0]);
  ok("anon: set recorded locally, no cookie", anonSt.sessions.length === 1 && !(await anon.ctx.cookies()).length);
  await anon.page.click("#set"); await anon.page.waitForSelector("#parents");
  ok("anon: settings says sign in first for parents", (await anon.page.textContent("#parents")).includes("Sign in first"));

  // 2. student signs in (fresh device), answers two sets + homework appears, makes a link code
  const K = await newPage(browser);
  await K.page.goto(BASE); await K.page.waitForSelector("#signin"); await K.page.click("#signin");
  await uiSignIn(K.page, EM.kid);
  await K.page.waitForSelector("#nf"); await K.page.fill("#nf input", "Maya"); await K.page.click("#nf button"); await K.page.waitForSelector(".stats");
  const nq = (await answerSet(K.page)) + (await answerSet(K.page, "wide"));
  // tutor-style homework in the profile (draft in progress), like hw_freeze writes it
  await K.page.evaluate(async () => {
    const S = await import("/js/store.js"); const st = S.current();
    st.assigned = { kind: "paper", title: "Week 3: linear equations", at: Date.now() - 86400000, items: [{ id: "x1", skill: "H.lin1", diff: "M" }, { id: "x2", skill: "H.lin1", diff: "M" }, { id: "x3", skill: "H.sys", diff: "H" }],
      draft: { i: 1, ans: [{ choice: 1, conf: "sure" }, { conf: "sure" }, { conf: "sure" }] } };
    S.persist();
  });
  // Bluebook score typed in through the dashboard form (js/bluebook-ui.js), synced with the rest of the progress
  await K.page.reload(); await K.page.waitForSelector("#bbadd"); await K.page.click("#bbadd"); await K.page.waitForSelector("#bbf");
  await K.page.selectOption("#bbtest", "Practice Test 7"); await K.page.fill("#bbf [name=date]", "2026-11-20");
  await K.page.fill("#bbf [name=total]", "1250"); await K.page.fill("#bbf [name=rw]", "640"); await K.page.fill("#bbf [name=math]", "610");
  await K.page.selectOption("#bbf [name=dom_S]", "2"); await K.page.click("#bbf button.primary"); await K.page.waitForSelector("#bbsec .bb-latest");
  await K.page.waitForTimeout(2500);
  ok("student: Bluebook score synced", (await call(K.page, "GET", "/api/progress")).b.data.bluebook?.[0]?.math === 610);
  const kidMe = await call(K.page, "GET", "/api/me");
  const kidId = kidMe.b.user.id;
  ok("student synced to server", (await call(K.page, "GET", "/api/progress")).b.data.attempts.length === nq, `q=${nq}`);
  await K.page.reload(); await K.page.waitForSelector(".stats");
  const kidMastery = await masteryTable(K.page);
  await K.page.click("#set"); await K.page.waitForSelector("#mkcode");
  ok("student settings: no parents yet", (await K.page.textContent("#parents")).includes("No one is linked"));
  await K.page.click("#mkcode"); await K.page.waitForSelector("[data-code]");
  const code = (await K.page.textContent("[data-code]")).trim();
  ok("link code format XXXX-XXXX", /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code), code);
  await K.page.screenshot({ path: `${OUT}/student-settings-code.png`, fullPage: true });

  // 3. parent (mom) signs in through the parent page and links
  const P = await newPage(browser);
  await P.page.goto(BASE); await P.page.waitForSelector("#parentlink"); await P.page.click("#parentlink");
  await P.page.waitForSelector(".pv #ef"); await uiSignIn(P.page, EM.mom);
  await P.page.waitForSelector("#lf");
  ok("parent: no students yet", (await P.page.textContent(".pv")).includes("No students linked"));
  await P.page.fill("#lf input", code.toLowerCase().replace("-", " ")); // forgiving input
  await P.page.click("#lf button"); await P.page.waitForSelector(".pv-name");
  const pv = await P.page.textContent(".pv");
  ok("parent view: name + read-only + last active", pv.includes("Maya") && pv.includes("Read-only") && pv.includes("Last active"));
  ok("parent view: no answer buttons", !(await P.page.$("[data-go], .choice, [data-focus]")));
  const pvMastery = await masteryTable(P.page);
  const pvSkills = pvMastery.filter((r) => !r[0].startsWith("Date")).slice(-19);
  ok("parent mastery == student dashboard mastery", JSON.stringify(pvSkills) === JSON.stringify(kidMastery), JSON.stringify(pvSkills.filter((r, i) => r[1] !== kidMastery[i]?.[1])));
  const sesRows = await P.page.$$eval(".pv-ses tbody tr", (r) => r.map((x) => x.textContent));
  ok("parent: 2 recent sessions with kind + score", sesRows.length === 2 && sesRows.every((t) => /practice/.test(t) && /\d+\/\d+/.test(t)), sesRows.join(" | "));
  ok("parent: homework in progress shown", pv.includes("Week 3: linear equations") && pv.includes("in progress") && pv.includes("1 of 3 answered"));
  ok("parent: diagnostic 'not taken yet'", pv.includes("Not taken yet"));
  ok("parent: confident-error stat present", pv.includes("confident errors"));
  ok("parent: tutor contact", pv.includes("david@davidsugarman.nyc"));
  ok("parent: Bluebook history read-only", pv.includes("Bluebook practice tests") && pv.includes("Practice Test 7") && /latest Bluebook math: 610/.test(pv)
    && (await P.page.$$(".pv-bb .bb-hist tbody tr")).length === 1 && !(await P.page.$("#bbadd, [data-bbdel]")));
  // events table feeds last active + 7-day count
  const det = await call(P.page, "GET", `/api/parent/student?id=${kidId}`);
  ok("parent api: events summary", det.b.student.answersWeek >= nq && det.b.student.sessionEnds.length === 2 && det.b.student.lastEvent > T, JSON.stringify({ w: det.b.student.answersWeek, e: det.b.student.sessionEnds.length }));

  // 4. consent toggle -> student's /api/me
  ok("consent off by default", (await call(K.page, "GET", "/api/me")).b.leaderboardConsent.value === false);
  await P.page.check("#lbc"); await P.page.waitForFunction(() => /Saved/.test(document.querySelector("#lbmsg").textContent));
  const lbc = (await call(K.page, "GET", "/api/me")).b.leaderboardConsent;
  ok("consent on -> student /api/me shows it with who+when", lbc.value === true && lbc.by === EM.mom && lbc.at > T, JSON.stringify(lbc));
  await P.page.reload(); await P.page.waitForSelector(".pv-name");
  ok("consent persists in parent view", await P.page.isChecked("#lbc"));
  ok("student settings show consent", (await K.page.reload(), await K.page.click("#set"), await K.page.waitForSelector("#mkcode"), (await K.page.textContent("#parents")).includes(EM.mom) && (await K.page.textContent("#parents")).includes("allowed showing your first name")));

  // screenshots: light/dark x desktop/iPad
  const shot = async (theme, w, h, name) => {
    const C = await newPage(browser, { width: w, height: h });
    await C.ctx.addCookies(await P.ctx.cookies());
    await C.page.goto(BASE); await C.page.evaluate((t) => { localStorage.setItem("satori.theme", t); localStorage.setItem("satori.parentMode", "1"); }, theme);
    await C.page.reload(); await C.page.waitForSelector(".pv .card"); await C.page.click(".pv .card"); await C.page.waitForSelector(".pv-name");
    await C.page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); await C.ctx.close();
  };
  await shot("light", 1280, 900, "parent-light-desktop"); await shot("dark", 1280, 900, "parent-dark-desktop");
  await shot("light", 820, 1180, "parent-light-ipad"); await shot("dark", 820, 1180, "parent-dark-ipad");
  ok("boot: parent device lands on parent page", true);

  // 5. privacy: unlinked parent, another student, signed out
  const X = await newPage(browser); await X.page.goto(BASE); await apiSignIn(X.page, EM.other);
  ok("unlinked parent: student data 403", (await call(X.page, "GET", `/api/parent/student?id=${kidId}`)).s === 403);
  ok("unlinked parent: consent 403", (await call(X.page, "POST", "/api/parent/consent", { student_id: kidId, value: true })).s === 403);
  ok("unlinked parent: list empty", (await call(X.page, "GET", "/api/parent/students")).b.students.length === 0);
  ok("unlinked parent: can't revoke others' links", (await call(X.page, "POST", "/api/link/revoke", { parent_id: det.b.student.id }), (await call(P.page, "GET", `/api/parent/student?id=${kidId}`)).s === 200));
  const momId = (await call(P.page, "GET", "/api/me")).b.user.id;
  ok("student can't read a parent/another account", (await call(K.page, "GET", `/api/parent/student?id=${momId}`)).s === 403);
  const anonR = await call(anon.page, "GET", `/api/parent/student?id=${kidId}`);
  ok("signed out: 401", anonR.s === 401 && (await call(anon.page, "POST", "/api/link/code")).s === 401);

  // 6. bad codes: wrong, reused, own, expired, rate limit
  ok("wrong code 400", (await call(X.page, "POST", "/api/parent/link", { code: "ZZZZ-ZZZZ" })).s === 400);
  ok("used code can't be reused", (await call(X.page, "POST", "/api/parent/link", { code })).s === 400);
  const c2 = (await call(K.page, "POST", "/api/link/code")).b.code;
  ok("own code rejected", (await call(K.page, "POST", "/api/parent/link", { code: c2 })).s === 400);
  if (WDIR) {
    sql(`UPDATE link_codes SET expires = 1 WHERE student_id = '${kidId}'`);
    ok("expired code 400", (await call(X.page, "POST", "/api/parent/link", { code: c2 })).s === 400);
    const S2 = await newPage(browser); await S2.page.goto(BASE); await apiSignIn(S2.page, EM.spam);
    const tries = []; for (let i = 0; i < 11; i++) tries.push((await call(S2.page, "POST", "/api/parent/link", { code: "AAAA-AAA" + "BCDEFGHJKLM"[i] })).s);
    ok("10 wrong tries/hour then 429", tries.slice(0, 10).every((s) => s === 400) && tries[10] === 429, tries.join(","));
    sql("DELETE FROM auth_rate WHERE k LIKE 'lk%'");
  } else results.push({ name: "expired/rate-limit (skipped: no WDIR)", pass: true });

  // 7. second parent (dad) + tutor on the same student; one parent, several students
  const c3 = (await call(K.page, "POST", "/api/link/code")).b.code;
  const D = await newPage(browser); await D.page.goto(BASE); await apiSignIn(D.page, EM.dad);
  ok("second parent links", (await call(D.page, "POST", "/api/parent/link", { code: c3 })).s === 200);
  const c4 = (await call(K.page, "POST", "/api/link/code")).b.code;
  const TU = await newPage(browser); await TU.page.goto(BASE); await apiSignIn(TU.page, EM.tutor);
  ok("tutor links with the same code flow", (await call(TU.page, "POST", "/api/parent/link", { code: c4 })).s === 200);
  const tuDet = await call(TU.page, "GET", `/api/parent/student?id=${kidId}`);
  ok("tutor link role=tutor, can read", tuDet.s === 200 && tuDet.b.student.role === "tutor" && tuDet.b.data.name === "Maya");
  ok("tutor can't set consent", (await call(TU.page, "POST", "/api/parent/consent", { student_id: kidId, value: false })).s === 403);
  ok("tutor /api/me flags tutor", (await call(TU.page, "GET", "/api/me")).b.user.tutor === true);
  // consent rule: every linked parent must say yes; any no (or an undecided parent) keeps the student off leaderboards
  const lb = async () => (await call(K.page, "GET", "/api/me")).b.leaderboardConsent;
  ok("2nd parent undecided -> consent off", (await lb()).value === false && (await lb()).pending === 1);
  await call(D.page, "POST", "/api/parent/consent", { student_id: kidId, value: true });
  ok("both parents yes -> consent on (tutor link doesn't count)", (await lb()).value === true);
  await call(D.page, "POST", "/api/parent/consent", { student_id: kidId, value: false });
  ok("one parent no -> consent off even though the other said yes", (await lb()).value === false);
  // student who never saved anything
  const E = await newPage(browser); await E.page.goto(BASE); await apiSignIn(E.page, EM.empty);
  const c5 = (await call(E.page, "POST", "/api/link/code")).b.code;
  ok("mom links a 2nd student", (await call(P.page, "POST", "/api/parent/link", { code: c5 })).s === 200);
  await P.page.click("#pvback"); await P.page.waitForSelector(".pv .card");
  ok("parent list shows 2 students", (await P.page.$$(".pv .card")).length === 2);
  await P.page.click(".pv .card >> nth=1"); await P.page.waitForSelector(".pv-empty");
  ok("no server data: said plainly", (await P.page.textContent(".pv-empty")).includes("hasn't saved any practice"));
  await P.page.screenshot({ path: `${OUT}/parent-no-data.png`, fullPage: true });

  // 8. student revokes mom in Settings -> mom loses access, dad keeps it; consent decision by mom no longer counts
  await K.page.reload(); await K.page.click("#set"); await K.page.waitForSelector("[data-rm]");
  ok("student sees 3 linked (2 parents + tutor)", (await K.page.$$("[data-rm]")).length === 3);
  await K.page.screenshot({ path: `${OUT}/student-settings-linked.png`, fullPage: true });
  await K.page.click(`[data-rm="${momId}"]`); await K.page.waitForFunction(() => document.querySelectorAll("[data-rm]").length === 2);
  ok("revoked parent: 403", (await call(P.page, "GET", `/api/parent/student?id=${kidId}`)).s === 403);
  ok("revoked parent: consent 403", (await call(P.page, "POST", "/api/parent/consent", { student_id: kidId, value: true })).s === 403);
  ok("other parent keeps access", (await call(D.page, "GET", `/api/parent/student?id=${kidId}`)).s === 200);
  ok("consent resets when the deciding parent is removed", (await call(K.page, "GET", "/api/me")).b.leaderboardConsent.value === false);
  ok("parent can unlink themself", (await call(D.page, "POST", "/api/link/revoke", { student_id: kidId })).s === 200 && (await call(D.page, "GET", `/api/parent/student?id=${kidId}`)).s === 403);
  // the student app still works for the student after all this
  await K.page.click("#back"); await K.page.waitForSelector(".stats");
  ok("student dashboard intact", (await K.page.$$(".hist")).length === 2);

  ok("no page errors", errors.length === 0, errors.join(" | "));
  console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name}${r.info ? " (" + r.info + ")" : ""}`), passed: results.filter((r) => r.pass).length, errors }, null, 1));
  await browser.close();
})().catch((e) => { console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name} ${r.info}`), errors }, null, 1)); console.error("E2E PARENT FAIL", e.message); process.exit(1); });
