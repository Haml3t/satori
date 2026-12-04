// Linear equations in one variable.
// Patterns from the official bank survey (pattern study only, no CB text reused):
//  E: solve ax+b=c; "if ax+b=c, what is k(ax+b)+..." shortcut; short word problems (totals, perimeters)
//  M: fractional coefficients on a repeated group; value of a grouped expression; infinitely-many constant
//  H: number of solutions; constant that makes no solution; decimals; distribute-then-solve
import { fr, sfr, ftex, fstr, lin, coef, m, distract, mcq, num, money } from "./lib.js";

export default [
{
  id: "H.lin1.solve", skill: "H.lin1", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["solve-for-x"],
  gen(r, d) {
    const x = r.nonzero(-9, 12);
    if (d === "E") {
      const a = r.int(2, 9), b = r.nonzero(-20, 20), c = a * x + b;
      const wrong = distract(x, [[(c + b) / a, "added the constant instead of subtracting"],
        [-x, "sign error"], [c - b, "forgot to divide by the coefficient"], [x + 1, "arithmetic slip"]]);
      return { stem: `If ${m(`${lin(a, b)} = ${c}`)}, what is the value of ${m("x")}?`,
        ...mcq(m(x), wrong.map(([v, w]) => [m(Number.isInteger(v) ? v : ftex(fr(c + b, a))), w])),
        expl: `Subtract ${b} from both sides: ${m(`${coef(a)} = ${c - b}`)}. Divide by ${a}: ${m(`x = ${x}`)}.`,
        steps: [`Undo the constant: ${m(`${coef(a)} = ${c - b}`)}`, `Divide by ${a}`], value: x };
    }
    // M/H: ax + b = cx + e (H adds distribution on one side)
    let a = r.int(2, 9), c = r.int(-6, 8); while (c === a || c === 0) c = r.int(-6, 8);
    if (d === "M") {
      const b = r.nonzero(-15, 15), e = (a - c) * x + b;
      const wrong = distract(x, [[-x, "sign error moving terms"],
        [sfr(e - b, a + c), "added the x-terms instead of subtracting"], [sfr(e + b, a - c), "moved the constant with the wrong sign"],
        [x + 2, "arithmetic slip"], [x - 1, "arithmetic slip"]].map(([v, w]) => [v == null || Array.isArray(v) ? v : fr(v), w]), 3, (f) => fstr(f));
      return { stem: `What value of ${m("x")} satisfies the equation ${m(`${lin(a, b)} = ${lin(c, e)}`)}?`,
        ...mcq(m(x), wrong.map(([v, w]) => [m(ftex(v)), w])),
        expl: `Collect x-terms: ${m(`${coef(a - c)} = ${e - b}`)}, so ${m(`x = ${x}`)}.`,
        steps: ["Move the x-terms to one side", "Move the constants to the other side", `Divide by ${a - c}`], value: x };
    }
    // H: p(qx + s) = cx + e
    const p = r.pick([2, 3, 4, 5, -2, -3]), q = r.int(2, 5), s = r.nonzero(-7, 7);
    a = p * q; while (c === a || c === 0) c = r.int(-6, 8);
    const e = (a - c) * x + p * s;
    const wrong = distract(fr(x), [[fr(e - s, a - c), "distributed only to the first term"],
      [sfr(e - p * s, a + c), "added the x-terms instead of subtracting"], [fr(-x), "sign error"],
      [fr(e + p * s, a - c), "moved the constant with the wrong sign"], [fr(x + 1), "arithmetic slip"]], 3, fstr);
    return { stem: `What is the solution to the equation ${m(`${p}(${lin(q, s)}) = ${lin(c, e)}`)}?`,
      ...mcq(m(x), wrong.map(([v, w]) => [m(ftex(v)), w])),
      expl: `Distribute: ${m(`${lin(a, p * s)} = ${lin(c, e)}`)}. Collect: ${m(`${coef(a - c)} = ${e - p * s}`)}, so ${m(`x = ${x}`)}.`,
      steps: ["Distribute", "Move the x-terms to one side", "Move the constants to the other side", `Divide by ${a - c}`], value: x };
  },
},
{
  id: "H.lin1.solve-spr", skill: "H.lin1", fmt: "spr", diffs: ["M", "H"], tags: ["solve-for-x", "fractions"],
  gen(r, d) {
    // (1/p)(x + s) - (1/q)(x + s) = t   -> treat (x+s) as one unit
    const [p, q] = r.pick([[3, 2], [4, 3], [2, 5], [3, 4], [5, 2], [6, 4]]);
    const s = r.nonzero(-9, 9), unit = p * q * r.nonzero(-4, 4);   // value of (x+s), divisible by p and q
    const t = unit / p - unit / q, x = unit - s;
    const g = `(x ${s < 0 ? "-" : "+"} ${Math.abs(s)})`;
    const stem = d === "M"
      ? `${m(`\\frac{1}{${p}}${g} - \\frac{1}{${q}}${g} = ${t}`)}<br>What value of ${m("x")} is the solution to the given equation?`
      : `${m(`\\frac{1}{${p}}(${lin(2, 2 * s)}) - \\frac{1}{${q}}(${lin(2, 2 * s)}) = ${2 * t}`)}<br>What value of ${m("x")} is the solution to the given equation?`;
    return { stem, accepted: [String(x)], value: x,
      expl: `Let ${m(`u = ${g.slice(1, -1)}`)}. Then ${m(`(\\frac{1}{${p}} - \\frac{1}{${q}})u = ${t}`)}, so ${m(`u = ${unit}`)} and ${m(`x = ${unit} - (${s}) = ${x}`)}.`,
      steps: ["Treat the repeated group as one unit", "Combine the fraction coefficients", "Solve for the group", "Undo the group to get x"] };
  },
},
{
  id: "H.lin1.expr-value", skill: "H.lin1", fmt: "mcq", diffs: ["E", "M"], tags: ["shortcut", "expression-value"],
  gen(r, d) {
    if (d === "E") {
      // If ax + b = c, what is k*a x + k*b ?   (answer kc, no need to find x)
      const a = r.int(2, 9), x = r.int(2, 12), b = r.nonzero(-30, 30), c = a * x + b, k = r.pick([2, 3, 4, 5, 10]);
      const wrong = distract(k * c, [[x, "solved for x and stopped"], [c, "forgot to multiply by " + k], [k * c + b, "multiplied only the x-term"], [k * x, "multiplied x instead of the expression"], [k * c - b, "sign slip"], [c + k, "added instead of multiplying"]]);
      return { stem: `If ${m(`${lin(a, b)} = ${c}`)}, what is the value of ${m(lin(k * a, k * b))}?`,
        ...mcq(m(k * c), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(lin(k * a, k * b))} is ${k} times ${m(lin(a, b))}, so its value is ${m(`${k}(${c}) = ${k * c}`)}.`,
        steps: [`Notice the expression is ${k} times the left side`, "Multiply the right side"], value: k * c };
    }
    // M: If T = S + k(x - h), what is k(x - h)?
    const k = r.int(2, 6), h = r.int(2, 12), x = h + r.int(2, 9), S = r.int(5, 40), T = S + k * (x - h);
    const v = k * (x - h);
    const wrong = distract(v, [[x, "solved for x instead of the expression"], [x - h, "dropped the factor " + k], [T + S, "added instead of subtracting"], [S, "picked the constant"], [T - S + k, "arithmetic slip"], [T, "picked the total"]]);
    return { stem: `If ${m(`${T} = ${S} + ${k}(x - ${h})`)}, what is the value of ${m(`${k}(x - ${h})`)}?`,
      ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
      expl: `Subtract ${S} from both sides: ${m(`${k}(x - ${h}) = ${T} - ${S} = ${v}`)}.`,
      steps: ["Isolate the grouped expression"], value: v };
  },
},
{
  id: "H.lin1.num-solutions", skill: "H.lin1", fmt: "mcq", diffs: ["M", "H"], tags: ["number-of-solutions"],
  gen(r, d) {
    // p(qx + s) = t(ux + w): choose kind first, then build
    const kind = r.pick(["none", "one", "inf"]);
    const p = r.pick([2, 3, 4, 5, 6, 10]), q = r.int(2, 9), s = r.nonzero(-9, 9);
    let t = r.pick([2, 3, 4, 5, 6]); while (t === p || (p * q) % t) t = r.pick([1, 2, 3, 4, 5, 6, p * q]);
    const a = p * q, b = p * s;           // LHS = ax + b
    const u = a / t;                        // same slope on RHS unless kind=one
    let w = b / t;
    let U = u;
    if (kind === "none") w = Number.isInteger(b / t) ? b / t + r.pick([1, -1, 2]) : Math.round(b / t) + 1;
    if (kind === "one") U = u + r.pick([1, -1, 2]);
    if (!Number.isInteger(w)) w = Math.round(w);
    const inf = kind === "inf" && t * w === b;
    const realKind = U !== u ? "one" : t * w === b ? "inf" : "none";
    const choices = ["Exactly one", "Exactly two", "Infinitely many", "Zero"];
    const right = { one: 0, inf: 2, none: 3 }[realKind];
    const why = { 0: "assumed a linear equation always has one solution", 1: "confused with a quadratic", 2: "saw matching x-terms and stopped", 3: "saw matching x-terms and stopped" };
    const order = [right, ...[0, 1, 2, 3].filter((i) => i !== right)];
    void inf;
    return { stem: `How many solutions does the equation ${m(`${p}(${lin(q, s)}) = ${t}(${lin(U, w)})`)} have?`,
      choices: order.map((i) => choices[i]), answer: 0,
      mistakes: Object.fromEntries(order.slice(1).map((i, j) => [j + 1, why[i]])),
      expl: `Distribute: ${m(`${lin(a, b)} = ${lin(t * U, t * w)}`)}. ` + (realKind === "one" ? "The x-coefficients differ, so there is exactly one solution."
        : realKind === "inf" ? "Both sides are identical, so every x works: infinitely many solutions." : "Same x-coefficient but different constants: no solution."),
      steps: ["Distribute both sides", "Compare x-coefficients", "Compare constants"], value: choices[right] };
  },
},
{
  id: "H.lin1.const-solutions", skill: "H.lin1", fmt: "mcq", diffs: ["H"], tags: ["number-of-solutions", "constant"],
  gen(r) {
    // kx + b = a(qx + s) has no solution -> k = a*q (and b != a*s)
    const a = r.pick([2, 3, 4, 5, 7]), q = r.int(2, 8), s = r.nonzero(-9, 9);
    let b = r.nonzero(-30, 30); if (b === a * s) b += 1;
    const k = a * q;
    const wrong = distract(k, [[q, "ignored the factor outside the parentheses"], [a * s, "matched the constants instead"], [-k, "sign error"], [k + a, "distributed incorrectly"]]);
    return { stem: `${m(`kx ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${a}(${lin(q, s)})`)}<br>In the given equation, ${m("k")} is a constant. The equation has no solution. What is the value of ${m("k")}?`,
      ...mcq(m(k), wrong.map(([v, w]) => [m(v), w])),
      expl: `The right side is ${m(lin(k, a * s))}. No solution means equal x-coefficients with different constants, so ${m(`k = ${k}`)} (and ${b} ≠ ${a * s}).`,
      steps: ["Distribute the right side", "Set x-coefficients equal (no solution rule)", "Check the constants differ"], value: k };
  },
},
{
  id: "H.lin1.word", skill: "H.lin1", fmt: "spr", diffs: ["E", "M"], tags: ["word-problem"],
  gen(r, d) {
    if (d === "E") {
      const side = r.int(12, 40), base = r.int(5, 2 * side - 1), P = 2 * side + base;
      return { stem: `The perimeter of an isosceles triangle is ${P} inches. Each of the two congruent sides has a length of ${side} inches. What is the length, in inches, of the third side?`,
        accepted: [String(base)], value: base,
        expl: `${m(`2(${side}) + x = ${P}`)}, so ${m(`x = ${P} - ${2 * side} = ${base}`)}.`,
        steps: ["Write the equation", "Solve for the unknown side"] };
    }
    const fee = r.int(3, 12) * 5, rate = r.pick([35, 40, 45, 55, 60, 65, 75, 85]), h = r.int(2, 9), T = fee + rate * h;
    return { stem: `A plumber charges a one-time fee of ${money(fee)} plus ${money(rate)} per hour of work. For one job the total charge was ${money(T)}. How many hours did the plumber work on this job?`,
      accepted: [String(h)], value: h,
      expl: `${m(`${fee} + ${rate}h = ${T}`)}, so ${m(`${rate}h = ${T - fee}`)} and ${m(`h = ${h}`)}.`,
      steps: ["Write the equation", "Subtract the fee", "Divide by the hourly rate"] };
  },
},
];
