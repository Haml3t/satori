// Shared helpers for the gaps4-* template batch (official variants with no template yet, SPR forms,
// figure forms). Not a skill file (index.js only loads js/gens/<skill id>.js).
// Pattern study only: official items were read privately for their structure; no College Board wording,
// numbers or ids are reused.
import { templates } from "./index.js";
import { fracAccept, fracFits } from "./Q.svg.js";

// Parse a choice string ("$-3$", "$\\frac{7}{2}$", "1,250", "$-\\frac{3}{4}$", "2.5") into a number, else null.
export function choiceNum(s) {
  let t = String(s).replace(/<[^>]+>/g, "").replace(/&#36;|\\\$/g, "").replace(/\$/g, "").replace(/\^\{?\\circ\}?|°/g, "").replace(/\{,\}/g, "").replace(/,/g, "").replace(/\s+/g, "").trim();
  let neg = 1;
  if (t.startsWith("-")) { neg = -1; t = t.slice(1); }
  if (/^\d+(\.\d+)?$/.test(t)) return neg * +t;
  const f = t.match(/^\\frac\{(\d+)\}\{(\d+)\}$/) || t.match(/^(\d+)\/(\d+)$/);
  if (f) return (neg * +f[1]) / +f[2];
  return null;
}
// Accepted SPR strings for a number (exact; the app also takes grid-truncated decimals). null if it can't be gridded.
export function sprAccept(v) {
  if (!Number.isFinite(v)) return null;
  if (Number.isInteger(v)) return String(v).replace("-", "").length <= 5 ? [String(v)] : null;
  for (let d = 2; d <= 1000; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) > 1e-9) continue;
    if (!fracFits(n, d)) return null;
    return fracAccept(n, d);
  }
  return null;
}

const STEM_FIX = [
  [/Which of the following is the value of/g, "What is the value of"],
  [/which of the following is the value of/g, "what is the value of"],
  [/Which of the following is equal to/g, "What is the value of"],
  [/which of the following is closest to/g, "what is"],
  [/Which of the following could be the value of/g, "What is one possible value of"],
  [/what is the value of/g, "what is the value of"],
  [/Find the slope/g, "What is the slope"],
  [/(What is the slope of line \$\w\$)\./g, "$1?"],
];
// SPR form of an existing MCQ template: same content, the key typed in instead of picked.
// base.gen is looked up lazily (all skill files are loaded by then), so no import cycle with skill files.
export function sprOf(baseId, id, { skill, diffs, tags = [], ok = () => true, stem = (s) => s } = {}) {
  return {
    id, skill: skill || baseId.split(".").slice(0, 2).join("."), fmt: "spr", diffs, tags: [...tags, "spr-form"],
    gen(r, d) {
      const base = templates().find((t) => t.id === baseId);
      if (!base) throw new Error(`sprOf: base ${baseId} not loaded`);
      const bd = (base.baseDiffs || base.diffs).includes(d) ? d : base.diffs.includes(d) ? d : (base.baseDiffs || base.diffs)[0];
      for (let i = 0; i < 60; i++) {
        const q = base.gen.call(base, r, bd);
        const key = q.choices?.[q.answer];
        const v = choiceNum(key);
        if (v == null) continue;
        const acc = sprAccept(v);
        if (!acc) continue;
        let s = q.stem;
        for (const [a, b] of STEM_FIX) s = s.replace(a, b);
        s = stem(s);
        if (/of the following|Which choice|which choice/.test(s) || !ok(q, v)) continue;
        return { passage: q.passage || "", stem: s, accepted: acc, value: choiceNum(acc[0]), expl: q.expl, steps: q.steps || ["Solve, then enter the value"] };
      }
      throw new Error(`sprOf ${id}: no numeric key`);
    },
  };
}

// Re-roll (deterministically, the rng just advances) when small values collapse the trap pool below 3.
export function retry(tpl) {
  const w = { ...tpl };
  w.gen = function (r, d) {
    for (let i = 0; i < 60; i++) {
      try { return tpl.gen.call(w, r, d); }
      catch (e) { if (!/need 3 distractors|RETRY/.test(e.message)) throw e; }
    }
    throw new Error(`${tpl.id}: could not build 3 distractors`);
  };
  return w;
}

// Data table (same markup/class as the other templates use).
export const dataTable = (head, rows, caption = "") =>
  `<table class="data">${caption ? `<caption>${caption}</caption>` : ""}<tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>` +
  rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") + `</table>`;
// Horizontal x/y table (two rows), the layout official items use for points on a line.
export const xyTable = (xs, ys, xl = "x", yl = "y") =>
  `<table class="data"><tr><th>$${xl}$</th>${xs.map((x) => `<td>$${x}$</td>`).join("")}</tr><tr><th>$${yl}$</th>${ys.map((y) => `<td>$${y}$</td>`).join("")}</tr></table>`;
// Vertical x/y table.
export const xyCols = (xs, ys, xl = "x", yl = "y") =>
  `<table class="data"><tr><th>$${xl}$</th><th>$${yl}$</th></tr>${xs.map((x, i) => `<tr><td>$${x}$</td><td>$${ys[i]}$</td></tr>`).join("")}</table>`;
// Label a choice ("Choice A" figure choices): wrap an SVG + caption so choices stay distinct strings.
export const figChoice = (svg, tag) => `<div class="figchoice" data-tag="${tag}">${svg}</div>`;
