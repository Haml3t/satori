// Rebuild a served generated item exactly from its logged template + difficulty + seed
// (events.data.items[] / answer events carry {tpl, diff, seed}; reports rows carry template, difficulty, seed).
// Usage: node tools/regen_item.mjs <template> <diff> <seed> [--json]
//   prints id, passage, stem, choices (key marked), accepted, mistakes. Check that the id matches the logged item_id.
import { loadAll, templates, make } from "../js/gens/index.js";
const [tpl, diff, seed] = process.argv.slice(2);
if (!tpl || !diff || seed == null) { console.error("usage: node tools/regen_item.mjs <template> <diff> <seed> [--json]"); process.exit(2); }
await loadAll(new URL("../js/gens/", import.meta.url).href);
const t = templates().find((x) => x.id === tpl);
if (!t) { console.error(`unknown template ${tpl}`); process.exit(1); }
const it = make(t, diff, seed); // seeds are logged as strings; make() stringifies them, so "7" and 7 give the same item
if (process.argv.includes("--json")) { console.log(JSON.stringify(it, null, 1)); process.exit(0); }
console.log(`id: ${it.id}\nskill: ${it.skill} · diff: ${it.diff} · fmt: ${it.fmt}`);
if (it.passage) console.log(`passage: ${it.passage.length > 400 ? it.passage.slice(0, 400) + ` … (${it.passage.length} chars)` : it.passage}`);
console.log(`stem: ${it.stem}`);
if (it.choices) it.choices.forEach((c, i) => console.log(`  ${"ABCD"[i]}${i === it.answer ? "*" : " "} ${c}${it.mistakes?.[i] ? `   (${it.mistakes[i]})` : ""}`));
else console.log(`accepted: ${(it.accepted || []).join(", ")}`);
