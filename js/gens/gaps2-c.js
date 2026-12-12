// Coverage-gap templates, batch 2c (imported and spread into P.nlf.js, S.circ.js and Q.prob.js).
// Framework v4 testing points covered (pattern study only, no CB text reused):
//  P.nlf  - choose the equivalent form of a quadratic / exponential that displays a key feature as a constant or
//           coefficient (min/max, x-intercepts, y-intercept, percent change per period, initial value);
//           polynomial (cubic) graphs: y-intercept, zeros with multiplicity -> equation, number of solutions of
//           f(x) = k, leading coefficient from a marked point; transformed graphs f(x) + t, f(x - s), -f(x) and
//           y = a/(x - h) + k (SPR); which equation matches a simple rational graph.
//  S.circ - lines tangent to a circle: radius perpendicular to the tangent (Pythagoras, angles, arcs), tangent line
//           at a point of a circle in the xy-plane, circle tangent to an axis / line.
//  Q.prob - probability from an area model (geometric region, unit-square two-way area model). Rare in the
//           official bank, so one template.
import { fr, ftex, fstr, m, num, distract, mcq, gcd } from "./lib.js";
import { poly, fac, sg } from "./alg.js";
import { piTex } from "./geo.js";
import { tangentFig, twoTangentFig, rectAreaFig, circAreaFig, areaModelFig, planeV, ratCurves } from "./gaps2-c-svg.js";

const co = (a) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);
const sq = (v, h) => (h === 0 ? `${v}^2` : `(${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)})^2`);
const circEq = (h, k, rr) => `${sq("x", h)} + ${sq("y", k)} = ${rr}`;
const F = (n, d) => m(ftex(fr(n, d)));
const fkey = (v) => (Array.isArray(v) ? fr(v[0], v[1]).join("/") : String(v));
// fraction choices [n, d] -> mcq; drops zero denominators and duplicates of the answer
function fracMcq(n, d, cands) {
  const w = distract([n, d], cands.filter(([v]) => v && v[1] !== 0), fkey);
  return { ...mcq(F(n, d), w.map(([v, why]) => [F(v[0], v[1]), why])), value: n / d };
}

// ---------- cubic builder (zeros spaced >= 2 apart, curve fitted into y in [-8, 8]) ----------
function cubic(r, { double = false, noZeroRoot = false, intY0 = false } = {}) {
  for (let tries = 0; tries < 200; tries++) {
    const r1 = r.int(-6, -1), r2 = r1 + r.int(2, 4), r3 = r2 + r.int(2, 4);
    if (r3 > 6) continue;
    let roots = [r1, r2, r3];
    if (double) roots = r.next() < 0.5 ? [r1, r1, r3] : [r1, r3, r3];
    if (noZeroRoot && roots.includes(0)) continue;
    const P = (x) => (x - roots[0]) * (x - roots[1]) * (x - roots[2]);
    let M = 0; for (let i = 0; i <= 400; i++) { const x = roots[0] + ((roots[2] - roots[0]) * i) / 400; M = Math.max(M, Math.abs(P(x))); }
    const d = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30].find((dd) => M / dd <= 5.5);
    if (!d || M / d < 2.5) continue;
    const s = r.pick([1, -1]), c = s / d, f = (x) => c * P(x), prod = roots[0] * roots[1] * roots[2];
    const y0 = (-s * prod) / d;
    if (intY0 && !Number.isInteger(y0)) continue;
    if (Math.abs(y0) > 5.5) continue;
    const xmin = Math.min(roots[0], 0) - 2, xmax = Math.max(roots[2], 0) + 2;
    return { roots, s, d, c, f, y0, xmin, xmax, prod };
  }
  throw new Error("cubic: no fit");
}
const cTex = (s, d) => (d === 1 ? (s < 0 ? "-" : "") : `${s < 0 ? "-" : ""}\\frac{1}{${d}}`);
// factor list -> TeX; mult = { root: power }
function facTex(roots) {
  const cnt = {}; roots.forEach((z) => { cnt[z] = (cnt[z] || 0) + 1; });
  const ks = Object.keys(cnt).map(Number).sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : a - b));
  return ks.map((z) => `${z === 0 ? "x" : fac(1, -z)}${cnt[z] > 1 ? `^{${cnt[z]}}` : ""}`).join("");
}
const cubicFig = (C, pts = []) => planeV({ xmin: C.xmin, xmax: C.xmax, ymin: -6, ymax: 6, xstep: 1, ystep: 1, xlab: 2, ylab: 2, square: false, size: 330,
  curves: [{ f: C.f, n: 400 }], pts });
// real solutions of f(x) = k (sign changes on a fine grid)
function solveK(f, k, a = -40, b = 40) {
  const out = []; let px = a, pv = f(a) - k;
  for (let i = 1; i <= 16000; i++) { const x = a + ((b - a) * i) / 16000, v = f(x) - k; if (v === 0 || pv * v < 0) out.push(x); px = x; pv = v; }
  void px; return out;
}

