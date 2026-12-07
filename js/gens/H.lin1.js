// Linear equations in one variable.
// Patterns from the official bank survey (pattern study only, no CB text reused):
//  E: solve ax+b=c; "if ax+b=c, what is k(ax+b)+..." shortcut; short word problems (totals, perimeters)
//  M: fractional coefficients on a repeated group; value of a grouped expression; infinitely-many constant
//  H: number of solutions; constant that makes no solution; decimals; distribute-then-solve
import { fr, sfr, ftex, fstr, lin, coef, m, distract, mcq, num, money } from "./lib.js";
import more from "./H.lin1.more.js";
import { H_LIN1 } from "./gaps3-hp.js";

export default [
{
  id: "H.lin1.solve", skill: "H.lin1", fmt: "mcq", diffs: ["E", "M"], tags: ["solve-for-x"],
  gen(r, d) {
    const x = r.nonzero(-9, 12);
    if (d === "E") {
      const a = r.int(2, 9), b = r.nonzero(-20, 20), c = a * x + b;
      const wrong = distract(fr(x), [[fr(c + b, a), "added the constant instead of subtracting"],
        [fr(-x), "sign error"], [fr(c - b), "forgot to divide by the coefficient"], [fr(c - a * b, a), "divided before moving the constant (only c divided)"],
        [fr((c - b) * a), "multiplied by the coefficient instead of dividing"], [fr(c - b - a), "subtracted the coefficient instead of dividing"], [fr(c, a), "ignored the constant term"], [fr(x + 1), "arithmetic slip"]], fstr);
      return { stem: `If ${m(`${lin(a, b)} = ${c}`)}, what is the value of ${m("x")}?`,
        ...mcq(m(x), wrong.map(([v, w]) => [m(ftex(v)), w])),
        expl: `Subtract ${b} from both sides: ${m(`${coef(a)} = ${c - b}`)}. Divide by ${a}: ${m(`x = ${x}`)}.`,
        steps: [`Undo the constant: ${m(`${coef(a)} = ${c - b}`)}`, `Divide by ${a}`], value: x };
    }
    // M/H: ax + b = cx + e (H adds distribution on one side)
    let a = r.int(2, 9), c = r.int(-6, 8); while (c === a || c === 0) c = r.int(-6, 8);
    if (d === "M" && r.next() < 0.5) {
      const b = r.nonzero(-15, 15), e = (a - c) * x + b;
      const wrong = distract(fr(x), [[-x, "sign error moving terms"],
        [sfr(e - b, a + c), "added the x-terms instead of subtracting"], [sfr(e + b, a - c), "moved the constant with the wrong sign"],
        [fr(e - b), "forgot to divide by the x-coefficient"], [sfr(e - b, a), "ignored the x-term on the right side"], [sfr(e + b, a + c), "sign errors moving both terms"],
        [sfr(e - b, c), "divided by the wrong coefficient"], [x + 2, "arithmetic slip"], [x - 1, "arithmetic slip"]].map(([v, w]) => [v == null || Array.isArray(v) ? v : fr(v), w]), (f) => fstr(f));
      return { stem: `What value of ${m("x")} satisfies the equation ${m(`${lin(a, b)} = ${lin(c, e)}`)}?`,
        ...mcq(m(x), wrong.map(([v, w]) => [m(ftex(v)), w])),
        expl: `Collect x-terms: ${m(`${coef(a - c)} = ${e - b}`)}, so ${m(`x = ${x}`)}.`,
        steps: ["Move the x-terms to one side", "Move the constants to the other side", `Divide by ${a - c}`], value: x };
    }
    // M (second form): p(qx + s) = cx + e  (was labeled H; official Hard items are a step beyond this)
    const p = r.pick([2, 3, 4, 5, -2, -3]), q = r.int(2, 5), s = r.nonzero(-7, 7);
    a = p * q; while (c === a || c === 0) c = r.int(-6, 8);
    const e = (a - c) * x + p * s;
    const wrong = distract(fr(x), [[fr(e - s, a - c), "distributed only to the first term"],
      [sfr(e - p * s, a + c), "added the x-terms instead of subtracting"], [fr(-x), "sign error"],
      [fr(e + p * s, a - c), "moved the constant with the wrong sign"], [sfr(e - p * s, q - c), "multiplied only the constant by the outside factor"],
      [fr(e - p * s), "forgot to divide by the x-coefficient"], [sfr(e - s, q - c), "ignored the outside factor"], [fr(x + 1), "arithmetic slip"]], fstr);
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
    if (d === "E" && r.next() < 0.4) {
      // If k(x + s) written expanded = c, what is x + s ?  (divide instead of multiply)
      const k = r.int(2, 9), s = r.nonzero(-12, 12), x = r.int(-6, 15), v = x + s, c = k * v;
      const wrong = distract(v, [[x, "solved for x and stopped"], [k * c, "multiplied instead of dividing"], [c, "copied the right side"], [v + s, "added the constant twice"],
        [c - k * s, "subtracted the constant but didn't divide"], [c - s, "subtracted the target's constant instead of dividing"], [-v, "sign error"], [v + 1, "arithmetic slip"], [v - 2, "arithmetic slip"]]);
      return { stem: `If ${m(`${lin(k, k * s)} = ${c}`)}, what is the value of ${m(lin(1, s))}?`,
        ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
        expl: `${m(lin(k, k * s))} is ${k} times ${m(lin(1, s))}, so divide the right side by ${k}: ${m(`${c} \\div ${k} = ${v}`)}.`,
        steps: [`Notice the left side is ${k} times the target expression`, `Divide by ${k}`], value: v };
    }
    if (d === "E") {
      // If ax + b = c, what is k*a x + k*b ?   (answer kc, no need to find x)
      const a = r.int(2, 9), x = r.int(2, 12), b = r.nonzero(-30, 30), c = a * x + b, k = r.pick([2, 3, 4, 5, 10]);
      const wrong = distract(k * c, [[x, "solved for x and stopped"], [c, "forgot to multiply by " + k], [k * c + b, "multiplied only the x-term"], [k * x, "multiplied x instead of the expression"], [k * c - b, "subtracted the constant instead of scaling it"], [c + k, "added instead of multiplying"],
        [k * (c - b), "dropped the constant term"], [k * c + k * b, "scaled the constant twice"], [k * c + 1, "arithmetic slip"]]);
      return { stem: `If ${m(`${lin(a, b)} = ${c}`)}, what is the value of ${m(lin(k * a, k * b))}?`,
        ...mcq(m(k * c), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(lin(k * a, k * b))} is ${k} times ${m(lin(a, b))}, so its value is ${m(`${k}(${c}) = ${k * c}`)}.`,
        steps: [`Notice the expression is ${k} times the left side`, "Multiply the right side"], value: k * c };
    }
    if (r.next() < 0.5) {
      // a·G + b = c·G + e with G = (p - qx): solve for the group, not x
      const p = r.int(2, 9), q = r.int(2, 5), A = r.int(4, 12), C = A - r.pick([1, 2, 3, -1, -2]), G = r.nonzero(-9, 9), b = r.nonzero(-20, 20), e = (A - C) * G + b;
      const g = `${p} - ${coef(q)}`;
      const wrong = distract(fr(G), [[sfr(e - b, A + C), "added the group terms instead of subtracting"], [fr(-G), "sign error moving terms"], [sfr(p - G, q), "solved for x instead of the group"], [fr(e - b), "forgot to divide by the group's coefficient"],
        [sfr(e + b, A - C), "moved the constant with the wrong sign"], [sfr(e - b, A), "ignored the group term on the right"], [sfr(e - b, C), "divided by the wrong coefficient"], [fr(G + 1), "arithmetic slip"]], fstr);
      return { stem: `If ${m(`${A}(${g}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${C}(${g}) ${e < 0 ? "-" : "+"} ${Math.abs(e)}`)}, what is the value of ${m(g)}?`,
        ...mcq(m(G), wrong.map(([v, w]) => [m(ftex(v)), w])),
        expl: `Treat ${m(`(${g})`)} as one quantity ${m("u")}: ${m(`${A}u ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${C}u ${e < 0 ? "-" : "+"} ${Math.abs(e)}`)}, so ${m(`${coef(A - C, "u")} = ${e - b}`)} and ${m(`u = ${G}`)}.`,
        steps: ["Treat the repeated group as one unknown", "Collect the group terms", "Solve for the group (no need to find x)"], value: G };
    }
    // M: If T = S + k(x - h), what is k(x - h)?
    const k = r.int(2, 6), h = r.int(2, 12), x = h + r.int(2, 9), S = r.int(5, 40), T = S + k * (x - h);
    const v = k * (x - h);
    const wrong = distract(v, [[x, "solved for x instead of the expression"], [x - h, "dropped the factor " + k], [T + S, "added instead of subtracting"], [S, "picked the constant"], [T, "picked the total"],
      [k * (T - S), "multiplied by the factor instead of leaving it"], [v + k * h, "expanded and found the value of kx instead"], [T - S + k, "arithmetic slip"]]);
    return { stem: `If ${m(`${T} = ${S} + ${k}(x - ${h})`)}, what is the value of ${m(`${k}(x - ${h})`)}?`,
      ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
      expl: `Subtract ${S} from both sides: ${m(`${k}(x - ${h}) = ${T} - ${S} = ${v}`)}.`,
      steps: ["Isolate the grouped expression"], value: v };
  },
},
{
  id: "H.lin1.num-solutions", skill: "H.lin1", fmt: "mcq", diffs: ["M", "H"], tags: ["number-of-solutions"],
  gen(r, d) {
    if (r.next() < 0.5) {
      // "Which equation has no solution / infinitely many solutions?" — choices are equations, each a different trap
      const want = r.pick(["none", "inf"]), a = r.int(2, 9), k = r.int(2, 5), c = r.nonzero(-20, 20); let b = r.nonzero(-9, 9); if (k * b === a * k) b += 1;
      const L = `${k}(${lin(a, b)})`, A = k * a, B = k * b;
      const C = c === B ? c + 1 : c;
      const none = `${L} = ${lin(A, C)}`, inf = `${L} = ${lin(A, B)}`;
      const right = want === "none" ? none : inf, other = want === "none" ? inf : none;
      const cands = [
        [other, want === "none" ? "picked the identity (infinitely many solutions)" : "picked the equation with no solution"],
        [`${L} = ${lin(a, B)}`, "matched the constant but not the distributed x-coefficient (one solution)"],
        [`${L} = ${lin(-A, B)}`, "opposite x-coefficients still give one solution"],
        [`${L} = ${lin(A + k, want === "none" ? C : B)}`, "x-coefficients look close but differ (one solution)"],
        [`${L} = ${lin(a, b)}`, "forgot to distribute the outside factor (one solution)"],
        want === "inf" ? [`${L} = ${lin(A, b)}`, "distributed to the x-term only (no solution)"] : [`${L} = ${lin(B, A)}`, "swapped coefficient and constant (one solution)"],
      ];
      const wrong = distract(right, cands, (e) => e);
      const tag = want === "none" ? "no solution" : "infinitely many solutions";
      return { stem: `Which of the following equations has ${tag}?`, ...mcq(m(right), wrong.map(([e, w]) => [m(e), w])),
        expl: `Distribute: ${m(`${L} = ${lin(A, B)}`)}. ${want === "none" ? `No solution needs the same x-coefficient ${A} with a different constant: ${m(none)}.` : `Infinitely many needs both sides identical: ${m(inf)}.`}`,
        steps: ["Distribute each left side", "Compare x-coefficients", "Compare constants"], value: m(right) };
    }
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
    if (w === 0) w = kind === "inf" ? w : (b / t === 1 ? 2 : 1);
    const inf = kind === "inf" && t * w === b;
    const realKind = U !== u ? "one" : t * w === b ? "inf" : "none";
    const choices = ["Exactly one", "Exactly two", "Infinitely many", "Zero"];
    const right = { one: 0, inf: 2, none: 3 }[realKind];
    const why = { 0: "assumed a linear equation always has one solution", 1: "confused with a quadratic", 2: "saw matching x-terms and stopped", 3: "saw matching x-terms and stopped" };
    const order = [right, ...[0, 1, 2, 3].filter((i) => i !== right)];
    void inf;
    let rhs = t === 1 ? lin(U, w) : w === 0 ? `${t * U}x` : `${t}(${lin(U, w)})`;
    // H: official Hard items hide the match behind a negative factor and reversed terms: -t(-w - Ux)
    if (d === "H" && t !== 1 && w !== 0) rhs = `-${t}(${-w} ${U > 0 ? "-" : "+"} ${coef(Math.abs(U))})`;
    return { stem: `How many solutions does the equation ${m(`${p}(${lin(q, s)}) = ${rhs}`)} have?`,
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
    const kind = r.pick(["basic", "buried", "inf2"]);
    if (kind === "buried") {
      // -c x + m p x = e  has no solution  ->  m p = c  ->  p = c/m
      const mm = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 14, 15, 21]), c = r.int(2, 30), e = r.nonzero(-90, 90), p = fr(c, mm);
      const wrong = distract(p, [[fr(-c, mm), "sign error moving the x-term"], [fr(mm, c), "divided the wrong way"], [fr(e, mm), "used the constant on the right"], [fr(c), "ignored the coefficient of px"], [fr(c + mm, mm), "added the coefficients"],
        [fr(e, c), "set the x-coefficient equal to the constant"], [fr(-e, mm), "solved as if the right side had to be 0"]], fstr);
      return { stem: `${m(`-${c}x + ${mm}px = ${e}`)}<br>In the given equation, ${m("p")} is a constant. The equation has no solution. What is the value of ${m("p")}?`,
        ...mcq(m(ftex(p)), wrong.map(([v, w]) => [m(ftex(v)), w])),
        expl: `Factor: ${m(`(${mm}p - ${c})x = ${e}`)}. With ${m(`${e} \\ne 0`)}, there is no solution exactly when the coefficient of ${m("x")} is 0: ${m(`${mm}p = ${c}`)}, so ${m(`p = ${ftex(p)}`)}.`,
        steps: ["Factor x out of the x-terms", "No solution: coefficient of x is 0 but the constant is not", "Solve for p"], value: p[0] / p[1] };
    }
    if (kind === "inf2") {
      // (Ax + B)/D = (k/E)x + n  has infinitely many solutions  ->  k = E*A/D, n = B/D ; ask kn
      const D = r.pick([2, 3, 4, 5, 6, 7, 11]), E = D * r.pick([2, 3]), A = D * r.int(2, 9) + r.int(1, D - 1), B = D * r.nonzero(-9, 9);
      const k = E * A / D, n = B / D, v = k * n;
      const wrong = distract(v, [[A * n, "used the numerator's x-coefficient as k"], [k * B, "forgot to divide the constant by the denominator"], [(A / D) * n * 1, "forgot to scale k by its denominator"], [-v, "sign error"], [k + n, "added instead of multiplying"],
        [A * B, "multiplied the numerator's coefficients directly"], [k * n * D, "forgot to divide the constant by the denominator"], [E * n, "used the denominator of k as k"]].filter(([x]) => Number.isInteger(x)));
      return { stem: `${m(`\\frac{${lin(A, B)}}{${D}} = \\frac{k}{${E}}x + n`)}<br>In the given equation, ${m("k")} and ${m("n")} are constants. The equation has infinitely many solutions. What is the value of ${m("kn")}?`,
        ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
        expl: `Split the left side: ${m(`\\frac{${A}}{${D}}x ${B < 0 ? "-" : "+"} ${Math.abs(n)}`)}. Infinitely many solutions means both sides are identical: ${m(`\\frac{k}{${E}} = \\frac{${A}}{${D}}`)}, so ${m(`k = ${k}`)}, and ${m(`n = ${n}`)}. Then ${m(`kn = ${v}`)}.`,
        steps: ["Rewrite the left side as (coefficient)x + constant", "Match x-coefficients to find k", "Match constants to find n", "Multiply"], value: v };
    }
    // kx + b = a(qx + s) has no solution -> k = a*q (and b != a*s)
    const a = r.pick([2, 3, 4, 5, 7]), q = r.int(2, 8), s = r.nonzero(-9, 9);
    let b = r.nonzero(-30, 30); if (b === a * s) b += 1;
    const k = a * q;
    const wrong = distract(k, [[q, "ignored the factor outside the parentheses"], [a * s, "matched the constants instead"], [-k, "sign error"], [k + a, "added the outside factor instead of multiplying"],
      [b, "matched k to the constant on the left"], [a, "used only the outside factor"], [q + a, "added the factor and the coefficient"]]);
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
...more,
...H_LIN1,
];
