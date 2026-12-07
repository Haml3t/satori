// Freeze a homework spec into concrete items (same numbers on paper and in the app).
// node tools/hw_freeze.mjs spec.json seed out.json
// spec: {title, sections:[{name, items:[{tpl,diff,match?} | {fixed:{skill,diff,fmt,stem,choices?,answer?,value?,expl}}]}]}
import fs from "fs";
import { SKILLS } from "../js/taxonomy.js";
const G = await import("../js/gens/index.js");
await G.loadAll(new URL("../js/gens/", import.meta.url).href);
const [specF, seed = "1", outF] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(specF, "utf8")), all = G.templates();
const items = [], seen = new Set();
for (const [si, sec] of spec.sections.entries()) for (const [k, x] of sec.items.entries()) {
  let it = null;
  if (x.fixed) {
    const f = { ...x.fixed };
    if (f.fmt === "mcq") { // shuffle hand-written choices deterministically (else the key is always A)
      const { rng } = await import("../js/rng.js"); const r = rng(`fixed|${seed}|${items.length}`);
      const order = r.shuffle(f.choices.map((_, i) => i)); f.answer = order.indexOf(f.answer); f.choices = order.map((i) => x.fixed.choices[i]);
    }
    it = { id: `t:${seed}:${items.length}`, src: "tutor", tpl: null, skill: f.skill, domain: SKILLS[f.skill].domain, diff: f.diff, fmt: f.fmt,
      tags: [], passage: f.passage || "", stem: f.stem, choices: f.choices, answer: f.answer, mistakes: {}, value: f.value,
      accepted: f.fmt === "spr" ? [String(f.value)] : undefined, expl: f.expl, steps: [] };
  } else {
    const t = all.find((u) => u.id === x.tpl); if (!t) throw new Error("no template " + x.tpl);
    const re = x.match ? new RegExp(x.match, "i") : null;
    for (let j = 0; j < 400 && !it; j++) {
      let c; try { c = G.make(t, x.diff, `${seed}:${si}:${k}:${j}`); } catch { continue; }
      if (re && !re.test(c.passage + " " + c.stem)) continue;
      if (seen.has(c.stem)) continue;
      it = c;
    }
    if (!it) throw new Error("no item for " + x.tpl);
  }
  seen.add(it.stem); it.section = sec.name; it.n = items.length + 1; items.push(it);
}
fs.writeFileSync(outF, JSON.stringify({ title: spec.title, seed, items }, null, 1));
console.log(items.length, "items ->", outF);
