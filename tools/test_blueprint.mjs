// Blueprint test (fidelity protocol step 1): every generated diagnostic module must match the College Board
// Assessment Framework for the digital SAT Math section, scaled from 44 questions to our 22-question module.
//   domains: Algebra 13-15, Advanced Math 13-15, PSDA 5-7, Geometry & Trig 5-7 of 44  -> per 22: 6-8, 6-8, 2-4, 2-4
//   formats: four-option MCQ ~75%, SPR ~25%                                            -> per 22: 4-7 SPR
//   context: word problems are matched to the official share as measured by our own detector (see below) -> +-0.03
//   order:   easiest to hardest within a module
// Sources: CB "The Math Section: Overview" (satsuite.collegeboard.org/sat/whats-on-the-test/math/overview) and the
// SAT Suite Question Bank conventions. Template mix itself is weighted per skill (js/gens/weights.js).
// Usage: node tools/test_blueprint.mjs [modules=200]   exit 1 on any violation
globalThis.fetch = async (u) => ({ json: async () => JSON.parse((await import("fs")).readFileSync(new URL(u))) });
const { initBank, buildModule } = await import("../js/bank.js");
const { featuresOfOurs } = await import("./fidelity_lib.mjs");
await initBank();
const M = +(process.argv[2] || 200);
const SPEC = { n: 22, dom: { H: [6, 8], P: [6, 8], Q: [2, 4], S: [2, 4] }, spr: [4, 7], ctx: [4, 8] };
const fails = {}; const agg = { ctx: 0, spr: 0, n: 0, dom: { H: 0, P: 0, Q: 0, S: 0 } };
const bad = (k, s) => (fails[k] ??= []).push(s);
for (let s = 0; s < M; s++) {
  const mod = buildModule("bp" + s);
  if (mod.length !== SPEC.n) bad(`length ${mod.length} != ${SPEC.n}`, s);
  const dom = { H: 0, P: 0, Q: 0, S: 0 }; let spr = 0, ctx = 0;
  for (const it of mod) { dom[it.domain]++; if (it.fmt === "spr") spr++; if (featuresOfOurs(it).context) ctx++; }
  for (const d in SPEC.dom) if (dom[d] < SPEC.dom[d][0] || dom[d] > SPEC.dom[d][1]) bad(`domain ${d}=${dom[d]} outside ${SPEC.dom[d]}`, s);
  if (spr < SPEC.spr[0] || spr > SPEC.spr[1]) bad(`SPR ${spr} outside ${SPEC.spr}`, s);
  const r = { E: 0, M: 1, H: 2 }; if (mod.some((it, i) => i && r[it.diff] < r[mod[i - 1].diff])) bad("not ordered easy -> hard", s);
  if (mod.some((it) => it.src !== "gen")) bad("non-generated item in a test module", s);
  agg.n += mod.length; agg.spr += spr; agg.ctx += ctx; for (const d in dom) agg.dom[d] += dom[d];
}
const share = (x) => (x / agg.n).toFixed(3);
console.log(JSON.stringify({ modules: M, sprShare: share(agg.spr), contextShare: share(agg.ctx),
  domainShare: Object.fromEntries(Object.entries(agg.dom).map(([d, v]) => [d, share(v)])) }));
// Context: the detector is a proxy, so compare our share with the share the SAME detector finds on the official
// sample (0.357 on 2,095 items). Module assembly holds a quota at that rate (bank.js), so anything beyond a
// 3-point gap means the quota is not working. Aggregate only: per-module counts are too coarse for a proxy.
{ const os = await import('os'), { loadOfficial } = await import("./fidelity_lib.mjs");
  const off = loadOfficial(`${os.homedir()}/work/satori-private/cb-survey/items`);
  const ref = off.reduce((a, o) => a + o.f.context, 0) / off.length, ours = agg.ctx / agg.n;
  console.log(`context proxy: ours ${ours.toFixed(3)} vs official sample ${ref.toFixed(3)} (tolerance 0.03)`);
  if (Math.abs(ours - ref) > 0.03) bad(`context share ${ours.toFixed(3)} differs from official ${ref.toFixed(3)} by > 0.03`, "all"); }
const keys = Object.keys(fails);
for (const k of keys) console.log(`FAIL ${k}: ${fails[k].length}/${M} modules (e.g. ${fails[k].slice(0, 5)})`);
if (!keys.length) console.log("ok: all modules within blueprint");
process.exit(keys.length ? 1 : 0);
