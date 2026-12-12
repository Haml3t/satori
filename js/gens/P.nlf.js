// Nonlinear functions. Survey patterns: evaluate a quadratic/exponential function; vertex form -> min/max;
// x-intercepts from factored form; exponential growth/decay model interpretation (initial value, rate,
// percent change per period); function composition / transformation (shift); exponential vs. given value.
import { m, distract, mcq, money, num } from "./lib.js";
import { poly, fac, pmul, sg } from "./alg.js";
import more from "./P.nlf.more.js";
import { P_NLF } from "./gaps3-hp.js";
import { P4_NLF } from "./gaps4-p.js";
import { NLF as GAPS2C } from "./gaps2-c.js";   // coverage gaps batch 2c

export default [
{
  id: "P.nlf.evaluate", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M"], tags: ["function-notation", "quadratic"],
  gen(r, d) {
    const a = d === "E" ? 1 : r.pick([2, 3, -2]), b = r.nonzero(-6, 6), c = r.nonzero(-9, 9), x = r.nonzero(-5, 5);
    const v = a * x * x + b * x + c;
    const wrong = distract(v, [[a * -x * -x * -1 + b * x + c, "squared the negative wrong"], [a * 2 * x + b * x + c, "doubled instead of squaring"],
      [a * x * x - b * x + c, "sign error on the middle term"], [v + 1, "arithmetic slip"], [v - 2, "arithmetic slip"], [(a * x) * (a * x) + b * x + c, "squared the coefficient too"], [a * x * x + b * x - c, "sign error on the constant"],
      [a * x * x + b + x + c, "added the input instead of multiplying bx"], [a * x * x + c, "dropped the middle term"], [-(x * x) * a + b * x + c, "computed -x^2 instead of (-x)^2"],
      [a * x * x + b * x, "forgot the constant"], [v + 3, "arithmetic slip"], [v - 4, "arithmetic slip"]]);
    return { stem: `The function ${m("f")} is defined by ${m(`f(x) = ${poly([a, b, c])}`)}. What is the value of ${m(`f(${x})`)}?`,
      ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])), expl: `${m(`f(${x}) = ${a}(${x})^{2} ${sg(b)}(${x}) ${sg(c)} = ${v}`)}.`,
      steps: [`Substitute ${x} for x (use parentheses)`, "Square first, then multiply and add"], value: v };
  },
},
{
  id: "P.nlf.vertex", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"], tags: ["vertex", "min-max"],
  gen(r, d) {
    const h = r.nonzero(-8, 8), k = r.int(-20, 20), a = r.pick([1, 2, 3, -1, -2]);
    if (d === "M") {
      const what = a > 0 ? "minimum" : "maximum";
      return { stem: `The function ${m("g")} is defined by ${m(`g(x) = ${a === 1 ? "" : a === -1 ? "-" : a}(x ${sg(-h)})^{2}${k ? " " + sg(k) : ""}`)}. What is the ${what} value of ${m("g(x)")}?`,
        accepted: [String(k)], value: k, expl: `In vertex form ${m("a(x - h)^{2} + k")} the vertex is ${m(`(${h}, ${k})`)}; since ${m(`a ${a > 0 ? ">" : "<"} 0`)}, ${k} is the ${what}.`,
        steps: ["Read the vertex from vertex form", "Use the sign of a to decide min or max"] };
    }
    if (r.next() < 0.5) {
      // H (official style): factored form, x-value where the minimum occurs = midpoint of the zeros (may be a half)
      const z1 = r.int(-9, 9); let z2 = r.int(-15, 15); if (z2 === z1) z2 += 3;
      const mid = (z1 + z2) / 2, ans = Number.isInteger(mid) ? String(mid) : `${z1 + z2}/2`;
      return { stem: `${m(`f(x) = ${fac(1, -z1)}${fac(1, -z2)}`)}<br>The function ${m("f")} is defined by the given equation. For what value of ${m("x")} does ${m("f(x)")} reach its minimum?`,
        accepted: Number.isInteger(mid) ? [ans] : [ans, String(mid)], value: mid,
        expl: `The zeros are ${z1} and ${z2}. A parabola is symmetric, so its vertex is halfway between them: ${m(`x = \\frac{${z1} + (${z2})}{2} = ${Number.isInteger(mid) ? mid : `\\frac{${z1 + z2}}{2}`}`)}.`,
        steps: ["Read the zeros from the factors", "Average the zeros (axis of symmetry)"] };
    }
    // H: standard form, find x of vertex then f there
    const P = [a, -2 * a * h, a * h * h + k];
    return { stem: `${m(`f(x) = ${poly(P)}`)}<br>The graph of ${m("y = f(x)")} in the ${m("xy")}-plane has its vertex at ${m("(p, q)")}. What is the value of ${m("p + q")}?`,
      accepted: [String(h + k)], value: h + k, expl: `${m(`p = -\\frac{b}{2a} = ${h}`)} and ${m(`q = f(${h}) = ${k}`)}, so ${m(`p + q = ${h + k}`)}.`,
      steps: ["Find p = -b / (2a)", "Evaluate f(p) to get q", "Add"] };
  },
},
{
  id: "P.nlf.intercepts", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["zeros", "factored-form"],
  gen(r, d) {
    // q = -p would make the "signs flipped" trap the same pair of points in the other order (a second correct choice)
    let p = r.nonzero(-9, 9), q = r.nonzero(-9, 9);
    if (q === p || q === -p) return this.gen(r, d);
    if (p > q) [p, q] = [q, p];
    const a = d === "E" ? 1 : r.pick([2, 3, -1]);
    const form = d === "H" ? poly(pmul([a, -a * p], [1, -q])) : `${a === 1 ? "" : a === -1 ? "-" : a}${fac(1, -p)}${fac(1, -q)}`;
    const right = `(${p}, 0) \\text{ and } (${q}, 0)`;
    const wrong = [[`(${-p}, 0) \\text{ and } (${-q}, 0)`, "took the signs from inside the parentheses"], [`(0, ${p}) \\text{ and } (0, ${q})`, "swapped x and y"],
      [`(${p}, 0) \\text{ and } (${-q}, 0)`, "sign error on one root"], [`(${-p}, 0) \\text{ and } (${q}, 0)`, "sign error on one root"],
      [`(0, ${a * p * q})`, "gave the y-intercept instead"], [`(0, ${-p}) \\text{ and } (0, ${-q})`, "took signs from the parentheses and swapped x and y"],
      ...(a !== 1 ? [[`(${p}, 0), (${q}, 0), \\text{ and } (${-a}, 0)`, "treated the leading coefficient as a factor giving a zero"], [`(${p * a}, 0) \\text{ and } (${q * a}, 0)`, "multiplied the zeros by the leading coefficient"]] : [[`(${p + q}, 0)`, "added the zeros"]])];
    const wrong2 = distract(right, wrong, (z) => z);
    return { stem: `The function ${m("h")} is defined by ${m(`h(x) = ${form}`)}. At which points does the graph of ${m("y = h(x)")} cross the ${m("x")}-axis?`,
      ...mcq(m(right), wrong2.map(([v, w]) => [m(v), w])), expl: `${m("h(x) = 0")} when ${m(`x = ${p}`)} or ${m(`x = ${q}`)}${d === "H" ? " (factor first)" : ""}.`,
      steps: [...(d === "H" ? ["Factor the quadratic"] : []), "Set each factor equal to 0", "Write the points with y = 0"], value: m(right) };
  },
},
{
  id: "P.nlf.exp-model", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["exponential", "interpretation"],
  gen(r, d) {
    const grow = r.next() < 0.5, pct = r.pick([2, 4, 5, 8, 10, 12, 15, 20, 25]), A = r.pick([120, 150, 200, 250, 300, 400, 500, 600, 800, 1200, 1500, 2000, 2500, 3000, 4500]);
    const base = grow ? (100 + pct) / 100 : (100 - pct) / 100, bs = base.toFixed(2).replace(/0$/, "");
    const [thing, unit, after] = grow ? r.pick([["the number of bacteria in a sample", "hour", "after the sample was first counted"], ["the number of members of a club", "year", "after the club was founded"], ["the number of visitors to a website", "week", "after the website launched"], ["the number of rabbits on an island", "year", "after the rabbits were first counted"]])
      : r.pick([["the amount, in milligrams, of a medicine in a patient's body", "hour", "after the dose was taken"], ["the value, in dollars, of a laptop", "year", "after it was bought"], ["the number of fish in a pond", "year", "after a survey of the pond began"], ["the mass, in grams, of a radioactive sample", "day", "after it was first measured"]]);
    const model = `f(t) = ${num(A).replace(",", "{,}")}(${bs})^{t}`;
    if (d === "E") {
      const right = String(A);
      const wrong = [[bs, "picked the base"], [String(pct), "picked the percent"], [String(Math.round(A * base)), "computed the value after one period"], [String(A * pct / 100), "computed one period's change instead of the starting value"], ["0", "thought anything times 0 is 0 (exponent 0)"], ["1", "computed only the power (base^0 = 1)"]];
      return { stem: `The function ${m(model)} models ${thing} ${m("t")} ${unit}s ${after}. According to the model, what is this value when ${m("t = 0")}?`,
        ...mcq(m(num(A).replace(",", "{,}")), distract(String(A), wrong, (z) => z).map(([v, w]) => [m(num(+v).replace(",", "{,}")), w])), expl: `At ${m("t = 0")}, ${m(`(${bs})^{0} = 1`)}, so the value is ${num(A)}.`, steps: ["Substitute t = 0", "Anything to the 0 power is 1"], value: A };
    }
    if (d === "M") {
      const right = `${grow ? "Increases" : "Decreases"} by ${pct}% each ${unit}`;
      const wrong = [[`${grow ? "Increases" : "Decreases"} by ${Math.round(base * 100)}% each ${unit}`, "read the base as the percent change"],
        [`${grow ? "Decreases" : "Increases"} by ${pct}% each ${unit}`, "direction of change"], [`${grow ? "Increases" : "Decreases"} by ${pct} each ${unit}`, "treated it as linear change"],
        [`${grow ? "Increases" : "Decreases"} by ${num(A * pct / 100)} each ${unit}`, "treated the first period's change as constant (linear)"], [`${grow ? "Increases" : "Decreases"} by ${bs}% each ${unit}`, "read the base itself as a percent"], [`${grow ? "Increases" : "Decreases"} by ${pct}% in total`, "ignored the exponent t"]];
      return { stem: `The function ${m(model)} models ${thing} ${m("t")} ${unit}s ${after}. Which statement best describes how the quantity changes?`,
        ...mcq(right, distract(right, wrong, (z) => z)), expl: `The base ${bs} is ${grow ? "1 + " : "1 - "}${(pct / 100).toFixed(2).replace(/0$/, "")}, so the quantity ${grow ? "grows" : "shrinks"} by ${pct}% per ${unit}.`,
        steps: ["Compare the base with 1", "Base - 1 is the percent change per period"], value: right };
    }
    // H: rewrite per-month / different period: f(t) = A(b)^{t/k}
    const k = r.pick([2, 3, 4, 6]);
    const right = `${grow ? "Increases" : "Decreases"} by ${pct}% every ${k} ${unit}s`;
    const wrong = [[`${grow ? "Increases" : "Decreases"} by ${pct}% each ${unit}`, "ignored the exponent t/k"],
      [`${grow ? "Increases" : "Decreases"} by ${pct * k}% every ${k} ${unit}s`, "multiplied the percent by k"],
      [`${grow ? "Increases" : "Decreases"} by ${Math.round(pct / k * 10) / 10}% each ${unit}`, "divided the percent evenly (that's linear, not exponential)"],
      [`${grow ? "Decreases" : "Increases"} by ${pct}% every ${k} ${unit}s`, "direction of change"], [`${grow ? "Increases" : "Decreases"} by ${Math.round(base * 100)}% every ${k} ${unit}s`, "read the base as the percent change"], [`${grow ? "Increases" : "Decreases"} by ${pct}% every ${unit} for the first ${k} ${unit}s`, "read the exponent t/k as a time limit"]];
    return { stem: `The function ${m(`f(t) = ${num(A).replace(",", "{,}")}(${bs})^{\\frac{t}{${k}}}`)} models ${thing} ${m("t")} ${unit}s ${after}. Which statement is true?`,
      ...mcq(right, distract(right, wrong, (z) => z)), expl: `The exponent ${m(`\\frac{t}{${k}}`)} increases by 1 each time ${m("t")} increases by ${k}, so the ${pct}% change happens every ${k} ${unit}s.`,
      steps: ["Find how much t must grow for the exponent to grow by 1", "Read the percent change from the base"], value: right };
  },
},
{
  id: "P.nlf.exp-spr", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"], tags: ["exponential", "evaluate"],
  gen(r, d) {
    const A = r.pick([2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 50, 100]), b = r.pick([2, 3, 4, 5]), t = r.int(2, d === "H" ? 4 : 3);
    const v = A * b ** t;
    if (String(v).length > 5) return this.gen(r, d);   // SPR answers fit 5 characters
    if (d === "M") {
      const fn = r.pick(["f", "g", "h", "p"]), x = r.pick(["x", "t", "n"]);
      return { stem: `${m(`${fn}(${x}) = ${A}(${b})^{${x}}`)}<br>${r.pick(["What is the value of", "For the function defined above, what is"])} ${m(`${fn}(${t})`)}?`, accepted: [String(v)], value: v,
        expl: `${m(`${A} \\cdot ${b}^{${t}} = ${A} \\cdot ${b ** t} = ${v}`)}.`, steps: ["Evaluate the power first", "Multiply by the initial value"] };
    }
    // H: f(x) = a*b^x with f(0) and f(1) given; find f(t)
    return { stem: `For the exponential function ${m("f")}, ${m(`f(0) = ${A}`)} and ${m(`f(1) = ${A * b}`)}. If ${m("f(x) = ab^{x}")}, where ${m("a")} and ${m("b")} are constants, what is the value of ${m(`f(${t})`)}?`,
      accepted: [String(v)], value: v, expl: `${m(`a = f(0) = ${A}`)}; ${m(`b = \\frac{f(1)}{f(0)} = ${b}`)}; ${m(`f(${t}) = ${A}(${b})^{${t}} = ${v}`)}.`,
      steps: ["Use f(0) to get a", "Use f(1)/f(0) to get b", "Evaluate f at the new input"] };
  },
},
{
  id: "P.nlf.shift", skill: "P.nlf", fmt: "mcq", diffs: ["H"], tags: ["transformation", "composition"],
  gen(r) {
    const a = r.pick([1, 2, 3]), b = r.nonzero(-6, 6), c = r.nonzero(-9, 9), s = r.nonzero(-5, 5), u = r.nonzero(-7, 7);
    // g(x) = f(x - s) + u, f(x) = ax^2 + bx + c  -> expand
    const G = [a, b - 2 * a * s, a * s * s - b * s + c + u];
    const wrongS = [a, b + 2 * a * s, a * s * s + b * s + c + u];        // shifted the wrong way
    const wrongU = [a, b - 2 * a * s, a * s * s - b * s + c - u];
    const wrongN = [a, b, c + u - s];
    return { stem: `${m(`f(x) = ${poly([a, b, c])}`)}<br>The function ${m("g")} is defined by ${m(`g(x) = f(x ${sg(-s)}) ${sg(u)}`)}. Which equation defines ${m("g")}?`,
      ...mcq(m(`g(x) = ${poly(G)}`), distract(poly(G), [[poly(wrongS), "shifted the opposite way"], [poly(wrongU), "subtracted the vertical shift"], [poly(wrongN), "added the shift to the constant only"], [poly([a, b - 2 * a * s, c + u]), "forgot to square (x - s) fully"],
        [poly([a, b - 2 * a * s, a * s * s + b * s + c + u]), "sign error on the bx term after substituting"], [poly([a, b - a * s, a * s * s - b * s + c + u]), "expanded (x - s)^2 without doubling the middle term"],
        [poly([a, b, c - a * s * s + u]), "shifted only the constant term"], [poly([a, b - 2 * a * s, -a * s * s - b * s + c + u]), "squared the shift with the wrong sign"]], (x) => x).map(([v, w]) => [m(`g(x) = ${v}`), w])),
      expl: `Replace ${m("x")} with ${m(`(x ${sg(-s)})`)}, expand, then add ${u}: ${m(`g(x) = ${poly(G)}`)}.`,
      steps: ["Substitute (x - s) for every x", "Expand the square", "Add the vertical shift and combine"], value: m(`g(x) = ${poly(G)}`) };
  },
},
...more,
...GAPS2C,
...P_NLF,
...P4_NLF,
];
