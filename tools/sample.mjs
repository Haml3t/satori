import { loadAll, templates, make } from "../js/gens/index.js";
await loadAll(new URL("../js/gens/", import.meta.url).href);
const seed = +(process.argv[2] || 7), filt = process.argv[3] || "";
for (const t of templates().filter(t => t.id.startsWith(filt))) for (const d of t.diffs) {
  const it = make(t, d, seed);
  console.log(`\n# ${t.id} [${d}] ${it.passage ? "[table] " : ""}${it.stem.replace(/<br>/g, " / ")}`);
  console.log(it.choices ? "   " + it.choices.map((c, i) => (i === it.answer ? "*" : "") + c).join(" | ") : "   answer: " + it.accepted);
}
