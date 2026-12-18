// P.eqx coverage-gap templates (imported by P.eqx.js): literal equations (solve for one variable, incl. a radical);
// combine like terms; multi-variable products; factor-out-k SPR; factoring/expanding with a parameter b; partial fractions;
// negative exponents; f·g − h coefficient.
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
// Polynomials in x and a parameter b: list of [coef, xPow, bPow] -> merged {"xp,bp": coef}
function bp(...terms) {
  const o = {};
  for (const [c, xp, b] of terms) { const k = `${xp},${b}`; o[k] = (o[k] || 0) + c; if (o[k] === 0) delete o[k]; }
  return o;
}
const bpKey = (p) => Object.keys(p).sort().map((k) => `${k}:${p[k]}`).join("|");
const bpEval = (p, x, b) => Object.entries(p).reduce((s, [k, c]) => { const [xp, b0] = k.split(",").map(Number); return s + c * x ** xp * b ** b0; }, 0);
const bpTerms = (p) => Object.entries(p).map(([k, c]) => [c, ...k.split(",").map(Number)]).sort((u, v) => v[1] - u[1] || v[2] - u[2]);
const vpow = (v, e) => (e === 0 ? "" : e === 1 ? v : `${v}^{${e}}`);
const signed = (parts) => parts.map(([c, body], i) => {   // [[coef, "bx"], ...] -> "3bx - 2x + 5"
  const mag = Math.abs(c), t = body ? (mag === 1 ? body : `${mag}${body}`) : `${mag}`;
  return i ? `${c < 0 ? "-" : "+"} ${t}` : `${c < 0 ? "-" : ""}${t}`;
}).join(" ");
// every monomial on its own: x^2 + 3bx + 5x + 15b
const bpExpanded = (p) => signed(bpTerms(p).map(([c, xp, b]) => [c, vpow("b", b) + vpow("x", xp)])) || "0";
// x-terms grouped by power of x: x^2 + (3b + 5)x + 15b ; a coefficient in b with all minus signs is pulled out: - (3b + 5)x
function bpGrouped(p) {
  const by = {};
  for (const [c, xp, b] of bpTerms(p)) (by[xp] ??= []).push([c, b]);
  const out = [];
  for (const xp of Object.keys(by).map(Number).sort((u, v) => v - u)) {
    const g = by[xp];
    if (g.length === 1 || xp === 0) { for (const [c, b] of g) out.push([c, vpow("b", b) + vpow("x", xp)]); continue; }
    const neg = g.every(([c]) => c < 0), h = neg ? g.map(([c, b]) => [-c, b]) : g;
    const first = h.findIndex(([c]) => c > 0), ord = [...h.slice(first), ...h.slice(0, first)];
    out.push([neg ? -1 : 1, `(${signed(ord.map(([c, b]) => [c, vpow("b", b)]))})${vpow("x", xp)}`]);
  }
  return signed(out) || "0";
}
// rename the parameter b so stems vary: every b inside $...$ (these templates use no TeX command with a b),
// and in prose (mistake labels) a b that is not part of a word ("3b", "3bx")
const reB = (t, L) => (typeof t !== "string" ? t : t.split(/(\$[^$]*\$)/).map((p, i) => (i % 2 ? p.replace(/b/g, L) : p.replace(/(^|[^a-zA-Z])b(?=x?(?![a-zA-Z]))/g, `$1${L}`))).join(""));
function relabelB(it, L) {
  if (L === "b") return it;
  const o = { ...it, stem: reB(it.stem, L), expl: reB(it.expl, L), value: reB(it.value, L) };
  if (it.choices) o.choices = it.choices.map((c) => reB(c, L));
  if (it.mistakes) o.mistakes = Object.fromEntries(Object.entries(it.mistakes).map(([k, v]) => [k, reB(v, L)]));
  if (it.steps) o.steps = it.steps.map((v) => reB(v, L));
  return o;
}
const PARAM = ["b", "b", "k", "n", "t"];
// c/d * x^ex * y^ey written with positive exponents only: \frac{3y^{3}}{x^{5}}
function ne(cn, cd, ex, ey = 0) {
  const sgn = cn * cd < 0 ? "-" : "", n = Math.abs(cn), dd = Math.abs(cd);
  const num = vpow("x", Math.max(ex, 0)) + vpow("y", Math.max(ey, 0)), den = vpow("x", Math.max(-ex, 0)) + vpow("y", Math.max(-ey, 0));
  const top = (n === 1 ? "" : `${n}`) + num || "1", bot = (dd === 1 ? "" : `${dd}`) + den;
  return bot ? `${sgn}\\frac{${top}}{${bot}}` : `${sgn}${top}`;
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
  id: "P.eqx.factor-which", skill: "P.eqx", fmt: "mcq", diffs: ["M", "H"], tags: ["factor", "parameter"],
  gen(r, d) {
    // Which expression has the factor x + Kb for every positive integer b?  right: (x + Kb)(x + c) = x^2 + (Kb + c)x + Kcb
    // M: K = 2..5, c > 0.  H: x - Kb and/or a negative c.
    const K = d === "H" ? r.pick([1, -1]) * r.int(2, 5) : r.int(2, 5), c = d === "H" ? r.pick([1, -1]) * r.int(2, 9) : r.int(2, 9);
    if (d === "H" && K > 0 && c > 0) return this.gen(r, d);
    const right = bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [K * c, 0, 1]);
    const F = `x ${K < 0 ? "-" : "+"} ${Math.abs(K)}b`, Kb = `${K}b`;
    // a trap that has the factor for SOME positive integer b (x = -Kb makes it 0) is dropped,
    // or a student who tries b = 1 would find two answers
    const traps = [
      [bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [c, 0, 1]), `the constant must be (${Kb})(${c}), not ${c}b`],
      [bp([1, 2, 0], [K, 1, 1], [-c, 1, 0], [K * c, 0, 1]), "sign error on the x-term of the middle coefficient"],
      [bp([1, 2, 0], [Math.sign(K), 1, 1], [c, 1, 0], [K * c, 0, 1]), `middle term built from b, not ${Kb}`],
      [bp([1, 2, 0], [K * c, 1, 1], [K, 0, 1], [c, 0, 0]), "swapped the middle and constant terms (sum and product mixed up)"],
      [bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [-K * c, 0, 1]), "sign error on the constant term"],
      [bp([1, 2, 0], [K + c, 1, 1], [K * c, 0, 1]), `added ${K} and ${c} as if both multiplied b`],
      [bp([1, 2, 0], [K * c, 1, 1], [K * c, 0, 1]), "used the product for the middle coefficient too"],
      [bp([1, 2, 0], [K, 1, 1], [K * c, 0, 1]), `left ${c} out of the middle coefficient`],
      [bp([1, 2, 0], [-K, 1, 1], [-c, 1, 0], [K * c, 0, 1]), "middle sign flipped: that pairs the opposite factors"],
      [bp([1, 2, 0], [-K, 1, 1], [c, 1, 0], [-K * c, 0, 1]), `has the factor x ${K < 0 ? "+" : "-"} ${Math.abs(K)}b instead`],
    ];
    const never = (p) => { for (let b = 1; b <= 200; b++) if (bpEval(p, -K * b, b) === 0) return false; return true; };
    const wrong = distract(right, traps.filter(([p]) => never(p)), bpKey);
    if (wrong.length < 3) return this.gen(r, d);
    const form = r.pick([bpGrouped, bpGrouped, bpExpanded]), R = form(right);
    const stem = r.pick([
      `Here ${m("b")} stands for a positive integer. Which expression can be divided evenly by ${m(F)}, whatever the value of ${m("b")}?`,
      `In each expression below, ${m("b")} is a positive integer. Which expression has ${m(F)} as a factor for every such ${m("b")}?`,
      `Only one expression below is a multiple of ${m(F)} no matter which positive integer ${m("b")} is used. Which is it?`]);
    return relabelB({ stem, ...mcq(m(R), wrong.map(([p, w]) => [m(form(p)), w])),
      expl: `If ${m(F)} is a factor, the other factor is ${m("x + q")} for a constant ${m("q")}. By ${m("(x + p)(x + q) = x^{2} + (p + q)x + pq")} with ${m(`p = ${Kb}`)}, the middle coefficient must be the sum ${m(`${Kb} + q`)} and the constant the product ${m(`(${Kb})q`)}. Only one choice fits, with ${m(`q = ${c}`)}: sum ${m(`${bpGrouped(bp([K, 0, 1], [c, 0, 0]))}`)}, product ${m(bpGrouped(bp([K * c, 0, 1])))}. So ${m(`(${F})(x ${c < 0 ? "-" : "+"} ${Math.abs(c)}) = ${bpGrouped(right)}`)}. Check: ${m(`x = ${bpGrouped(bp([-K, 0, 1]))}`)} makes it 0 for every ${m("b")}.`,
      steps: ["Write the other factor as (x + q)", "Expand: middle = sum, constant = product", "Match against the choices"], value: m(R) }, r.pick(PARAM));
  },
},
{
  id: "P.eqx.partial-frac", skill: "P.eqx", fmt: "mcq", diffs: ["H"], tags: ["partial-fractions", "rational-expressions"],
  gen(r) {
    // partial fractions: p/x + w/(x + a) = (Ux + V)/(x(x + a)) -> find p, w ; ask pw
    const a = r.int(2, 60), p = r.nonzero(-9, 9), w = r.nonzero(-9, 9), U = p + w, V = p * a;
    const right = U === 0 ? null : p * w;
    const v = right ?? p * w;
    const wrong = distract(v, [[p + w, "gave p + w instead of pw"], [-v, "sign error"], [V * U, "multiplied the numerator coefficients"], [V, "used the constant term"], [(U - V) * 1, "subtracted the numerator coefficients"], [p * w + a, "added a"], [Math.round(V / a) * U, "used the x-coefficient for both"]]);
    return { stem: `${m(`\\frac{p}{x} + \\frac{w}{x + ${a}} = \\frac{${poly([U, V])}}{x(x + ${a})}`)}<br>Constants ${m("p")} and ${m("w")} make the given equation true for all ${m("x > 0")}. What is the value of ${m("pw")}?`,
      ...mcq(m(v), wrong.map(([u, ww]) => [m(u), ww])), expl: `Combine: ${m(`\\frac{p(x + ${a}) + wx}{x(x + ${a})} = \\frac{(p + w)x + ${a}p}{x(x + ${a})}`)}. Match: ${m(`${a}p = ${V}`)}, so ${m(`p = ${p}`)}; ${m(`p + w = ${U}`)}, so ${m(`w = ${w}`)}. ${m(`pw = ${v}`)}.`,
      steps: ["Combine over the common denominator", "Match the constant term to find p", "Match the x-coefficient to find w", "Multiply"], value: v };
  },
},
{
  id: "P.eqx.factor-param-expand", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M"], tags: ["expand", "parameter"],
  gen(r, d) {
    // which expression is equivalent to (x + Kb)(x + c)?  E: both positive; M: one minus sign
    let K = r.int(2, 5), c = r.int(2, 9);
    if (d === "M") { if (r.next() < 0.5) K = -K; else c = -c; }
    const F1 = `x ${K < 0 ? "-" : "+"} ${Math.abs(K)}b`, F2 = `x ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
    const [A, B] = r.next() < 0.75 ? [F1, F2] : [F2, F1];
    const right = bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [K * c, 0, 1]);
    const wrong = distract(right, [
      [bp([1, 2, 0], [K * c, 0, 1]), "multiplied firsts and lasts only (no middle term)"],
      [bp([1, 2, 0], [K, 1, 1], [K * c, 0, 1]), `dropped the ${c}x term`],
      [bp([1, 2, 0], [c, 1, 0], [K * c, 0, 1]), `dropped the ${K}bx term`],
      [bp([1, 2, 0], [K, 1, 1], [-c, 1, 0], [K * c, 0, 1]), "sign error on one middle product"],
      [bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [-K * c, 0, 1]), "sign error on the last product"],
      [bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [K * c, 0, 0]), "dropped b from the last product"],
      [bp([1, 2, 0], [K, 1, 1], [c, 1, 0], [K * c, 0, 2]), "squared b in the last product"],
      [bp([1, 2, 0], [K + c, 1, 1], [K * c, 0, 1]), `combined ${K}bx and ${c}x as if they were like terms`],
      [bp([1, 2, 0], [K * c, 1, 1], [K * c, 0, 1]), "multiplied the two middle products instead of adding"],
      [bp([1, 2, 0], [K * c, 1, 1], [K, 0, 1], [c, 0, 0]), "swapped the sum and the product"],
    ], bpKey);
    const form = r.pick([bpGrouped, bpExpanded]), R = form(right);
    const stem = r.pick([`Which expression is equivalent to ${m(`(${A})(${B})`)}?`,
      `For any constant ${m("b")}, which of the following is equivalent to ${m(`(${A})(${B})`)}?`,
      `The product ${m(`(${A})(${B})`)} is equivalent to which expression?`]);
    return relabelB({ stem, ...mcq(m(R), wrong.map(([p, w]) => [m(form(p)), w])),
      expl: `Distribute (FOIL): ${m(`x \\cdot x = x^{2}`)}, outer and inner ${m(bpExpanded(bp([K, 1, 1], [c, 1, 0])))}, last ${m(bpExpanded(bp([K * c, 0, 1])))}. Total: ${m(bpExpanded(right))}${form === bpGrouped ? `, or grouped, ${m(R)}` : ""}.`,
      steps: ["Multiply every term of one factor by every term of the other", "Collect the x-terms", "Check signs"], value: m(R) }, r.pick(PARAM));
  },
},
{
  id: "P.eqx.factor-param-c-spr", skill: "P.eqx", fmt: "spr", diffs: ["M", "H"], tags: ["factor", "parameter", "coefficient"],
  gen(r, d) {
    // x^2 + (Kb + c)x + Kdb has the factor x + Kb  ->  c = d ;  or  x^2 + (Kb + d)x + cb  ->  c = Kd
    const K = d === "H" ? r.pick([1, -1]) * r.int(2, 5) : r.int(2, 5), dd = d === "H" ? r.pick([1, -1]) * r.int(2, 9) : r.int(2, 9);
    if (d === "H" && K > 0 && dd > 0) return this.gen(r, d);
    const F = `x ${K < 0 ? "-" : "+"} ${Math.abs(K)}b`, ask = r.pick(["mid", "mid", "const"]);
    const mid = (s) => (K > 0 ? `(${K}b + ${s})x` : `(${s} - ${-K}b)x`);   // c sits as the plain term of the middle coefficient
    const constT = (t) => (t < 0 ? `- ${-t}b` : `+ ${t}b`);
    let expr, v, how;
    if (ask === "mid") {
      expr = `x^{2} + ${mid("c")} ${constT(K * dd)}`; v = dd;
      how = `Its other factor is ${m("(x + q)")}. The constant term gives ${m(`(${K}b)q = ${K * dd}b`)}, so ${m(`q = ${dd}`)}. The middle coefficient is the sum: ${m(`${K}b + q = ${bpGrouped(bp([K, 0, 1], [dd, 0, 0]))}`)}, so ${m(`c = ${dd}`)}.`;
    } else {
      const midT = K > 0 ? `(${K}b ${dd < 0 ? "-" : "+"} ${Math.abs(dd)})x` : dd > 0 ? `(${dd} - ${-K}b)x` : `(${K}b - ${-dd})x`;
      expr = `x^{2} + ${midT} + cb`; v = K * dd;
      how = `Its other factor is ${m("(x + q)")}. The middle coefficient is the sum ${m(`${K}b + q`)}, so ${m(`q = ${dd}`)}. The constant is the product ${m(`(${K}b)(${dd}) = ${K * dd}b`)}, so ${m(`c = ${v}`)}.`;
    }
    const stem = r.pick([
      `The expression ${m(expr)}, where ${m("c")} is a constant, has a factor of ${m(F)} for every positive value of ${m("b")}. What is the value of ${m("c")}?`,
      `In the expression ${m(expr)}, ${m("b")} and ${m("c")} are constants. If ${m(F)} is a factor of the expression for every positive value of ${m("b")}, what is the value of ${m("c")}?`]);
    return relabelB({ stem, accepted: [String(v)], value: v,
      expl: `${how} Check: substituting ${m(`x = ${-K}b`)} gives 0 for every ${m("b")}. (Model: ${m("(x + p)(x + q) = x^{2} + (p + q)x + pq")}.)`,
      steps: ["Write the other factor as (x + q)", "Use the term you know to find q", "Match the other coefficient to find c"] }, r.pick(PARAM));
  },
},
{
  id: "P.eqx.neg-exp", skill: "P.eqx", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["exponents", "negative-exponents"],
  gen(r, d) {
    // every choice is written with positive exponents; values are checked numerically so no two choices are equivalent
    const X = 1.37, Y = 1.81;
    const T = (cn, cd, ex, ey = 0) => ({ tex: ne(cn, cd, ex, ey), val: (cn / cd) * X ** ex * Y ** ey });
    const Q = (tex, val) => ({ tex, val });
    const pack = (right, cands) => {
      const wrong = distract(right, cands, (v) => v.val.toPrecision(9));
      if (wrong.length < 3) return null;
      return { ...mcq(m(right.tex), wrong.map(([v, why]) => [m(v.tex), why])), value: m(right.tex) };
    };
    let out;
    if (d === "E") {
      const n = r.int(2, 9), a = r.int(2, 9), v = r.pick(["inv", "recip", "coef"]);
      if (v === "inv") {   // x^{-n}
        out = pack(T(1, 1, -n), [[T(-1, 1, n), "treated the negative exponent as a negative number"], [Q(`-\\frac{1}{x^{${n}}}`, -1 / X ** n), "moved x and also made it negative"], [Q(`\\sqrt[${n}]{x}`, X ** (1 / n)), "read the negative exponent as a root"], [Q(`\\frac{1}{${n}x}`, 1 / (n * X)), "multiplied x by the exponent"], [T(1, 1, n), "dropped the minus sign"], [Q(`-${n}x`, -n * X), "multiplied x by the exponent and kept the minus"]]);
        if (!out) return this.gen(r, d);
        out.stem = `Which expression is equivalent to ${m(`x^{-${n}}`)}, where ${m("x > 0")}?`; out.expl = `A negative exponent means the reciprocal: ${m(`x^{-${n}} = \\frac{1}{x^{${n}}}`)}.`;
      } else if (v === "recip") {   // 1 / x^{-n}
        out = pack(T(1, 1, n), [[T(1, 1, -n), "dropped the minus sign but kept x in the denominator"], [T(-1, 1, n), "turned the minus into a negative coefficient"], [Q(`-\\frac{1}{x^{${n}}}`, -1 / X ** n), "made the value negative instead of moving x"], [Q(`\\sqrt[${n}]{x}`, X ** (1 / n)), "read the negative exponent as a root"], [Q(`${n}x`, n * X), "multiplied x by the exponent"]]);
        if (!out) return this.gen(r, d);
        out.stem = `For ${m("x > 0")}, which expression is equivalent to ${m(`\\frac{1}{x^{-${n}}}`)}?`; out.expl = `${m(`x^{-${n}} = \\frac{1}{x^{${n}}}`)}, and dividing by ${m(`\\frac{1}{x^{${n}}}`)} is multiplying by ${m(`x^{${n}}`)}: ${m(`\\frac{1}{x^{-${n}}} = x^{${n}}`)}.`;
      } else {   // a x^{-n}
        out = pack(T(a, 1, -n), [[T(1, a, -n), "moved the coefficient to the denominator too"], [T(-a, 1, n), "treated the negative exponent as a negative number"], [T(a, 1, n), "dropped the minus sign"], ...(a ** n <= 99 ? [[T(1, a ** n, -n), `raised ${a} to the power and moved it`]] : []), [T(1, a, n), "moved the coefficient instead of x"], [Q(`-${a * n}x`, -a * n * X), "multiplied by the exponent"]]);
        if (!out) return this.gen(r, d);
        out.stem = `Which expression is equivalent to ${m(`${a}x^{-${n}}`)}, where ${m("x > 0")}?`; out.expl = `Only ${m("x")} carries the exponent ${m(`-${n}`)}, so only ${m(`x^{${n}}`)} moves to the denominator: ${m(`${a}x^{-${n}} = \\frac{${a}}{x^{${n}}}`)}.`;
      }
      if (!out) return this.gen(r, d);
      out.steps = ["Rewrite each negative exponent as a reciprocal"];
      return out;
    }
    if (d === "M") {
      if (r.next() < 0.6) {   // (a x^{-p})^{-q} = x^{pq} / a^q
        const a = r.int(2, 3), p = r.int(2, 4), q = r.int(2, 3), A = a ** q;
        out = pack(T(1, A, p * q), [[T(A, 1, -p * q), "flipped the whole expression (sign error on both exponents)"], [T(1, a, p * q), `forgot to raise ${a} to the power`], [T(A, 1, p * q), `left ${A} in the numerator (a negative power of ${a} is a reciprocal)`], [T(1, A, p + q), "added the exponents instead of multiplying"], [T(1, A, -p * q), "sign error on the exponent of x"], [T(1, a * q, p * q), `multiplied ${a} by ${q} instead of raising it to the power`], [T(1, A, p * q + 1), "arithmetic slip"]]);
        if (!out) return this.gen(r, d);
        out.stem = r.pick([`Which expression is equivalent to ${m(`(${a}x^{-${p}})^{-${q}}`)}, where ${m("x > 0")}?`, `For ${m("x > 0")}, the expression ${m(`(${a}x^{-${p}})^{-${q}}`)} is equivalent to which of the following?`]);
        out.expl = `Raise each factor to the ${m(`-${q}`)} power: ${m(`${a}^{-${q}} \\cdot x^{(-${p})(-${q})} = \\frac{1}{${A}} \\cdot x^{${p * q}} = \\frac{x^{${p * q}}}{${A}}`)}.`;
        out.steps = ["Apply the outer exponent to the coefficient and to x", "Multiply exponents for a power of a power", "Rewrite the negative power of the coefficient as a reciprocal"];
        return out;
      }
      // x^{-p} * x^{q} / x^{-s} : exponent -p + q + s
      const p = r.int(2, 7), q = r.int(1, 6), s = r.int(1, 6), e = -p + q + s;
      if (e === 0) return this.gen(r, d);
      out = pack(T(1, 1, e), [[T(1, 1, -p + q - s), "subtracted a negative exponent as if it were positive"], [T(1, 1, p + q + s), "ignored the negative signs"], [T(1, 1, -e), "put x on the wrong side of the fraction"], [T(1, 1, (-p * q) + s), "multiplied the exponents of the product"], [T(1, 1, -p * q * -s), "multiplied all the exponents"], [T(1, 1, p + q - s), "dropped the minus on the first exponent"]]);
      if (!out) return this.gen(r, d);
      out.stem = `For ${m("x > 0")}, which expression is equivalent to ${m(`\\frac{x^{-${p}} \\cdot ${q === 1 ? "x" : `x^{${q}}`}}{x^{-${s}}}`)}?`;
      out.expl = `Add exponents for the product, subtract for the quotient: ${m(`-${p} + ${q} - (-${s}) = ${e}`)}, so the expression is ${m(ne(1, 1, e))}.`;
      out.steps = ["Add exponents in the numerator", "Subtract the denominator's exponent (minus a negative = plus)", "Write with a positive exponent"];
      return out;
    }
    // H
    if (r.next() < 0.6) {   // (g a x^{-p} y^{s}) / (a x^{q} y^{-t})  ->  g y^{s+t} / x^{p+q}
      const a = r.int(2, 5), g = r.int(2, 6), p = r.int(1, 4), q = r.int(1, 4), s = r.int(1, 4), t = r.int(1, 3);
      const P = (v, e) => (e === 1 ? v : `${v}^{${e}}`);
      out = pack(T(g, 1, -(p + q), s + t), [[T(g, 1, q - p, s + t), "added exponents of x when dividing"], [T(g, 1, -(p + q), s - t), "subtracted y's exponents ignoring the minus"], [T(g, 1, p + q, -(s + t)), "put every power on the wrong side"], [T(g * a * a, 1, -(p + q), s + t), "multiplied the coefficients instead of dividing"], [T(1, g, -(p + q), s + t), "inverted the coefficient"], [T(g, 1, -p * q, s * t), "multiplied the exponents"], [T(g, 1, -(p + q), 0), "lost the y-factor"], [T(g, 1, p + q, s + t), "sign error on x's exponent"]]);
      if (!out) return this.gen(r, d);
      out.stem = r.pick([`Which expression is equivalent to ${m(`\\frac{${g * a}x^{-${p}}${P("y", s)}}{${a}${P("x", q)}y^{-${t}}}`)}, where ${m("x > 0")} and ${m("y > 0")}?`, `For positive ${m("x")} and ${m("y")}, which of the following is equivalent to ${m(`\\frac{${g * a}x^{-${p}}${P("y", s)}}{${a}${P("x", q)}y^{-${t}}}`)}?`]);
      out.expl = `Coefficient: ${m(`${g * a} \\div ${a} = ${g}`)}. Subtract exponents: ${m(`x^{-${p} - ${q}} = x^{-${p + q}}`)} and ${m(`y^{${s} - (-${t})} = y^{${s + t}}`)}. With positive exponents: ${m(ne(g, 1, -(p + q), s + t))}.`;
      out.steps = ["Divide the coefficients", "Subtract exponents for each base", "Move negative powers to the denominator"];
      return out;
    }
    // (a x^{-p} y^{s})^{-2}  ->  x^{2p} / (a^2 y^{2s})
    const a = r.int(2, 5), p = r.int(1, 4), s = r.int(1, 4), q = 2, A = a * a;
    out = pack(T(1, A, p * q, -s * q), [[T(A, 1, -p * q, s * q), "flipped every factor (sign error on the outer exponent)"], [T(1, a, p * q, -s * q), `forgot to square the ${a}`], [T(1, 2 * a, p * q, -s * q), `multiplied ${a} by 2 instead of squaring`], [T(A, 1, p * q, -s * q), `left ${A} in the numerator`], [T(1, A, p + q, -(s + q)), "added the outer exponent instead of multiplying"], [T(1, A, -p * q, -s * q), "sign error on x's exponent"], [T(1, A, p * q, s * q), "sign error on y's exponent"]]);
    if (!out) return this.gen(r, d);
    const yS = s === 1 ? "y" : `y^{${s}}`;
    out.stem = `Which expression is equivalent to ${m(`(${a}x^{-${p}}${yS})^{-2}`)}, where ${m("x > 0")} and ${m("y > 0")}?`;
    out.expl = `Apply ${m("-2")} to every factor: ${m(`${a}^{-2}x^{${2 * p}}y^{-${2 * s}}`)}. Negative powers go to the denominator: ${m(ne(1, A, p * q, -s * q))}.`;
    out.steps = ["Apply the outer exponent to each factor", "Multiply exponents", "Move negative powers to the denominator"];
    return out;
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
