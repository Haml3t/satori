// Official Bluebook practice-test results the student records in SATori (docs/bluebook-import.md).
// Pure functions: validation, parsers for the practice score report PDF text and the pasted My Practice
// "Score Details" table, the recommender boost, and HTML snippets shared by the dashboard and the parent view.
// Nothing here talks to College Board; all parsing happens on the student's device.
import { SKILLS, DOMAINS } from "./taxonomy.js";

export const TESTS = [4, 5, 6, 7, 8, 9, 10].map((n) => `Practice Test ${n}`);
export const MATH_DOMAINS = ["H", "P", "Q", "S"];
// College Board's Knowledge and Skills bars have 7 segments = 7 performance score bands.
export const BANDS = 7;
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Score scales by test family (from the official score reports: SAT 400-1600 / 200-800,
// PSAT/NMSQT and PSAT 10 320-1520 / 160-760, PSAT 8/9 240-1440 / 120-720).
export function scaleFor(test) {
  const t = String(test || "");
  if (/PSAT\s*8\s*\/\s*9/i.test(t)) return { total: [240, 1440], sec: [120, 720], name: "PSAT 8/9" };
  if (/PSAT/i.test(t)) return { total: [320, 1520], sec: [160, 760], name: "PSAT/NMSQT and PSAT 10" };
  return { total: [400, 1600], sec: [200, 800], name: "SAT" };
}

// ---------- validation ----------
// e = {test, date, total, rw, math, domains}. Returns a list of human-readable problems ([] = OK).
export function validate(e) {
  const errs = [], sc = scaleFor(e.test);
  if (!String(e.test || "").trim()) errs.push("Pick which practice test this was.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || "")) errs.push("Enter the date you took it.");
  else if (new Date(e.date + "T12:00:00") > new Date(Date.now() + 36e5 * 36)) errs.push("The date is in the future.");
  const chk = (v, [lo, hi], label) => {
    if (v == null || v === "" || !Number.isFinite(+v)) { errs.push(`Enter your ${label} score.`); return false; }
    if (+v < lo || +v > hi) { errs.push(`${label[0].toUpperCase() + label.slice(1)} score must be between ${lo} and ${hi}.`); return false; }
    if (+v % 10) { errs.push(`${label[0].toUpperCase() + label.slice(1)} score goes up in steps of 10.`); return false; }
    return true;
  };
  const a = chk(e.total, sc.total, "total"), b = chk(e.rw, sc.sec, "Reading and Writing"), c = chk(e.math, sc.sec, "Math");
  if (a && b && c && +e.total !== +e.rw + +e.math) errs.push(`Total (${e.total}) should equal Reading and Writing + Math (${+e.rw + +e.math}).`);
  for (const d of MATH_DOMAINS) {
    const v = e.domains?.[d];
    if (v != null && v !== "" && !(Number.isInteger(+v) && +v >= 1 && +v <= BANDS)) errs.push(`${DOMAINS[d].name} bar must be 1 to ${BANDS} segments.`);
  }
  return errs;
}

// Clean entry for storage (call after validate() returns []).
export function normalize(e, source = "manual") {
  const out = {
    id: e.id || Math.random().toString(36).slice(2, 10), test: String(e.test).trim().slice(0, 60), date: e.date,
    total: +e.total, rw: +e.rw, math: +e.math,
    domains: Object.fromEntries(MATH_DOMAINS.map((d) => [d, e.domains?.[d] == null || e.domains[d] === "" ? null : +e.domains[d]])),
    source: ["manual", "pdf", "paste"].includes(e.source) ? e.source : source, added: e.added || Date.now(),
  };
  if (e.rwDomains && Object.values(e.rwDomains).some((v) => v != null)) out.rwDomains = e.rwDomains;
  if (e.correct) out.correct = e.correct; // {rw, math, rwTotal, mathTotal} from the PDF / paste
  if (Array.isArray(e.questions) && e.questions.length) out.questions = e.questions.slice(0, 200);
  return out;
}

export function add(st, e) { (st.bluebook ??= []).push(e); sortList(st); return e; }
export function remove(st, id) { st.bluebook = (st.bluebook || []).filter((x) => x.id !== id); }
const sortList = (st) => st.bluebook.sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.added - b.added);
export const list = (st) => [...(st?.bluebook || [])].sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.added - b.added);
export const latest = (st) => list(st).at(-1) || null;
const hasBars = (e) => e?.domains && Object.values(e.domains).some((v) => v != null);
export const latestWithBars = (st) => [...list(st)].reverse().find(hasBars) || null;

