// Export sample questions + step lists as Logseq-ready markdown blocks (math stays $...$).
import { loadAll, templates, make } from "../js/gens/index.js";
import { SKILLS, DIFF_NAME } from "../js/taxonomy.js";
await loadAll(new URL("../js/gens/", import.meta.url).href);
const seed = +(process.argv[2] || 7);
const L = "ABCD";
const clean = (s) => String(s || "")
  .replace(/&#36;/g, "＄")                                  // prose dollars: fullwidth sign so Logseq doesn't start math
  .replace(/\$\\begin\{aligned\}(.*?)\\end\{aligned\}\$/g, (m, b) => `$$\\begin{aligned}${b}\\end{aligned}$$`)
  .replace(/<br>/g, "\n");
const table = (html) => {
  if (!html) return "";
  const rows = [...html.matchAll(/<tr>(.*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd]>(.*?)<\/t[hd]>/g)].map((c) => c[1]));
  if (!rows.length) return "";
  return [`| ${rows[0].join(" | ")} |`, `| ${rows[0].map(() => "---").join(" | ")} |`, ...rows.slice(1).map((r) => `| ${r.join(" | ")} |`)].join("\n") + "\n";
};
const out = { questions: [], steps: [] };
for (const t of templates()) {
  for (const d of t.diffs) {
    const it = make(t, d, seed);
    let body = `**${SKILLS[t.skill].name}** · ${DIFF_NAME[d]} · ${t.fmt === "mcq" ? "multiple choice" : "fill-in"} · \`${t.id}\`\n`;
    body += table(it.passage) + clean(it.stem) + "\n";
    if (it.choices) body += it.choices.map((c, i) => `${L[i]}) ${clean(c)}${i === it.answer ? "  ✅" : it.mistakes?.[i] ? `  _(trap: ${it.mistakes[i]})_` : ""}`).join("\n") + "\n";
    else body += `Answer: **${it.accepted.join(" or ")}**\n`;
    body += `Explanation: ${clean(it.expl)}\nSteps expected: ${it.steps.map((s, i) => `${i + 1}. ${clean(s)}`).join("  ")}`;
    out.questions.push({ skill: t.skill, skillName: SKILLS[t.skill].name, body });
  }
  const it = make(t, t.diffs[t.diffs.length - 1], seed);
  out.steps.push({ skill: t.skill, skillName: SKILLS[t.skill].name, body: `\`${t.id}\` (${t.diffs.map((x) => DIFF_NAME[x]).join("/")}): ${it.steps.map((s, i) => `${i + 1}. ${clean(s)}`).join("  ")}` });
}
console.log(JSON.stringify(out));
