// "More of this later" e2e (task 141210; docs/parent-mode.md "Flagged for more practice") against a local
// `wrangler dev` with vars DEV_CODE_ECHO=1 and TUTOR_EMAILS=tutor-e2e@example.com.
// Covers: signed out 401; student toggles the flag on a review page, on/off survives reload and syncs to her account;
// tutor toggles a flag in the supporter review page -> D1 more_of row -> GET /api/tutor/more -> the student's app
// (st.tutorMore, dashboard fold); Recommended set / Mixed review built with flags contain flagged templates (no
// repeated stem), the review page tags them "more of this"; the tutor's `more` assignment line (form + strict worker
// validation) runs only flagged types; parent / student / unlinked 403; bad input 400; auto-retire after 3 Sure-right
// in a row (unit check incl. a guess resetting the streak, then for real through an assigned `more` run).
// Usage: PW=.../playwright-core CHROME=.../chrome WDIR=<wrangler dir> node tools/e2e_more_of.cjs http://127.0.0.1:8799/ [shotDir]
const { chromium } = require(process.env.PW || "playwright-core");
const { execSync } = require("child_process");
const fs = require("fs");
const BASE = (process.argv[2] || "http://127.0.0.1:8799/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-more-shots";
const WDIR = process.env.WDIR;
fs.mkdirSync(OUT, { recursive: true });
const T = Date.now();
const EM = { kid: `mkid-${T}@example.com`, mom: `mmom-${T}@example.com`, tutor: "tutor-e2e@example.com", kid2: `mkid2-${T}@example.com` };
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info }); console.log(`${cond ? "ok  " : "FAIL"} ${name}${cond ? "" : " " + info}`); if (!cond) throw new Error(`FAIL ${name} ${info}`); };
const sql = (q) => JSON.parse(execSync(`npx -y wrangler@4 d1 execute satori-logs --local --json --command ${JSON.stringify(q)}`, { cwd: WDIR, stdio: ["ignore", "pipe", "pipe"] }).toString())[0].results;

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
const key = (x) => `${x.tpl || "skill:" + x.skill}|${x.diff}`;