// ---------- practice score report PDF (text extracted with pdf.js) ----------
// Documented fields (score report samples in docs/bluebook-import.md): "SAT Practice 4  June 17, 2026",
// TOTAL SCORE, SECTION SCORES (Reading and Writing / Math with Score Range), SCORE DETAILS / Questions Overview
// (N Correct Answers, Total Questions, Total/Incorrect Answers per section), KNOWLEDGE AND SKILLS (bars: graphics, no numbers).
// The text order depends on the PDF's layout, so each field has a labelled pattern and a fallback.
export function parseReport(text) {
  const t = String(text || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ");
  const flat = t.replace(/\s+/g, " ");
  const out = { found: [], missing: [] };
  // test name + date
  const mt = flat.match(/\b((?:SAT|PSAT\/NMSQT and PSAT 10|PSAT 8\/9|PSAT\/NMSQT|PSAT 10)\s+Practice\s+(\d{1,2}))\b/i);
  if (mt) {
    out.test = /^SAT/i.test(mt[1]) && +mt[2] >= 1 && +mt[2] <= 99 ? `Practice Test ${+mt[2]}` : mt[1].replace(/\s+/g, " ");
  }
  const md = flat.match(new RegExp(`\\b(${MONTHS.join("|")})\\s+(\\d{1,2}),\\s*(\\d{4})\\b`, "i"));
  if (md) out.date = `${md[3]}-${String(MONTHS.indexOf(md[1].toLowerCase()) + 1).padStart(2, "0")}-${md[2].padStart(2, "0")}`;
  const sc = scaleFor(out.test || (mt ? mt[1] : ""));
  // strip score ranges so "400-1600" / "200-800" never look like scores
  const nr = flat.replace(/\b\d{3,4}\s*[-–]\s*\d{3,4}\b/g, " ");
  const num = (re) => { const m = nr.match(re); return m ? +m[1] : null; };
  let total = num(/TOTAL SCORE\s+(\d{3,4})\b/i);
  let rw = num(/SECTION SCORES\s+Reading and Writing\s+(\d{3})\b/i) ?? num(/Reading and Writing\s+(\d{3})\s+Score Range/i);
  let math = num(/\bMath\s+(\d{3})\s+Score Range/i);
  const okSec = (v) => v != null && v >= sc.sec[0] && v <= sc.sec[1] && v % 10 === 0;
  const okTot = (v) => v != null && v >= sc.total[0] && v <= sc.total[1] && v % 10 === 0;
  if (!(okTot(total) && okSec(rw) && okSec(math) && total === rw + math)) {
    // fallback: first (T, R, M) in reading order with T = R + M, all multiples of 10 in range
    const ns = [...nr.matchAll(/\b(\d{3,4})\b/g)].map((m) => +m[1]).filter((v) => v % 10 === 0);
    let best = null;
    for (let i = 0; i < ns.length && !best; i++) if (okTot(ns[i]))
      for (let j = i + 1; j < ns.length && !best; j++) if (okSec(ns[j]))
        for (let k = j + 1; k < ns.length; k++) if (okSec(ns[k]) && ns[j] + ns[k] === ns[i]) { best = [ns[i], ns[j], ns[k]]; break; }
    if (best) [total, rw, math] = best;
    else { if (!okTot(total)) total = null; if (!okSec(rw)) rw = null; if (!okSec(math)) math = null; }
  }
  Object.assign(out, { total, rw, math });
  // questions correct: per section "Total Questions: 54/44" and "Incorrect Answers: n" (RW first, then Math)
  const tq = [...nr.matchAll(/Total Questions:\s*(\d{1,3})/gi)].map((m) => +m[1]);
  const inc = [...nr.matchAll(/Incorrect Answers:\s*(\d{1,3})/gi)].map((m) => +m[1]);
  const secTotals = tq.filter((v, i) => !(i === 0 && tq.length >= 3)); // first is the overall 98 when present
  if (secTotals.length >= 2 && inc.length >= 2) {
    const [rwT, mT] = secTotals.slice(-2), [rwI, mI] = inc.slice(-2);
    if (rwI <= rwT && mI <= mT) out.correct = { rw: rwT - rwI, rwTotal: rwT, math: mT - mI, mathTotal: mT };
  }
  for (const [k, label] of [["test", "test name"], ["date", "date"], ["total", "total score"], ["rw", "Reading and Writing score"], ["math", "Math score"], ["correct", "questions correct"]])
    (out[k] != null ? out.found : out.missing).push(label);
  out.missing.push("domain bars (drawn as graphics; set them by hand)");
  return out;
}

// ---------- pasted Score Details table ----------
// The page's table has columns Question | Section | Correct Answer | Your Answer | Actions, where Your Answer reads
// "A; Correct" / "C; Incorrect" (College Board workshop slides, docs/bluebook-import.md). Copying a table gives tab-
// separated cells per row in most browsers, one cell per line in some. We tokenize into cells and look for that pattern.
// Rows carry no domain or skill, so they're kept right/wrong only, unless a row happens to include a domain/skill name.
const norm = (s) => String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const SKILL_BY_NAME = Object.fromEntries(Object.entries(SKILLS).map(([k, v]) => [norm(v.name), k]));
const DOMAIN_BY_NAME = Object.fromEntries(Object.entries(DOMAINS).map(([k, v]) => [norm(v.name), k]));
DOMAIN_BY_NAME[norm("Problem Solving and Data Analysis")] = "Q";
export function skillFromName(s) { return SKILL_BY_NAME[norm(s)] || null; }
export function domainFromName(s) { return DOMAIN_BY_NAME[norm(s)] || null; }

export function parseScoreDetails(text) {
  const lines = String(text || "").replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n");
  const cells = [];
  for (const ln of lines) for (const c of ln.split(/\t| {3,}/)) { const v = c.trim(); if (v) cells.push(v); }
  const SECTION = /^(reading and writing|math)$/i;
  const YOURS = /^(.*?)\s*;\s*(correct|incorrect)\b/i;
  const OMIT = /^(omitted|not answered|no answer|unanswered|skipped|—|-|–)$/i;
  const rows = [];
  let module = { "reading and writing": 1, math: 1 }, lastN = { "reading and writing": 0, math: 0 }, explicitModule = null;
  for (let i = 0; i < cells.length; i++) {
    const mm = cells[i].match(/^module\s*([12])\b/i); if (mm) { explicitModule = +mm[1]; continue; }
    // also allow "1 Reading and Writing A A; Correct Review" on one line separated by single spaces
    let c = cells[i], row = null;
    const one = c.match(/^(\d{1,3})\s+(Reading and Writing|Math)\s+(\S+(?:\s*(?:,|or)\s*\S+)*)\s+(.+?;\s*(?:Correct|Incorrect))/i);
    if (one) row = { n: +one[1], section: one[2], correct: one[3], yours: one[4], j: i };
    else if (/^\d{1,3}$/.test(c) && SECTION.test(cells[i + 1] || "")) {
      const corr = cells[i + 2], y = cells[i + 3] || "";
      if (corr != null && (YOURS.test(y) || OMIT.test(y))) row = { n: +c, section: cells[i + 1], correct: corr, yours: y, j: i + 3 };
    }
    if (!row) continue;
    const sec = row.section.toLowerCase();
    if (explicitModule) module[sec] = explicitModule;
    else if (row.n <= lastN[sec] && module[sec] === 1) module[sec] = 2; // numbering restarted: second module
    lastN[sec] = row.n;
    const ym = String(row.yours).match(YOURS);
    const yours = ym ? ym[1].trim() : "", ok = ym ? /^correct$/i.test(ym[2]) : false;
    const q = { section: /math/i.test(sec) ? "math" : "rw", module: module[sec], n: row.n, correct: row.correct.slice(0, 40), yours: (yours || "omitted").slice(0, 40), ok };
    // optional extra cells up to the next row start: a domain or skill name, if the page ever shows one
    for (let j = row.j + 1; j < Math.min(cells.length, row.j + 4); j++) {
      if (/^\d{1,3}$/.test(cells[j]) && SECTION.test(cells[j + 1] || "")) break;
      const sk = skillFromName(cells[j]), dm = domainFromName(cells[j]);
      if (sk) { q.skill = sk; q.domain = SKILLS[sk].domain; } else if (dm) q.domain = dm;
    }
    rows.push(q);
    i = row.j;
  }
  // continuous numbering (math 1-44, R&W 1-54) instead of a restart: split by module size (22 math, 27 R&W per module)
  for (const [sec, size] of [["math", 22], ["rw", 27]]) {
    const qs = rows.filter((q) => q.section === sec);
    if (!explicitModule && qs.every((q) => q.module === 1) && Math.max(0, ...qs.map((q) => q.n)) > size) qs.forEach((q) => { q.module = q.n > size ? 2 : 1; });
  }
  // de-duplicate (same section/module/n pasted twice, e.g. two pages overlapping)
  const seen = new Set(), qs = rows.filter((q) => { const k = `${q.section}${q.module}.${q.n}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const math = qs.filter((q) => q.section === "math"), rw = qs.filter((q) => q.section === "rw");
  const withSkill = math.filter((q) => q.skill || q.domain).length;
  return {
    questions: qs, math: { n: math.length, right: math.filter((q) => q.ok).length }, rw: { n: rw.length, right: rw.filter((q) => q.ok).length },
    mapped: withSkill, modulesSeen: [...new Set(qs.map((q) => q.module))],
    note: !qs.length ? "No question rows found. Copy the whole Score Details table (choose View: All first) and paste again."
      : withSkill ? `${withSkill} of ${math.length} math questions carry a domain or skill, so they feed your recommendations.`
      : "College Board's Score Details table doesn't list each question's domain or skill, so SATori stores right/wrong per question only. Per-skill mapping isn't available; your domain bars are what steer practice.",
  };
}

// ---------- recommender ----------
// Extra priority for skill k from Bluebook results, like st.focus: a weak domain bar (band <= 3) on the latest
// test that has bars, plus missed math questions tagged with this skill/domain. Fades as the student practises
// the skill in SATori after the Bluebook entry was added, so SATori's own evidence takes over.
export function boost(st, k, attemptsSince) {
  const bl = list(st); if (!bl.length) return 0;
  const d = SKILLS[k]?.domain; if (!d) return 0;
  const withBars = latestWithBars(st);
  let b = 0, since = Infinity;
  if (withBars && withBars.domains[d] != null && withBars.domains[d] <= 3) {
    b += 0.15 * (4 - withBars.domains[d]); since = withBars.added;   // band 1: 0.45, 2: 0.30, 3: 0.15
  }
  const last = bl.at(-1);
  const missed = (last.questions || []).filter((q) => q.section === "math" && !q.ok && (q.skill === k || (!q.skill && q.domain === d)));
  if (missed.length) {
    const direct = missed.filter((q) => q.skill === k).length, viaDomain = missed.length - direct;
    b += Math.min(0.3, 0.1 * direct + 0.03 * viaDomain); since = Math.min(since, last.added);
  }
  if (!b) return 0;
  const n = attemptsSince ? attemptsSince(k, since) : 0;
  return Math.min(0.6, b) / (1 + n / 15);
}

// ---------- shared HTML (dashboard + parent view) ----------
const fmtDate = (iso) => (iso ? new Date(iso + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "–");
export { fmtDate };

export function trendSvg(entries, key = "total") {
  const pts = entries.filter((e) => e[key] != null); if (pts.length < 2) return "";
  const W = 220, H = 56, P = 6, vs = pts.map((e) => e[key]);
  const lo = Math.min(...vs) - 20, hi = Math.max(...vs) + 20;
  const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1), y = (v) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P);
  const path = pts.map((e, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(e[key]).toFixed(1)}`).join(" ");
  return `<svg class="bb-trend" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(key)} trend: ${vs.join(", ")}">
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="2"/>${pts.map((e, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(e[key]).toFixed(1)}" r="3" fill="currentColor"><title>${esc(e.test)}: ${e[key]}</title></circle>`).join("")}</svg>`;
}

const segs = (v) => `<span class="bb-segs" aria-label="${v == null ? "not entered" : `${v} of ${BANDS}`}">${Array.from({ length: BANDS }, (_, i) => `<i class="${v != null && i < v ? "on" : ""}"></i>`).join("")}</span>`;

// Domain bars: Bluebook band (x/7) next to SATori's own domain mastery (0-100) when given.
export function domainRows(entry, satori = null) {
  return `<table class="bb-doms"><thead><tr><th>Math domain</th><th>Bluebook bar</th>${satori ? "<th>SATori mastery</th>" : ""}</tr></thead><tbody>
    ${MATH_DOMAINS.map((d) => { const v = entry?.domains?.[d] ?? null; return `<tr><td>${esc(DOMAINS[d].name)}</td><td>${segs(v)} <span class="small muted">${v == null ? "–" : `${v}/${BANDS}`}</span></td>
      ${satori ? `<td><div class="bar"><i style="width:${satori[d] ?? 0}%"></i></div><span class="small">${satori[d] ?? "–"}</span></td>` : ""}</tr>`; }).join("")}</tbody></table>`;
}

// Read-only history table (parent/tutor view and the dashboard's list).
export function historyTable(entries, { del = false } = {}) {
  if (!entries.length) return "";
  return `<div class="pv-scroll"><table class="bb-hist"><thead><tr><th>Date</th><th>Test</th><th>Total</th><th>R&amp;W</th><th>Math</th><th>Math correct</th><th>Domain bars (A · AM · PSDA · GT)</th><th>From</th>${del ? "<th></th>" : ""}</tr></thead><tbody>
    ${[...entries].reverse().map((e) => {
      const mc = e.correct?.math != null ? `${e.correct.math}/${e.correct.mathTotal ?? 44}` : e.questions?.some((q) => q.section === "math") ? (() => { const m = e.questions.filter((q) => q.section === "math"); return `${m.filter((q) => q.ok).length}/${m.length}`; })() : "–";
      return `<tr><td>${fmtDate(e.date)}</td><td>${esc(e.test)}</td><td><b>${e.total}</b></td><td>${e.rw}</td><td><b>${e.math}</b></td><td>${mc}</td>
      <td>${MATH_DOMAINS.map((d) => e.domains?.[d] ?? "–").join(" · ")}</td><td><span class="small muted">${{ manual: "typed", pdf: "PDF", paste: "pasted" }[e.source] || e.source}</span></td>
      ${del ? `<td><button class="btn tiny danger" data-bbdel="${esc(e.id)}">Delete</button></td>` : ""}</tr>`; }).join("")}</tbody></table></div>`;
}

// Missed math questions of an entry (from a pasted Score Details table), grouped by module.
export function missedList(e) {
  const m = (e?.questions || []).filter((q) => q.section === "math");
  if (!m.length) return "";
  const miss = m.filter((q) => !q.ok);
  return `<p class="small">Math questions missed on ${esc(e.test)}: ${miss.length ? miss.map((q) => `M${q.module} #${q.n}${q.skill ? ` (${esc(SKILLS[q.skill].name)})` : q.domain ? ` (${esc(DOMAINS[q.domain].name)})` : ""}`).join(", ") : "none"} <span class="muted">(${m.length - miss.length}/${m.length} right)</span></p>`;
}
