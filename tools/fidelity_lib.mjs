// Shared feature extraction for the fidelity tools (anchor.mjs, test_blueprint.mjs).
// One feature vector per item, computed the same way for official College Board items,
// generated items and OpenSAT items, so they can be compared on equal terms.
import fs from "fs";
// The "real-world context" rule lives in js/gens/ctx.js so module assembly (js/bank.js) and this measurement
// share literally the same detector.
import { words, isContext } from "../js/gens/ctx.js";

const ENT = { "&nbsp;": " ", "&rsquo;": "'", "&lsquo;": "'", "&ldquo;": '"', "&rdquo;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&minus;": "-", "&ndash;": "-", "&mdash;": "-", "&#36;": "$" };
const decode = (s) => s.replace(/&[#a-z0-9]+;/gi, (e) => ENT[e] ?? " ");

// Official HTML: MathML carries a spoken alttext; keep it as the math string, the rest is prose.
export function splitOfficial(html) {
  const math = [];
  const prose = decode((html || "").replace(/<math[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/g, (_, a) => { math.push(decode(a)); return " M "; })
    .replace(/<[^>]+>/g, " "));
  return { prose, math: math.join(" ; ") };
}
// Our items: TeX between $...$ is math, the rest (HTML stripped) is prose.
export function splitOurs(s) {
  const math = [];
  const prose = decode((s || "").replace(/\$([^$]+)\$/g, (_, m) => { math.push(m); return " M "; }).replace(/<[^>]+>/g, " "));
  return { prose, math: math.join(" ; ") };
}

// Context = a real-world scenario, decided by the shared detector in js/gens/ctx.js (see import above).

export function features({ stemProse, stemMath, choiceText = "", fmt, figure, stepMath = "" }) {
  const w = words(stemProse).length;
  const all = `${stemMath} ${choiceText}`;
  const nums = (stemMath + " " + stemProse).match(/\d[\d,]*(\.\d+)?/g) || [];
  const maxDigits = Math.max(0, ...nums.map((n) => n.replace(/[,.]/g, "").length));
  return {
    words: w,
    context: isContext(stemProse),
    maxDigits,
    nNums: nums.length,
    frac: /StartFraction|\\frac|\d\/\d|Over/.test(all) ? 1 : 0,
    dec: /\d\.\d/.test(stemMath + stemProse) ? 1 : 0,
    neg: /(^|[^\w])(-|negative |minus )\d/.test(stemMath) ? 1 : 0,
    rad: /sqrt|Root|StartRoot/.test(all) ? 1 : 0,
    pi: /\\pi|\bpi\b/.test(all) ? 1 : 0,
    pow: /\^|squared|cubed|Superscript/.test(all) ? 1 : 0,
    vars: new Set((stemMath.replace(/\\[a-z]+|StartFraction|EndFraction|Over|Superscript|Baseline|StartRoot|EndRoot|squared|cubed|times|plus|minus|equals|left|right|parenthesis/gi, " ").match(/\b[a-z]\b/g) || [])).size,
    figure: figure ? 1 : 0,
    spr: fmt === "spr" ? 1 : 0,
    eqSteps: Math.min(12, (stepMath.match(/=|equals/g) || []).length),
  };
}
export const FEATS = ["words", "context", "maxDigits", "nNums", "frac", "dec", "neg", "rad", "pi", "pow", "vars", "figure", "spr", "eqSteps"];

// CB skill code -> our skill id
export const CB2OURS = { "H.A.": "H.lin1", "H.B.": "H.linf", "H.C.": "H.lin2", "H.D.": "H.sys", "H.E.": "H.ineq",
  "P.A.": "P.eqx", "P.B.": "P.nle", "P.C.": "P.nlf", "Q.A.": "Q.rat", "Q.B.": "Q.pct", "Q.C.": "Q.one", "Q.D.": "Q.two",
  "Q.E.": "Q.prob", "Q.F.": "Q.inf", "Q.G.": "Q.stat", "S.A.": "S.av", "S.B.": "S.lat", "S.C.": "S.trig", "S.D.": "S.circ" };

export function loadOfficial(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    if (!/^[0-9a-f]{8}\.json$/.test(f)) continue;
    const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
    const s = splitOfficial(j.stem_html);
    const ch = (j.choices || []).map((c) => splitOfficial(c.content).math + " " + splitOfficial(c.content).prose).join(" ");
    // rationale: only the part explaining the key (before "Choice X is incorrect")
    const rat = splitOfficial((j.rationale_html || "").split(/Choice [A-D] is incorrect/)[0]);
    out.push({ id: j.questionId, skill: CB2OURS[j.skill_cd], diff: j.difficulty, band: j.score_band, fmt: j.format,
      f: features({ stemProse: s.prose, stemMath: s.math, choiceText: ch, fmt: j.format, figure: j.has_figure_or_table, stepMath: rat.math }) });
  }
  return out;
}

export function featuresOfOurs(it) {
  const s = splitOurs(it.stem), p = splitOurs(it.passage || "");
  return features({ stemProse: s.prose + " " + (/<table/.test(it.passage || "") ? "" : p.prose), stemMath: s.math + " " + p.math,
    choiceText: (it.choices || []).join(" "), fmt: it.fmt, figure: /<svg|<table|<img/.test((it.passage || "") + it.stem),
    stepMath: (it.steps || []).map((x) => splitOurs(x).math).join(" ; ") + " " + splitOurs(it.expl || "").math });
}

// z-scale on the official sample
export function scaler(rows) {
  const mu = {}, sd = {};
  for (const k of FEATS) { const v = rows.map((r) => r.f[k]); mu[k] = v.reduce((a, b) => a + b, 0) / v.length;
    sd[k] = Math.sqrt(v.reduce((a, b) => a + (b - mu[k]) ** 2, 0) / v.length) || 1; }
  return (f) => FEATS.map((k) => (f[k] - mu[k]) / sd[k]);
}
export const dist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
