// Generator QA: N seeds per template x difficulty. Usage: node tools/test_gens.mjs [N] [skillFilter]
import katex from "../vendor/katex/katex.mjs";
import { loadAll, templates, make } from "../js/gens/index.js";
const N = +(process.argv[2] || 1000), filt = process.argv[3] || "";
await loadAll(new URL("../js/gens/", import.meta.url).href);
const mathOf = (s) => [...(s || "").matchAll(/\$([^$]+)\$/g)].map((x) => x[1]);
const num = (s) => { const t = String(s).replace(/\$|\\frac\{(-?\d+)\}\{(\d+)\}/g, (a, p, q) => (p ? `${p}/${q}` : "")).replace(/,/g, "").trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return +t; const f = t.match(/^(-?)(-?\d+)\/(\d+)$/); if (f) return (f[1] ? -1 : 1) * f[2] / f[3]; return null; };
let bad = 0, total = 0; const report = [];
for (const t of templates().filter((t) => t.id.startsWith(filt))) {
  const errs = {}; const uniq = new Set(); const ans = {};
  for (const d of t.diffs) for (let s = 0; s < N; s++) {
    total++;
    let it; try { it = make(t, d, s); } catch (e) { (errs["throw: " + e.message] ??= []).push(s); continue; }
    const fail = (why) => (errs[why] ??= []).push(`${d}${s}`);
    const txt = [it.stem, it.passage, it.expl, ...(it.choices || []), ...(it.steps || [])].join(" ");
    if (((it.stem + it.passage).match(/\$/g) || []).length % 2) fail("odd number of $ (prose dollar sign leaks into math)");
    if (/NaN|undefined|Infinity|\[object/.test(txt)) fail("bad token in text");
    if (/\+ -|- -|\+ \+/.test(mathOf(txt).join(" "))) fail("ugly sign (+ -)");
    for (const tex of mathOf(txt)) { try { katex.renderToString(tex, { throwOnError: true }); } catch (e) { fail("katex: " + e.message.slice(0, 60)); break; } }
    if (t.fmt === "mcq") {
      if (!it.choices || it.choices.length !== 4) fail("not 4 choices");
      else if (new Set(it.choices).size !== 4) fail("duplicate choices");
      const nums = it.choices.map(num);
      if (nums.every((v) => v != null) && new Set(nums.map((v) => v.toFixed(6))).size !== 4) fail("numerically equal choices");
      const rv = num(it.choices[it.answer]);
      if (typeof it.value === "number" && rv != null && Math.abs(rv - it.value) > 1e-9) fail("value != marked choice");
      if (typeof it.value === "string" && it.choices[it.answer] !== it.value) fail("value != marked choice (text)");
      ans[it.answer] = (ans[it.answer] || 0) + 1;
    } else {
      if (!it.accepted?.length) fail("no accepted answers");
      else if (typeof it.value === "number" && Math.abs(num(it.accepted[0]) - it.value) > 1e-9) fail("value != accepted");
      if (it.accepted?.some((a) => a.replace("-", "").length > 5)) fail("SPR answer too long for the grid (>5 chars)");
    }
    if (!it.steps?.length) fail("no steps");
    uniq.add(it.stem);
  }
  const n = Object.values(errs).reduce((x, a) => x + a.length, 0); bad += n;
  report.push(`${n ? "FAIL" : "ok  "} ${t.id.padEnd(28)} variety=${uniq.size}/${t.diffs.length * N}` + (n ? "\n     " + Object.entries(errs).map(([k, v]) => `${k} x${v.length} (e.g. ${v.slice(0, 3)})`).join("\n     ") : ""));
}
console.log(report.join("\n")); console.log(`\n${total} items, ${bad} failures`); process.exit(bad ? 1 : 0);
