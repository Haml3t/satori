// Unit tests for js/bluebook.js: validation, Score Details paste parser (synthetic samples written to match the
// documented table: Question | Section | Correct Answer | Your Answer | Actions), report-text parser, recommender boost.
// Usage: node tools/test_bluebook.mjs
import * as B from "../js/bluebook.js";
import * as M from "../js/model.js";

let fail = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fail++; console.log("FAIL", msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

// ---------- validation ----------
const good = { test: "Practice Test 7", date: "2026-11-20", total: 1250, rw: 640, math: 610, domains: { H: 5, P: 3, Q: null, S: 2 } };
eq(B.validate(good), [], "valid entry");
ok(B.validate({ ...good, total: 1260 }).some((e) => /should equal/.test(e)), "total != rw + math");
ok(B.validate({ ...good, math: 615, total: 1255 }).some((e) => /steps of 10/.test(e)), "steps of 10");
ok(B.validate({ ...good, math: 820, total: 1460 }).some((e) => /between 200 and 800/.test(e)), "section range");
ok(B.validate({ ...good, total: 390, rw: 190, math: 200 }).length >= 2, "low range");
ok(B.validate({ ...good, date: "2099-01-01" }).some((e) => /future/.test(e)), "future date");
ok(B.validate({ ...good, date: "" }).some((e) => /date/.test(e)), "missing date");
ok(B.validate({ ...good, domains: { H: 8 } }).some((e) => /1 to 7/.test(e)), "band range");
ok(B.validate({ ...good, test: "" }).length > 0, "missing test");
eq(B.validate({ ...good, test: "PSAT/NMSQT and PSAT 10 Practice 1", total: 950, rw: 420, math: 530 }), [], "PSAT scale ok");
ok(B.validate({ ...good, test: "PSAT/NMSQT and PSAT 10 Practice 1", total: 1560, rw: 780, math: 780 }).length > 0, "PSAT max 760");
const norm = B.normalize({ ...good, domains: { H: "5", P: "", Q: null, S: 2 } });
eq(norm.domains, { H: 5, P: null, Q: null, S: 2 }, "normalize domains");
eq([norm.total, norm.rw, norm.math, norm.source], [1250, 640, 610, "manual"], "normalize numbers");

// ---------- Score Details paste ----------
const ANS = "ABCD";
function sample({ sep = "\t", restart = true, mathMiss = [3, 9, 17], m2Miss = [5, 21], rwRows = 6, extra = null } = {}) {
  const L = ["My Practice", "SAT Practice 7  November 20, 2026", "Score Details", "View: 10 | 30 | All", ["Question", "Section", "Correct Answer", "Your Answer", "Actions"].join(sep)];
  for (let i = 1; i <= rwRows; i++) { const c = ANS[i % 4], y = i === 2 ? ANS[(i + 1) % 4] : c; L.push([i, "Reading and Writing", c, `${y}; ${y === c ? "Correct" : "Incorrect"}`, "Review"].join(sep)); }
  for (let mod = 1; mod <= 2; mod++) for (let i = 1; i <= 22; i++) {
    const n = restart ? i : (mod - 1) * 22 + i, spr = i === 20 || i === 21, c = spr ? (i === 20 ? "3/4, .75" : "12") : ANS[(i + mod) % 4];
    const miss = (mod === 1 ? mathMiss : m2Miss).includes(i);
    const y = miss ? (spr ? "7" : ANS[(i + mod + 1) % 4]) : spr ? (i === 20 ? ".75" : "12") : c;
    const row = [n, "Math", c, `${y}; ${miss ? "Incorrect" : "Correct"}`, "Review"];
    if (extra) row.splice(4, 0, extra(mod, i));
    L.push(row.join(sep));
  }
  L.push("1 2 ... 10", "Get Tailored Practice");
  return L.join("\n");
}
let r = B.parseScoreDetails(sample());
eq([r.math.n, r.math.right, r.rw.n, r.rw.right], [44, 39, 6, 5], "tab paste counts");
eq(r.modulesSeen, [1, 2], "restart numbering -> modules 1 and 2");
eq(r.questions.filter((q) => q.section === "math" && !q.ok).map((q) => `M${q.module}#${q.n}`), ["M1#3", "M1#9", "M1#17", "M2#5", "M2#21"], "missed list");
eq(r.mapped, 0, "no domain/skill in CB rows");
ok(/isn't available/.test(r.note), "says per-skill mapping not available");
const q20 = r.questions.find((q) => q.section === "math" && q.module === 1 && q.n === 20);
eq([q20.correct, q20.yours, q20.ok], ["3/4, .75", ".75", true], "SPR row with comma answers");
r = B.parseScoreDetails(sample({ restart: false }));
eq([r.math.n, r.questions.filter((q) => q.section === "math" && q.module === 2).length], [44, 22], "continuous numbering split at 22");
r = B.parseScoreDetails(sample({ sep: "\n" }));
eq([r.math.n, r.math.right, r.rw.n], [44, 39, 6], "one cell per line paste");
r = B.parseScoreDetails(sample({ sep: "    " }));
eq([r.math.n, r.math.right], [44, 39], "space-separated paste");
// one row per line, single spaces (some browsers flatten tables this way)
r = B.parseScoreDetails(sample({ sep: " " }));
eq([r.math.n, r.math.right], [44, 39], "single-space paste");
// with a domain/skill column (hypothetical future layout): maps CB names to our ids
const skillNames = ["Linear equations in one variable", "Circles", "Percentages", "Nonlinear functions"];
r = B.parseScoreDetails(sample({ extra: (mod, i) => (i % 2 ? skillNames[i % 4] : "Problem-Solving and Data Analysis") }));
eq(r.mapped, 44, "skill/domain column mapped");
const q3 = r.questions.find((q) => q.section === "math" && q.module === 1 && q.n === 3);
eq([q3.skill, q3.domain], ["P.nlf", "P"], "skill name -> id (Nonlinear functions)");
eq(r.questions.find((q) => q.section === "math" && q.module === 1 && q.n === 1).skill, "S.circ", "skill name -> id (Circles)");
eq(r.questions.find((q) => q.section === "math" && q.n === 2).domain, "Q", "domain name -> letter");
r = B.parseScoreDetails("hello world\nnothing here");
eq(r.questions.length, 0, "garbage -> no rows"); ok(/No question rows/.test(r.note), "garbage note");
// omitted answers
r = B.parseScoreDetails("Question\tSection\tCorrect Answer\tYour Answer\tActions\n1\tMath\tB\tOmitted\tReview\n2\tMath\tC\tC; Correct\tReview");
eq(r.questions.map((q) => [q.n, q.yours, q.ok]), [[1, "omitted", false], [2, "C", true]], "omitted row");
// explicit Module headers
r = B.parseScoreDetails("Module 1\n1\tMath\tA\tA; Correct\n2\tMath\tB\tC; Incorrect\nModule 2\n1\tMath\tD\tD; Correct");
eq(r.questions.map((q) => q.module), [1, 1, 2], "explicit module headers");

// ---------- report text (as pdf.js extracts it; layout of the public sample reports) ----------
const REPORT = `Your Practice Score Report Name: Test Student This practice score report is provided by College Board for your personal use to help you prepare for test day. These scores are non-college reportable and cannot be sent to colleges or scholarship programs.
SAT Practice 7 November 20, 2026 TOTAL SCORE 1250 Score Range: 400-1600 This range reflects the minimum and maximum total score you can get with this assessment.
SECTION SCORES Reading and Writing 640 Score Range: 200-800 Math 610 Score Range: 200-800
SCORE DETAILS Questions Overview 76 Correct Answers Total Questions: 98 Total Incorrect: 22 Reading and Writing 42 Correct Answers Total Questions: 54 Incorrect Answers: 12 Math 34 Correct Answers Total Questions: 44 Incorrect Answers: 10
KNOWLEDGE AND SKILLS View your performance across the 8 content domains measured on the SAT Reading and Writing Information and Ideas (26% of test section, 12 - 14 questions) Math Algebra (35% of test section, 13 - 15 questions)`;
let p = B.parseReport(REPORT);
eq([p.test, p.date, p.total, p.rw, p.math], ["Practice Test 7", "2026-11-20", 1250, 640, 610], "report fields");
eq(p.correct, { rw: 42, rwTotal: 54, math: 34, mathTotal: 44 }, "report correct counts");
// scrambled order (two-column layout extracted column-wise)
p = B.parseReport("SAT Practice 10 September 11, 2025 TOTAL SCORE SECTION SCORES SCORE DETAILS 1550 Reading and Writing Questions Overview Score Range: 400-1600 760 Score Range: 200-800 93 Correct Answers Total Questions: 98 Total Incorrect: 5 Math 50 43 Score Range: Correct Correct 790 Total Questions: 54 Total Questions: 44 Incorrect Answers: 4 Incorrect Answers: 1");
eq([p.test, p.date, p.total, p.rw, p.math], ["Practice Test 10", "2025-09-11", 1550, 760, 790], "scrambled report fields");
eq(p.correct, { rw: 50, rwTotal: 54, math: 43, mathTotal: 44 }, "scrambled correct counts");
p = B.parseReport("PSAT/NMSQT and PSAT 10 Practice 1 August 31, 2025 TOTAL SCORE 950 Score Range: 320-1520 SECTION SCORES Reading and Writing 420 Score Range: 160-760 Math 530 Score Range: 160-760");
eq([p.test, p.total, p.rw, p.math], ["PSAT/NMSQT and PSAT 10 Practice 1", 950, 420, 530], "PSAT report");
p = B.parseReport("not a score report");
eq([p.total, p.math], [null, null], "non-report text");

// ---------- recommender boost ----------
const st = M.newStudent("T");
const base = Object.fromEntries(M.priorities(st).map((x) => [x.skill, x.score]));
B.add(st, B.normalize({ ...good, domains: { H: 6, P: 6, Q: 6, S: 1 }, added: Date.now() - 1000 }));
const pr = M.priorities(st), by = Object.fromEntries(pr.map((x) => [x.skill, x]));
ok(by["S.circ"].bluebook > 0.4 && by["H.lin1"].bluebook === 0, "band 1 domain boosted, strong domain not");
ok(pr.slice(0, 4).every((x) => x.skill.startsWith("S.")), "geometry skills now on top: " + pr.slice(0, 4).map((x) => x.skill));
// fades with SATori practice after the entry
for (let i = 0; i < 30; i++) M.record(st, { item: { id: "x" + i, skill: "S.circ", diff: "M" }, ok: true, conf: "sure" });
const after = Object.fromEntries(M.priorities(st).map((x) => [x.skill, x]));
ok(after["S.circ"].bluebook < by["S.circ"].bluebook / 2.5, `boost fades with practice (${by["S.circ"].bluebook.toFixed(2)} -> ${after["S.circ"].bluebook.toFixed(2)})`);
ok(after["S.circ"].score < after["S.lat"].score, "SATori evidence overrides: practised+right skill drops below its unpractised sibling");
// missed questions carrying a skill
const st2 = M.newStudent("U");
B.add(st2, B.normalize({ ...good, domains: {}, questions: [{ section: "math", module: 1, n: 3, correct: "A", yours: "B", ok: false, skill: "Q.pct", domain: "Q" }, { section: "math", module: 1, n: 4, correct: "A", yours: "B", ok: false, skill: "Q.pct", domain: "Q" }] }));
const b2 = Object.fromEntries(M.priorities(st2).map((x) => [x.skill, x.bluebook]));
ok(b2["Q.pct"] > 0.15 && b2["Q.prob"] === 0, "missed tagged questions boost that skill only");
eq(Object.keys(base).length, 19, "19 skills");

console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
