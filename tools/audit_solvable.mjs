// Solvability audit for the generators (REPORT ONLY: never edits js/gens).
// Checks per template x difficulty over N seeds:
//   1 equivalence  - an MCQ distractor that is numerically/symbolically equal to the key (math.js, random points)
//   2 figures      - delegated to tools/audit_figures.cjs (headless Chrome, 390px + 820px)
//   3 context      - conservative text rules (fractional counts, money decimals, impossible %, unit mismatch, ...)
//   4 variety      - distinct passage+stem+choices over the N seeds
// Usage: node tools/audit_solvable.mjs [N=30] [idPrefix] [--no-fig] [--out DIR] [--date YYYY-MM-DD]
//   env PW=<playwright-core dir> CHROME=<chrome binary> for the figure pass.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { loadAll, templates, make } from "../js/gens/index.js";

const ROOT = new URL("..", import.meta.url).pathname;
const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const OUT = flag("--out") || path.join(process.env.HOME, "work/satori-private/quality");
const DATE = flag("--date") || new Date().toISOString().slice(0, 10);
const NOFIG = args.includes("--no-fig"); if (NOFIG) args.splice(args.indexOf("--no-fig"), 1);
const N = +(args[0] || 30), FILT = args[1] || "";
const TMP = path.join(process.env.TMPDIR || "/tmp", `satori-audit-${DATE}`);
fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(path.join(OUT, "png"), { recursive: true });

const require = createRequire(import.meta.url);
const math = require("../vendor/math.js");
await loadAll(new URL("../js/gens/", import.meta.url).href);

