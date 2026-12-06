// Account e2e against a local `wrangler dev` started with --var DEV_CODE_ECHO:1 (code comes back in /api/auth/start).
// Covers: anonymous use, sign in with the echoed code, a set saved to the account, reload keeps the session,
// a second browser context (another device) sees the same progress, 5 wrong codes lock the code, sign out.
// Usage: PW=.../playwright-core CHROME=.../chrome node tools/e2e_auth.cjs http://127.0.0.1:8799/ [outDir]
const { chromium } = require(process.env.PW || "playwright-core");
const fs = require("fs");
const BASE = (process.argv[2] || "http://127.0.0.1:8799/").replace(/\/?$/, "/");
const OUT = process.argv[3] || "/tmp/satori-auth-shots";
fs.mkdirSync(OUT, { recursive: true });
const EMAIL = `e2e-${Date.now()}@example.com`;
const results = [];
const ok = (name, cond, info = "") => { results.push({ name, pass: !!cond, info }); if (!cond) throw new Error(`FAIL ${name} ${info}`); };

async function newPage(browser, errors) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/desmos|Failed to load resource/i.test(m.text()) && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  await page.route(/desmos\.com/, (r) => r.fulfill({ status: 200, body: "stub", contentType: "text/html" }));
  return { ctx, page };
}
// Sign in through the UI, reading the dev code the page stored from the start response.
async function signIn(page) {
  await page.click("#signin");
  await page.fill("#ef input", EMAIL);
  await page.click("#ef button");
  await page.waitForSelector("#cf:not([hidden]) input");
  const code = await page.getAttribute("#cf input", "data-dev");
  await page.fill("#cf input", code);
  await page.click("#cf button");
}
async function answerSet(page) {
  await page.click("[data-go=focus]"); await page.waitForSelector(".qhead");
  const n = +(await page.evaluate(() => document.querySelector(".navbtn").textContent.match(/of (\d+)/)[1]));
  for (let i = 0; i < n; i++) {
    if (await page.$(".choice")) await page.click(".choice >> nth=0"); else await page.fill("#spr", "2");
    await page.click("#next");
  }
  await page.waitForSelector(".revpage"); await page.click("#next");
  await page.waitForSelector(".rlist"); await page.click("#home"); await page.waitForSelector(".stats");
  return n;
}
const sessionCookie = async (ctx) => (await ctx.cookies()).find((c) => c.name === "satori_sid");
const serverProgress = (page) => page.evaluate(async () => { const r = await fetch("/api/progress"); return { status: r.status, body: await r.json() }; });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
  const errors = [];

  // 1. anonymous use still works (local student, a set, no account calls needed)
  const A = await newPage(browser, errors);
  await A.page.goto(BASE); await A.page.evaluate(() => localStorage.clear()); await A.page.reload();
  await A.page.waitForSelector("#new input");
  ok("home shows sign-in button", await A.page.$("#signin"));
  await A.page.fill("#new input", "Local Kid"); await A.page.click("#new button"); await A.page.waitForSelector(".stats");
  const nAnon = await answerSet(A.page);
  const anon = await A.page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("satori.v1")).students)[0]);
  ok("anonymous set recorded locally", anon.sessions.length === 1 && anon.attempts.length > 0, `${anon.attempts.length} attempts / ${nAnon} q`);
  ok("anonymous: no cookie", !(await sessionCookie(A.ctx)));
  await A.page.screenshot({ path: `${OUT}/01-anon-dashboard.png` });

  // 2. sign in on device A, which already has a local student -> offered to upload it
  await signIn(A.page);
  await A.page.waitForSelector("#dev");
  await A.page.screenshot({ path: `${OUT}/02-upload-choice.png` });
  await A.page.click("#dev"); await A.page.waitForSelector(".stats");
  const ck = await sessionCookie(A.ctx);
  ok("session cookie HttpOnly+Secure+Lax, ~1 year", ck && ck.httpOnly && ck.secure && ck.sameSite === "Lax" && ck.expires - Date.now() / 1000 > 360 * 86400,
    ck ? `httpOnly=${ck.httpOnly} secure=${ck.secure} sameSite=${ck.sameSite} days=${Math.round((ck.expires - Date.now() / 1000) / 86400)}` : "none");
  ok("header shows email + sign out", (await A.page.textContent(".who")).includes(EMAIL) && await A.page.$("#signout"));
  let sp = await serverProgress(A.page);
  ok("device progress uploaded", sp.status === 200 && sp.body.data?.attempts.length === anon.attempts.length, `server attempts=${sp.body.data?.attempts.length}`);

  // 3. answer another set while signed in -> synced (debounced)
  await answerSet(A.page);
  await A.page.waitForTimeout(2500);
  sp = await serverProgress(A.page);
  const localA = await A.page.evaluate(() => { const d = JSON.parse(localStorage.getItem("satori.v1")); return d.students[d.account.sid]; });
  ok("signed-in set saved to server", sp.body.data.sessions.length === 2 && sp.body.data.attempts.length === localA.attempts.length, `server sessions=${sp.body.data.sessions.length}`);
  ok("no ink uploaded", !JSON.stringify(sp.body.data).includes("strokes"));
  // log events carry the uid (checked via the queue tag; server adds it from the cookie)
  const me = await A.page.evaluate(async () => (await (await fetch("/api/me")).json()).user);

  // 4. reload -> still signed in, progress present
  await A.page.reload(); await A.page.waitForSelector(".stats");
  ok("reload: still signed in", (await A.page.textContent(".who")).includes(EMAIL));
  const hist = await A.page.$$eval(".hist", (x) => x.length);
  ok("reload: history present", hist === 2, `hist=${hist}`);

  // 5. new browser context (another device) + sign in -> same progress
  const B = await newPage(browser, errors);
  await B.page.goto(BASE); await B.page.waitForSelector("#signin");
  await signIn(B.page); await B.page.waitForSelector(".stats");
  const histB = await B.page.$$eval(".hist", (x) => x.length);
  const nameB = await B.page.textContent(".who");
  ok("device B: same progress", histB === 2 && nameB.includes("Local Kid"), `hist=${histB} who=${nameB.trim()}`);
  await B.page.screenshot({ path: `${OUT}/03-deviceB-dashboard.png` });
  // device B answers a set; device A picks it up on reload (server newer -> server wins)
  await answerSet(B.page); await B.page.waitForTimeout(2500);
  await A.page.reload(); await A.page.waitForSelector(".stats");
  ok("device A sees B's newer progress", (await A.page.$$eval(".hist", (x) => x.length)) === 3);

  // 6. Settings > Account: rename, dark mode renders
  await A.page.click("#set"); await A.page.waitForSelector("#nm");
  await A.page.fill("#nm input", "Renamed Kid"); await A.page.click("#nm button"); await A.page.waitForSelector("#nm");
  await A.page.check("input[name=theme][value=dark]");
  await A.page.screenshot({ path: `${OUT}/04-settings-account-dark.png` });
  await A.page.waitForTimeout(2500);
  ok("rename synced", (await serverProgress(A.page)).body.data.name === "Renamed Kid");
  await A.page.click("#back"); await A.page.waitForSelector(".stats");
  await A.page.screenshot({ path: `${OUT}/05-dashboard-dark.png` });

  // 7. wrong code x5 locks (even the right code fails afterwards); no enumeration difference for unknown emails
  const lock = await B.page.evaluate(async (email) => {
    const post = (p, b) => fetch(p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(async (r) => ({ s: r.status, b: await r.json() }));
    const st = await post("/api/auth/start", { email });
    const wrong = String((+st.b.dev_code + 1) % 1000000).padStart(6, "0");
    const tries = []; for (let i = 0; i < 5; i++) tries.push(await post("/api/auth/verify", { email, code: wrong }));
    const right = await post("/api/auth/verify", { email, code: st.b.dev_code });
    const unknown = await post("/api/auth/start", { email: "nobody-" + Date.now() + "@example.com" });
    const bad = await post("/api/auth/start", { email: "not-an-email" });
    return { tries: tries.map((t) => [t.s, t.b.locked]), right: [right.s, right.b.error], startKeys: Object.keys(st.b).sort(), unknownKeys: Object.keys(unknown.b).sort(), bad: [bad.s, bad.b.error] };
  }, EMAIL);
  ok("5 wrong codes -> locked", lock.tries.every((t) => t[0] === 400) && lock.tries[4][1] === true && lock.right[0] === 400, JSON.stringify(lock));
  ok("known/unknown email: same response shape", JSON.stringify(lock.startKeys) === JSON.stringify(lock.unknownKeys));
  ok("invalid email -> 400 JSON error", lock.bad[0] === 400 && lock.bad[1]);

  // 8. sign out clears the cookie and the server session; app falls back to local mode
  await A.page.click("#signout"); await A.page.waitForSelector("#signin");
  ok("sign out: cookie cleared", !(await sessionCookie(A.ctx)));
  const meAfter = await A.page.evaluate(async () => (await (await fetch("/api/me")).json()).user);
  ok("sign out: /api/me null", meAfter === null);
  ok("sign out: progress endpoint 401", (await serverProgress(A.page)).status === 401);
  await A.page.screenshot({ path: `${OUT}/06-after-signout.png` });
  ok("device B still signed in", (await B.page.evaluate(async () => (await (await fetch("/api/me")).json()).user))?.email === EMAIL);

  ok("no page errors", errors.length === 0, errors.join(" | "));
  console.log(JSON.stringify({ email: EMAIL, uid: me?.id, results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name}${r.info ? " (" + r.info + ")" : ""}`), errors }, null, 1));
  await browser.close();
})().catch((e) => { console.log(JSON.stringify({ results: results.map((r) => `${r.pass ? "PASS" : "FAIL"} ${r.name} ${r.info}`) }, null, 1)); console.error("E2E AUTH FAIL", e.message); process.exit(1); });
