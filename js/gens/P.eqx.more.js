// P.eqx coverage-gap templates (imported by P.eqx.js): literal equations (solve for one variable, incl. a radical);
// combine like terms; multi-variable products; factor-out-k SPR; partial fractions; f·g − h coefficient.
import { m, distract, mcq, gcd } from "./lib.js";
import { poly, fac, pmul, padd, sg } from "./alg.js";

const key = (s) => s;
const cf = (c, v) => (c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`);
// signed list of monomials: [[coef, "x^{2}y"], ...] -> "3x^{2}y - 2xy + 5"
function mono(terms) {
  const out = [];
  for (const [c, v] of terms) {
    if (c === 0) continue;
    const mag = Math.abs(c), body = v ? (mag === 1 ? v : `${mag}${v}`) : `${mag}`;
    out.push(out.length ? `${c < 0 ? "-" : "+"} ${body}` : `${c < 0 ? "-" : ""}${body}`);
  }
  return out.join(" ") || "0";
}

export default [
{
  id: "P.eqx.literal", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["literal-equation", "solve-for-variable"],
  gen(r, d) {
    if (d === "E") {
      // A = k s t (k integer): s in terms of A and t
      const k = r.int(2, 9), [A, s, t] = r.pick([["V", "h", "w"], ["P", "r", "n"], ["E", "m", "c"]]);
      const right = `${s} = \\frac{${A}}{${k}${t}}`;
      const wrong = distract(right, [[`${s} = ${k}${A}${t}`, "multiplied instead of dividing"], [`${s} = \\frac{${k}${t}}{${A}}`, "flipped the fraction"], [`${s} = \\frac{${A}${t}}{${k}}`, "divided by only part of the product"],
        [`${s} = ${A} - ${k}${t}`, "subtracted instead of dividing"], [`${s} = \\frac{${A}}{${k}} - ${t}`, "subtracted the second factor"], [`${s} = \\frac{${k}${A}}{${t}}`, "moved the coefficient to the wrong side"]], key);
      return { stem: `The equation ${m(`${A} = ${k}${s}${t}`)} relates the quantities ${m(A)}, ${m(s)}, and ${m(t)}. Which equation correctly expresses ${m(s)} in terms of ${m(A)} and ${m(t)}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Divide both sides by ${m(`${k}${t}`)}: ${m(right)}.`, steps: [`Divide both sides by everything multiplying ${s}`], value: m(right) };
    }
    if (d === "M") {
      // y = (a x + b)/c  -> x = (c y - b)/a  ; or  T = p + q n  -> n = (T - p)/q with letters
      const a = r.int(2, 9), c = r.int(2, 9);
      // ct/a in lowest terms: an unsimplified "9t/9" choice gives itself away as fake
      const gg = gcd(c, a), cn = c / gg, ad = a / gg;
      const ctOverA = ad === 1 ? `${cn === 1 ? "" : cn}t` : `\\frac{${cn === 1 ? "" : cn}t}{${ad}}`;
      const right = `w = \\frac{${c}t - s}{${a}}`;
      const wrong = distract(right, [[`w = \\frac{${c}t + s}{${a}}`, "sign error moving s"], [`w = \\frac{t - s}{${a * c}}`, "divided by c instead of multiplying"], [`w = ${c}t - \\frac{s}{${a}}`, "divided only s by the coefficient"],
        [`w = \\frac{${a}t - s}{${c}}`, "swapped the two coefficients"], [`w = \\frac{t - ${c}s}{${a}}`, "multiplied the wrong term by c"], [`w = ${ctOverA} - s`, "subtracted s after dividing"]], key);
      return { stem: `${m(`t = \\frac{${a}w + s}{${c}}`)}<br>The given equation relates the variables ${m("t")}, ${m("w")}, and ${m("s")}. Which equation correctly expresses ${m("w")} in terms of ${m("t")} and ${m("s")}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Multiply by ${c}: ${m(`${c}t = ${a}w + s`)}. Subtract ${m("s")}: ${m(`${c}t - s = ${a}w`)}. Divide by ${a}: ${m(right)}.`,
        steps: ["Clear the denominator", "Move the other term", "Divide by the coefficient"], value: m(right) };
    }
    // H: radical: (p x)/(q y) = k sqrt(w + c) -> w = (p x / (k q y))^2 - c  (written with fraction)
    const p = r.pick([6, 8, 9, 10, 12, 14, 15]), q = r.pick([2, 3, 5, 7]), k = r.pick([2, 3]), c = r.int(3, 25);
    if (gcd(p, q) > 1) return this.gen(r, d);   // the given equation must not carry a reducible fraction like 15x/(5y)
    const g = gcd(p, q * k), P = p / g, Q = (q * k) / g;
    const frac = `\\frac{${P === 1 ? "" : P}x}{${Q === 1 ? "" : Q}y}`.replace("\\frac{x}{y}", "\\frac{x}{y}");
    const inner = Q === 1 && P !== 1 ? `\\frac{${P}x}{y}` : frac;
    const right = `w = \\left(${inner}\\right)^{2} - ${c}`;
    const wrong = distract(right, [[`w = \\left(${inner}\\right)^{2} + ${c}`, "sign error moving the constant"], [`w = ${inner} - ${c}`, "forgot to square"], [`w = \\left(\\frac{${p}x}{${q}y}\\right)^{2} - ${c}`, `forgot to divide by ${k} before squaring`],
      [`w = \\sqrt{${inner}} - ${c}`, "took a square root instead of squaring"], [`w = \\left(${inner} - ${c}\\right)^{2}`, "subtracted before squaring"], [`w = ${k * k}\\left(\\frac{${p}x}{${q}y}\\right)^{2} - ${c}`, `multiplied by ${k}² instead of dividing`]], key);
    return { stem: `${m(`\\frac{${p}x}{${q}y} = ${k}\\sqrt{w + ${c}}`)}<br>The given equation relates the positive numbers ${m("x")}, ${m("y")}, and ${m("w")}. Which equation correctly expresses ${m("w")} in terms of ${m("x")} and ${m("y")}?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Divide by ${k}: ${m(`${inner} = \\sqrt{w + ${c}}`)}. Square: ${m(`\\left(${inner}\\right)^{2} = w + ${c}`)}. Subtract ${c}: ${m(right)}.`,
      steps: [`Divide both sides by ${k}`, "Square both sides", `Subtract ${c}`], value: m(right) };
  },
},
{
  id: "P.eqx.combine", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M"], tags: ["like-terms", "multi-variable"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(2, 12), b = r.nonzero(-9, 9), c = r.int(2, 12), e = r.nonzero(-9, 9);
      const right = poly([a + c, b + e]).replace(/^0$/, "0");
      const wrong = distract(right, [[poly([a - c, b - e]), "subtracted the second expression"], [poly([a + c, b - e]), "sign error on a constant"], [poly([a * c, b * e]), "multiplied instead of adding"],
        [poly([a + c + b + e]), "combined unlike terms"], [poly([a + c, 0]), "dropped the constants"], [poly([a + b, c + e]), "paired the wrong terms"],
        [poly([a + c, -(b + e)]), "flipped the sign of the constant sum"], [poly([a - c, b + e]), "subtracted the x-coefficients"], [poly([a + c, b + e, 0]), "turned x into x² when adding"], [poly([b + e, a + c]), "swapped coefficient and constant"]].filter(([v]) => v !== "0"), key);
      return { stem: `Which expression is equivalent to ${m(`(${poly([a, b])}) + (${poly([c, e])})`)}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Add the ${m("x")}-terms (${a} + ${c}) and the constants (${b} + ${e}): ${m(right)}.`,
        steps: ["Group like terms", "Add the coefficients"], value: m(right) };
    }
    // M: (a x^2 y + b x y^2) - (c x^2 y - e x y^2) with several variables
    const a = r.int(2, 12), b = r.nonzero(-9, 9), c = r.nonzero(-9, 9), e = r.nonzero(-9, 9), f0 = r.nonzero(-9, 9);
    const T1 = "x^{2}y", T2 = "xy^{2}", T3 = "xy";
    const right = mono([[a - c, T1], [b + e, T2], [f0, T3]]);
    const wrong = distract(right, [[mono([[a + c, T1], [b - e, T2], [f0, T3]]), "didn't distribute the minus sign"], [mono([[a - c, T1], [b - e, T2], [f0, T3]]), "distributed the minus to the first term only"],
      [mono([[a - c + b + e, T1], [f0, T3]]), "combined x²y and xy² as like terms"], [mono([[a - c, T1], [b + e + f0, T2]]), "combined xy with xy²"], [mono([[a - c, T1], [b + e, T2], [-f0, T3]]), "changed the sign of a term that wasn't subtracted"],
      [mono([[a - c, T2], [b + e, T1], [f0, T3]]), "swapped the variable parts"], [mono([[a + c, T1], [b + e, T2], [f0, T3]]), "added the x²y coefficients"], [mono([[a - c, T1], [b + e, T2], [f0 - c, T3]]), "subtracted from the xy term too"], [mono([[-(a - c), T1], [b + e, T2], [f0, T3]]), "sign error on the first difference"]], key);
    return { stem: `Which expression is equivalent to ${m(`(${mono([[a, T1], [b, T2], [f0, T3]])}) - (${mono([[c, T1], [-e, T2]])})`)}?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Distribute the minus: ${m(mono([[-c, T1], [e, T2]]))}. Combine only terms with the same powers of ${m("x")} and ${m("y")}: ${m(right)}.`,
      steps: ["Distribute the minus sign", "Match terms with identical variable parts", "Combine coefficients"], value: m(right) };
  },
},
{
  id: "P.eqx.structure-spr", skill: "P.eqx", fmt: "spr", diffs: ["M", "H"], tags: ["factor", "coefficient", "structure"],
  gen(r, d) {
    if (d === "M") {
      // a x^2 + b x + c = k(p x^2 + q x + s): k given gcd ; find p + q + s  or k
      const k = r.int(2, 9), p = r.int(1, 6), q = r.nonzero(-9, 9), s = r.nonzero(-9, 9);
      return { stem: `The expression ${m(poly([k * p, k * q, k * s]))} can be written as ${m(`k(${poly([p, q, 0])} + j)`)}, where ${m("k")} and ${m("j")} are constants. What is the value of ${m("k + j")}?`,
        accepted: [String(k + s)], value: k + s, expl: `Matching ${m("x^{2}")}: ${m(`${k * p} = k \\cdot ${p}`)}, so ${m(`k = ${k}`)}. Then ${m(`j = ${k * s} \\div ${k} = ${s}`)}, and ${m(`k + j = ${k + s}`)}.`,
        steps: ["Match a coefficient to find k", "Divide the constant by k", "Add"] };
    }
    // H: f(x) = (x + a)(x + b), g(x) = cx + e, h(x) = ...; f·g − h written as polynomial; coefficient of x^2
    const a = r.nonzero(-6, 6), b = r.nonzero(-6, 6), c = r.int(2, 5), e = r.nonzero(-7, 7), h2 = r.nonzero(-9, 9), h1 = r.nonzero(-9, 9);
    const FG = pmul(pmul([1, a], [1, b]), [c, e]), R = padd(FG, [0, -h2, -h1, 0]), ask = r.pick([1, 2]);
    const v = R[ask];
    return { stem: `The functions ${m("f")}, ${m("g")}, and ${m("h")} are defined by ${m(`f(x) = ${a === b ? `${fac(1, a)}^{2}` : fac(1, a) + fac(1, b)}`)}, ${m(`g(x) = ${poly([c, e])}`)}, and ${m(`h(x) = ${poly([h2, h1, 0]).replace(/ \+ 0$/, "")}`)}. The function ${m("p")} is defined by ${m("p(x) = f(x)g(x) - h(x)")}. When ${m("p(x)")} is written as ${m("Ax^{3} + Bx^{2} + Cx + D")}, what is the value of ${m(ask === 1 ? "B" : "C")}?`,
      accepted: [String(v)], value: v, expl: `${m(`f(x)g(x) = ${poly(FG)}`)}. Subtract ${m("h(x)")}: ${m(`p(x) = ${poly(R)}`)}, so ${m(`${ask === 1 ? "B" : "C"} = ${v}`)}.`,
      steps: ["Expand f(x)", "Multiply by g(x)", "Subtract h(x) term by term", "Read the coefficient"] };
  },
},
{
  id: "P.eqx.factor-which", skill: "P.eqx", fmt: "mcq", diffs: ["H"], tags: ["factor", "parameter", "partial-fractions"],
  gen(r) {
    if (r.next() < 0.5) {
      // which expression has a factor of x + 2b, where b is a positive constant?  right: x^2 + (2b + c)x + 2bc = (x + 2b)(x + c)
      const c = r.int(2, 9), k = r.int(2, 5);
      const right = `x^{2} + (2b + ${c})x + ${2 * c}b`;
      // each trap carries its value as a function of (x, b): a trap that has the factor x + 2b for SOME positive integer b
      // (x = -2b makes it 0) is dropped, or a student who tries b = 1 or b = c would find two answers
      const traps = [[`x^{2} + (2b + ${c})x + ${c}b`, "constant should be 2b times c", (x, b) => x * x + (2 * b + c) * x + c * b],
        [`x^{2} + (2b - ${c})x + ${2 * c}b`, "middle sign doesn't match the product", (x, b) => x * x + (2 * b - c) * x + 2 * c * b],
        [`x^{2} + (b + ${c})x + ${2 * c}b`, "middle term built from b, not 2b", (x, b) => x * x + (b + c) * x + 2 * c * b],
        [`x^{2} + ${2 * c}bx + (2b + ${c})`, "swapped the middle and constant terms", (x, b) => x * x + 2 * c * b * x + 2 * b + c],
        [`x^{2} + (2b + ${c})x - ${2 * c}b`, "constant sign: that has factor (x - 2b) or none", (x, b) => x * x + (2 * b + c) * x - 2 * c * b],
        [`x^{2} + ${k}bx + ${2 * k}b^{2}`, "a product with b² isn't the right pairing", (x, b) => x * x + k * b * x + 2 * k * b * b],
        [`x^{2} + (b + ${2 * c})x + ${2 * c}b`, "doubled c instead of b in the middle term", (x, b) => x * x + (b + 2 * c) * x + 2 * c * b],
        [`x^{2} - (2b + ${c})x + ${2 * c}b`, "middle sign gives (x - 2b)(x - c)", (x, b) => x * x - (2 * b + c) * x + 2 * c * b]];
      const never = (fn) => { for (let b = 1; b <= 200; b++) if (fn(-2 * b, b) === 0) return false; return true; };
      const wrong = distract(right, traps.filter(([, , fn]) => never(fn)).map(([t, w]) => [t, w]), key);
      if (wrong.length < 3) return this.gen(r);
      return { stem: `Here ${m("b")} stands for a positive integer. Which expression can be divided evenly by ${m("x + 2b")}, whatever the value of ${m("b")}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `${m(`(x + 2b)(x + ${c}) = x^{2} + ${c}x + 2bx + ${2 * c}b = ${right}`)}.`,
        steps: ["Assume the other factor is (x + c)", "Expand (x + 2b)(x + c)", "Match the middle and constant terms"], value: m(right) };
    }
    // partial fractions: p/x + w/(x + a) = (Ux + V)/(x(x + a)) -> find p, w ; ask p + w or p*w
    const a = r.int(2, 60), p = r.nonzero(-9, 9), w = r.nonzero(-9, 9), U = p + w, V = p * a;
    const right = U === 0 ? null : p * w;
    const v = right ?? p * w;
    const wrong = distract(v, [[p + w, "gave p + w instead of pw"], [-v, "sign error"], [V * U, "multiplied the numerator coefficients"], [V, "used the constant term"], [(U - V) * 1, "subtracted the numerator coefficients"], [p * w + a, "added a"], [Math.round(V / a) * U, "used the x-coefficient for both"]]);
    return { stem: `${m(`\\frac{p}{x} + \\frac{w}{x + ${a}} = \\frac{${poly([U, V])}}{x(x + ${a})}`)}<br>The given equation is true for all ${m("x > 0")}, where ${m("p")} and ${m("w")} are constants. What is the value of ${m("pw")}?`,
      ...mcq(m(v), wrong.map(([u, ww]) => [m(u), ww])), expl: `Combine: ${m(`\\frac{p(x + ${a}) + wx}{x(x + ${a})} = \\frac{(p + w)x + ${a}p}{x(x + ${a})}`)}. Match: ${m(`${a}p = ${V}`)}, so ${m(`p = ${p}`)}; ${m(`p + w = ${U}`)}, so ${m(`w = ${w}`)}. ${m(`pw = ${v}`)}.`,
      steps: ["Combine over the common denominator", "Match the constant term to find p", "Match the x-coefficient to find w", "Multiply"], value: v };
  },
},
{
  id: "P.eqx.multivar", skill: "P.eqx", fmt: "mcq", diffs: ["M", "H"], tags: ["expand", "multi-variable", "negative-exponents"],
  gen(r, d) {
    if (d === "M") {
      // (a x + b y)(c x - e y)
      const a = r.int(1, 6), b = r.nonzero(-7, 7), c = r.int(1, 6), e = r.nonzero(-7, 7);
      const T = (x2, xy, y2) => mono([[x2, "x^{2}"], [xy, "xy"], [y2, "y^{2}"]]);
      const right = T(a * c, -a * e + b * c, -b * e);
      const wrong = distract(right, [[T(a * c, 0, -b * e), "multiplied first and last terms only"], [T(a * c, a * e + b * c, -b * e), "sign error on one middle product"], [T(a * c, -a * e + b * c, b * e), "sign error on the y² term"],
        [T(a * c, -a * e - b * c, -b * e), "sign error on the other middle product"], [mono([[a * c, "x^{2}"], [-a * e + b * c, "x^{2}y^{2}"], [-b * e, "y^{2}"]]), "multiplied the variables in the middle term as squares"], [T(a + c, -a * e + b * c, -b * e), "added the x-coefficients"], [T(a * c, b * c, -b * e), "used only the inner product for the middle term"], [T(a * c, -a * e, -b * e), "used only the outer product for the middle term"], [T(a * c, -a * e + b * c, -b - e), "added the y-coefficients instead of multiplying"]], key);
      return { stem: `Which expression is equivalent to ${m(`(${mono([[a, "x"], [b, "y"]])})(${mono([[c, "x"], [-e, "y"]])})`)}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `FOIL: first ${m(`${a * c}x^{2}`)}, middle ${m(mono([[-a * e, "xy"], [b * c, "xy"]]))}, last ${m(mono([[-b * e, "y^{2}"]]))}: ${m(right)}.`,
        steps: ["Multiply each pair of terms", "Combine the two xy terms"], value: m(right) };
    }
    // H: (a x^{-1} y^2)(b x^3 y^{-4})^{?} simplified with positive exponents: coefficient and exponents
    const a = r.int(2, 6), b = r.int(2, 5), p = r.int(2, 5), q = r.int(1, 3), s = r.int(2, 6), t = r.int(1, 4);
    // (a x^{-p} y^{s}) * (b x^{q} y^{-t})  -> ab x^{q-p} y^{s-t}
    const ex = (v, e) => (e === 0 ? "" : e === 1 ? v : `${v}^{${e}}`);
    const simp = (C, ex1, ey) => {
      const num = [ex1 > 0 ? ex("x", ex1) : "", ey > 0 ? ex("y", ey) : ""].join(""), den = [ex1 < 0 ? ex("x", -ex1) : "", ey < 0 ? ex("y", -ey) : ""].join("");
      return den ? `\\frac{${C}${num}}{${den}}` : `${C}${num}`;
    };
    const right = simp(a * b, q - p, s - t);
    const wrong = distract(right, [[simp(a * b, q + p, s - t), "ignored the negative exponent's sign"], [simp(a * b, -p * q, -s * t), "multiplied the exponents"], [simp(a + b, q - p, s - t), "added the coefficients"],
      [simp(a * b, p - q, t - s), "flipped every exponent"], [simp(a * b, q - p, s + t), "added the y-exponents ignoring the minus"], [simp(a * b, q - p, 0), "dropped y"], [simp(a * b, q - p, -(s - t)), "put y on the wrong side of the fraction"], [simp(a * b, p - q, s - t), "put x on the wrong side of the fraction"], [simp(a * b, q * -p, s - t), "multiplied the x-exponents"]], key);
    return { stem: `Which expression is equivalent to ${m(`(${a}x^{-${p}}y^{${s}})(${b}x^{${q}}y^{-${t}})`)}, where ${m("x > 0")} and ${m("y > 0")}?`.replace(/x\^\{1\}/g, "x").replace(/y\^\{-1\}/g, "y^{-1}"),
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Multiply coefficients (${a * b}) and add exponents of the same base: ${m(`x^{${q} - ${p}}y^{${s} - ${t}}`)}. Write with positive exponents: ${m(right)}.`,
      steps: ["Multiply the coefficients", "Add exponents of x; add exponents of y", "Move negative exponents to the denominator"], value: m(right) };
  },
},
];
void sg;
