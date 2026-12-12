// Browser Back/Forward e2e (app.js "Browser history" comment): home -> dashboard -> builder -> practice set (answer 2,
// Back = "Leave this set?" -> Cancel keeps every answer) -> results -> Back/Forward -> history row -> results; in-app
// Back buttons pop history (Forward returns); Back out of a practice set (OK) and Forward never restarts the run;
// in-app homework (#demo-paper) and a tutor-assigned run keep their draft on Back ("Continue"); diagnostic Back asks;
// reload then Back lands safely; supporter view (mocked /api) list -> student -> Back -> list, card screenshots.
// /api/log and /api/report are intercepted, so running it on the live site writes nothing to D1.
// Usage: PW=.../playwright-core CHROME=.../chrome [BROWSER=webkit] node tools/e2e_back.cjs <baseUrl> [shotDir]
const pw = require(process.env.PW || "playwright-core");
const fs = require("fs");
const BASE = (process.argv[2] || "http://127.0.0.1:8765/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-back-shots";
fs.mkdirSync(OUT, { recursive: true });
const WEBKIT = process.env.BROWSER === "webkit";
const results = [], errors = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info }); if (!cond) throw new Error(`FAIL ${name} ${info}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPage(browser, viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport, ...(WEBKIT ? { isMobile: false } : {}) });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/desmos|Failed to load resource|api\/(me|progress)/i.test(m.text()) && errors.push("console: " + m.text()));
  await page.route(/desmos\.com/, (r) => r.fulfill({ status: 200, body: "stub", contentType: "text/html" }));
  await page.route(/\/api\/(log|report)/, (r) => r.fulfill({ status: 200, body: '{"ok":true}', contentType: "application/json" }));
  page.dialogs = []; page.nextDialog = "accept";
  page.on("dialog", (d) => { page.dialogs.push(d.type() + ": " + d.message()); page.nextDialog === "dismiss" && d.type() === "confirm" ? d.dismiss() : d.accept(); });
  return { ctx, page };
}
const screen = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s), h1 = q("h1")?.textContent || "";
  if (q(".qhead")) return "question";
  if (q(".revpage")) return "review";
  if (q(".pv-kids")) return "pv-list";
  if (q("#pvback")) return "pv-student";
  if (q(".pv #ef")) return "pv-signin";
  if (/Results/.test(h1)) return "results";
  if (/Build your own/.test(h1)) return "builder";
  if (/Settings/.test(h1)) return "settings";
  if (q("#custombtn")) return "dashboard";
  if (q("#new")) return "home";
  return "other:" + h1;
});
async function expectScreen(page, want, label) {
  let s; for (let i = 0; i < 40; i++) { s = await screen(page); if (s === want) break; await sleep(100); }
  ok(label, s === want, `got ${s}`);
}
const back = async (page) => { await page.goBack({ waitUntil: "commit" }).catch(() => {}); await sleep(250); };
const fwd = async (page) => { await page.goForward({ waitUntil: "commit" }).catch(() => {}); await sleep(250); };
async function answer(page, i, check = true) { // answer the current question; practice sets: Check answer then Next
  if (await page.$(".choice")) await page.click(`.choice >> nth=${i % 4}`); else await page.fill("#spr", "1");
  if (!check) return;
  await page.click("#next"); if (await page.$(".fb")) await page.click("#next");
}
const qnum = (page) => page.$eval(".qnum", (e) => +e.textContent);

(async () => {
  const browser = WEBKIT ? await pw.webkit.launch() : await pw.chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  try {
    const { page } = await newPage(browser);
    await page.goto(BASE); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitForSelector("#new input");
    // 1. home -> dashboard -> Back/Forward
    await expectScreen(page, "home", "start on home");
    await page.fill("#new input", "Back Test"); await page.click("#new button");
    await expectScreen(page, "dashboard", "create student -> dashboard");
    await back(page); await expectScreen(page, "home", "Back: dashboard -> home");
    await fwd(page); await expectScreen(page, "dashboard", "Forward: home -> dashboard");
    // 2. builder
    await page.click("#custombtn"); await expectScreen(page, "builder", "dashboard -> builder");
    await back(page); await expectScreen(page, "dashboard", "Back: builder -> dashboard");
    await fwd(page); await expectScreen(page, "builder", "Forward: dashboard -> builder");
    // 3. practice set: answer 2, Back -> confirm -> Cancel keeps answers
    await page.click("input[name=sk] >> nth=0"); await page.fill("input[name=n]", "4"); await page.click("#cf button.primary");
    await expectScreen(page, "question", "builder -> practice set");
    await answer(page, 0); await answer(page, 1);
    ok("on question 3 after answering 2", (await qnum(page)) === 3);
    page.nextDialog = "dismiss"; const nd = page.dialogs.length;
    await back(page);
    ok("mid-set Back asks first", page.dialogs.slice(nd).some((d) => /^confirm: Leave this set/.test(d)), JSON.stringify(page.dialogs.slice(nd)));
    await expectScreen(page, "question", "Cancel keeps her in the set");
    ok("still question 3", (await qnum(page)) === 3);
    await page.click("#back"); await page.click("#back");
    ok("draft kept: question 1 still answered + checked", (await qnum(page)) === 1 && !!(await page.$(".fb")) && !!(await page.$(".choice.sel, #spr[disabled]")));
    page.nextDialog = "accept";
    await page.click("#nav"); await page.click("[data-j='2']");
    await answer(page, 2); await answer(page, 3);
    if (await screen(page) === "review") await page.click("#next");
    await expectScreen(page, "results", "finish set -> results");
    await back(page); await expectScreen(page, "builder", "Back from results -> screen before the run (builder)");
    await fwd(page); await expectScreen(page, "results", "Forward -> results again (re-rendered)");
    // 4. results -> dashboard -> history row -> results
    await page.click("#home"); await expectScreen(page, "dashboard", "results -> Back to dashboard");
    await page.click(".hist >> nth=0"); await expectScreen(page, "results", "history row -> results");
    await back(page); await expectScreen(page, "dashboard", "Back: history results -> dashboard");
    await fwd(page); await expectScreen(page, "results", "Forward: -> history results");
    await page.click("#home"); await expectScreen(page, "dashboard", "in-app Back to dashboard (pops history)");
    await fwd(page); await expectScreen(page, "results", "in-app Back used history: Forward returns to results");
    await back(page); await expectScreen(page, "dashboard", "Back again -> dashboard");
    // 5. settings: in-app Back pops
    await page.click("#set"); await expectScreen(page, "settings", "dashboard -> settings");
    await page.click("#back"); await expectScreen(page, "dashboard", "settings in-app Back -> dashboard");
    await fwd(page); await expectScreen(page, "settings", "Forward -> settings (in-app Back popped)");
    await back(page); await expectScreen(page, "dashboard", "Back -> dashboard");
    // 6. practice set Back + OK leaves; Forward doesn't restart the run
    await page.click("[data-go=focus]"); await expectScreen(page, "question", "dashboard -> recommended set");
    await answer(page, 0);
    let d0 = page.dialogs.length; await back(page);
    ok("Back + OK leaves the set", page.dialogs.slice(d0).some((d) => /Leave this set/.test(d)));
    await expectScreen(page, "dashboard", "left set -> dashboard");
    await fwd(page); await expectScreen(page, "dashboard", "Forward into the left run -> dashboard, no restart");
    // 7. diagnostic Back asks (Cancel stays, OK leaves)
    await page.click("[data-go=diagnostic]"); await expectScreen(page, "question", "diagnostic starts");
    await answer(page, 0, false); await page.click("#next");
    page.nextDialog = "dismiss"; d0 = page.dialogs.length; await back(page);
    ok("diagnostic Back asks", page.dialogs.slice(d0).some((d) => /Leave this set/.test(d)));
    await expectScreen(page, "question", "diagnostic Cancel stays");
    ok("diagnostic still on question 2", (await qnum(page)) === 2);
    page.nextDialog = "accept"; await back(page); await expectScreen(page, "dashboard", "diagnostic OK -> dashboard");
    // 8. tutor-assigned run: Back saves the draft, dashboard offers Continue
    await page.evaluate(() => { const db = JSON.parse(localStorage.getItem("satori.v1")); const st = db.students[db.current];
      st.tutorSets = [{ aid: "local-back", title: "Back test homework", at: Date.now(), lines: [{ type: "wide", count: 1 }] }]; localStorage.setItem("satori.v1", JSON.stringify(db)); });
    await page.reload(); await expectScreen(page, "dashboard", "reload -> dashboard");
    await page.click("[data-asg]"); await expectScreen(page, "question", "tutor run starts");
    await answer(page, 0); await answer(page, 1);
    d0 = page.dialogs.length; await back(page);
    ok("tutor run Back: 'answers are saved' notice", page.dialogs.slice(d0).some((d) => /^alert: Your answers are saved/.test(d)), JSON.stringify(page.dialogs.slice(d0)));
    await expectScreen(page, "dashboard", "tutor run Back -> dashboard");
    const cont = await page.textContent("[data-asg]");
    ok("tutor run draft kept: Continue, 2 answered", /Continue/.test(cont) && /2 of \d+ answered/.test(cont), cont);
    await fwd(page); await expectScreen(page, "dashboard", "Forward into the saved run -> dashboard (no restart)");
    await page.click("[data-asg]"); await expectScreen(page, "question", "Continue resumes");
    ok("resumed on question 3", (await qnum(page)) === 3);
    // 9. reload mid-history, Back over the previous page load's entries lands on a real screen
    await page.click("#quit"); await expectScreen(page, "dashboard", "Exit -> dashboard");
    await page.click("#set"); await expectScreen(page, "settings", "-> settings");
    await page.reload(); await expectScreen(page, "dashboard", "reload lands on dashboard");
    await back(page); ok("Back after reload: a real screen", ["dashboard", "settings", "home", "builder", "results"].includes(await screen(page)), await screen(page));
    await fwd(page); ok("Forward after reload: a real screen", ["dashboard", "settings", "home", "builder", "results"].includes(await screen(page)), await screen(page));

    // 10. in-app homework (#demo-paper): Back keeps the draft, hash stays
    const { page: dp } = await newPage(browser);
    await dp.goto(BASE + "#demo-paper"); await expectScreen(dp, "dashboard", "#demo-paper -> dashboard");
    await dp.click("[data-go=paper]"); await expectScreen(dp, "question", "homework starts");
    await answer(dp, 0, false); await dp.click("#next"); await answer(dp, 1, false); await dp.click("#next");
    d0 = dp.dialogs.length; await back(dp);
    ok("homework Back: saved notice", dp.dialogs.slice(d0).some((d) => /^alert: Your answers are saved/.test(d)), JSON.stringify(dp.dialogs.slice(d0)));
    await expectScreen(dp, "dashboard", "homework Back -> dashboard");
    const hw = await dp.textContent("[data-go=paper]");
    ok("homework draft kept: Continue, 2 answered", /Continue your homework/.test(hw) && /2 of 40 answered/.test(hw), hw);
    ok("hash kept", dp.url().endsWith("#demo-paper"), dp.url());
    await dp.click("#paperbtn"); await dp.waitForSelector(".pgrid"); ok("-> paper entry", true);
    await back(dp); await expectScreen(dp, "dashboard", "paper entry Back -> dashboard");

    // 11. supporter view (mocked API): list -> student -> Back -> list; card at 390 and 820
    for (const [w, h] of [[390, 844], [820, 1180]]) {
      const { page: pp } = await newPage(browser, { width: w, height: h });
      await pp.route(/\/api\//, (r) => {
        const u = r.request().url(); let b = { ok: true };
        if (/\/api\/me/.test(u)) b = { ok: true, user: { id: "u-back", email: "supporter.back.test@example.com" }, parentOf: 2 };
        else if (/parent\/students/.test(u)) b = { ok: true, students: [
          { id: "s1", name: "Maya", email: "maya.with.a.really.long.address.for.wrapping@example-school-district.org", updated: Date.parse("2026-12-10T15:00:00Z"), role: "tutor" },
          { id: "s2", name: "", email: "kid2@example.com", updated: 0, role: "parent" }] };
        else if (/parent\/student/.test(u)) b = { ok: true, student: { id: "s2", email: "kid2@example.com", role: "parent", answersWeek: 0, consent: { value: false } }, data: null };
        else if (/\/api\/(log|report)/.test(u)) b = { ok: true };
        r.fulfill({ status: 200, body: JSON.stringify(b), contentType: "application/json" });
      });
      await pp.goto(BASE); await pp.evaluate(() => { localStorage.clear(); localStorage.setItem("satori.parentMode", "1"); }); await pp.reload();
      await expectScreen(pp, "pv-list", `supporter list @${w}`);
      ok(`header says supporter view @${w}`, /supporter view/.test(await pp.textContent("h1")));
      const card = await pp.$eval(".pv-kid", (e) => ({ w: e.getBoundingClientRect().width, lines: [...e.children].map((c) => c.textContent.trim()), sw: document.documentElement.scrollWidth }));
      ok(`card lines @${w}`, card.lines[0] === "Maya" && /@/.test(card.lines[1]) && /^Last saved .*2026 · Tutor$/.test(card.lines[2]), JSON.stringify(card));
      ok(`card wide, no page overflow @${w}`, card.w >= Math.min(520, w - 60) - 2 && card.w <= 521 && card.sw <= w, JSON.stringify(card));
      const c2 = await pp.$eval(".pv-kid >> nth=1", (e) => [...e.children].map((c) => c.textContent.trim())).catch(() => null);
      const second = await pp.$$eval(".pv-kid", (els) => [...els[1].children].map((c) => c.textContent.trim()));
      ok(`no-practice card @${w}`, second[1] === "No practice saved yet · Parent", JSON.stringify(second)); void c2;
      await pp.screenshot({ path: `${OUT}/supporter-cards-${w}.png`, fullPage: false });
      await pp.click(".pv-kid >> nth=1"); await expectScreen(pp, "pv-student", `list -> student @${w}`);
      await back(pp); await expectScreen(pp, "pv-list", `Back: student -> list @${w}`);
      await fwd(pp); await expectScreen(pp, "pv-student", `Forward: list -> student @${w}`);
      await pp.click("#pvback"); await expectScreen(pp, "pv-list", `in-app All students -> list @${w}`);
      await pp.context().close();
    }
  } catch (e) { errors.push(String(e.message || e)); }
  await browser.close();
  const pass = results.filter((r) => r.pass).length;
  console.log(JSON.stringify({ browser: WEBKIT ? "webkit" : "chromium", pass, total: results.length, errors, failed: results.filter((r) => !r.pass) }, null, 2));
  process.exit(errors.length || pass !== results.length ? 1 : 0);
})();