export const NLF = [
// ===================== (5) form that displays a feature: quadratic =====================
{
  id: "P.nlf.form-quad", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["equivalent-forms", "quadratic", "vertex-form", "factored-form", "structure"],
  gen(r, d) {
    const a = d === "M" ? r.pick([1, 1, -1]) : r.pick([2, 3, -2, -3, -1]);
    const p = r.int(-7, 5), q = p + 2 * r.int(1, 4);
    if (p + q === 0) return this.gen(r, d);
    const h = (p + q) / 2, k = -a * ((q - p) / 2) ** 2, b = -a * (p + q), c = a * p * q;
    const S = poly([a, b, c]), F2 = `${co(a)}${fac(1, -p)}${fac(1, -q)}`;
    const V = (A, H, K) => `${co(A)}(x ${sg(-H)})^{2} ${sg(K)}`;
    const Vr = V(a, h, k), part = c !== 0 ? `${co(a)}x(x ${sg(-(p + q))}) ${sg(c)}` : null;
    const asks = d === "M" ? ["ext", "zeros"] : (c !== 0 ? ["ext", "zeros", "yint"] : ["ext", "zeros"]);
    const ask = r.pick(asks), ext = a > 0 ? "minimum" : "maximum";
    const E = (s) => m(`f(x) = ${s}`);
    let given, right, pool, feat, expl, steps;
    if (ask === "ext") {
      given = S; right = Vr; feat = `the ${ext} value of the function`;
      pool = [[F2, "chose factored form: it displays the x-intercepts, not the " + ext], [S, "chose standard form: its constant is the y-intercept, not the " + ext],
        [V(a, h, -k), "sign error on k when completing the square (not equivalent)"], [V(a, -h, k), "wrong sign inside the squared binomial (not equivalent)"],
        [V(a, h, c), "kept the original constant instead of subtracting the completed square (not equivalent)"], [part, "factored x out of the first two terms: equivalent, but the " + ext + " is not a constant in it"],
        [a !== 1 ? V(1, h, k) : V(1, h, k - 1), a !== 1 ? "dropped the leading coefficient (not equivalent)" : "arithmetic slip in the constant (not equivalent)"]];
      expl = `Vertex form ${m("a(x - h)^2 + k")} shows the ${ext} ${m("k")}. Completing the square: ${m(`${S} = ${Vr}`)}, so the ${ext} value ${m(k)} appears as a constant.`;
      steps = ["Recall which form shows the vertex: a(x - h)² + k", "Complete the square (or use h = -b/2a, k = f(h))", "Check the choice is equivalent and shows k"];
    } else if (ask === "zeros") {
      given = r.next() < 0.5 ? S : Vr; right = F2; feat = `the ${m("x")}-intercepts of the graph of ${m("y = f(x)")}`;
      pool = [[Vr, "chose vertex form: it displays the vertex, not the intercepts"], [S, "chose standard form: it displays the y-intercept"],
        [`${co(a)}${fac(1, p)}${fac(1, q)}`, "took the zeros' signs into the factors (not equivalent)"], [`${co(-a)}${fac(1, -p)}${fac(1, -q)}`, "wrong sign on the leading coefficient (not equivalent)"],
        [part, "factored out only x: equivalent, but the intercepts are not shown"], [a !== 1 && a !== -1 ? `${fac(1, -p)}${fac(1, -q)}` : `${co(a)}${fac(1, -p)}${fac(1, -q - 1)}`, a !== 1 && a !== -1 ? "dropped the leading coefficient (not equivalent)" : "factored with a wrong root (not equivalent)"],
        [V(a, -h, k), "wrong sign inside the squared binomial (not equivalent)"]];
      expl = `Factored form ${m("a(x - p)(x - q)")} shows the zeros ${m("p")} and ${m("q")}: ${m(`f(x) = ${F2}`)}, so the ${m("x")}-intercepts are ${m(`(${p}, 0)`)} and ${m(`(${q}, 0)`)}.`;
      steps = ["Recall which form shows the zeros: a(x - p)(x - q)", "Factor (or expand each choice to check it is equivalent)", "The intercepts are x = p and x = q"];
    } else {
      given = r.next() < 0.5 ? Vr : F2; right = S; feat = `the ${m("y")}-coordinate of the ${m("y")}-intercept of the graph of ${m("y = f(x)")}`;
      pool = [[given === Vr ? F2 : Vr, given === Vr ? "factored form shows the x-intercepts" : "took k in vertex form as the y-intercept"], [poly([a, b, k]), "used k from vertex form as the constant term (not equivalent)"],
        [poly([a, -b, c]), "sign error on the x-term while expanding (not equivalent)"], [poly([a, b, a * h * h]), "expanded the square but forgot to add k (not equivalent)"],
        [part, "factored out x: equivalent, but the constant is no longer alone"], [poly([a, b, -c]), "sign error on the constant term (not equivalent)"]];
      if (given === F2) pool.unshift([Vr, "took k in vertex form as the y-intercept"]);
      expl = `The ${m("y")}-intercept is ${m("f(0)")}, the constant term in standard form: ${m(`f(x) = ${S}`)}, so ${m(`f(0) = ${c}`)}.`;
      steps = ["The y-intercept is f(0)", "Expand to standard form ax² + bx + c", "The constant c is displayed"];
    }
    const wrong = distract(right, pool.filter(([v]) => v), (z) => z);
    return { stem: `${m(`f(x) = ${given}`)}<br>Which equation below defines the same function ${m("f")} and shows ${feat} directly as one of its numbers?`,
      ...mcq(E(right), wrong.map(([v, w]) => [E(v), w])), expl, steps, value: E(right) };
  },
},
// ===================== (5) form that displays a feature: exponential =====================
{
  id: "P.nlf.form-exp", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["equivalent-forms", "exponential", "percent-change", "structure"],
  gen(r, d) {
    const decs = (x) => String(Number(x.toFixed(6)));
    if (d === "H" && r.next() < 0.4) {
      // initial value hidden by a shift: a(b)^(x + c) = (a b^c)(b)^x
      const b = r.pick([2, 3, 4, 5]), c = r.int(1, b === 2 ? 4 : 2), a = r.int(2, 9), A = a * b ** c;
      if (A > 2000) return this.gen(r, d);
      const E = (coef, base, ex) => m(`f(x) = ${coef === 1 ? "" : num(coef)}(${base})^{${ex}}`);
      const right = E(A, b, "x");
      const wrong = distract(right, [[E(a, b, "x"), "dropped the shift in the exponent (not equivalent)"], [E(a * b * c, b, "x"), `multiplied by ${c} instead of by ${b}^${c}`],
        [E(a * b ** (c - 1), b, "x"), "used one factor of the base too few"], [E(A, b, `x + ${c}`), "moved b^c to the front but kept the shift (counted it twice)"],
        [m(`f(x) = ${a}(${b ** c})^{x}`), `raised the base to the power ${c} instead of multiplying (not equivalent)`], [m(`f(x) = ${a}(${b})^{x} + ${b ** c}`), "split the exponent into a sum of terms (not equivalent)"],
        [E(a, b ** c, "x + 1"), "rewrote the exponent incorrectly (not equivalent)"]], (z) => z);
      return { stem: `${m(`f(x) = ${a}(${b})^{x + ${c}}`)}<br>Which equation below defines the same function ${m("f")} and shows, directly as one of its numbers, the ${m("y")}-value where the graph of ${m("y = f(x)")} crosses the ${m("y")}-axis?`,
        ...mcq(right, wrong.map(([v, w]) => [v, w])), value: right,
        expl: `${m(`f(x) = ${a}(${b})^{x}(${b})^{${c}} = ${num(A)}(${b})^{x}`)}. At ${m("x = 0")}, ${m(`f(0) = ${num(A)}`)}, which now appears as the coefficient.`,
        steps: ["Split the exponent: b^(x + c) = b^x · b^c", "Multiply the constants a · b^c", "The coefficient is f(0)"] };
    }
    // percent change per shorter period: A(B)^t with B = g^k = A(g)^(kt)
    const up = d === "M" ? true : r.next() < 0.6;
    const G = up ? r.pick(d === "M" ? [11, 12, 15] : [11, 12, 13, 15]) : r.pick([9, 8]);
    const k = d === "M" ? 2 : r.pick([2, 3, 4]);
    const g = G / 10, B = g ** k, Bs = decs(B), gs = decs(g);
    if (Bs.replace(".", "").replace(/^0+/, "").length > 5) return this.gen(r, d);
    const per = { 2: "6 months", 3: "4 months", 4: "3 months" }[k];
    const ctx = up ? r.pick([["the number of bacteria in a sample", "the start of an experiment", "bacteria", 500], ["the value, in dollars, of an investment", "the investment was made", "value", 2000], ["the number of members of an online group", "the group was formed", "members", 800], ["the population of a town", "2010", "population", 4000]])
      : r.pick([["the mass, in grams, of a radioactive substance", "the start of an experiment", "mass", 600], ["the value, in dollars, of a used car", "the car was purchased", "value", 18000], ["the number of fish in a lake", "2015", "fish", 3000]]);
    const A = ctx[3], AT = num(A).replace(",", "{,}");
    const E = (coef, base, ex) => m(`f(t) = ${coef}(${base})^{${ex}}`);
    const right = E(AT, gs, `${k}t`);
    const simple = decs(1 + (B - 1) / k), dbl = decs(B * B);
    const wrong = distract(right, [[E(AT, Bs, "t"), "kept the given form: it shows the change per year, not per " + per],
      [E(AT, gs, `\\frac{t}{${k}}`), `divided the exponent by ${k} (not equivalent: that is ${gs} per ${k} years)`],
      [(simple.split(".")[1] || "").length > 4 ? null : E(AT, simple, `${k}t`), `divided the yearly percent by ${k} (simple-interest thinking, not equivalent)`],
      [E(AT, Bs, `${k}t`), "multiplied the exponent but kept the yearly base (not equivalent)"],
      [(dbl.split(".")[1] || "").length <= 4 ? E(AT, dbl, "\\frac{t}{2}") : null, "equivalent, but shows the change every 2 years"],
      [E(num(k * A).replace(",", "{,}"), gs, "t"), `multiplied the initial value by ${k} (not equivalent)`],
      [E(AT, gs, `t + ${k}`), "added to the exponent instead of multiplying (not equivalent)"]].filter(([v]) => v), (z) => z);
    const pct = Math.round(Math.abs(G - 10) * 10);
    return { stem: `The function ${m(`f(t) = ${AT}(${Bs})^{t}`)} models ${ctx[0]} ${m("t")} years after ${ctx[1]}. Which equivalent form of the function shows the percent ${up ? "increase" : "decrease"} in the ${ctx[2]} per ${per} directly as one of its numbers?`,
      ...mcq(right, wrong.map(([v, w]) => [v, w])), value: right,
      expl: `${m(`${Bs} = (${gs})^{${k}}`)}, so ${m(`(${Bs})^{t} = (${gs})^{${k}t}`)}. Each ${per} is ${m(`\\frac{1}{${k}}`)} year, so ${m(`${k}t`)} counts the ${per} periods and the base ${m(gs)} means a ${pct}% ${up ? "increase" : "decrease"} per period.`,
      steps: [`Write the yearly factor as a power: ${Bs} = ${gs}^${k}`, `Use (b^${k})^t = b^(${k}t)`, `Read the factor per period: ${gs} means ${up ? "+" : "-"}${pct}%`] };
  },
},
// ===================== (8) polynomial graphs =====================
{
  id: "P.nlf.poly-graph", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["polynomial", "graph", "zeros", "multiplicity", "cubic"],
  gen(r, d) {
    if (d === "E") {
      const C = cubic(r, { noZeroRoot: true, intY0: true }), y0 = C.y0;
      const P2 = (x, y) => m(`(${x}, ${y})`);
      const [z1, , z3] = C.roots;
      const wrong = distract(`0|${y0}`, [[`${y0}|0`, "swapped the coordinates"], [`${z1}|0`, "picked an x-intercept"], [`${z3}|0`, "picked another x-intercept"],
        [`0|${-y0}`, "misread the sign of the y-intercept"], [`0|${z1}`, "used an x-intercept value on the y-axis"], [`0|0`, "used the origin"], [`0|${y0 + (y0 > 0 ? 1 : -1)}`, "misread the grid by one unit"]], (z) => z);
      const fig = cubicFig(C, [[0, y0]]);
      return { passage: fig, stem: `The graph of the polynomial function ${m("f")}, where ${m("y = f(x)")}, is shown. What is the ${m("y")}-intercept of the graph?`,
        ...mcq(P2(0, y0), wrong.map(([v, w]) => { const [x, y] = v.split("|"); return [P2(x, y), w]; })), value: P2(0, y0),
        expl: `The graph crosses the ${m("y")}-axis (where ${m("x = 0")}) at ${m(`y = ${y0}`)}, so the ${m("y")}-intercept is ${P2(0, y0)}.`,
        steps: ["Find where the graph crosses the y-axis", "Read the point with x = 0 first"] };
    }
    const mode = d === "M" ? r.pick(["eq", "eq", "count"]) : r.pick(["eq2", "lead"]);
    if (mode === "count") {
      for (let t = 0; t < 60; t++) {
        const C = cubic(r);
        let ex = [], prev = C.f(C.xmin), pd = 0;
        for (let i = 1; i <= 600; i++) { const x = C.xmin + ((C.xmax - C.xmin) * i) / 600, v = C.f(x), dd = v - prev; if (pd * dd < 0) ex.push(prev); pd = dd; prev = v; }
        const k = r.nonzero(-5, 5);
        if (ex.some((e) => Math.abs(e - k) < 0.8)) continue;
        const sol = solveK(C.f, k); if (sol.some((x) => x < C.xmin || x > C.xmax)) continue;
        const n = sol.length, nNeg = solveK(C.f, -k).length;
        const lab = {};
        const add = (v, w) => { if (v !== n && v >= 0 && v <= 4 && !lab[v]) lab[v] = w; };
        add(3, `counted the x-intercepts (solutions of f(x) = 0), not where y = ${k}`); add(nNeg, `used the line y = ${-k} (sign misread)`); add(2, "counted the turning points of the graph");
        add(1, "assumed a horizontal line meets a function's graph only once"); add(4, "counted the turning points and intercepts together");
        add(0, `thought the graph never reaches y = ${k}`);
        const W = ["Zero", "One", "Two", "Three", "Four"];
        const wrong = Object.entries(lab).map(([v, w]) => [W[+v], w]);
        return { passage: cubicFig(C), stem: `The graph of ${m("y = f(x)")} is shown, where ${m("f")} is a polynomial function. For how many values of ${m("x")} does ${m(`f(x) = ${k}`)}?`,
          ...mcq(W[n], wrong), value: W[n], minPool: 3,
          expl: `Draw the horizontal line ${m(`y = ${k}`)}. It meets the graph at ${n} point${n === 1 ? "" : "s"}, so there ${n === 1 ? "is" : "are"} ${n} value${n === 1 ? "" : "s"} of ${m("x")} with ${m(`f(x) = ${k}`)}.`,
          steps: [`Draw the horizontal line y = ${k}`, "Count its intersections with the graph"] };
      }
      return this.gen(r, d);
    }
    if (mode === "lead") {
      const C = cubic(r, { noZeroRoot: true, intY0: true });
      if (C.y0 === 0) return this.gen(r, d);
      const prod = C.prod, y0 = C.y0;   // y0 = a * (-prod)
      const fx = `f(x) = a${facTex(C.roots)}`;
      const fig = cubicFig(C, [[0, y0]]);
      const out = fracMcq(C.s, C.d, [[[-C.s, C.d], "sign error: f(0) = a(-p)(-q)(-s) has a minus sign"], [[C.s * C.d, 1], "inverted the coefficient"], [[y0, 1], "gave f(0) instead of a"],
        [[-prod, 1], "gave the product of the factors at x = 0, not a"], [[y0, prod + (prod === 0 ? 1 : 0)], "divided f(0) by the product of the zeros without its sign"], [[1, 1], "assumed the leading coefficient is 1"],
        [[y0, C.roots[0] + C.roots[1] + C.roots[2] || 7], "divided by the sum of the zeros instead of their product"], [[-1, 1], "assumed the leading coefficient is -1"]]);
      return { passage: fig, stem: `The graph of ${m("y = f(x)")} is shown, where ${m(fx)} and ${m("a")} is a constant. What is the value of ${m("a")}?`, ...out,
        expl: `The graph passes through ${m(`(0, ${y0})`)}. Substituting ${m("x = 0")}: ${m(`${y0} = a(${-C.roots[0]})(${-C.roots[1]})(${-C.roots[2]}) = ${-prod}a`)}, so ${m(`a = ${ftex(fr(C.s, C.d))}`)}.`,
        steps: ["Read a point on the graph, e.g. the y-intercept", "Substitute it into the equation", "Solve for a"] };
    }
    // "which equation": simple zeros (M) or a double zero where the graph touches (eq2, H)
    const C = cubic(r, { double: mode === "eq2" || r.next() < 0.3 });
    const cnt = {}; C.roots.forEach((z) => { cnt[z] = (cnt[z] || 0) + 1; });
    const uniq = Object.keys(cnt).map(Number).sort((a, b) => a - b), dbl = uniq.find((z) => cnt[z] === 2);
    const Y = (s, roots) => m(`y = ${cTex(s, C.d)}${facTex(roots)}`);
    const right = Y(C.s, C.roots);
    const pool = [[Y(C.s, C.roots.map((z) => -z)), "took the zeros' signs into the factors"], [Y(-C.s, C.roots), "wrong end behavior (sign of the leading coefficient)"],
      [Y(-C.s, C.roots.map((z) => -z)), "zeros' signs and end behavior both wrong"]];
    if (dbl != null) {
      const single = uniq.find((z) => z !== dbl);
      pool.push([Y(C.s, [dbl, single, single]), "squared the factor for the zero where the graph crosses, not where it touches"], [m(`y = ${cTex(C.s, C.d)}${facTex([dbl, single])}`), "missed the even multiplicity at the touching zero"],
        [Y(C.s, [dbl, dbl, -single]), "sign error on one zero"]);
    } else {
      pool.push([Y(C.s, [C.roots[0], C.roots[1], -C.roots[2]]), "sign error on one zero"], [Y(C.s, [C.roots[0], C.roots[0], C.roots[2]]), "gave one zero multiplicity 2 although every zero is a crossing"],
        [m(`y = ${cTex(C.s, C.d)}${facTex([C.roots[0], C.roots[2]])}`), "left out one zero"]);
    }
    const wrong = distract(right, pool, (z) => z);
    return { passage: cubicFig(C), stem: `The graph of a function is shown in the ${m("xy")}-plane. Which equation could it be the graph of?`,
      ...mcq(right, wrong), value: right,
      expl: `The graph meets the ${m("x")}-axis at ${uniq.map((z) => m(z)).join(" and ")}${dbl != null ? `, touching (not crossing) at ${m(dbl)}, so that factor is squared` : ", crossing at each"}. ${C.s > 0 ? "It rises to the right, so the leading coefficient is positive" : "It falls to the right, so the leading coefficient is negative"}: ${right}.`,
      steps: ["Read the x-intercepts: each zero r gives a factor (x - r)", "Touching the axis means an even power", "Use the end behavior for the sign of the leading coefficient"] };
  },
},
// ===================== (8) simple rational graphs =====================
{
  id: "P.nlf.rational-graph", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["rational-function", "graph", "transformation"],
  gen(r, d) {
    const a = d === "M" ? r.pick([1, 2, -1, -2]) : r.pick([2, 3, 4, -2, -3, -4]);
    let h = r.int(-4, 4), k = r.int(-4, 4);
    if (d === "M") { if (r.next() < 0.5) k = 0; else h = 0; if (h === 0 && k === 0) h = r.nonzero(-3, 3); }
    else { if (h === 0) h = r.nonzero(-4, 4); if (k === 0) k = r.nonzero(-4, 4); if (Math.abs(h) === Math.abs(k)) return this.gen(r, d); }
    const f = (x) => a / (x - h) + k;
    const xmin = Math.min(h - 6, -2), xmax = Math.max(h + 6, 2), ymin = Math.min(k - 7, -2), ymax = Math.max(k + 7, 2);
    const pts = [[h + 1, k + a], [h - 1, k - a]].filter(([x, y]) => y > ymin && y < ymax && x > xmin && x < xmax);
    const fig = planeV({ xmin, xmax, ymin, ymax, xstep: 1, ystep: 1, xlab: 2, ylab: 2, size: 300, curves: ratCurves(f, h, xmin, xmax), pts }, { vx: [h], hy: k ? [k] : [] });
    const R = (A, H, K) => { const fr2 = `${A < 0 ? "-" : ""}\\frac{${Math.abs(A)}}{${H === 0 ? "x" : `x ${sg(-H)}`}}`; return m(`y = ${fr2}${K === 0 ? "" : ` ${sg(K)}`}`); };
    if (d === "M" && r.next() < 0.35) {
      // value of x where the function is undefined (read from the graph, check with the equation)
      const wrong = distract(h, [[-h, "sign error: (x - h) is zero at x = h"], [k, "used the horizontal level the graph approaches"], [a, "used the numerator"], [h + 1, "used the marked point's x-coordinate"], [-k, "used the opposite of the horizontal level"], [0, "assumed division by x at x = 0"], [h - 1, "used the other marked point's x-coordinate"], [-a, "used the opposite of the numerator"], [k + a, "used the marked point's y-coordinate"]]);
      return { passage: fig, stem: `The graph of ${m("y = f(x)")} is shown, where ${m(`f(x) = ${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{x - c}${k === 0 ? "" : ` ${sg(k)}`}`)} and ${m("c")} is a constant. For what value of ${m("x")} is ${m("f(x)")} not defined?`,
        ...mcq(m(h), wrong.map(([v, w]) => [m(v), w])), value: h,
        expl: `The graph has no point on the vertical line ${m(`x = ${h}`)} (the two branches pull away from it), so ${m(`c = ${h}`)}: the denominator ${m("x - c")} is zero at ${m(`x = ${h}`)}.`,
        steps: ["Find the x-value the graph never reaches", "That x makes the denominator zero"] };
    }
    const right = R(a, h, k);
    const wrong = distract(right, [[R(a, -h, k), "sign error on the horizontal shift"], [R(a, h, -k), "sign error on the vertical shift"], [R(-a, h, k), "reflected the graph (wrong sign of the numerator)"],
      [R(a, k, h), "swapped the horizontal and vertical shifts"], [R(a, 0, k + h), "put the whole shift outside the fraction"], [R(a, h, 0), "left out the vertical shift"], [R(a, 0, k), "left out the horizontal shift"],
      [R(a + (a > 0 ? 1 : -1), h, k), "misread the marked point (wrong numerator)"], [R(-a, -h, -k), "reflected the whole graph through the origin"]], (z) => z);
    return { passage: fig, stem: `The graph of a function is shown in the ${m("xy")}-plane. Which equation could it be the graph of?`, ...mcq(right, wrong), value: right,
      expl: `The graph is ${m("y = \\frac{a}{x}")} moved so it breaks at ${m(`x = ${h}`)} and levels off at ${m(`y = ${k}`)}: ${m(`y = \\frac{a}{x ${sg(-h)}} ${sg(k)}`.replace(/x - 0|x \+ 0/, "x").replace(/ \+ 0$/, ""))}. The marked point ${m(`(${h + 1}, ${k + a})`)} gives ${m(`a = ${a}`)}: ${right}.`,
      steps: ["The vertical break x = h gives the factor x - h", "The level the branches approach gives + k", "Substitute a marked point to find the numerator a"] };
  },
},
// ===================== (8) transformed graphs, SPR =====================
{
  id: "P.nlf.graph-transform", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"], tags: ["transformation", "graph", "polynomial", "rational-function"],
  gen(r, d) {
    const mode = d === "M" ? r.pick(["up", "neg"]) : r.pick(["shown-up", "shift-zero", "neg-up", "rat-shift"]);
    if (mode === "rat-shift") {
      const a = r.pick([2, 3, -2, -3]), h = r.nonzero(-3, 3), k = r.nonzero(-3, 3), s = r.nonzero(-4, 4);   // abs(a) >= 2: each branch crosses 2+ gridline intersections (a = 1 only at x = h + 1)
      if (s === h) return this.gen(r, d);
      const f = (x) => a / (x - h) + k, xmin = Math.min(h - 6, -2), xmax = Math.max(h + 6, 2), ymin = Math.min(k - 6, -2), ymax = Math.max(k + 6, 2);
      // the asymptote x = h is the value read: label EVERY vertical gridline (h may be odd), and mark a lattice point on each branch
      const fig = planeV({ xmin, xmax, ymin, ymax, xlab: 1, ylab: 2, size: 300, curves: ratCurves(f, h, xmin, xmax), pts: [[h + 1, k + a], [h - 1, k - a]] }, { vx: [h], hy: [k] });
      const ans = h - s;
      return { passage: fig, stem: `The graph of the rational function ${m("f")}, where ${m("y = f(x)")}, is shown. The function ${m("g")} is defined by ${m(`g(x) = f(x ${sg(s)})`)}. For what value of ${m("x")} is ${m("g(x)")} not defined?`,
        accepted: [String(ans)], value: ans,
        expl: `${m("f")} is not defined at ${m(`x = ${h}`)} (the vertical break). ${m(`g(x) = f(x ${sg(s)})`)} is not defined when ${m(`x ${sg(s)} = ${h}`)}, so ${m(`x = ${ans}`)}: the graph moves ${Math.abs(s)} unit${Math.abs(s) === 1 ? "" : "s"} ${s > 0 ? "left" : "right"}.`,
        steps: ["Read where f is not defined", "Set the inside expression equal to that value", "Solve for x"] };
    }
    const C = cubic(r, { intY0: true });
    // a readable marked point on f with integer coordinates. Prefer points OFF the x-axis: at a zero the
    // answer is just the added constant (reviewers: M felt Easy); zeros stay possible but rare.
    const t = r.nonzero(-5, 5);
    const lattice = [];
    for (let x = Math.ceil(C.xmin); x <= Math.floor(C.xmax); x++) { const y = C.f(x); if (Math.abs(y - Math.round(y)) < 1e-9 && Math.round(y) !== 0 && Math.abs(y) <= 5) lattice.push([x, Math.round(y)]); }
    const pickPt = () => (lattice.length && r.next() < 0.85 ? r.pick(lattice) : r.pick([[0, C.y0], ...C.roots.map((z) => [z, 0])]));
    if (mode === "up" || mode === "neg") {
      const [cx, cy] = pickPt();
      const ans = mode === "up" ? cy + t : -cy;
      const fig = cubicFig(C, [[cx, cy]]);
      const gdef = mode === "up" ? `g(x) = f(x) ${sg(t)}` : "g(x) = -f(x)";
      if (ans === 0 && mode === "neg") return this.gen(r, d);
      return { passage: fig, stem: `The graph of the polynomial function ${m("f")}, where ${m("y = f(x)")}, is shown. The function ${m("g")} is defined by ${m(gdef)}. What is the value of ${m(`g(${cx})`)}?`,
        accepted: [String(ans)], value: ans,
        expl: `From the graph, ${m(`f(${cx}) = ${cy}`)}. Then ${m(`g(${cx}) = ${mode === "up" ? `${cy} ${sg(t)}` : `-(${cy})`} = ${ans}`)}.`,
        steps: [`Read f(${cx}) from the graph`, mode === "up" ? "Add the vertical shift" : "Take the opposite (reflection in the x-axis)"] };
    }
    if (mode === "shown-up") {
      // the graph of y = f(x) + t is shown; find f(0)
      const G = { ...C, f: (x) => C.f(x) + t };
      const y0s = C.y0 + t; if (Math.abs(y0s) > 5.5) return this.gen(r, d);
      const fig = planeV({ xmin: C.xmin, xmax: C.xmax, ymin: -6, ymax: 6, xstep: 1, ystep: 1, xlab: 2, ylab: 2, square: false, size: 330, curves: [{ f: G.f, n: 400 }], pts: [[0, y0s]] });
      return { passage: fig, stem: `The graph of ${m(`y = f(x) ${sg(t)}`)} is shown, where ${m("f")} is a polynomial function. What is the value of ${m("f(0)")}?`,
        accepted: [String(C.y0)], value: C.y0,
        expl: `The graph passes through ${m(`(0, ${y0s})`)}, so ${m(`f(0) ${sg(t)} = ${y0s}`)} and ${m(`f(0) = ${C.y0}`)}.`,
        steps: ["Read the y-intercept of the graph shown", `That value is f(0) ${t > 0 ? "+" : "-"} ${Math.abs(t)}`, "Undo the shift"] };
    }
    if (mode === "shift-zero") {
      const s = r.nonzero(-5, 5), big = r.next() < 0.5;
      const zs = [...new Set(C.roots)].map((z) => z + s), ans = big ? Math.max(...zs) : Math.min(...zs);
      return { passage: cubicFig(C), stem: `The graph shows ${m("y = f(x)")} for a polynomial function ${m("f")}. Let ${m(`g(x) = f(x ${sg(-s)})`)}. If ${m("(b, 0)")} is a point where the graph of ${m("y = g(x)")} touches or crosses the ${m("x")}-axis, what is the ${big ? "greatest" : "least"} value ${m("b")} can have?`,
        accepted: [String(ans)], value: ans,
        expl: `The zeros of ${m("f")} are ${[...new Set(C.roots)].map((z) => m(z)).join(", ")}. ${m(`f(x ${sg(-s)})`)} moves the graph ${Math.abs(s)} unit${Math.abs(s) === 1 ? "" : "s"} ${s > 0 ? "right" : "left"}, so the zeros of ${m("g")} are ${zs.map((z) => m(z)).join(", ")}; the ${big ? "greatest" : "least"} is ${m(ans)}.`,
        steps: ["Read the zeros of f", "f(x - s) shifts every zero by +s", `Pick the ${big ? "greatest" : "least"}`] };
    }
    // neg-up: g(x) = -f(x) + t at a marked point
    const [cx, cy] = pickPt();
    const ans = -cy + t;
    return { passage: cubicFig(C, [[cx, cy]]), stem: `The graph of the polynomial function ${m("f")}, where ${m("y = f(x)")}, is shown. The function ${m("g")} is defined by ${m(`g(x) = -f(x) ${sg(t)}`)}. What is the value of ${m(`g(${cx})`)}?`,
      accepted: [String(ans)], value: ans,
      expl: `From the graph, ${m(`f(${cx}) = ${cy}`)}, so ${m(`g(${cx}) = -(${cy}) ${sg(t)} = ${ans}`)}.`,
      steps: [`Read f(${cx}) from the graph`, "Take the opposite", "Add the vertical shift"] };
  },
},
];

// ===================== (6) lines tangent to a circle =====================
const TRI = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29], [12, 16, 20], [9, 40, 41]];
export const CIRC2 = [
{
  id: "S.circ.tangent-length", skill: "S.circ", fmt: "spr", diffs: ["M", "H"], tags: ["tangent", "radius", "pythagorean-theorem"],
  gen(r, d) {
    const kk = r.pick(d === "H" ? [1, 1, 2, 3] : [1, 1, 2]);   // scaled triples too, so the same few cases don't repeat
    const [x, y, z] = r.pick(TRI).map((v) => v * kk), sw = r.next() < 0.5, R = sw ? y : x, T = sw ? x : y;
    if (z > 99) return this.gen(r, d);
    if (d === "M") {
      const ask = r.pick(["TP", "OP", "OT"]);
      const L = { OT: ask === "OT" ? "" : String(R), TP: ask === "TP" ? "" : String(T), OP: ask === "OP" ? "" : String(z) };
      const ans = { TP: T, OP: z, OT: R }[ask], name = { TP: "TP", OP: "OP", OT: "OT" }[ask];
      const known = Object.entries({ OT: R, TP: T, OP: z }).filter(([kk]) => kk !== ask);
      return { passage: tangentFig({ ratio: T / R, L }), stem: `In the figure shown, ${m("O")} is the center of the circle and segment ${m("TP")} is tangent to the circle at point ${m("T")}. If ${m(`${known[0][0]} = ${known[0][1]}`)} and ${m(`${known[1][0]} = ${known[1][1]}`)}, what is the length of ${m(`\\overline{${name}}`)}?`,
        accepted: [String(ans)], value: ans,
        expl: `A tangent is perpendicular to the radius at the point of tangency, so triangle ${m("OTP")} has a right angle at ${m("T")} and ${m("OP")} is the hypotenuse: ${m(`OT^2 + TP^2 = OP^2`)}, ${m(`${R}^2 + ${T}^2 = ${z}^2`)}. So ${m(`${name} = ${ans}`)}.`,
        steps: ["Radius ⟂ tangent at T: right angle at T", "OP is the hypotenuse", "Use the Pythagorean theorem"] };
    }
    // H: outside part QP of OP and the tangent length TP given; find the radius (or OP)
    const q = z - R; if (q <= 0) return this.gen(r, d);
    const askOP = r.next() < 0.35, ans = askOP ? z : R;
    return { passage: tangentFig({ ratio: T / R, L: { TP: String(T), QP: String(q) } }), stem: `In the figure shown, segment ${m("TP")} is tangent at ${m("T")} to the circle with center ${m("O")}, and point ${m("Q")} lies on both the circle and segment ${m("OP")}. If ${m(`TP = ${T}`)} and ${m(`QP = ${q}`)}, what is the length of ${askOP ? m("\\overline{OP}") : "the radius of the circle"}?`,
      accepted: [String(ans)], value: ans,
      expl: `Let the radius be ${m("r")}. Then ${m("OT = r")} and ${m(`OP = r + ${q}`)}, with a right angle at ${m("T")}: ${m(`r^2 + ${T}^2 = (r + ${q})^2`)}, so ${m(`${T * T} = ${2 * q}r + ${q * q}`)} and ${m(`r = ${R}`)}.${askOP ? ` Then ${m(`OP = ${R} + ${q} = ${z}`)}.` : ""}`,
      steps: ["Call the radius r: OT = OQ = r", `OP = r + ${q}; right angle at T`, "Pythagorean theorem, expand, solve the linear equation"] };
  },
},
{
  id: "S.circ.tangent-angle", skill: "S.circ", fmt: "mcq", diffs: ["M", "H"], tags: ["tangent", "angles", "arc-length"],
  gen(r, d) {
    const deg = (v) => m(`${v}^\\circ`);
    if (d === "M") {
      if (r.next() < 0.5) {
        let x = r.int(18, 72); if (x === 45 || x === 30 || x === 60) x += 2;
        const ans = 90 - x;
        const wrong = distract(ans, [[x, "assumed the two acute angles are equal"], [180 - x, "subtracted from 180 and forgot the right angle at T"], [90 + x, "added instead of subtracting"],
          [180 - 2 * x, "treated triangle OTP as isosceles"], [2 * x, "doubled the angle at P"], [Math.round(x / 2), "halved the angle at P"]].filter(([v]) => v > 0 && v < 180));
        return { passage: tangentFig({ ratio: 1 / Math.tan((x * Math.PI) / 180), angP: `${x}°` }), stem: `In the figure shown, ${m("O")} is the center of the circle and line segment ${m("TP")} is tangent to the circle at ${m("T")}. If the measure of ${m("\\angle OPT")} is ${deg(x)}, what is the measure of ${m("\\angle TOP")}?`,
          ...mcq(deg(ans), wrong.map(([v, w]) => [deg(v), w])), value: deg(ans),
          expl: `The radius ${m("OT")} is perpendicular to the tangent, so ${m("\\angle OTP = 90^\\circ")}. The angles of triangle ${m("OTP")} add to ${m("180^\\circ")}: ${m(`\\angle TOP = 180 - 90 - ${x} = ${ans}`)}°.`,
          steps: ["Tangent ⟂ radius: angle T = 90°", "Angles in a triangle add to 180°"] };
      }
      const x = r.pick([30, 36, 40, 44, 50, 54, 56, 64, 70, 76, 80]), ans = 180 - x;
      const wrong = distract(ans, [[x, "assumed angle AOB equals angle APB"], [360 - x, "subtracted from 360 and forgot the two right angles"], [90 - x, "subtracted from 90 instead of 180"],
        [2 * x, "used the inscribed-angle rule (doubled)"], [180 + x, "found the reflex angle at O"], [90 + x / 2, "used only one of the right triangles"], [180 - x / 2, "halved angle APB first"]].filter(([v]) => v > 0 && v < 360 && Number.isInteger(v)));
      return { passage: twoTangentFig({ half: x / 2, angP: `${x}°` }), stem: `In the figure shown, ${m("PA")} and ${m("PB")} are tangent to the circle with center ${m("O")} at points ${m("A")} and ${m("B")}. If the measure of ${m("\\angle APB")} is ${deg(x)}, what is the measure of ${m("\\angle AOB")}?`,
        ...mcq(deg(ans), wrong.map(([v, w]) => [deg(v), w])), value: deg(ans),
        expl: `Each radius is perpendicular to its tangent, so ${m("\\angle OAP = \\angle OBP = 90^\\circ")}. The angles of quadrilateral ${m("OAPB")} add to ${m("360^\\circ")}: ${m(`\\angle AOB = 360 - 90 - 90 - ${x} = ${ans}`)}°.`,
        steps: ["Both tangent points give right angles", "Quadrilateral angles add to 360°", "Angle AOB = 180° - angle APB"] };
    }
    // H: minor arc AB between two tangent points
    const cen = r.pick([60, 72, 90, 100, 120, 135, 140, 150]), x = 180 - cen, rad = r.pick([3, 4, 6, 8, 9, 10, 12, 18]);
    const L = fr(cen * rad, 180);   // arc = cen/360 * 2 pi r = cen r / 180 pi
    const P = (f) => m(piTex(f));
    const wrong = distract(L, [[fr(x * rad, 180), "used angle APB as the central angle"], [fr((360 - cen) * rad, 180), "found the major arc"], [fr(cen * rad * rad, 360), "found the sector area"],
      [fr(cen * rad, 360), "used the radius instead of the diameter in 2πr"], [fr(cen * 2 * rad, 180), "used the diameter as the radius"], [fr((90 - x / 2) * rad, 180), "halved the central angle"], [fr((180 - cen / 2) * rad, 180), "used 180° minus half of the central angle"]].filter(([v]) => v[0] > 0), (v) => v.join("/"));
    return { passage: twoTangentFig({ half: x / 2, angP: `${x}°` }), stem: `In the figure shown, ${m("PA")} and ${m("PB")} are tangent at ${m("A")} and ${m("B")} to the circle with center ${m("O")}. The radius of the circle is ${m(rad)} and the measure of ${m("\\angle APB")} is ${deg(x)}. What is the length of minor arc ${m("\\overset{\\frown}{AB}")}?`,
      ...mcq(P(L), wrong.map(([v, w]) => [P(v), w])), value: P(L),
      expl: `Radii meet tangents at right angles, so ${m(`\\angle AOB = 360 - 90 - 90 - ${x} = ${cen}^\\circ`)}. Arc ${m(`= \\frac{${cen}}{360} \\cdot 2\\pi(${rad}) = ${piTex(L)}`)}.`,
      steps: ["Right angles at A and B", "Central angle AOB = 180° - angle APB", "Arc = (angle/360)·2πr"] };
  },
},
{
  id: "S.circ.tangent-line", skill: "S.circ", fmt: "mcq", diffs: ["M", "H"], tags: ["tangent", "equation-of-circle", "slope", "perpendicular"],
  gen(r, d) {
    const h = r.nonzero(-8, 8); let k = r.nonzero(-8, 8); if (Math.abs(k) === Math.abs(h)) k += k > 0 ? 1 : -1;
    if (d === "M") {
      if (r.next() < 0.5) {
        // circle centered at (h, k) tangent to an axis
        const axis = r.pick(["x", "y"]), rad = axis === "x" ? Math.abs(k) : Math.abs(h), other = axis === "x" ? Math.abs(h) : Math.abs(k);
        const E = (H, K, RR) => m(circEq(H, K, RR));
        const right = E(h, k, rad * rad);
        const wrong = distract(right, [[E(h, k, other * other), `used the distance to the ${axis === "x" ? "y" : "x"}-axis as the radius`], [E(h, k, rad), "forgot to square the radius"], [E(-h, -k, rad * rad), "sign error on the center"],
          [E(h, k, 4 * rad * rad), "used the diameter as the radius"], [E(-h, -k, other * other), "used the wrong axis distance and flipped the center's signs"], [E(k, h, rad * rad), "swapped the coordinates of the center"]], (z) => z);
        return { stem: `A circle in the ${m("xy")}-plane has its center at ${m(`(${h}, ${k})`)} and is tangent to the ${m(axis)}-axis. Which equation represents this circle?`,
          ...mcq(right, wrong), value: right,
          expl: `Tangent to the ${m(axis)}-axis means the circle just touches it, so the radius is the distance from the center to that axis: ${m(`|${axis === "x" ? k : h}| = ${rad}`)}. Equation: ${right}.`,
          steps: [`Distance from the center to the ${axis}-axis = |${axis === "x" ? "y" : "x"}-coordinate|`, "That distance is the radius", "Write (x - h)² + (y - k)² = r²"] };
      }
      const rad = r.int(2, 9), side = r.pick(["top", "bottom", "right", "left"]);
      const P = { top: [h, k + rad], bottom: [h, k - rad], right: [h + rad, k], left: [h - rad, k] }[side];
      const horiz = side === "top" || side === "bottom";
      const right = horiz ? `y = ${P[1]}` : `x = ${P[0]}`;
      const opp = horiz ? `y = ${2 * k - P[1]}` : `x = ${2 * h - P[0]}`;
      const wrong = distract(right, [[horiz ? `x = ${P[0]}` : `y = ${P[1]}`, "gave the line through P and the center (the radius line), not the tangent"], [horiz ? `y = ${k}` : `x = ${h}`, "gave a line through the center"],
        [opp, "gave the tangent at the opposite point of the circle"], [horiz ? `y = ${rad}` : `x = ${rad}`, "used the radius alone as the coordinate"], [horiz ? `x = ${P[1]}` : `y = ${P[0]}`, "mixed up x and y"],
        [horiz ? `y = ${P[1] + rad}` : `x = ${P[0] + rad}`, "added the radius twice"]], (z) => z);
      return { stem: `${m(circEq(h, k, rad * rad))}<br>This equation's graph in the ${m("xy")}-plane is a circle. Line ${m("\\ell")} touches the circle only at ${m(`(${P[0]}, ${P[1]})`)}. Which equation describes line ${m("\\ell")}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), value: m(right),
        expl: `The center is ${m(`(${h}, ${k})`)} and the radius is ${m(rad)}, so ${m(`(${P[0]}, ${P[1]})`)} is the ${side} point of the circle. The radius to it is ${horiz ? "vertical" : "horizontal"}, and the tangent is perpendicular to the radius: ${m(right)}.`,
        steps: ["Read the center and radius", "The radius to the point is vertical or horizontal", "The tangent is perpendicular to it"] };
    }
    // H: slope of the tangent line at a point found with a Pythagorean triple
    const [x, y, z] = r.pick(TRI.slice(0, 6)), sw = r.next() < 0.5;
    const a = (sw ? y : x) * r.pick([1, -1]), b = (sw ? x : y) * r.pick([1, -1]);
    const Px = h + a, Py = k + b;
    const out = fracMcq(-a, b, [[[b, a], "gave the slope of the radius, not the tangent"], [[-b, a], "took the opposite of the radius slope without the reciprocal"], [[a, b], "took the reciprocal without changing the sign"],
      [[Py, Px], "used the slope from the origin to the point"], [[-Px, Py], "made the line perpendicular to the segment from the origin, not from the center"], [[k, h], "used the slope from the origin to the center"],
      [[-h, k], "made the line perpendicular to the segment from the origin to the center"]]);
    return { stem: `${m(circEq(h, k, z * z))}<br>This equation's graph in the ${m("xy")}-plane is a circle that passes through ${m(`(${Px}, ${Py})`)}. What is the slope of the line that touches the circle only at that point?`, ...out,
      expl: `The center is ${m(`(${h}, ${k})`)}. The radius to ${m(`(${Px}, ${Py})`)} has slope ${m(`\\frac{${Py} - ${k < 0 ? `(${k})` : k}}{${Px} - ${h < 0 ? `(${h})` : h}} = ${ftex(fr(b, a))}`)}. The tangent is perpendicular to the radius, so its slope is the negative reciprocal: ${m(ftex(fr(-a, b)))}.`,
      steps: ["Read the center from the equation", "Slope of the radius from the center to the point", "Tangent slope = negative reciprocal"] };
  },
},
];

// ===================== (7) probability from an area model =====================
export const PROB2 = [
{
  id: "Q.prob.area-model", skill: "Q.prob", fmt: "mcq", diffs: ["M", "H"], tags: ["probability", "area-model", "geometric-probability", "conditional-probability"],
  gen(r, d) {
    if (d === "M") {
      if (r.next() < 0.5) {
        const W = r.pick([8, 10, 12, 15, 16, 20]), H = r.pick([6, 8, 9, 10, 12]), w = r.int(2, W - 3), h = r.int(2, H - 2);
        if (w === h || W === H || (w * h * 4 > W * H * 3)) return this.gen(r, d);
        const out = fracMcq(w * h, W * H, [[[w + h, W + H], "compared side lengths (added the sides) instead of areas"], [[w, W], "used only the ratio of the widths"], [[h, H], "used only the ratio of the heights"],
          [[W * H - w * h, W * H], "found the probability of landing outside the shaded region"], [[w * h, W * H - w * h], "divided the shaded area by the unshaded area"], [[2 * (w + h), W * H], "used the perimeter of the shaded region"], [[w * h, 2 * (W + H)], "divided by the perimeter of the large rectangle"]]);
        return { passage: rectAreaFig(W, H, w, h), stem: `The figure shows a shaded rectangle inside a larger rectangle, with side lengths in inches. A point is selected at random from inside the larger rectangle. What is the probability that the point lies inside the shaded rectangle?`, ...out,
          expl: `For a point chosen at random in a region, probability = favorable area ÷ total area: ${m(`\\frac{${w} \\cdot ${h}}{${W} \\cdot ${H}} = \\frac{${w * h}}{${W * H}}${ftex(fr(w * h, W * H)) === `\\frac{${w * h}}{${W * H}}` ? "" : ` = ${ftex(fr(w * h, W * H))}`}`)}.`,
          steps: ["Area of the shaded region", "Area of the whole region", "Probability = shaded area / total area"] };
      }
      const s = r.pick([6, 8, 10, 12, 14, 20]), rho = r.int(1, Math.floor(s / 2) - 1), A = fr(rho * rho, s * s);
      const P = (f) => m(piTex(f));
      const wrong = distract(A, [[fr(rho, s), "compared lengths (radius to side) instead of areas"], [fr(4 * rho * rho, s * s), "used the diameter in place of the radius"], [fr(2 * rho, s * s), "used the circumference instead of the area"],
        [fr(rho * rho, s), "divided by the side instead of the square's area"], [fr(rho * rho, 4 * s * s), "divided the radius by 2 again"], [fr(rho * rho, 2 * s), "divided by twice the side length"]], (v) => v.join("/"));
      const right = P(A), noPi = m(ftex(A)), comp = m(`1 - ${piTex(A)}`);
      const choices = [[comp, "found the probability of landing outside the circle"], [noPi, "forgot the factor π in the circle's area"], ...wrong.map(([v, w]) => [P(v), w])];
      return { passage: circAreaFig(s, rho), stem: `The figure shows a shaded circle with radius ${m(rho)} centimeters inside a square with side length ${m(s)} centimeters. A point is selected at random from inside the square. What is the probability that the point lies inside the circle?`,
        ...mcq(right, distract(right, choices, (z) => z)), value: right,
        expl: `Probability = area of circle ÷ area of square ${m(`= \\frac{\\pi (${rho})^2}{${s}^2} = ${piTex(A)}`)}.`,
        steps: ["Circle area πr²", "Square area s²", "Divide"] };
    }
    // H: two-way area model on a unit square
    const ctx = r.pick([["students at a school", "juniors", "seniors", "who ride a bike to school", "student", "who rides a bike to school"], ["customers of a store", "members", "nonmembers", "who used a coupon", "customer", "who used a coupon"],
      ["trees in a park", "oaks", "maples", "that are taller than 20 feet", "tree", "that is taller than 20 feet"], ["employees of a company", "managers", "engineers", "who work from home", "employee", "who works from home"]]);
    const p = r.pick([2, 3, 4, 6, 7]), q1 = r.int(1, 9), q2 = r.int(1, 9);
    if (q1 === q2 || Math.abs(q1 - q2) < 2) return this.gen(r, d);
    const n1 = p * q1, n2 = (10 - p) * q2, tot = n1 + n2;   // hundredths
    const fig = areaModelFig(p / 10, q1 / 10, q2 / 10, ctx[1][0].toUpperCase() + ctx[1].slice(1), ctx[2][0].toUpperCase() + ctx[2].slice(1));
    const intro = `The area model represents all the ${ctx[0]}. The width of each column is the proportion ${ctx[0].startsWith("trees") ? "that" : "who"} are ${ctx[1]} or ${ctx[2]}, and the shaded part of each column, with its height labeled, is the proportion of that group ${ctx[3]}.`;
    if (r.next() < 0.5) {
      const dec = (v) => String(v / 100);
      const right = m(dec(tot));
      const wrong = distract(tot, [[(q1 + q2) * 5, "averaged the two shaded heights without weighting by the widths"], [(q1 + q2) * 10, "added the two shaded heights"], [n1, `found only the shaded area for the ${ctx[1]}`], [n2, `found only the shaded area for the ${ctx[2]}`],
        [p * q2 + (10 - p) * q1, "paired each width with the other column's height"], [100 - tot, "found the unshaded area"], [q1 * q2, "multiplied the two heights"]].filter(([v]) => v > 0 && v < 100));
      return { passage: fig, stem: `${intro} If one of these ${ctx[0].split(" ")[0]} is selected at random, what is the probability of selecting one ${ctx[5]}?`,
        ...mcq(right, wrong.map(([v, w]) => [m(dec(v)), w])), value: tot / 100,
        expl: `Total shaded area ${m(`= (${p / 10})(${q1 / 10}) + (${(10 - p) / 10})(${q2 / 10}) = ${n1 / 100} + ${n2 / 100} = ${tot / 100}`)}.`,
        steps: ["Each shaded block has area width × height", "Add the shaded blocks", "Total area is 1, so the sum is the probability"] };
    }
    const out = fracMcq(n1, tot, [[[n1, 100], "found the joint probability (shaded and in the group), not the conditional"], [[q1, 10], `found P(shaded | ${ctx[1]}) instead of P(${ctx[1]} | shaded)`], [[p, 10], `gave the proportion of ${ctx[1]} overall`],
      [[n1, n1 + q2 * 10], `did not weight the ${ctx[2]} column's height by its width`], [[n2, tot], `found the probability for the ${ctx[2]}`], [[q1, q1 + q2], "compared the shaded heights only"]]);
    return { passage: fig, stem: `${intro} One ${ctx[4]} ${ctx[5]} is selected at random. What is the probability that this ${ctx[4]} is one of the ${ctx[1]}?`, ...out,
      expl: `Shaded area for the ${ctx[1]}: ${m(`(${p / 10})(${q1 / 10}) = ${n1 / 100}`)}; total shaded: ${m(`${n1 / 100} + ${n2 / 100} = ${tot / 100}`)}. Given shaded, ${m(`P = \\frac{${n1 / 100}}{${tot / 100}} = ${ftex(fr(n1, tot))}`)}.`,
      steps: ["Restrict to the shaded region (the given condition)", `Find the ${ctx[1]}' part of it`, "Divide the two areas"] };
  },
},
];
void fstr; void gcd;

// Re-roll (same rng stream, so still deterministic) when small values make named traps collide: every MCQ item must
// keep at least MINPOOL distinct named traps before the factory picks 3.
const MINPOOL = 5;
for (const t of [...NLF, ...CIRC2, ...PROB2]) {
  const inner = t.gen;
  t.gen = function (r, d) {
    let last;
    for (let i = 0; i < 40; i++) {
      try {
        const q = inner.call(this, r, d);
        if (t.fmt !== "mcq" || q.choices.length - 1 >= (q.minPool ?? MINPOOL)) { delete q.minPool; return q; }
      } catch (e) { if (!/need 3 distractors|no fit/.test(e.message)) throw e; last = e; }
    }
    throw last || new Error(`${t.id}: trap pool too small`);
  };
}