// ---------------------------------------------------------------- template id -> file:line
const SRC = {};
for (const f of fs.readdirSync(path.join(ROOT, "js/gens")).filter((f) => f.endsWith(".js"))) {
  fs.readFileSync(path.join(ROOT, "js/gens", f), "utf8").split("\n").forEach((ln, i) => {
    const m = ln.match(/\bid:\s*["'`]([^"'`]+)["'`]/); if (m && !SRC[m[1]]) SRC[m[1]] = `js/gens/${f}:${i + 1}`;
  });
}

// ---------------------------------------------------------------- text helpers
const decode = (s) => s.replace(/&#36;/g, "$").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&nbsp;/g, " ").replace(/&minus;|\u2212/g, "-").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const noSvg = (h) => String(h || "").replace(/<svg[\s\S]*?<\/svg>/g, " [figure] ");
// money spans -> "USD12.50" marker so "$" isn't confused with TeX
const moneyMark = (h) => h.replace(/<span class="nomath">&#36;([^<]*)<\/span>/g, "USD$1");
// plain prose: math kept as its content with simple TeX turned into words/numbers
function plain(h) {
  let s = moneyMark(noSvg(h)).replace(/<\/?[a-zA-Z][^>]*>/g, " ");
  s = decode(s);
  s = s.replace(/\$([^$]*)\$/g, (_, t) => " " + texToText(t) + " ");
  return s.replace(/\s+/g, " ").trim();
}
function texToText(t) {
  return t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\{,\}/g, ",").replace(/\\%/g, "%").replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\(left|right|,|;|!|quad)/g, " ").replace(/\\cdot|\\times/g, "*").replace(/[{}]/g, "").replace(/\\\$/g, "$").trim();
}
const prose = (h) => plain(h).replace(/USD/g, "$");               // for display
const strip = (h) => noSvg(moneyMark(h)).replace(/<\/?[a-zA-Z][^>]*>/g, " ");   // html removed, TeX kept

// ---------------------------------------------------------------- 1. equivalence (math.js)
const FUN = new Set(["sqrt", "nthRoot", "sin", "cos", "tan", "pi", "log", "abs", "exp", "e"]);
function braced(s, i) { // s[i] === "{" -> [content, endIndex]
  let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}" && --d === 0) return [s.slice(i + 1, j), j]; }
  throw new Error("brace");
}
function texToMath(t) {
  let s = t.replace(/\\left|\\right|\\displaystyle|\\[,;!:]|\\quad|\\ /g, " ").replace(/\{,\}/g, "").replace(/\\(dfrac|tfrac)/g, "\\frac")
    .replace(/\^\s*\\circ|\\circ|\\degree|°/g, "").replace(/\\%/g, "%").replace(/\\cdot|\\times/g, "*").replace(/\\div/g, "/")
    .replace(/\\pi/g, " pi ").replace(/\\(theta|alpha|beta)/g, " $1 ").replace(/\\(sin|cos|tan)/g, " $1 ").replace(/\u2212/g, "-")
    .replace(/\\(leq|le)\b/g, "<=").replace(/\\(geq|ge)\b/g, ">=").replace(/\\lt/g, "<").replace(/\\gt/g, ">");
  // \frac{a}{b}, \sqrt[n]{a}, \sqrt{a}, \text{..}, ^{..}, _{..}
  let out = "";
  for (let i = 0; i < s.length;) {
    if (s.startsWith("\\frac", i)) { const [a, j] = braced(s, s.indexOf("{", i)); const [b, k] = braced(s, j + 1); out += `((${texToMath(a)})/(${texToMath(b)}))`; i = k + 1; continue; }
    if (s.startsWith("\\sqrt[", i)) { const e = s.indexOf("]", i); const n = s.slice(i + 6, e); const [a, k] = braced(s, e + 1); out += `nthRoot(${texToMath(a)},${n})`; i = k + 1; continue; }
    if (s.startsWith("\\sqrt", i)) { const [a, k] = braced(s, s.indexOf("{", i)); out += `sqrt(${texToMath(a)})`; i = k + 1; continue; }
    if (s.startsWith("\\text", i) || s.startsWith("\\mathrm", i)) { const [a, k] = braced(s, s.indexOf("{", i)); out += ` \u00a7${a.trim()}\u00a7 `; i = k + 1; continue; }
    if ((s[i] === "^" || s[i] === "_") && s[i + 1] === "{") { const [a, k] = braced(s, i + 1); out += s[i] === "^" ? `^(${texToMath(a)})` : `_${a.replace(/\W/g, "")}`; i = k + 1; continue; }
    out += s[i++];
  }
  return out;
}
// split multi-letter identifiers into implicit products (xy -> x*y), keep function names and subscripts
const splitIds = (s) => s.replace(/[A-Za-z]+(_\w+)?/g, (w, sub) => {
  const base = sub ? w.slice(0, -sub.length) : w;
  if (FUN.has(base) || base === "theta" || base === "alpha" || base === "beta" || base === "nthRoot" || base.length === 1) return w;
  return base.split("").join("*") + (sub || "");
});
// choice -> { kind: num|expr|eq|ineq|point, ... } or null (unchecked)
function parseChoice(c) {
  let h = String(c).trim();
  let money = false;
  h = h.replace(/<span class="nomath">&#36;([^<]*)<\/span>/g, (_, v) => { money = true; return v; });
  if (/<(svg|table|img)/.test(h)) return null;
  h = decode(h.replace(/<\/?[a-zA-Z][^>]*>/g, " ")).trim();
  // math part(s): either the whole thing is $..$ (+ optional trailing unit words) or plain number text
  let mx, unit = "";
  const m = h.match(/^\$([^$]+)\$\s*([A-Za-z][A-Za-z .\-]*)?$/);
  if (m) { mx = texToMath(m[1]); unit = (m[2] || "").trim(); }
  else if (/^[-+]?[\d.,/ ]+%?\s*([A-Za-z][A-Za-z .\-]*)?$/.test(h)) { const mm = h.match(/^([-+]?[\d.,/ ]+%?)\s*(.*)$/); mx = mm[1]; unit = mm[2].trim(); }
  else return null;
  if (/\u00a7/.test(mx)) { // \text{ units} inside math -> unit
    const tx = [...mx.matchAll(/\u00a7([^\u00a7]*)\u00a7/g)].map((x) => x[1]).join(" ").trim();
    mx = mx.replace(/\u00a7[^\u00a7]*\u00a7/g, " "); unit = (tx + " " + unit).trim();
  }
  mx = mx.replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d+(?:\.\d+)?)\s*%/g, "($1/100)").trim();
  if (/\\(pm|mp|ne|neq|infty|cup|cap|in|emptyset|angle|triangle|overline|overleftrightarrow|mathbb|approx)|\\/.test(mx)) return null;
  if (/\bor\b|\band\b|;/.test(mx)) return null;
  // point (a, b)
  const pt = mx.match(/^\(\s*([^,()]+(?:\([^()]*\))?[^,()]*)\s*,\s*([^,()]+(?:\([^()]*\))?[^,()]*)\s*\)$/);
  try {
    if (pt) return { kind: "point", unit, money, parts: [pt[1], pt[2]].map((p) => math.parse(splitIds(p))) };
    const rel = mx.match(/<=|>=|<|>|=/g) || [];
    if (rel.length > 1) return null;
    if (rel.length === 1) {
      const r = rel[0], [l, rr] = mx.split(r);
      if (!l.trim() || !rr.trim()) return null;
      const fx = (side) => side.trim().replace(/^([a-zA-Z])\(\s*([a-z])\s*\)$/, "F$1"); // f(x) on its own -> symbol
      return { kind: r === "=" ? "eq" : "ineq", rel: r, unit, money, L: math.parse(splitIds(fx(l))), R: math.parse(splitIds(fx(rr))) };
    }
    const node = math.parse(splitIds(mx));
    return { kind: "expr", unit, money, node };
  } catch { return null; }
}
const syms = (node) => { const s = new Set(); node.traverse((n, p, parent) => { if (n.isSymbolNode && !(parent && parent.isFunctionNode && parent.fn === n) && !FUN.has(n.name)) s.add(n.name); }); return s; };
function symsOf(p) {
  const s = new Set();
  const add = (n) => syms(n).forEach((x) => s.add(x));
  if (p.kind === "expr") add(p.node); else if (p.kind === "point") p.parts.forEach(add); else { add(p.L); add(p.R); }
  return s;
}
const ev = (node, scope) => { try { const v = node.evaluate(scope); return typeof v === "number" ? v : (v && typeof v.re === "number" && Math.abs(v.im) < 1e-12 ? v.re : NaN); } catch { return NaN; } };
const close = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
// deterministic pseudo-random points
function* points(vars, k = 7) {
  let a = 0x9e3779b9; const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < k; i++) { const sc = {}; for (const v of vars) sc[v] = -3.7 + 8 * next(); yield sc; }
}
// true / false / null (cannot decide)
function equivalent(a, b) {
  if (!a || !b) return null;
  if (a.unit.toLowerCase() !== b.unit.toLowerCase()) return false; // different units: not the same answer as printed
  if (a.kind !== b.kind) {
    // "x = 3" vs "3": not comparable
    return null;
  }
  const vars = [...new Set([...symsOf(a), ...symsOf(b)])];
  let good = 0;
  if (a.kind === "expr" || a.kind === "point") {
    const na = a.kind === "expr" ? [a.node] : a.parts, nb = b.kind === "expr" ? [b.node] : b.parts;
    for (const sc of points(vars)) {
      const va = na.map((n) => ev(n, sc)), vb = nb.map((n) => ev(n, sc));
      if (va.some((v) => !Number.isFinite(v)) || vb.some((v) => !Number.isFinite(v))) continue;
      if (va.some((v, i) => !close(v, vb[i]))) return false;
      good++;
      if (!vars.length) break;
    }
    return good ? true : null;
  }
  // equations / inequalities: L-R proportional (positive ratio and same strictness for inequalities)
  const norm = (p) => { // ineq: make it "expr > 0" / "expr >= 0"
    if (p.kind === "eq") return { d: new math.OperatorNode("-", "subtract", [p.L, p.R]), strict: null };
    const gt = p.rel[0] === ">", strict = p.rel.length === 1;
    return { d: gt ? new math.OperatorNode("-", "subtract", [p.L, p.R]) : new math.OperatorNode("-", "subtract", [p.R, p.L]), strict };
  };
  const A = norm(a), B = norm(b);
  if (a.kind === "ineq" && A.strict !== B.strict) return false;
  if (!vars.length) return null;
  let ratio = null;
  for (const sc of points(vars, 9)) {
    const x = ev(A.d, sc), y = ev(B.d, sc);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9) continue;
    if (Math.abs(y) < 1e-12 || Math.abs(x) < 1e-12) return false;
    const r = x / y; if (ratio == null) ratio = r; else if (!close(r, ratio)) return false;
    good++;
  }
  if (good < 3) return null;
  if (a.kind === "ineq" && ratio < 0) return false;
  return true;
}
// association statements: "As the X increases, the Y tends to decrease" == "As the X decreases, the Y tends to increase"
function assocSig(c) {
  const t = plain(c).toLowerCase().replace(/[.,]/g, "");
  let m = t.match(/^as (?:the )?(.+?) (increases|decreases) (?:the )?(.+?) tends to (increase|decrease)$/);
  if (m) return `${m[1]}|${m[3]}|${(m[2][0] === m[4][0]) ? "+" : "-"}`;
  m = t.match(/^(?:the )?(.+?) tends to (increase|decrease) as (?:the )?(.+?) (increases|decreases)$/);
  if (m) return `${m[3]}|${m[1]}|${(m[2][0] === m[4][0]) ? "+" : "-"}`;
  return null;
}
// questions whose distractors are SUPPOSED to be equivalent rewrites ("which form shows the vertex")
const FORM_Q = /\b(form|displays?|shows?|appears? as|written as|directly|as a (constant|coefficient|term))\b/i;

// ---------------------------------------------------------------- 3. context sanity rules
const COUNT_NOUNS = "people|persons|students|tickets|items|books|cars|trucks|buses|employees|workers|members|players|children|kids|adults|customers|visitors|apples|oranges|shirts|chairs|tables|boxes|bags|pens|pencils|plants|trees|animals|dogs|cats|birds|eggs|cookies|cupcakes|muffins|games|songs|houses|rooms|tiles|coins|marbles|cards|questions|packages|bottles|cans|seats|passengers|patients|voters|residents|teachers|athletes|runners|guests|attendees|shoppers|bracelets|necklaces|posters|stickers|photos|t-shirts|hats|bikes|bicycles|tires|computers|phones|laptops|lamps|toys|puzzles|sandwiches|pizzas|tacos|bracelets|batteries|cartons|crates|pallets|boats";
const RE_COUNT = new RegExp(`(?<![\\w.])(-\\s?\\d[\\d,]*(?:\\.\\d+)?|\\d[\\d,]*\\.\\d+|\\d+/\\d+)\\s+(?:more |fewer |additional |extra |new |adult |student |child )?(${COUNT_NOUNS})\\b`, "gi");
const AVG_CTX = /(average|mean|median|per|each|expected|rate|ratio|estimate|predicted|approximately|about|model)\W+(\w+\W+){0,6}$/i;
const UNITS = {
  length: ["inch", "inches", "foot", "feet", "yard", "yards", "mile", "miles", "meter", "meters", "centimeter", "centimeters", "millimeter", "millimeters", "kilometer", "kilometers"],
  time: ["second", "seconds", "minute", "minutes", "hour", "hours", "day", "days", "week", "weeks", "month", "months", "year", "years"],
  money: ["dollar", "dollars", "cent", "cents"],
  mass: ["gram", "grams", "kilogram", "kilograms", "pound", "pounds", "ounce", "ounces", "ton", "tons"],
  volume: ["liter", "liters", "milliliter", "milliliters", "gallon", "gallons", "quart", "quarts", "cup", "cups", "pint", "pints"],
};
const FAMILY = {}; for (const [f, ws] of Object.entries(UNITS)) for (const w of ws) FAMILY[w] = f;
const stem1 = (w) => w.replace(/(inches|feet)$/, (x) => (x === "feet" ? "foot" : "inch")).replace(/s$/, "");
const unitWords = (s) => (s.toLowerCase().match(/\b[a-z]+\b/g) || []).filter((w) => FAMILY[w]);
const SQUARE = /\b(square|cubic|sq\.?)\s+$/i;
const ENTITY = /\b(Store|Shop|Company|Factory|Farm|School|Class|Team|Restaurant|Bakery|Hospital|Library|Theater|Gym|Club|Bank|Airline|Brand)\s+[A-Z]\b/g;
const BAD_PAIR = {
  Store: /\b(concert|attendees|voters|patients|runners|passengers|residents|audience)\b/i, Shop: /\b(concert|attendees|voters|patients|runners|passengers)\b/i,
  Company: /\b(concert|patients|voters)\b/i, Factory: /\b(concert|attendees|voters|patients|students)\b/i, Farm: /\b(concert|students|patients|voters|passengers)\b/i,
  School: /\b(customers|shoppers|patients|sales)\b/i, Class: /\b(customers|shoppers|patients)\b/i, Hospital: /\b(students|shoppers|customers)\b/i,
  Restaurant: /\b(students|patients|voters)\b/i, Bakery: /\b(students|patients|voters|concert)\b/i,
};
const PLURAL_UNITS = /(?<![\d.,\-/])\b1\s+(hours|minutes|seconds|days|weeks|months|years|dollars|cents|people|students|tickets|miles|meters|feet|inches|pounds|ounces|grams|liters|gallons|items|units)\b/g;
function contextFlags(it) {
  const flags = [];
  const P = plain(it.passage + " " + it.stem);
  const all = P + " " + (it.choices || []).map(plain).join(" | ");
  const add = (cls, ex) => flags.push({ cls, ex: ex.slice(0, 140) });
  // fractional / negative counts of discrete things (skip averages, rates, model predictions)
  for (const src of [P, ...(it.choices || []).map(plain)]) for (const mm of src.matchAll(RE_COUNT)) {
    const before = src.slice(Math.max(0, mm.index - 60), mm.index);
    if (AVG_CTX.test(before) || /\bmillion|thousand|billion\b/.test(mm[0])) continue;
    if (/-/.test(mm[1]) && /\b(change|difference|increase|decrease)\b/i.test(before)) continue;
    add("count-not-whole", src.slice(Math.max(0, mm.index - 40), mm.index + mm[0].length + 10));
  }
  // money with > 2 decimals (money() spans become USDx.xxx; also "x.xxx dollars")
  for (const mm of all.matchAll(/USD-?[\d,]*\.\d{3,}|\b\d[\d,]*\.\d{3,}\s+dollars\b|\$\s?\d[\d,]*\.\d{3,}/g)) add("money-decimals", mm[0]);
  for (const mm of all.matchAll(/USD-?[\d,]*\.\d(?!\d)/g)) add("money-one-decimal", mm[0]);
  // percentages > 100 of a part-of-whole (impossible), negative "N% of"
  for (const mm of all.matchAll(/(-?\d[\d,]*(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(the|all|his|her|their|its|a|an)\s+(\w+)/gi)) {
    const v = +mm[1].replace(/,/g, "");
    if ((v > 100 || v < 0) && !/(increas|decreas|grow|grew|more than|greater|original|price|cost|value|amount|budget|goal|target|last|previous|markup|return)/i.test(mm[3] + " " + all.slice(Math.max(0, mm.index - 50), mm.index))) add("percent-impossible", mm[0]);
  }
  for (const mm of all.matchAll(/probability (?:is|equals|of [^.?,]{0,40}? (?:is|equals))\s+(-?\d+(?:\.\d+)?)(?!\s*[a-z%\d])/gi)) if (+mm[1] > 1 || +mm[1] < 0) add("probability-out-of-range", mm[0]);
  // unit asked vs unit on the key
  if (it.fmt === "mcq") {
    const q = P.split(/(?<=[.?!])\s+/).filter((x) => /\?|which|what|how/i.test(x)).pop() || "";
    const qm = q.match(/\b(?:how many|how much|number of|in|in terms of|measured in)\s+(?:square |cubic )?([a-z]+)/gi) || [];
    const asked = qm.flatMap(unitWords);
    const key = plain(it.choices[it.answer]), kUnits = unitWords(key.replace(/^[^a-z]*/i, ""));
    if (asked.length && kUnits.length) {
      for (const ku of kUnits) {
        const fam = FAMILY[ku];
        const same = asked.filter((a) => FAMILY[a] === fam);
        if (same.length && !same.some((a) => stem1(a) === stem1(ku))) add("unit-mismatch-key", `asks ${same.join("/")} but key is "${key}"`);
      }
    }
  }
  // generic label vs population that does not fit it ("Store X" + concert attendees)
  for (const mm of all.matchAll(ENTITY)) { const re = BAD_PAIR[mm[1]]; if (re && re.test(all)) add("entity-population-mismatch", `${mm[0]} ... ${all.match(re)[0]}`); }
  // repeated words, a/an, "1 hours", leftover template tokens
  const words = plain(moneyMark(noSvg(it.passage + " " + it.stem)).replace(/\$[^$]*\$/g, " M "));
  for (const mm of words.matchAll(/\b([A-Za-z]{2,})\s+\1\b/gi)) if (!/^(that|had|is)$/i.test(mm[1])) add("repeated-word", words.slice(Math.max(0, mm.index - 30), mm.index + mm[0].length + 20));
  for (const mm of words.matchAll(/\ba ([aei][a-z]+)\b/g)) if (!/^(one|once|use|unit|uni|euro|eu)/i.test(mm[1])) add("a-an", words.slice(Math.max(0, mm.index - 20), mm.index + mm[0].length + 10));
  for (const mm of words.matchAll(/\ban ([bcdfgjklmnpqrstvwyz][a-z]{2,})\b/g)) if (!/^(hour|honest|honor|herb)/i.test(mm[1])) add("a-an", words.slice(Math.max(0, mm.index - 20), mm.index + mm[0].length + 10));
  // the same 4-word phrase twice in the stem ("... remaining in a tank after t minutes, remaining in a tank")
  // "association between the number of seeds planted and the number of seeds": the two quantities read as the same thing
  for (const mm of P.matchAll(/\bbetween (?:the )?([a-z][a-z ]{3,60}?) and (?:the )?([a-z][a-z ]{3,60}?)[?.,]/gi)) {
    const a = mm[1].trim().toLowerCase(), b = mm[2].trim().toLowerCase();
    if (a === b || a.startsWith(b + " ") || b.startsWith(a + " ")) add("same-quantity-twice", mm[0]);
  }
  for (const mm of all.matchAll(PLURAL_UNITS)) add("one-plural", all.slice(Math.max(0, mm.index - 20), mm.index + mm[0].length + 5));
  // the stem points at a figure/table that is not there
  if (!/<(svg|table)/.test(it.passage + it.stem) && /\b(is|are) shown|shown (in|below|above)|the table (below|above|shows|gives)|in the table|the figure|the graph (below|above|shows)|graphed below|the (dot plot|histogram|box plot|scatterplot|bar graph)\b/i.test(P)) add("referenced-figure-missing", P.slice(0, 140));
  const raw = strip(it.passage + " " + it.stem + " " + (it.choices || []).join(" ")).replace(/\$[^$]*\$/g, " ");
  if (/\$\{|\}\}|\{\{|\[object|\bnull\b|\bNaN\b/.test(raw)) add("template-token", raw.match(/.{0,30}(\$\{|\}\}|\{\{|\[object|\bnull\b|\bNaN\b).{0,30}/)[0]);
  if (/\\[a-zA-Z]+/.test(raw)) add("tex-outside-math", raw.match(/.{0,30}\\[a-zA-Z]+.{0,30}/)[0]);
  return flags;
}

// read-from-graph targets for the figure linter: numbers the student must READ off the figure
const READ_RE = /what is the value of [a-z]\(\s*-?\d|\b[a-z]\(\s*-?\d+(\.\d+)?\s*\)\s*\?|y-intercept|x-intercept|maximum value|minimum value|\bvertex\b|(value of y|y-coordinate)[^.?]*when x\s*=|\bat x\s*=|\bwhen [a-z]\s*=|according to the graph, (what|how many)/i;
function readTargets(it) {
  if (!/<svg/.test(it.passage + it.stem)) return null;
  const P = plain(it.passage + " " + it.stem);
  if (!READ_RE.test(P)) return null;
  const t = { key: null, args: [], eqGiven: /\$\s*[a-zA-Z](\([a-z]\))?\s*=\s*[^$]*[a-z][^$]*\$/.test(it.stem) };
  const kv = typeof it.value === "number" ? it.value : (it.fmt === "mcq" ? (() => { const p = parseChoice(it.choices[it.answer]); if (p?.kind === "expr" && !symsOf(p).size) { const v = ev(p.node, {}); return Number.isFinite(v) ? v : null; } return null; })() : null);
  if (kv != null) t.key = kv;
  for (const mm of P.matchAll(/\b[a-z]\(\s*(-?\d+(?:\.\d+)?)\s*\)|\b(?:x|t)\s*=\s*(-?\d+(?:\.\d+)?)/g)) t.args.push(+(mm[1] ?? mm[2]));
  return t;
}
const CTX_RE = /\b(dollars?|cents?|hours?|minutes?|seconds?|days?|weeks?|months?|years?|meters?|feet|foot|inches|miles?|kilometers?|centimeters?|gallons?|liters?|pounds?|grams?|kilograms?|degrees|cost|price|temperature|height|distance|population|sales|profit|revenue|speed)\b/i;

// ---------------------------------------------------------------- run
const cells = []; const items = []; let throws = 0;
const t0 = Date.now();
for (const t of templates().filter((t) => t.id.startsWith(FILT))) for (const d of t.diffs) {
  const cell = { tpl: t.id, diff: d, fmt: t.fmt, skill: t.skill, src: SRC[t.id] || `js/gens/${t.skill}.js (id built dynamically)`, n: 0, throws: [], equiv: [], equivForm: [], equivDistr: [], unchecked: 0, choicesChecked: 0, context: {}, variety: 0, items: [] };
  const uniq = new Set();
  for (let s = 0; s < N; s++) {
    let it; try { it = make(t, d, s); } catch (e) { throws++; cell.throws.push({ seed: s, err: e.message.slice(0, 80) }); continue; }
    cell.n++;
    uniq.add(JSON.stringify([it.passage, it.stem, it.choices || it.accepted]));
    // 1 equivalence
    if (t.fmt === "mcq") {
      const ps = it.choices.map(parseChoice);
      ps.forEach((p) => (p ? cell.choicesChecked++ : cell.unchecked++));
      for (let i = 0; i < 4; i++) {
        if (i === it.answer) continue;
        const sa = assocSig(it.choices[it.answer]), sb = assocSig(it.choices[i]);
        const e = sa && sb ? sa === sb : equivalent(ps[it.answer], ps[i]);
        if (e === true) (FORM_Q.test(plain(it.stem)) ? cell.equivForm : cell.equiv).push({ seed: s, key: it.choices[it.answer], dup: it.choices[i] });
        for (let j = i + 1; j < 4; j++) if (j !== it.answer && ((assocSig(it.choices[i]) && assocSig(it.choices[i]) === assocSig(it.choices[j])) || equivalent(ps[i], ps[j]) === true) && !FORM_Q.test(plain(it.stem))) cell.equivDistr.push({ seed: s, a: it.choices[i], b: it.choices[j] });
      }
    }
    // 3 context
    for (const f of contextFlags(it)) (cell.context[f.cls] ??= []).push({ seed: s, ex: f.ex });
    items.push({ k: `${t.id}|${d}|${s}`, tpl: t.id, diff: d, seed: s, fmt: t.fmt, passage: it.passage, stem: it.stem, choices: it.choices || null,
      read: readTargets(it), ctx: CTX_RE.test(plain(it.passage + " " + it.stem)) });
  }
  cell.variety = uniq.size;
  cells.push(cell);
}
console.error(`generated ${items.length} items in ${cells.length} cells (${throws} throws) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// ---------------------------------------------------------------- 2. figure pass (child process)
const itemsFile = path.join(TMP, "items.json"), figFile = path.join(TMP, "figs.json");
// items that already fail a text rule get a PNG too (first per cell x class)
const want = new Set();
for (const c of cells) {
  const firsts = [c.equiv[0], c.equivDistr[0], ...Object.values(c.context).map((v) => v[0])].filter(Boolean);
  for (const f of firsts) want.add(`${c.tpl}|${c.diff}|${f.seed}`);
}
for (const it of items) it.wantPng = want.has(it.k);
fs.writeFileSync(itemsFile, JSON.stringify(items));
let figs = { items: {}, pngs: {}, meta: {} };
if (!NOFIG) {
  const r = spawnSync(process.execPath, [path.join(ROOT, "tools/audit_figures.cjs"), itemsFile, figFile, path.join(OUT, "png"), ROOT], { stdio: "inherit", env: process.env, timeout: 3 * 3600e3 });
  if (r.status !== 0) { console.error("figure pass failed", r.status, r.error); process.exit(2); }
  figs = JSON.parse(fs.readFileSync(figFile, "utf8"));
}

// ---------------------------------------------------------------- merge + score
// severity: how badly a defect class breaks solvability (used for ranking)
const SEV = {
  "throw": 5, "equiv-key": 5, "katex-error": 5, "raw-tex": 4, "figure-missing-tick-labels": 4, "axis-scale-unreadable": 4, "read-target-off-grid": 4, "read-target-outside-window": 5, "grid-too-dense": 2,
  "axis-title-missing": 3, "context-plane-no-titles": 3, "point-off-grid": 3, "bar-off-grid": 3, "curve-lattice<2": 2, "card-overflow": 3, "text-outside-viewbox": 3,
  "text-overlap": 3, "font<10px@390": 1, "grid-step-odd": 1, "equiv-distractors": 2, "unit-mismatch-key": 3, "count-not-whole": 3, "money-decimals": 3,
  "percent-impossible": 3, "probability-out-of-range": 3, "entity-population-mismatch": 2, "repeated-word": 1, "same-quantity-twice": 4, "a-an": 1, "one-plural": 1, "money-one-decimal": 1,
  "template-token": 4, "referenced-figure-missing": 5, "tex-outside-math": 3, "low-variety": 2, "scale-inconsistent": 4,
};
const FIGCLS = new Set(["read-target-outside-window", "grid-too-dense", "katex-error", "raw-tex", "figure-missing-tick-labels", "axis-scale-unreadable", "read-target-off-grid", "axis-title-missing", "context-plane-no-titles",
  "point-off-grid", "bar-off-grid", "curve-lattice<2", "card-overflow", "text-outside-viewbox", "text-overlap", "font<10px@390", "grid-step-odd", "scale-inconsistent"]);
const CTXCLS = new Set(["unit-mismatch-key", "count-not-whole", "money-decimals", "percent-impossible", "probability-out-of-range", "entity-population-mismatch",
  "repeated-word", "same-quantity-twice", "a-an", "one-plural", "money-one-decimal", "template-token", "tex-outside-math", "referenced-figure-missing"]);
const out = { date: DATE, seedsPerCell: N, cells: [], classes: {}, unautomated: [], needsInstrumentation: figs.meta?.needsInstrumentation || [] };
const pngOf = (k) => figs.pngs?.[k] || null;
for (const c of cells) {
  const fails = {}; // cls -> {count, examples:[{seed, detail, png}]}
  // count distinct failing seeds per class; keep up to 3 example seeds (distinct)
  const addF = (cls, seed, detail) => { const f = (fails[cls] ??= { count: 0, seeds: new Set(), examples: [] }); if (f.seeds.has(seed)) return; f.seeds.add(seed); f.count++; if (f.examples.length < 3) f.examples.push({ seed, detail, png: pngOf(`${c.tpl}|${c.diff}|${seed}`) }); };
  for (const x of c.throws) addF("throw", x.seed, x.err);
  for (const x of c.equiv) addF("equiv-key", x.seed, `key ${x.key} == distractor ${x.dup}`);
  for (const x of c.equivDistr) addF("equiv-distractors", x.seed, `${x.a} == ${x.b}`);
  for (const [cls, xs] of Object.entries(c.context)) for (const x of xs) addF(cls, x.seed, x.ex);
  for (let s = 0; s < N; s++) for (const f of figs.items?.[`${c.tpl}|${c.diff}|${s}`] || []) addF(f.cls, s, f.detail);
  if (c.variety < Math.ceil((20 / 30) * c.n)) addF("low-variety", 0, `${c.variety}/${c.n} distinct passage+stem+choices`);
  const score = Object.entries(fails).reduce((a, [k, v]) => a + (SEV[k] || 1) * Math.min(1, v.count / Math.max(1, c.n)) * 10 + (SEV[k] || 1), 0);
  for (const v of Object.values(fails)) delete v.seeds;
  for (const [k, v] of Object.entries(fails)) { const g = (out.classes[k] ??= { items: 0, cells: 0 }); g.items += v.count; g.cells++; }
  out.cells.push({
    template: c.tpl, diff: c.diff, fmt: c.fmt, skill: c.skill, src: c.src, items: c.n, variety: c.variety,
    equivUnchecked: c.unchecked, equivChecked: c.choicesChecked, equivFormExpected: c.equivForm.length,
    checks: {
      equivalence: c.fmt !== "mcq" ? "n/a" : (fails["equiv-key"] ? "fail" : "pass"),
      figures: Object.keys(fails).some((k) => FIGCLS.has(k)) ? "fail" : "pass",
      context: Object.keys(fails).some((k) => CTXCLS.has(k)) ? "fail" : "pass",
      variety: fails["low-variety"] ? "fail" : "pass",
    },
    score: Math.round(score * 10) / 10, failures: fails,
  });
}
// rank: worst severity first (solvability before polish), then by severity-weighted failure rate
for (const c of out.cells) c.maxSev = Math.max(0, ...Object.keys(c.failures).map((k) => SEV[k] || 1));
out.cells.sort((a, b) => b.maxSev - a.maxSev || b.score - a.score);
// ---------------------------------------------------------------- report
const DESC = {
  "throw": "generator threw for this seed",
  "equiv-key": "a distractor is mathematically equivalent to the key (two correct answers)",
  "equiv-distractors": "two distractors are equivalent to each other (free elimination; not a wrong key)",
  "referenced-figure-missing": "stem points at a figure/table that is not in the item",
  "katex-error": "KaTeX error element in the rendered item",
  "raw-tex": "raw TeX / stray $ visible in the rendered text",
  "tex-outside-math": "backslash command outside $...$ in the source text",
  "template-token": "leftover template token (${, {{, null, NaN, [object)",
  "card-overflow": "question card scrolls horizontally (content wider than the screen)",
  "text-outside-viewbox": "SVG text clipped at the figure edge",
  "text-overlap": "SVG text labels overlap",
  "font<10px@390": "SVG text renders below 10px on a 390px phone",
  "figure-missing-tick-labels": "a value axis has fewer than 2 numeric tick labels",
  "axis-scale-unreadable": "label step is not a whole number of gridlines, or > 4 unlabeled gridlines between labels",
  "scale-inconsistent": "tick labels are not on one linear scale",
  "grid-step-odd": "unlabeled gridlines step by a non-round amount (e.g. 3, 6, 7)",
  "grid-too-dense": "gridlines < 6px apart on a phone (cannot be counted)",
  "axis-title-missing": "context item, but an axis has no title/units",
  "context-plane-no-titles": "context item drawn with plane(), which cannot show axis titles/units",
  "point-off-grid": "a plotted data point is not on a gridline (value must be guessed)",
  "bar-off-grid": "a bar top falls between gridlines",
  "curve-lattice<2": "a plotted line/curve passes through fewer than 2 gridline intersections",
  "read-target-off-grid": "the value the stem asks the student to read is not on any gridline",
  "read-target-outside-window": "the value asked for is outside the drawn window",
  "count-not-whole": "negative or fractional count of discrete things",
  "money-decimals": "money with more than 2 decimals",
  "money-one-decimal": "money with 1 decimal ($3.5)",
  "percent-impossible": "part-of-whole percentage > 100 or < 0",
  "probability-out-of-range": "probability outside [0, 1]",
  "unit-mismatch-key": "the question asks for one unit, the key carries another of the same kind",
  "entity-population-mismatch": "group label does not fit the population (e.g. Store X + concert attendees)",
  "repeated-word": "repeated word",
  "same-quantity-twice": "the stem relates a quantity to itself ('between the number of seeds planted and the number of seeds')",
  "a-an": "a/an before the wrong sound",
  "one-plural": "'1' followed by a plural noun (1 feet, 1 units)",
  "low-variety": "fewer than 20 distinct passage+stem+choices per 30 seeds",
};
const FAILSEV = 3;
const fmtD = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ").slice(0, 160);
const L = [];
L.push(`# SATori solvability audit ${DATE}`, "");
L.push(`Report only (no generator edits). ${N} seeds per template x difficulty, ${out.cells.length} cells, ${items.length} items. Tools: \`node tools/audit_solvable.mjs ${N}\` (+ tools/audit_figures.cjs, headless Chrome at 390px and 820px).`);
L.push(`Machine-readable: audit-${DATE}.json. PNGs: png/ (first failing seed per cell x class, rendered at 390px unless the defect only shows at 820px).`, "");
L.push(`Severity: 5 = unsolvable/wrong key, 4 = cannot read what is needed, 3 = misleading/awkward but solvable, 1-2 = polish. Cells with any class of severity >= ${FAILSEV} count as failing; lower classes are warnings.`, "");
const failing = out.cells.filter((c) => Object.keys(c.failures).some((k) => (SEV[k] || 1) >= FAILSEV));
const warnOnly = out.cells.filter((c) => Object.keys(c.failures).length && !failing.includes(c));
L.push(`**${failing.length} failing cells, ${warnOnly.length} warning-only cells, ${out.cells.length - failing.length - warnOnly.length} clean.**`, "");
L.push("## Defect classes", "", "| class | sev | items | cells | meaning |", "|---|---|---|---|---|");
for (const [k, v] of Object.entries(out.classes).sort((a, b) => (SEV[b[0]] || 1) - (SEV[a[0]] || 1) || b[1].items - a[1].items)) L.push(`| ${k} | ${SEV[k] || 1} | ${v.items} | ${v.cells} | ${DESC[k] || ""} |`);
let u = 0, ch = 0, fe = 0; for (const c of out.cells) { u += c.equivUnchecked; ch += c.equivChecked; fe += c.equivFormExpected; }
L.push("", `Equivalence coverage: ${ch} MCQ choices parsed and compared, ${u} unchecked (prose/table/graph choices; counted, not failed). ${fe} key-equivalent distractors were skipped because the stem asks for a form ("which form shows ...").`, "");
L.push("## 10 worst cells", "");
failing.slice(0, 10).forEach((c, i) => {
  const top = Object.entries(c.failures).sort((a, b) => (SEV[b[0]] || 1) - (SEV[a[0]] || 1) || b[1].count - a[1].count)[0];
  L.push(`${i + 1}. **${c.template} ${c.diff}** (${c.src}): ${top[0]} in ${top[1].count}/${c.items}: ${fmtD(top[1].examples[0].detail)} (seed ${top[1].examples[0].seed})`);
});
L.push("", "## Failing cells, worst first", "");
for (const c of failing) {
  L.push(`### ${c.template} ${c.diff} (${c.fmt}) score ${c.score}`, `Source: ${c.src}. Variety ${c.variety}/${c.items}.`, "");
  for (const [k, v] of Object.entries(c.failures).sort((a, b) => (SEV[b[0]] || 1) - (SEV[a[0]] || 1))) {
    const e = v.examples[0];
    L.push(`- **${k}** (sev ${SEV[k] || 1}) ${v.count}x: ${fmtD(e.detail)}. Seeds ${v.examples.map((x) => x.seed).join(", ")}.${e.png ? ` PNG: ${e.png}` : ""}`);
  }
  L.push("");
}
L.push("## Warning-only cells", "", "| cell | source | warnings |", "|---|---|---|");
for (const c of warnOnly) L.push(`| ${c.template} ${c.diff} | ${c.src} | ${Object.entries(c.failures).map(([k, v]) => `${k} x${v.count} (seed ${v.examples[0].seed}${v.examples[0].png ? `, ${path.basename(v.examples[0].png)}` : ""}): ${fmtD(v.examples[0].detail).slice(0, 90)}`).join("<br>")} |`);
const manual = path.join(OUT, `manual-${DATE}.md`);
if (fs.existsSync(manual)) L.push("", fs.readFileSync(manual, "utf8").trim());
L.push("", "## Figure helpers that expose no metadata (needs instrumentation)", "",
  "The read-target, title and gridline checks infer intent from SVG geometry + stem text. To make them exact, each helper should return (or attach as data-* attributes) the axis ranges, grid/label steps, axis titles and the list of values the item expects the student to read:", "");
for (const h of out.needsInstrumentation) L.push(`- ${h.helper} (${h.figure})`);
L.push("", "## Rules not automated (and why)", "",
  "- Context realism beyond word lists (is 1,200 kelvins plausible for a gas at 8 atm? do seeds germinated exceed seeds planted?): needs per-context value ranges in each template; no metadata today.",
  "- Whether a prose choice is a correct reading of the data (\"tends to increase\" vs the plotted trend): only the association-sentence form is normalised; other prose choices are counted as unchecked.",
  "- Equivalence of equations in different variables, systems, compound inequalities, \u00b1 and set answers: parser marks them unchecked.",
  "- Whether a distractor is a *named* plausible mistake vs noise, and whether difficulty labels fit: judgement, see the fidelity protocol.",
  "- Whether the figure matches the stem (the curve drawn is the function in the key, the labeled angle is the one asked): helpers don't expose the drawn function/angle; needs instrumentation above.",
  "- Geometry figures (geo.js) drawn to a misleading scale, labels attached to the wrong side/vertex: only clipping/overlap is checked; the rest needs eyes on the PNG.",
  "- Grammar beyond repeated words, a/an and '1 + plural' (agreement, tense, redundant phrases such as 'water remaining in a tank h after t minutes, remaining in a tank'). A 4-gram repeat rule was tried and dropped: SAT stems use parallel phrasing ('the surface area of X is ..., and the surface area of Y is ...'), so it flagged 39 cells, nearly all fine.",
  "- Read-target checks only cover numeric keys and x-values named in the stem; point keys (vertex coordinates, intercept pairs) and keys derived from read values (slope, price from intercepts) are not traced back to the figure.",
  "- Figures hidden by app layout state (the passage lives in .bb-left, which css/app.css:61 hides when the scratch pad is off): the linter renders the default layout only.",
  "- Whether the SPR answer format matches the instruction (\"round to the nearest tenth\" vs accepted list): rounding intent is in prose.",
  "");
fs.writeFileSync(path.join(OUT, `audit-${DATE}.json`), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(OUT, `audit-${DATE}.md`), L.join("\n") + "\n");
console.error(`wrote ${path.join(OUT, `audit-${DATE}.json`)} and .md: ${failing.length} failing, ${warnOnly.length} warning-only cells`);
