// Equivalent expressions. Patterns (official survey): expand a product and pick the equivalent form;
// coefficient of a term after expanding; factor (difference of squares, GCF, trinomial); exponent rules
// and rational exponents; combine rational expressions; "which is equivalent" with a constant to find (H).
import { m, distract, mcq, gcd, coef } from "./lib.js";
import { poly, fac, pmul, padd } from "./alg.js";
import more from "./P.eqx.more.js";

import { P4_EQX } from "./gaps4-p.js";
const key = (s) => s;
// drop ^{1} and y^{0}
const cl = (t) => t.replace(/([xy])\^\{1\}/g, "$1").replace(/y\^\{0\}/g, "").replace(/x\^\{0\}/g, "");

export default [
{
  id: "P.eqx.expand", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["expand", "distribute"],
  gen(r, d) {
    const a = d === "E" ? 1 : r.pick([2, 3, 4, -2]), b = r.nonzero(-9, 9), c = d === "H" ? r.pick([2, 3, 5]) : 1, e = r.nonzero(-9, 9);
    let P = pmul([a, b], [c, e]), stem;
    if (d === "H") { // (ax+b)(cx+e) - (kx^2 + ...) combined
      const k = r.nonzero(-4, 4), t = r.nonzero(-8, 8);
      const sub = [k, 0, t];
      stem = `Which expression is equivalent to ${m(`${fac(a, b)}${fac(c, e)} - (${poly(sub)})`)}?`;
      const right = padd(P, sub.map((x) => -x));
      const wrong = distract(poly(right), [
        [poly(padd(P, sub)), "didn't distribute the minus sign"],
        [poly(padd(P, [-k, 0, t])), "distributed the minus to the first term only"],
        [poly(padd([a * c, 0, b * e], sub.map((x) => -x))), "multiplied only first terms and last terms (no middle term)"],
        [poly(padd(pmul([a, -b], [c, e]), sub.map((x) => -x))), "sign error in the binomial"],
        [poly(padd([a * c, a * e - b * c, b * e], sub.map((x) => -x))), "sign error on the middle term of the product"],
        [poly(padd([a + c, a * e + b * c, b * e], sub.map((x) => -x))), "added the x-coefficients instead of multiplying"],
        [poly(padd(P, [-k, 0, 0])), "dropped the constant being subtracted"],
        [poly(padd(P, [0, -k, -t])), "subtracted the x² coefficient from the x-term"],
      ], key);
      return { stem, ...mcq(m(poly(right)), wrong.map(([v, w]) => [m(v), w])),
        expl: `Expand: ${m(`${fac(a, b)}${fac(c, e)} = ${poly(P)}`)}. Subtract every term of ${m(poly(sub))}: ${m(poly(right))}.`,
        steps: ["Expand the product (FOIL)", "Distribute the minus sign", "Combine like terms"], value: m(poly(right)) };
    }
    stem = `Which expression is equivalent to ${m(`${fac(a, b)}${fac(c, e)}`)}?`;
    const wrong = distract(poly(P), [
      [poly([a * c, 0, b * e]), "multiplied first and last terms only"],
      [poly([a * c, a * e - b * c, b * e]), "sign error on the middle term"],
      [poly([a * c, a * e + b * c, -b * e]), "sign error on the constant"],
      [poly([a * c, b + e, b * e]), "added the constants for the middle term"],
      [poly([a + c, a * e + b * c, b * e]), "added the x-coefficients"],
      [poly([a * c, a * e + b * c, b + e]), "added the constants instead of multiplying"],
      [poly([a * c, b * e, a * e + b * c]), "swapped the x-term and the constant"],
      [poly([a * c, -(a * e + b * c), -b * e]), "sign errors on both lower terms"],
      [poly([a * c, a * e, b * e]), "used only the outer product for the middle term"], [poly([a * c, b * c, b * e]), "used only the inner product for the middle term"],
    ], key);
    return { stem, ...mcq(m(poly(P)), wrong.map(([v, w]) => [m(v), w])),
      expl: `FOIL: outer ${m(coef(a * e))}, inner ${m(coef(b * c))}, so ${m(poly(P))}.`,
      steps: ["Multiply each term in the first factor by each term in the second", "Combine the middle terms"], value: m(poly(P)) };
  },
},
{
  id: "P.eqx.coef-spr", skill: "P.eqx", fmt: "spr", diffs: ["M", "H"], tags: ["expand", "coefficient"],
  gen(r, d) {
    const a = r.pick([2, 3, 4, 5]), b = r.nonzero(-8, 8), c = r.pick([1, 2, 3]), e = r.nonzero(-8, 8);
    if (d === "M") {
      const P = pmul([a, b], [c, e]);
      return { stem: `The expression ${m(`${fac(a, b)}${fac(c, e)}`)} can be written as ${m("px^{2} + qx + s")}, where ${m("p")}, ${m("q")}, and ${m("s")} are constants. What is the value of ${m("q")}?`,
        accepted: [String(P[1])], value: P[1], expl: `Outer plus inner: ${m(`q = (${a})(${e}) + (${b})(${c}) = ${P[1]}`)}.`,
        steps: ["Expand the product", "Collect the x-terms"] };
    }
    // H: k(x)(ax+b) - c(x^2 ...) coefficient after combining
    const k = r.pick([2, 3, -2]), P = padd(pmul([k * a, k * b], [c, e]), [-a * c, 0, 0]);
    return { stem: `If ${m(`${k}${fac(a, b)}${fac(c, e)} - ${a * c}x^{2} = px^{2} + qx + s`)} for all values of ${m("x")}, where ${m("p")}, ${m("q")}, and ${m("s")} are constants, what is the value of ${m("p + q + s")}?`,
      accepted: [String(P[0] + P[1] + P[2])], value: P[0] + P[1] + P[2],
      expl: `Shortcut: ${m("p + q + s")} is the value at ${m("x = 1")}: ${m(`${k}(${a + b})(${c + e}) - ${a * c} = ${P[0] + P[1] + P[2]}`)}.`,
      steps: ["Notice p + q + s is the expression at x = 1 (or expand fully)", "Substitute x = 1 and compute"] };
  },
},
{
  id: "P.eqx.factor", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["factor"],
  gen(r, d) {
    if (d === "E") { // GCF
      const g = r.pick([2, 3, 4, 5, 6]), p = r.int(2, 7); let q = r.nonzero(-9, 9); while (gcd(p, q) !== 1) q = r.nonzero(-9, 9);  // GCF must be the greatest
      const right = `${g}x(${p}x ${q < 0 ? "-" : "+"} ${Math.abs(q)})`;
      const wrong = distract(right, [[`${g}(${p}x^{2} ${q < 0 ? "-" : "+"} ${Math.abs(q)})`, "left an x inside"], [`${g}x(${p}x ${q < 0 ? "+" : "-"} ${Math.abs(q)})`, "sign error"], [`x(${g * p}x ${q < 0 ? "-" : "+"} ${Math.abs(q)})`, "didn't divide the second term by the GCF"], [`${g}x(${p + 1}x ${q < 0 ? "-" : "+"} ${Math.abs(q)})`, "arithmetic slip"],
        [`${g}x(${g * p}x ${q < 0 ? "-" : "+"} ${Math.abs(g * q)})`, "factored out without dividing the terms"], [`${g}x^{2}(${p} ${q < 0 ? "-" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}x)`, "took out x² from the x-term"],
        [`${g}x(${p} ${q < 0 ? "-" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}x)`, "divided the wrong term by x"], [`${g}(${p}x ${q < 0 ? "-" : "+"} ${Math.abs(q)})`, "dropped the x from the factor"]], key);
      return { stem: `Which expression is equivalent to ${m(poly([g * p, g * q, 0]))}?`, ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `Factor out the GCF ${m(`${g}x`)}: ${m(right)}.`, steps: ["Find the greatest common factor", "Divide each term by it"], value: m(right) };
    }
    if (d === "M") { // difference of squares
      const a = r.pick([1, 2, 3, 4, 5]), b = r.int(2, 11);
      const right = `${fac(a, -b)}${fac(a, b)}`;
      const wrong = distract(right, [[`${fac(a, -b)}^{2}`, "wrote a perfect square"], [`${fac(a, b)}^{2}`, "wrote a perfect square"], [`${fac(a * a, -b)}${fac(1, b)}`, "split the coefficient wrong"], [`${fac(a, -b * b)}${fac(a, 1)}`, "used b² instead of b"], [`${fac(a, -(b + 1))}${fac(a, b + 1)}`, "wrong square root"],
        [`${fac(a, -b * b)}${fac(a, 1)}`, "split the constant as b² × 1"],
        [a > 1 ? `${fac(a * a, -b)}${fac(1, b)}` : `${fac(1, -b)}${fac(1, b)}^{2}`, a > 1 ? "kept the full x² coefficient in one factor" : "squared one factor"], [`${fac(a, -b)}${fac(a, b + 1)}`, "constants in the factors don't match (not a difference of squares)"]], key);
      return { stem: `Which expression is equivalent to ${m(`${a * a === 1 ? "" : a * a}x^{2} - ${b * b}`)}?`, ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `Difference of squares: ${m(`(${a === 1 ? "" : a}x)^{2} - ${b}^{2} = ${right}`)}.`, steps: ["Recognize a difference of squares", "Write (A - B)(A + B)"], value: m(right) };
    }
    // H: trinomial with leading coefficient, roots p, q/s
    const s = r.pick([2, 3, 5]), p = r.nonzero(-7, 7), q = r.nonzero(-7, 7);
    const P = pmul([1, -p], [s, -q]);
    const right = `${fac(1, -p)}${fac(s, -q)}`;
    const wrong = distract(right, [[`${fac(1, p)}${fac(s, q)}`, "signs of both roots flipped"], [`${fac(1, -q)}${fac(s, -p)}`, "swapped the constants"],
      [`${fac(s, -p)}${fac(1, -q)}`, "attached the coefficient to the wrong factor"], [`${fac(1, -p)}${fac(s, q)}`, "sign error on one factor"],
      [`${fac(1, p)}${fac(s, -q)}`, "sign error on the other factor"], [`${s}${fac(1, -p)}${fac(1, -q)}`, "pulled out the leading coefficient as if it divided every term"], [`${fac(1, -p - q)}${fac(s, -p * q)}`, "used the sum and product of the wrong numbers"]], key);
    return { stem: `Which expression is equivalent to ${m(poly(P))}?`, ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
      expl: `Check by expanding: ${m(`${right} = ${poly(P)}`)}.`, steps: ["Find two numbers that multiply to a·c and add to b (or test choices)", "Factor by grouping / expand to check"], value: m(right) };
  },
},
{
  id: "P.eqx.exponents", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["exponents", "rational-exponents"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 4);
      const right = `x^{${a * c + b}}`;
      const wrong = distract(right, [[`x^{${(a + c) + b}}`, "added the exponents in (x^a)^c"], [`x^{${a * c * b}}`, "multiplied all the exponents"], [`x^{${a + b}}`, "ignored the outer power"], [`x^{${a * (c + b)}}`, "applied the power to both"], [`x^{${a * c - b}}`, "subtracted instead of adding"], [`x^{${a ** c + b}}`, "raised the exponent to a power instead of multiplying"], [`x^{${c * b + a}}`, "applied the outer power to the wrong factor"], [`x^{${a * c + b + 1}}`, "arithmetic slip"]], key);
      return { stem: `Which expression is equivalent to ${m(`(x^{${a}})^{${c}} \\cdot x^{${b}}`)}, where ${m("x > 0")}?`, ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `Power of a power multiplies: ${m(`x^{${a * c}}`)}; product adds: ${m(right)}.`, steps: ["Multiply exponents for a power of a power", "Add exponents for a product"], value: m(right) };
    }
    if (d === "M") { // radical -> rational exponent
      const n = r.pick([3, 4, 5]), k = r.pick([2, 3, 4].filter((x) => x % n !== 0 && !(x % 2 === 0 && n % 2 === 0)));   // k = 1 made x^{n/1} == x^{kn}; keep k/n in lowest terms
      const right = `x^{\\frac{${k}}{${n}}}`;
      const wrong = distract(right, [[`x^{\\frac{${n}}{${k}}}`, "flipped the fraction"], [`x^{${k * n}}`, "multiplied instead of dividing"], [`x^{${k - n}}`, "subtracted the index from the power"], [`x^{${k + n}}`, "added the index and the power"],
        [`x^{-\\frac{${k}}{${n}}}`, "made the exponent negative (confused roots with reciprocals)"], [`\\frac{x^{${k}}}{${n}}`, "divided by the index instead of using it as an exponent"], [`x^{\\frac{1}{${n * k}}}`, "multiplied the index by the power in the denominator"]], key);
      return { stem: `For ${m("x > 0")}, which expression is equivalent to ${m(`\\sqrt[${n}]{x^{${k}}}`)}?`, ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`\\sqrt[n]{x^{k}} = x^{k/n}`)}, so ${m(right)}.`, steps: ["Rewrite the root as a fractional exponent (power over root)"], value: m(right) };
    }
    const a = r.int(2, 5), b = r.int(1, 4), c = r.int(2, 3); // (x^a y^b)^c / (x y^{b}) etc
    const ex = a * c - 1, ey = b * c - b;
    const right = `x^{${ex}}y^{${ey}}`;
    const wrong = distract(right, [[`x^{${a + c - 1}}y^{${b + c - b}}`, "added instead of multiplying for the power"], [`x^{${a * c + 1}}y^{${b * c + b}}`, "added exponents when dividing"],
      [`x^{${a - 1}}y^{${0}}`, "forgot the outer power"], [`x^{${ex}}y^{${b * c}}`, "didn't divide the y-terms"],
      [`x^{${a * c}}y^{${ey}}`, "didn't divide the x-terms"], [`x^{${a ** c - 1}}y^{${b ** c - b}}`, "raised the exponents to the power instead of multiplying"], [`x^{${a * c - 1}}y^{${c}}`, "divided the y-exponents instead of subtracting"], [`x^{${a * c - 1}}y^{${b * c + b}}`, "added the y-exponents when dividing"]], key);
    return { stem: `Which expression is equivalent to ${m(cl(`\\frac{(x^{${a}}y^{${b}})^{${c}}}{xy^{${b}}}`))}, where ${m("x")} and ${m("y")} are positive?`,
      ...mcq(m(cl(right)), wrong.map(([v, w]) => [m(cl(v)), w])), expl: `Numerator ${m(`x^{${a * c}}y^{${b * c}}`)}; dividing subtracts exponents: ${m(cl(right))}.`,
      steps: ["Apply the outer power to each factor", "Subtract exponents when dividing"], value: m(cl(right)) };
  },
},
{
  id: "P.eqx.rational", skill: "P.eqx", fmt: "mcq", diffs: ["H"], tags: ["rational-expressions"],
  gen(r) {
    if (r.next() < 0.5) {
      // official H: denominators share a factor, A/(x + p) + B/(x^2 + px) = (Ax + B)/(x^2 + px)
      const p = r.int(1, 9), A = r.int(2, 9), B = r.nonzero(-12, 12);
      if (B === A * p || B === 0) return this.gen(r);       // numerator would cancel with (x + p)
      const den = poly([1, p, 0]), right = `\\frac{${poly([A, B])}}{${den}}`;
      const wrong = distract(right, [[`\\frac{${A + B}}{${den}}`, "added the numerators without rewriting the first fraction"],
        [`\\frac{${A + B}}{${poly([1, p + 1, p])}}`, "added the numerators and added the denominators"],
        [`\\frac{${poly([B, A])}}{${den}}`, "multiplied the wrong numerator by x"],
        [`\\frac{${poly([A, -B])}}{${den}}`, "sign error on the second numerator"],
        [`\\frac{${poly([A, B])}}{${poly([1, p])}}`, "cancelled x from the denominator only"],
        [`\\frac{${poly([A, B])}}{${poly([1, 2 * p, p * p, 0])}}`, "multiplied the two denominators instead of using the common factor"]], key);
      return { stem: `Which expression is equivalent to ${m(`\\frac{${A}}{${poly([1, p])}} ${B < 0 ? "-" : "+"} \\frac{${Math.abs(B)}}{${den}}`)}, for ${m("x > 0")}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `Factor the second denominator: ${m(`${den} = x${fac(1, p)}`)}. The common denominator is ${m(`x${fac(1, p)}`)}, so rewrite the first fraction as ${m(`\\frac{${A}x}{${den}}`)} and add numerators: ${m(right)}.`,
        steps: ["Factor each denominator", "Use the shared factor for the common denominator", "Rewrite and add the numerators"], value: m(right) };
    }
    // 1/(x+a) + 1/(x+b) = (2x + a + b) / ((x+a)(x+b))
    const a = r.nonzero(-6, 6); let b = r.nonzero(-6, 6); if (b === a) b = a + 1 || 2;
    if (a + b === 0) return this.gen(r);   // "2x/x" trap and a numerator of 2x
    const den = poly(pmul([1, a], [1, b]));
    const right = `\\frac{${poly([2, a + b])}}{${den}}`;
    const wrong = distract(right, [[`\\frac{2}{${poly([2, a + b])}}`, "added numerators and denominators"], [`\\frac{2}{${den}}`, "added numerators without cross-multiplying"],
      [`\\frac{${poly([2, a + b])}}{${poly([1, a + b])}}`, "added the denominators"], [`\\frac{${poly([1, a + b])}}{${den}}`, "dropped one x"],
      [`\\frac{${poly([2, -(a + b)])}}{${den}}`, "sign error on the numerator constant"], [`\\frac{2}{${poly([1, a + b])}}`, "added numerators and denominators (dropping x)"], [`\\frac{${poly([2, a * b])}}{${den}}`, "multiplied the constants in the numerator"]], key);
    return { stem: `Which expression is equivalent to ${m(`\\frac{1}{${poly([1, a])}} + \\frac{1}{${poly([1, b])}}`)}, for ${m("x")} where both denominators are nonzero?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Common denominator ${m(`${fac(1, a)}${fac(1, b)}`)}: numerator ${m(`${fac(1, b)} + ${fac(1, a)} = ${poly([2, a + b])}`)}.`,
      steps: ["Find the common denominator", "Rewrite each fraction over it", "Add the numerators"], value: m(right) };
  },
},
...more,
...P4_EQX,
];
