// Export sample items for a list of template ids as hl_bulk_insert outline JSON (Logseq review page).
// usage: node tools/export_gaps.mjs <seed> <id1,id2,...>  -> stdout JSON
import { loadAll, templates, make } from "../js/gens/index.js";
import { SKILLS, DIFF_NAME } from "../js/taxonomy.js";
await loadAll(new URL("../js/gens/", import.meta.url).href);
const seed = +(process.argv[2] || 7);
const want = new Set((process.argv[3] || "").split(",").filter(Boolean));
const L = "ABCD";
const clean = (s) => String(s || "")
  .replace(/&#36;/g, "＄")
  .replace(/<svg[\s\S]*?<\/svg>/g, "[figure]")
  .replace(/<br\s*\/?>/g, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/\s+/g, " ").trim();
const table = (html) => {
  if (!html) return "";
  const rows = [...html.matchAll(/<tr>(.*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map((c) => clean(c[1])));
  if (!rows.length) return clean(html);
  return rows.map((r) => r.join(" | ")).join(" / ");
};
const bySkill = new Map();
for (const t of templates()) {
  if (!want.has(t.id)) continue;
  if (!bySkill.has(t.skill)) bySkill.set(t.skill, []);
  for (const d of t.diffs) {
    const it = make(t, d, seed);
    const kids = [];
    const p = table(it.passage);
    if (p) kids.push({ text: "Given: " + p });
    if (it.choices) kids.push({ text: it.choices.map((c, i) => `${L[i]}) ${clean(c)}${i === it.answer ? " ✅" : it.mistakes?.[i] ? ` (trap: ${it.mistakes[i]})` : ""}`).join("  ·  ") });
    else kids.push({ text: `Answer: ${it.accepted.join(" or ")}` });
    kids.push({ text: "Explanation: " + clean(it.expl) });
    kids.push({ text: "Steps: " + it.steps.map((s, i) => `${i + 1}. ${clean(s)}`).join("  ") });
    bySkill.get(t.skill).push({ text: `${t.id} · ${DIFF_NAME[d]} · ${t.fmt === "mcq" ? "multiple choice" : "fill-in"}: ${clean(it.stem)}`, children: kids });
  }
}
const out = [...bySkill].map(([s, items]) => ({ text: `${SKILLS[s].name} (${s})`, props: { "logseq.property/heading": 3 }, children: items }));
console.log(JSON.stringify(out));
