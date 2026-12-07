// Blind check (fidelity protocol step 3): mix generated items with official CB items of the same skill and
// difficulty, strip source and label, shuffle. A rater (David) marks each item "official or generated?" and
// "E/M/H?". If generated items are easy to spot, or their labels don't match official ones, templates get fixed.
// Usage: node tools/blind_sheet.mjs [perCell=1] [seed=1]
//   writes ~/work/satori-private/fidelity/blind-<seed>.html (PRIVATE: contains CB items) and blind-<seed>-key.json
import fs from "fs";
import os from "os";
import { loadAll, generate } from "../js/gens/index.js";
import { CB2OURS } from "./fidelity_lib.mjs";
import { rng } from "../js/rng.js";
const per = +(process.argv[2] || 1), seed = process.argv[3] || "1";
const PRIV = `${os.homedir()}/work/satori-private`, dir = `${PRIV}/cb-survey/items`;
await loadAll(new URL("../js/gens/", import.meta.url).href);
const r = rng(`blind:${seed}`);
const off = fs.readdirSync(dir).filter((f) => /^[0-9a-f]{8}\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")));
const items = [];
for (const skill of Object.values(CB2OURS)) for (const d of ["E", "M", "H"]) for (let i = 0; i < per; i++) {
  const g = generate(skill, d, `blind${seed}:${i}`); if (g && g.diff === d) items.push({ src: "gen", id: g.id, skill, diff: d, stem: (g.passage || "") + "<p>" + g.stem + "</p>", choices: g.choices || [] });
  const pool = off.filter((o) => CB2OURS[o.skill_cd] === skill && o.difficulty === d);
  if (pool.length) { const o = r.pick(pool); items.push({ src: "cb", id: o.questionId, skill, diff: d, stem: o.stem_html, choices: (o.choices || []).map((c) => c.content) }); }
}
const order = r.shuffle(items.map((_, i) => i));
const key = order.map((i, n) => ({ n: n + 1, src: items[i].src, id: items[i].id, skill: items[i].skill, diff: items[i].diff }));
let html = `<!doctype html><meta charset=utf-8><title>SATori blind check ${seed}</title>
<link rel=stylesheet href="https://cdn.jsdelivr.net/npm/katex@0.16/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body,{delimiters:[{left:'$',right:'$',display:false}]})"></script>
<style>body{font:16px/1.5 system-ui;max-width:760px;margin:2em auto}section{border-top:1px solid #ccc;padding:1em 0}svg{max-width:340px}.ask{color:#555}</style>
<h1>Blind check ${seed}: ${key.length} items</h1><p>For each item write: <b>O</b> (official) or <b>G</b> (generated), and <b>E/M/H</b>. Example: <code>7 G M</code>. Skill is shown so you compare like with like.</p>`;
key.forEach((k, n) => { const it = items[order[n]];
  html += `<section><b>${k.n}.</b> <span class=ask>[${k.skill}]</span>${it.stem}${it.choices.length ? "<ol type=A>" + it.choices.map((c) => `<li>${c}</li>`).join("") + "</ol>" : "<p><i>(student-produced response)</i></p>"}</section>`; });
fs.mkdirSync(`${PRIV}/fidelity`, { recursive: true });
fs.writeFileSync(`${PRIV}/fidelity/blind-${seed}.html`, html);
fs.writeFileSync(`${PRIV}/fidelity/blind-${seed}-key.json`, JSON.stringify(key, null, 1));
console.log(`${key.length} items (${key.filter((k) => k.src === "gen").length} generated, ${key.filter((k) => k.src === "cb").length} official) -> ${PRIV}/fidelity/blind-${seed}.html`);