// Run the open set to its end. mode "guess" = any answer marked Educated guess (never extends a streak);
// mode "right" = the correct answer marked Sure, read from the assigned run's draft (tutor lines save it at start).
async function runSet(page, mode = "guess", ref = null) {
  let n = 0;
  for (let guard = 0; guard < 60; guard++) {
    if (await page.$(".revpage")) break;
    await page.waitForSelector(".qhead");
    const before = await page.textContent(".navbtn");
    if (mode === "right") {
      const i = +(await page.textContent(".qnum")) - 1;
      const it = await page.evaluate(async ([ref, i]) => { const S = await import("/js/store.js"); const t = S.current().tutorSets.find((x) => x.aid === ref.aid); return t.lines[ref.line].draft.items[i]; }, [ref, i]);
      if (it.fmt === "mcq") await page.click(`.choice[data-k="${it.answer}"]`); else await page.fill("#spr", String(it.accepted?.[0] ?? it.value));
    } else {
      if (await page.$(".choice")) await page.click(`.choice >> nth=${n % 4}`); else await page.fill("#spr", "2");
      await page.click('[data-conf="educated"]');
    }
    await page.click("#next");
    if (await page.$(".fb")) await page.click("#next");
    n++;
    if (await page.$(".revpage")) break;
    await page.waitForFunction((b) => document.querySelector(".revpage") || document.querySelector(".navbtn")?.textContent !== b, before);
  }
  await page.waitForSelector(".revpage");
  await page.click("#next"); await page.waitForSelector(".rlist");
  return n;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  if (WDIR) sql("DELETE FROM auth_rate");
  try {
    // 0. signed out
    const anon = await newPage(browser); await anon.page.goto(BASE);
    const s401 = [await call(anon.page, "GET", "/api/tutor/more?student=x"), await call(anon.page, "POST", "/api/tutor/more", { student_id: "x", skill: "P.eqx", diff: "H", on: true })];
    ok("signed out: GET/POST /api/tutor/more 401", s401.every((r) => r.s === 401), s401.map((r) => r.s).join());

    // 1. student signs in, links her tutor
    const K = await newPage(browser, { width: 820, height: 1180 });
    await K.page.goto(BASE); await K.page.waitForSelector("#signin"); await K.page.click("#signin");
    await uiSignIn(K.page, EM.kid);
    await K.page.waitForSelector("#nf"); await K.page.fill("#nf input", "More Test"); await K.page.click("#nf button"); await K.page.waitForSelector(".stats");
    const kidId = (await call(K.page, "GET", "/api/me")).b.user.id;
    ok("student dashboard: no flagged fold yet", !(await K.page.$("#morefold")));
    const code1 = (await call(K.page, "POST", "/api/link/code")).b.code;
    const TU = await newPage(browser);
    await TU.page.goto(BASE); await TU.page.waitForSelector("#parentlink"); await TU.page.click("#parentlink");
    await TU.page.waitForSelector(".pv #ef"); await uiSignIn(TU.page, EM.tutor);
    await TU.page.waitForSelector("#lf"); await TU.page.fill("#lf input", code1); await TU.page.click("#lf button");
    await TU.page.waitForSelector("#asgnew");

    // 2. student: a Mixed review (15, no flags yet) -> Results -> question 1 -> toggle
    await K.page.click('[data-go="wide"]');
    const n0 = await runSet(K.page, "guess");
    ok("mixed review without flags: 15 questions", n0 === 15, String(n0));
    let st = await local(K.page);
    const ses0 = st.sessions.at(-1);
    const rows = ses0.snapshot, i0 = rows.findIndex((r) => r.item.tpl);
    const i1 = rows.findIndex((r, j) => j !== i0 && r.item.tpl && r.item.tpl !== rows[i0].item.tpl);
    const A = rows[i0].item, B = rows[i1].item;
    ok("no 'more of this' items without flags", rows.every((r) => !r.item.more));
    await K.page.click(`.rlist [data-q="${i0}"]`); await K.page.waitForSelector("#rmore");
    ok("review page: '+ More of this later' button + hint", (await K.page.textContent("#rmore")).includes("+ More of this later") && (await K.page.textContent(".rmore")).includes("3 answers in a row"));
    await K.page.screenshot({ path: `${OUT}/student-review.png` });
    await K.page.click("#rmore");
    ok("toggle on: label switches", (await K.page.textContent("#rmore")).includes("✓ More of this later (tap to undo)"));
    st = await local(K.page);
    ok("st.moreOf has the template + diff, by student", st.moreOf?.length === 1 && st.moreOf[0].tpl === A.tpl && st.moreOf[0].diff === A.diff && st.moreOf[0].by === "student" && st.moreOf[0].skill === A.skill);
    await settle(K.page);
    ok("flag synced to her account progress", (await progress(K.page)).moreOf?.[0]?.tpl === A.tpl);
    const openQ = async (page, k) => { await page.reload(); await page.waitForSelector(".stats"); await page.click(`.hist[data-sid="${ses0.id}"]`); await page.waitForSelector(".rlist"); await page.click(`.rlist [data-q="${k}"]`); await page.waitForSelector("#rmore"); };
    await openQ(K.page, i0);
    ok("after reload: still on", (await K.page.getAttribute("#rmore", "aria-pressed")) === "true");
    await K.page.click("#rmore");
    await openQ(K.page, i0);
    ok("toggle off survives reload", (await K.page.getAttribute("#rmore", "aria-pressed")) === "false" && !(await local(K.page)).moreOf.length);
    await K.page.click("#rmore"); // on again for the rest of the test
    await settle(K.page);

    // 3. tutor: supporter review page of that session -> flag question i1
    await TU.page.reload(); await TU.page.waitForSelector(`[data-ses="${ses0.id}"]`);
    await TU.page.waitForSelector("#tutormore h3");
    ok("supporter view: 'Flagged for more practice (1)' with her flag", (await TU.page.textContent("#tutormore")).includes("Flagged for more practice (1)") && (await TU.page.textContent("#tutormore")).includes("flagged by More Test"));
    await TU.page.click(`[data-ses="${ses0.id}"]`); await TU.page.waitForSelector(".rlist");
    await TU.page.click(`.rlist [data-q="${i1}"]`); await TU.page.waitForSelector("#rmore");
    ok("tutor review page: toggle off", (await TU.page.getAttribute("#rmore", "aria-pressed")) === "false");
    await TU.page.click("#rmore");
    await TU.page.waitForTimeout(800);
    let d1 = sql(`SELECT tpl, skill, diff, by_id FROM more_of WHERE student_id = '${kidId}'`);
    ok("tutor toggle stored in D1 more_of", d1.length === 1 && d1[0].tpl === B.tpl && d1[0].diff === B.diff && d1[0].skill === B.skill, JSON.stringify(d1));
    const g = await call(TU.page, "GET", `/api/tutor/more?student=${kidId}`);
    ok("GET /api/tutor/more lists it", g.s === 200 && g.b.more.length === 1 && g.b.more[0].tpl === B.tpl);
    await TU.page.click(`.rjump [data-q="${i0}"]`); // grid on the detail page
    await TU.page.waitForFunction((n) => document.querySelector(".rpos b")?.textContent === String(n), i0 + 1);
    await TU.page.screenshot({ path: `${OUT}/tutor-review.png` });
    ok("tutor review page of her flagged question: note names her", (await TU.page.textContent(".rmore")).includes("More Test flagged this type"));

    // 4. the student's app picks the tutor flag up
    await K.page.click("#home").catch(() => {}); await K.page.reload(); await K.page.waitForSelector(".stats");
    await K.page.waitForFunction(async () => { const S = await import("/js/store.js"); return (S.current().tutorMore || []).length === 1; }, null, { timeout: 8000 });
    st = await local(K.page);
    ok("student app: st.tutorMore has the tutor flag", st.tutorMore[0].tpl === B.tpl && st.tutorMore[0].by === "tutor");
    await K.page.reload(); await K.page.waitForSelector("#morefold");
    ok("dashboard fold: Flagged for more practice (2)", (await K.page.textContent("#morefold summary")).includes("Flagged for more practice (2)"));
    await K.page.click("#morefold summary");
    ok("fold: tutor flag has no Undo, hers has one", (await K.page.$$("#morefold [data-moreoff]")).length === 1 && (await K.page.textContent("#morefold")).includes("from your tutor"));
    await K.page.screenshot({ path: `${OUT}/student-fold.png` });

    // 5. sets built with flags (in-page builders = the app's own modules)
    const mix = await K.page.evaluate(async () => {
      const S = await import("/js/store.js"), M = await import("/js/model.js"), Bk = await import("/js/bank.js"), MO = await import("/js/moreof.js");
      const st = S.current(), fl = MO.active(st), keys = new Set(fl.map(MO.keyOf)), out = [];
      for (let s = 0; s < 8; s++) {
        const f = Bk.buildFocus(`t${s}`, M.priorities(st), 10, (k) => M.skillState(st, k).theta, fl);
        const w = Bk.buildModule(`w${s}`, { n: 15, mix: { E: 0.33, M: 0.34, H: 0.33 }, more: fl });
        const m = Bk.buildMore(`m${s}`, fl, 6);
        const info = (xs) => ({ n: xs.length, more: xs.filter((x) => x.more).length, flaggedOk: xs.filter((x) => x.more).every((x) => keys.has(MO.keyOf(x))), stems: new Set(xs.map((x) => x.stem)).size });
        out.push({ f: info(f), w: info(w), m: info(m) });
      }
      return out;
    });
    ok("Recommended set with flags: 10 questions, 3 flagged, distinct stems", mix.every((x) => x.f.n === 10 && x.f.more === 3 && x.f.flaggedOk && x.f.stems === 10), JSON.stringify(mix[0]));
    ok("Mixed review with flags: 15 questions, 4 flagged (2 per flag), distinct stems", mix.every((x) => x.w.n === 15 && x.w.more === 4 && x.w.flaggedOk && x.w.stems === 15), JSON.stringify(mix[0]));
    ok("flag-only set: 6 questions, all flagged, distinct stems", mix.every((x) => x.m.n === 6 && x.m.more === 6 && x.m.flaggedOk && x.m.stems === 6), JSON.stringify(mix[0]));
    // a real Recommended set from the dashboard
    await K.page.click('[data-go="focus"]');
    const n1 = await runSet(K.page, "guess");
    st = await local(K.page);
    const ses1 = st.sessions.at(-1), mi = ses1.snapshot.findIndex((r) => r.item.more);
    ok("Recommended set run: contains flagged templates", n1 === 10 && ses1.snapshot.filter((r) => r.item.more).length === 3 && ses1.snapshot.filter((r) => r.item.more).every((r) => [A.tpl, B.tpl].includes(r.item.tpl)), `${n1} ${ses1.snapshot.filter((r) => r.item.more).map((r) => r.item.tpl)}`);
    await K.page.click(`.rlist [data-q="${mi}"]`); await K.page.waitForSelector("#rmore");
    ok("review: 'more of this' tag on a flagged question", (await K.page.textContent(".fb")).includes("more of this"));
    ok("guessed answers don't build a streak", !Object.values(st.moreRun || {}).some((v) => v > 0));

    // 6. tutor assigns a `more` line through the form
    await TU.page.click("#pvstu"); await TU.page.waitForSelector("#asgnew");
    await TU.page.waitForSelector("#tutormore h3");
    ok("supporter view lists 2 flags (her + yours) with Undo on yours", (await TU.page.textContent("#tutormore h3")).includes("(2)") && (await TU.page.$$("#tutormore [data-moreoff]")).length === 1);
    await TU.page.click("#asgnew"); await TU.page.waitForSelector("#af");
    await TU.page.selectOption("#ltype", "more");
    ok("form: 'more' activity shows what is flagged", (await TU.page.textContent("#lparams")).includes("Flagged now:"));
    await TU.page.fill("#lparams [name=n]", "4");
    await TU.page.fill("#af [name=title]", "More of flagged");
    await TU.page.click("#ladd"); await TU.page.click("#asgo");
    await TU.page.waitForSelector(".asg-list");
    const tl = (await call(TU.page, "GET", `/api/tutor/assignments?student=${kidId}`)).b.assignments;
    ok("stored line {type: more, n: 4, count: 1}", JSON.stringify(tl[0].data.lines) === JSON.stringify([{ type: "more", n: 4, count: 1 }]), JSON.stringify(tl[0].data.lines));
    const bad = async (line) => (await call(TU.page, "POST", "/api/tutor/assign", { student_id: kidId, data: { title: "x", lines: [line] } })).s;
    ok("worker: more line strict (n 0 / n 45 / no n / extra field -> 400)", (await bad({ type: "more", n: 0, count: 1 })) === 400 && (await bad({ type: "more", n: 45, count: 1 })) === 400
      && (await bad({ type: "more", count: 1 })) === 400 && (await bad({ type: "more", n: 4, skill: "P.eqx", count: 1 })) === 400);

    // 7. student runs the `more` line: only flagged types
    await K.page.click("#home"); await K.page.reload(); await K.page.waitForSelector(`[data-asg="${tl[0].id}"]`);
    ok("dashboard card: 'More of flagged problems' button", (await K.page.textContent(`[data-asg="${tl[0].id}"]`)).includes("More of flagged problems"));
    await K.page.click(`[data-asg="${tl[0].id}"]`);
    const n2 = await runSet(K.page, "guess");
    st = await local(K.page);
    const ses2 = st.sessions.at(-1);
    ok("more line ran: 4 questions, all flagged types, session aid + line", n2 === 4 && ses2.kind === "more" && ses2.aid === tl[0].id && ses2.line === 0
      && ses2.snapshot.every((r) => r.item.more && [A.tpl, B.tpl].includes(r.item.tpl)), `${n2} ${ses2.kind} ${ses2.snapshot.map((r) => r.item.tpl)}`);

    // 8. permissions + validation
    const code2 = (await call(K.page, "POST", "/api/link/code")).b.code;
    const P = await newPage(browser); await P.page.goto(BASE); await apiSignIn(P.page, EM.mom);
    ok("parent links", (await call(P.page, "POST", "/api/parent/link", { code: code2 })).s === 200);
    const body = { student_id: kidId, tpl: A.tpl, skill: A.skill, diff: A.diff, on: true };
    ok("parent: GET/POST /api/tutor/more 403", (await call(P.page, "GET", `/api/tutor/more?student=${kidId}`)).s === 403 && (await call(P.page, "POST", "/api/tutor/more", body)).s === 403);
    ok("student herself: 403", (await call(K.page, "POST", "/api/tutor/more", { ...body, student_id: kidId })).s === 403);
    const K2 = await newPage(browser); await K2.page.goto(BASE); await apiSignIn(K2.page, EM.kid2);
    const kid2Id = (await call(K2.page, "GET", "/api/me")).b.user.id;
    ok("tutor: unlinked student 403", (await call(TU.page, "POST", "/api/tutor/more", { ...body, student_id: kid2Id })).s === 403 && (await call(TU.page, "GET", `/api/tutor/more?student=${kid2Id}`)).s === 403);
    const v = async (b) => (await call(TU.page, "POST", "/api/tutor/more", { ...body, ...b })).s;
    ok("validation: bad tpl / unknown skill / bad diff / non-boolean on -> 400", (await v({ tpl: "x y<script>" })) === 400 && (await v({ tpl: "a".repeat(81) })) === 400
      && (await v({ skill: "Z.zz" })) === 400 && (await v({ diff: "X" })) === 400 && (await v({ on: "yes" })) === 400);
    ok("bank item without template: skill flag accepted", (await v({ tpl: null, skill: "Q.stat", diff: "M" })) === 200 && (await v({ tpl: null, skill: "Q.stat", diff: "M", on: false })) === 200);

    // 9. auto-retire: unit check (a guess resets the streak), then for real through an assigned run answered right + Sure
    const unit = await K.page.evaluate(async ([A]) => {
      const MO = await import("/js/moreof.js");
      const st = { moreOf: [{ tpl: A.tpl, skill: A.skill, diff: A.diff, at: 1, by: "student" }], tutorMore: [] };
      const row = (ok, conf) => ({ item: { tpl: A.tpl, skill: A.skill, diff: A.diff }, ok, a: { conf } });
      MO.afterSession(st, [row(true, "sure"), row(true, "sure"), row(true, "educated"), row(true, "sure")]);
      const after1 = { n: MO.active(st).length, run: st.moreRun[MO.keyOf(A)] };
      const ret = MO.afterSession(st, [row(true, "sure"), row(true, "sure")]);
      return { after1, ret: ret.length, left: MO.active(st).length, own: st.moreOf.length };
    }, [A]);
    ok("unit: guess resets the streak; 3 Sure-right in a row retire", unit.after1.n === 1 && unit.after1.run === 1 && unit.ret === 1 && unit.left === 0 && unit.own === 0, JSON.stringify(unit));
    await TU.page.click("#asgnew"); await TU.page.waitForSelector("#af");
    await TU.page.selectOption("#ltype", "more"); await TU.page.fill("#lparams [name=n]", "6");
    await TU.page.fill("#af [name=title]", "Retire run"); await TU.page.click("#ladd"); await TU.page.click("#asgo");
    await TU.page.waitForFunction(() => document.querySelectorAll(".asg-list tbody tr").length >= 2);
    const a2 = (await call(TU.page, "GET", `/api/tutor/assignments?student=${kidId}`)).b.assignments[0];
    await K.page.click("#home"); await K.page.reload(); await K.page.waitForSelector(`[data-asg="${a2.id}"]`);
    await K.page.click(`[data-asg="${a2.id}"]`);
    const n3 = await runSet(K.page, "right", { aid: a2.id, line: 0 });
    st = await local(K.page);
    const ses3 = st.sessions.at(-1);
    ok("retire run: 6 right + Sure (3 per flag)", n3 === 6 && ses3.right === 6 && ses3.snapshot.every((r) => r.a.conf === "sure"), `${n3} ${ses3.right}`);
    ok("both flags retired: hers removed, tutor's marked done", !st.moreOf.length && st.moreDone?.[key(B)] > 0 && st.moreDone?.[key(A)] > 0, JSON.stringify({ moreOf: st.moreOf, done: st.moreDone }));
    await K.page.click("#home"); await K.page.waitForSelector(".stats");
    ok("dashboard fold gone (nothing flagged)", !(await K.page.$("#morefold")));
    await settle(K.page);
    await TU.page.reload(); await TU.page.waitForSelector("#tutormore h3");
    const tm = await TU.page.textContent("#tutormore");
    ok("supporter view: (0) active, tutor flag under Done with 'Flag again'", tm.includes("Flagged for more practice (0)") && !!(await TU.page.$("#tutormore [data-moreon]")), tm.slice(0, 300));
    await TU.page.click("#tutormore [data-moreon]"); await TU.page.waitForSelector("#tutormore h3");
    await TU.page.waitForFunction(() => document.querySelector("#tutormore h3")?.textContent.includes("(1)"));
    ok("Flag again: active again (D1 at > retire time)", sql(`SELECT at FROM more_of WHERE student_id = '${kidId}'`)[0].at > st.moreDone[key(B)]);
    await K.page.reload(); await K.page.waitForSelector("#morefold", { timeout: 8000 });
    ok("student: re-flagged tutor type back on her dashboard", (await K.page.textContent("#morefold summary")).includes("(1)"));
    await TU.page.click("#tutormore [data-moreoff]"); await TU.page.waitForFunction(() => document.querySelector("#tutormore h3")?.textContent.includes("(0)"));
    ok("tutor Undo deletes the D1 row", sql(`SELECT COUNT(*) AS n FROM more_of WHERE student_id = '${kidId}'`)[0].n === 0);
    ok("no page errors", !errors.length, errors.join(" | "));
  } catch (e) {
    console.error(e.message);
  } finally {
    await browser.close();
    const pass = results.filter((r) => r.pass).length;
    console.log(JSON.stringify({ pass, total: results.length, failed: results.filter((r) => !r.pass).map((r) => r.name), errors }, null, 1));
    process.exit(pass === results.length && results.length >= 38 ? 0 : 1);
  }
})();
