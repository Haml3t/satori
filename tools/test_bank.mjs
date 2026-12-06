// Render every fixed-bank item's math with KaTeX; report failures.
import katex from "../vendor/katex/katex.mjs";
import fs from "fs";
const b = JSON.parse(fs.readFileSync(new URL("../bank/opensat.json", import.meta.url)));
let bad = 0;
for (const q of b) for (const t of [q.passage, q.stem, ...q.choices]) {
  for (const m of (t || "").matchAll(/\$([^$]+)\$/g)) {
    try { katex.renderToString(m[1], { throwOnError: true }); } catch (e) { bad++; console.log(q.id, "|", m[1].slice(0, 60), "|", e.message.slice(0, 60)); }
  }
  if (/\\[a-zA-Z]+/.test((t || "").replace(/\$[^$]*\$/g, ""))) { bad++; console.log(q.id, "raw TeX outside math:", t.slice(0, 80)); }
}
console.log(`${b.length} items, ${bad} problems`); process.exit(bad ? 1 : 0);
