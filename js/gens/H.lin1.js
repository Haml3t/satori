// Linear equations in one variable.
// Patterns from the official bank survey (pattern study only, no CB text reused):
//  E: solve ax+b=c; "if ax+b=c, what is k(ax+b)+..." shortcut; short word problems (totals, perimeters)
//  M: fractional coefficients on a repeated group; value of a grouped expression; infinitely-many constant
//  H: number of solutions; constant that makes no solution; decimals; distribute-then-solve
import { fr, sfr, ftex, fstr, lin, coef, m, distract, mcq, num, money } from "./lib.js";
import more from "./H.lin1.more.js";
import { H_LIN1 } from "./gaps3-hp.js";

import { H4_LIN1 } from "./gaps4-h.js";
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
        expl: `Collect x-terms: ${m(`${coef(a - c)} = ${e - b}`)}${a - c === 1 ? "." : `, so ${m(`x = ${x}`)}.`}`,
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
      expl: `Distribute: ${m(`${lin(a, p * s)} = ${lin(c, e)}`)}. Collect: ${m(`${coef(a - c)} = ${e - p * s}`)}${a - c === 1 ? "." : `, so ${m(`x = ${x}`)}.`}`,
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
        // one-solution traps get different constants so no two of them share a solution set (x = 0 for all of them before)
        [`${L} = ${lin(-A, C)}`, "opposite x-coefficients still give one solution"],
        [`${L} = ${lin(A + k, C)}`, "x-coefficients look close but differ (one solution)"],
        [`${L} = ${lin(a, b)}`, "forgot to distribute the outside factor (one solution)"],
        [`${L} = ${lin(B, A)}`, "swapped coefficient and constant (one solution)"],
      ];
      // drop a one-solution trap whose solution equals an earlier trap's (two choices with the same solution set)
      const solOf = (e) => { const mm = e.match(/= (-?\d*)x ([+-]) (\d+)$/); if (!mm) return null; const c = mm[1] === "" ? 1 : mm[1] === "-" ? -1 : +mm[1], d0 = (mm[2] === "-" ? -1 : 1) * +mm[3]; return c === A ? null : (d0 - B) / (A - c); };
      const seenSol = new Set();
      const wrong = distract(right, cands.filter(([e]) => { const s = solOf(e); if (s == null) return true; if (seenSol.has(s)) return false; seenSol.add(s); return true; }), (e) => e);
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
    if (U === 0) return this.gen(r, d);   // right side would print as "6(1)": no x-term at all
    if (!Number.isInteger(w)) w = Math.round(w);
    if (w === 0) w = kind === "inf" ? w : (b / t === 1 ? 2 : 1);
    if (d === "H" && (t === 1 || w === 0)) return this.gen(r, d);   // H: the match must be hidden behind a factor, never "2(2x + 1) = 3x + 2"
    const inf = kind === "inf" && t * w === b;
    const realKind = U !== u ? "one" : t * w === b ? "inf" : "none";
    const choices = ["Exactly one", "Exactly two", "Infinitely many", "Zero"];
    const right = { one: 0, inf: 2, none: 3 }[realKind];
    const why = { 0: "assumed a linear equation always has one solution", 1: "confused with a quadratic", 2: "saw matching x-terms and assumed the two sides are identical", 3: "saw matching x-terms and assumed the constants differ" };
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
      return { stem: `${m(`-${c}x + ${mm}px = ${e}`)}<br>The constant ${m("p")} is chosen so that no value of ${m("x")} satisfies this equation. What is ${m("p")}?`,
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
      return { stem: `${m(`\\frac{${lin(A, B)}}{${D}} = \\frac{k}{${E}}x + n`)}<br>The constants ${m("k")} and ${m("n")} make this equation true for every value of ${m("x")}. What is ${m("kn")}?`,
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
    return { stem: `${m(`kx ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${a}(${lin(q, s)})`)}<br>The constant ${m("k")} is chosen so that no value of ${m("x")} satisfies this equation. What is ${m("k")}?`,
      ...mcq(m(k), wrong.map(([v, w]) => [m(v), w])),
      expl: `The right side is ${m(lin(k, a * s))}. No solution means equal x-coefficients with different constants, so ${m(`k = ${k}`)} (and ${b} ≠ ${a * s}).`,
      steps: ["Distribute the right side", "Set x-coefficients equal (no solution rule)", "Check the constants differ"], value: k };
  },
},
{
  id: "H.lin1.word", skill: "H.lin1", fmt: "spr", diffs: ["E", "M"], tags: ["word-problem"],
  gen(r, d) {
    if (d === "E") {
      const kind = r.pick(["tri", "rect", "seats", "gym"]);
      if (kind === "rect") {
        const L = r.int(9, 40), w = r.int(3, L - 1), P = 2 * L + 2 * w;
        return { stem: `A rectangular garden is ${L} feet long, and the fence around its edge is ${P} feet long. How wide, in feet, is the garden?`,
          accepted: [String(w)], value: w, expl: `${m(`2(${L}) + 2w = ${P}`)}, so ${m(`2w = ${P - 2 * L}`)} and ${m(`w = ${w}`)}.`,
          steps: ["Write the perimeter equation", "Solve for the width"] };
      }
      if (kind === "seats") {
        const per = r.pick([12, 15, 18, 24, 30, 36, 44]), n = r.int(3, 14), extra = r.int(2, 40), T = per * n + extra;
        return { stem: `A school is sending ${T} people on a trip. ${extra} of them will ride in cars, and the rest will ride in vans that each hold ${per} people. If every van is full, how many vans are needed?`,
          accepted: [String(n)], value: n, expl: `${m(`${per}v + ${extra} = ${T}`)}, so ${m(`${per}v = ${T - extra}`)} and ${m(`v = ${n}`)}.`,
          steps: ["Write the equation", "Subtract the people in cars", "Divide by the van size"] };
      }
      if (kind === "gym") {
        const fee = r.int(2, 10) * 5, rate = r.int(15, 45), n = r.int(2, 12), T = fee + rate * n;
        return { stem: `A gym charges a ${money(fee)} sign-up fee plus ${money(rate)} for each month of membership. Ines has paid ${money(T)} in all. For how many months has she been a member?`,
          accepted: [String(n)], value: n, expl: `${m(`${fee} + ${rate}n = ${T}`)}, so ${m(`${rate}n = ${T - fee}`)} and ${m(`n = ${n}`)}.`,
          steps: ["Write the equation", "Subtract the fee", "Divide by the monthly charge"] };
      }
      const side = r.int(12, 40), base = r.int(5, 2 * side - 1), P = 2 * side + base;
      return { stem: `A triangle has two sides of equal length, ${side} inches each, and its three sides add up to ${P} inches. How long, in inches, is the remaining side?`,
        accepted: [String(base)], value: base,
        expl: `${m(`2(${side}) + x = ${P}`)}, so ${m(`x = ${P} - ${2 * side} = ${base}`)}.`,
        steps: ["Write the equation", "Solve for the unknown side"] };
    }
    const kind = r.pick(["fee", "drain", "save", "reading"]);
    if (kind === "drain") {
      const rate = r.pick([4, 5, 6, 8, 10, 12, 15]), h = r.int(3, 12), left = r.int(2, 30) * 2, W = left + rate * h;
      return { stem: `A water bowl for a dog holds ${W} ounces of water when it is filled. The water level drops by ${rate} ounces each hour. How many hours after it is filled will the bowl hold ${left} ounces of water?`,
        accepted: [String(h)], value: h, expl: `${m(`${W} - ${rate}h = ${left}`)}, so ${m(`${rate}h = ${W - left}`)} and ${m(`h = ${h}`)}.`,
        steps: ["Write the equation", "Move the starting amount", "Divide by the rate"] };
    }
    if (kind === "save") {
      const have = r.int(4, 30) * 5, per = r.pick([15, 20, 25, 30, 35, 40]), w = r.int(3, 16), goal = have + per * w;
      return { stem: `Marco has ${money(have)} saved toward a bike that costs ${money(goal)}. He will save ${money(per)} each week. After how many weeks will he have exactly enough for the bike?`,
        accepted: [String(w)], value: w, expl: `${m(`${have} + ${per}w = ${goal}`)}, so ${m(`${per}w = ${goal - have}`)} and ${m(`w = ${w}`)}.`,
        steps: ["Write the equation", "Subtract the savings", "Divide by the weekly amount"] };
    }
    if (kind === "reading") {
      // rate from two readings, then solve: a tank drains at a constant rate
      const rate = r.pick([2, 3, 4, 5, 6]), t1 = r.int(1, 3), t2 = t1 + r.int(2, 4), end = r.int(4, 12), start = rate * (t2 + end);
      const v1 = start - rate * t1, v2 = start - rate * t2, ans = t2 + end;
      return { stem: `A tank is being drained at a constant rate. ${t1} ${t1 === 1 ? "hour" : "hours"} after draining began, the tank held ${v1} gallons; ${t2} hours after draining began, it held ${v2} gallons. How many hours after draining began will the tank be empty?`,
        accepted: [String(ans)], value: ans, expl: `The rate is ${m(`\\frac{${v1} - ${v2}}{${t2} - ${t1}} = ${rate}`)} gallons per hour, so at the start the tank held ${m(`${v1} + ${rate}(${t1}) = ${start}`)} gallons. Solve ${m(`${start} - ${rate}h = 0`)}: ${m(`h = ${ans}`)}.`,
        steps: ["Find the rate from the two readings", "Find the starting amount", "Solve for when the amount is 0"] };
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
...H4_LIN1,
];
