// Composition of generated diagnostic modules: share of generated vs fixed, SPR share, skills covered.
globalThis.fetch = async (u) => ({ json: async () => JSON.parse((await import("fs")).readFileSync(new URL(u))) });
const { initBank, buildModule } = await import("../js/bank.js");
await initBank();
let gen = 0, fixed = 0, spr = 0, n = 0; const sk = new Set(), df = { E: 0, M: 0, H: 0 };
for (let s = 0; s < 50; s++) for (const it of buildModule("t" + s, { mix: { E: .33, M: .34, H: .33 } })) {
  n++; it.src === "gen" ? gen++ : fixed++; if (it.fmt === "spr") spr++; sk.add(it.skill); df[it.diff]++;
}
console.log({ items: n, perModule: n / 50, gen, fixed, sprShare: (spr / n).toFixed(2), skills: sk.size, df });
