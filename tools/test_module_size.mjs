// Every module size the app asks for comes out at exactly that many questions (Mixed review = 15, modules = 22).
// Usage: node tools/test_module_size.mjs [seeds]
const { initBank, buildModule } = await import("../js/bank.js");
await initBank();
const N = +(process.argv[2] || 40), MIX = { E: 0.33, M: 0.34, H: 0.33 };
let bad = 0;
for (const n of [10, 15, 22]) {
  const sizes = {};
  for (let s = 0; s < N; s++) { const k = buildModule(`size${n}:${s}`, { n, mix: MIX }).length; sizes[k] = (sizes[k] || 0) + 1; if (k !== n) bad++; }
  console.log(`n=${n}`, JSON.stringify(sizes));
}
console.log(bad ? `FAIL ${bad} short modules` : "OK");
process.exit(bad ? 1 : 0);
