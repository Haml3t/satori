// Per-difficulty overrides for generator templates.
//
// Source: a private comparison of generated items (5 seeds per template x difficulty) against
// official items of the same question type at each difficulty label and each score band (1-7),
// on step count, answer form, context, figure use and the key idea the type tests at that level.
// Only our own template ids and E/M/H labels live here; no official ids or text.
//
// Semantics: a listed template declares these labels instead of the ones in its file. A newer
// label means "the items this template produces at that level are really that difficulty"
// (e.g. a template whose M output reads like official M items but whose H output matches
// official M items keeps only E and M). Dropping a level means the bank has no such items for
// that type, or the template produces identical content at two levels.
//
// Consumed by js/gens/index.js (loadAll -> withOverrides), so make()/generate()/templates()
// all see the corrected labels.

export const DIFF_OVERRIDE = {
  // Algebra: linear equations/functions
  "H.lin2.choose": ["E", "M"],      // mixture two-variable systems are official b1-b5, not Hard
  "H.lin2.table": ["E"],            // M output was byte-identical to E; official table items are b1-b3
  "H.lin2.graph": ["E", "H"],       // "which equation matches the graph" is official b1-b3; keep the point/perpendicular H
  "H.linf.graph": ["E"],            // M output identical to E; the type has no M items at all
  "H.ineq.graph": ["E"],            // shaded-region single inequality is official b2-b3, and M/H were identical
  "H.sys.choose": ["E", "M"],       // "x tickets at a, y at b, total" is b1-b2; the percent-mixture variant is b5
  "H.sys.solve": ["E", "M"],        // H output is coefficient elimination, which the bank labels b4-b5

  // Advanced Math: expressions, equations, functions
  "P.eqx.expand": ["E", "M"],       // expand-then-subtract is b4-b5; b6-b7 need parameter/structure
  "P.eqx.factor": ["E", "M"],       // plain trinomial/difference-of-squares factoring is b2-b3
  "P.nle.abs": ["E", "H"],          // "sum of the solutions" is b6, not b4 (b4 is the |4x-4| shortcut form)
  "P.nle.rational-solve": ["M", "H"], // k/(x+a) = c is b4 (official b2 uses a cancel-the-constant trick)
  "P.nlf.form-quad": ["H"],         // choosing vertex/zero form is b6-b7; b4 asks only which form shows f(0)
  "P.nlf.form-exp": ["H"],          // choosing the form that shows the growth rate is b6-b7
  "P.nlf.exp-spr": ["E", "M"],      // f(2) from ab^x is b1-b2; the two-point variant is b4-b5
  "P.nlf.graph-exp": ["M"],         // reading f(5) off a graph is b1-b3, not Hard
  "P.nlf.intercepts": ["M", "H"],   // zeros of a factored quadratic are b4; standard form is b5-b6
  "P.nlf.rational-graph": ["H"],    // M output identical to H; asymptote/undefined questions are b6+

  // Problem Solving & Data Analysis
  "Q.one.histogram": ["M", "H"],    // the bank has no Easy histogram item; easy data-display items are box plots
  "Q.one.boxplot": ["E", "H"],      // IQR is a 1-step read; box-plot items in the bank are b1 or b6
  "Q.one.boxplot-compare": ["H"],   // comparing two box plots is b6
  "Q.one.boxplot-match": ["H"],     // "which data set could this box plot show" is b6
  "Q.stat.generalize": ["M", "H"],  // the bank has no Easy item for population/causal inference (b4+)
  "Q.two.fit-eq": ["M"],            // "slope given, predict" is b3-b4; the H slot was easier than M
  "Q.pct.table-increase": ["M"],    // percent change from two table values is b4 in the bank; Easy percent items are one division

  // Geometry & Trigonometry
  "S.circ.equation": ["M", "H"],    // radius read from (x-h)^2+(y-k)^2=r^2 is b3+; the bank has no Easy circle-equation item
  "S.circ.spr": ["M", "H"],         // diameter->radius is below anything the bank asks; arcs/radians start at b4
  "S.circ.measure": ["M"],          // plain circle area/circumference is b4-b5 in the bank
  "S.av.composite": ["E", "H"],     // composite-area shapes are b2-b3 (Easy); the coordinate-rectangle H stays
  "S.av.composite-mcq": ["E"],      // same rectilinear-area task; output identical at M and H
  "H.ineq.interpret": ["E", "M"],   // interpreting a coefficient in a spending inequality is b4; the type has no Hard item
};

// Labels a template should be served at.
export const diffsOf = (t) => DIFF_OVERRIDE[t.id] || t.diffs;

// Shallow-copy templates whose labels are overridden, so the rest of the app (make/generate/
// bank/module builder) can keep reading t.diffs without knowing about this file.
// A served label the generator was not written for must run the base branch it relabels,
// otherwise gen() falls through to its default branch (e.g. S.av.composite "E" produced the H item
// and its old M content was unreachable). Labels that exist in the base list map to themselves
// unless listed here. Seeds stay keyed on the served label (make() builds the rng from it).
export const DIFF_BASE = {
  "H.lin2.graph": { E: "M" },
  "H.lin2.choose": { E: "M", M: "H" },
  "H.sys.choose": { E: "M", M: "H" },
  "H.ineq.graph": { E: "M" },
  "H.ineq.interpret": { M: "H" },
  "P.nlf.exp-spr": { E: "M", M: "H" },
  "Q.pct.table-increase": { M: "E" },
  "Q.one.boxplot-compare": { H: "M" },
  "S.av.composite": { E: "M" },
  "S.av.composite-mcq": { E: "M" },
};

export function withOverrides(list) {
  return (list || []).map((t) => {
    if (!DIFF_OVERRIDE[t.id]) return t;
    const map = DIFF_BASE[t.id] || {};
    for (const d of DIFF_OVERRIDE[t.id]) if (!t.diffs.includes(d) && !map[d]) throw new Error(`difficulty.js: ${t.id} label ${d} has no base label`);
    // call the original gen with `this` = original template, so `this.gen(r, d)` re-rolls stay on the base label
    return { ...t, baseDiffs: t.diffs, diffs: DIFF_OVERRIDE[t.id], gen: (r, d) => t.gen.call(t, r, map[d] || d) };
  });
}
