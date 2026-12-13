// Scratch-pad ink vs the browser's localStorage quota (task: AJ's Dec 13 2026 diagnostic lost all 30 handwritten
// problems). Checks: 44 long pen problems fit locally in the compact format; with storage FULL the finished set still
// uploads every problem from memory; uploaded copies are evicted to make room; old raw copies get compacted;
// the scratch pad rounds points and keeps taps as dots.
// Usage: PW=<playwright-core dir> node tools/test_ink_quota.cjs http://127.0.0.1:8765/
const { chromium } = require(process.env.PW || "playwright-core");
const fs = require("fs");
const BASE = process.argv[2] || "http://127.0.0.1:8765/";
const CHROME = process.env.CHROME || fs.readdirSync(process.env.HOME + "/.cache/ms-playwright").filter((d) => /^chromium-\d+/.test(d))
  .map((d) => `${process.env.HOME}/.cache/ms-playwright/${d}/chrome-linux64/chrome`)[0];
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const p = await (await b.newContext()).newPage(); const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route(/\/api\//, (r) => r.fulfill({ status: 204, body: "" }));
  await p.goto(BASE); await p.evaluate(() => localStorage.clear());
  const res = await p.evaluate(async () => {
    const S = await import("/js/store.js"), I = await import("/js/ink.js"), { createScratch } = await import("/js/scratch.js");
    const out = {};
    // A heavy problem: 7 lines of writing, ~2,800 pen points of unrounded floats (a 200 Hz tablet over ~15 s).
    const prob = (seed) => Array.from({ length: 35 }, (_, s) => Array.from({ length: 80 }, (_, i) =>
      [20.123456789 + s * 17 + i * 1.37 + Math.sin(seed + i) * 0.31, 30.987654321 + Math.floor(s / 5) * 40 + Math.cos(seed * 3 + i / 4) * 9.17, 0.3 + Math.random() * 0.5]));
    const probs = Array.from({ length: 44 }, (_, k) => prob(k));
    out.rawMB = +(probs.reduce((n, x) => n + JSON.stringify(x).length, 0) * 2 / 1e6).toFixed(2); // UTF-16 bytes
    // Old behaviour: raw JSON per problem until the quota throws.
    let fitOld = 0; for (const x of probs) { try { localStorage.setItem(`old.${fitOld}`, JSON.stringify(x)); fitOld++; } catch { break; } }
    out.oldFit = fitOld; localStorage.clear();
    // New: compact local copies.
    out.newSaved = probs.filter((x, k) => S.saveInk(`s1:${k}`, x)).length;
    out.newMB = +(Object.keys(localStorage).filter((k) => k.startsWith("satori.ink.")).reduce((n, k) => n + localStorage.getItem(k).length, 0) * 2 / 1e6).toFixed(2);
    const back = S.loadInk("s1:7"), r0 = probs[7][3][10];
    out.roundTrip = back.length === 35 && back[3].length === 80 && back[3][10][0] === Math.round(r0[0]) && back[3][10][1] === Math.round(r0[1]);
    localStorage.clear();
    // Storage completely full of other data, then a 44-problem set finishes: all 44 must still upload.
    const junk = "x".repeat(256 * 1024); let n = 0;
    for (;;) { try { localStorage.setItem(`junk${n++}`, junk); } catch { break; } }
    for (const sz of [16384, 1024, 64, 1]) for (;;) { try { localStorage.setItem(`junk${n++}`, "x".repeat(sz)); } catch { break; } }
    const puts = []; const realFetch = window.fetch;
    window.fetch = async (url, opt) => { if (opt?.method === "PUT") { puts.push(url); return new Response("", { status: 200 }); } return realFetch(url, opt); };
    I.put(probs.map((x, k) => [`s2:${k}`, x]));
    await I.drain(true);
    out.fullPuts = new Set(puts).size; out.fullLocal = probs.filter((_, k) => S.loadInk(`s2:${k}`)).length;
    out.memReview = !!(await I.load("s2", 5, { local: true })); // review page right after finish
    for (const k of Object.keys(localStorage)) if (k.startsWith("junk")) localStorage.removeItem(k);
    // Eviction: uploaded copies make room for new ink when storage fills up.
    probs.slice(0, 20).forEach((x, k) => { S.saveInk(`s3:${k}`, x); S.markUploaded(`s3:${k}`); });
    n = 0; for (;;) { try { localStorage.setItem(`junk${n++}`, junk); } catch { break; } }
    for (const sz of [16384, 1024, 64, 1]) for (;;) { try { localStorage.setItem(`junk${n++}`, "x".repeat(sz)); } catch { break; } }
    out.evictSave = S.saveInk("s4:0", probs[0]); out.evictedOld = !S.loadInk("s3:0");
    for (const k of Object.keys(localStorage)) if (k.startsWith("junk")) localStorage.removeItem(k);
    // Progress record wins: with storage full, persist() frees uploaded ink instead of failing.
    localStorage.clear();
    const st = S.create("quota kid");
    probs.slice(0, 10).forEach((x, k) => { S.saveInk(`s5:${k}`, x); S.markUploaded(`s5:${k}`); });
    n = 0; for (;;) { try { localStorage.setItem(`junk${n++}`, junk); } catch { break; } }
    for (const sz of [16384, 1024, 64, 1]) for (;;) { try { localStorage.setItem(`junk${n++}`, "x".repeat(sz)); } catch { break; } }
    st.big = "y".repeat(20000);
    try { S.persist(); out.persistOk = JSON.parse(localStorage.getItem("satori.v1")).students[st.id].big?.length === 20000; } catch { out.persistOk = false; }
    localStorage.clear();
    // Legacy raw copy -> compact.
    localStorage.setItem("satori.ink.old:0", JSON.stringify(probs[1]));
    const before = localStorage.getItem("satori.ink.old:0").length; S.compactInk();
    const after = localStorage.getItem("satori.ink.old:0").length;
    out.compact = after < before / 4 && S.loadInk("old:0").length === 35;
    // Scratch pad: fractional pointer positions are stored rounded; a tap is a dot.
    window.fetch = realFetch;
    const host = document.createElement("div"); host.style.cssText = "width:400px;height:300px;position:fixed;left:0;top:0";
    document.body.append(host);
    const pad = createScratch(host); pad.load(null, 0);
    const cv = host.querySelector("canvas"); cv.setPointerCapture = () => {};
    const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pressure: 0.537, pointerType: "pen", pointerId: 1, bubbles: true }));
    ev("pointerdown", 10.4, 50.6); for (let i = 1; i < 30; i++) ev("pointermove", 10.4 + i * 3.3, 50.6 + (i % 2) * 0.2); ev("pointerup", 110, 51);
    ev("pointerdown", 200.2, 80.7); ev("pointerup", 200.2, 80.7);
    const ss = pad.state().strokes;
    out.padRounded = ss.length === 2 && ss.flat().every((q) => Number.isInteger(q[0]) && Number.isInteger(q[1]) && q[2] === 0.5);
    out.padDot = ss[1]?.length === 2;
    out.padDedup = ss[0].length < 30 + 1; // same-pixel points skipped (the 0.2 px wobble rounds away)
    return out;
  });
  await b.close();
  const want = { oldFit: (v) => v < 44, newSaved: (v) => v === 44, roundTrip: true, fullPuts: (v) => v === 44, memReview: true,
    evictSave: true, evictedOld: true, persistOk: true, compact: true, padRounded: true, padDot: true, padDedup: true };
  const fails = Object.entries(want).filter(([k, w]) => (typeof w === "function" ? !w(res[k]) : res[k] !== w)).map(([k]) => k);
  console.log(JSON.stringify({ ...res, errors, fails }, null, 1));
  process.exit(fails.length || errors.length ? 1 : 0);
})();
