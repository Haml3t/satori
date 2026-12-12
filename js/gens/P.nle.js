// Nonlinear equations in one variable and systems. Survey patterns: solve a factorable quadratic (positive
// solution / sum of solutions); discriminant: number of solutions or constant for exactly one solution;
// radical and rational equations (extraneous roots); line-parabola system intersections (H); absolute value.
import { m, distract, mcq, fr, ftex, fstr, coef } from "./lib.js";
import { poly, fac, pmul, sg } from "./alg.js";
import more from "./P.nle.more.js";
import { P_NLE } from "./gaps3-hp.js";
import { P4_NLE } from "./gaps4-p.js";
import { NLE2 } from "./gaps2-b.js";   // rational / factored-polynomial gap templates

export default [
{
  id: "P.nle.quad-solve", skill: "P.nle", fmt: "spr", diffs: ["E", "M", "H"], tags: ["quadratic", "factor"],
  gen(r, d) {
    let p = r.int(1, 12), q = -r.int(1, 12); if (p === -q) p += 1;   // roots p > 0, q < 0
    if (d === "E") {
      const P = pmul([1, -p], [1, -q]);
      return { stem: `${m(`${poly(P)} = 0`)}<br>What is the positive solution to the given equation?`, accepted: [String(p)], value: p,
        expl: `Factor: ${m(`${fac(1, -p)}${fac(1, -q)} = 0`)}, so ${m(`x = ${p}`)} or ${m(`x = ${q}`)}. The positive solution is ${p}.`,
        steps: ["Factor the quadratic", "Set each factor equal to zero", "Pick the positive root"] };
    }
    if (d === "M") { // sum of solutions with leading coefficient
      const a = r.pick([2, 3, 4]), s = r.nonzero(-9, 9), t = r.nonzero(-9, 9);
      const P = pmul([a, -s], [1, -t]);          // roots s/a and t
      const sum = fr(s + a * t, a);
      return { stem: `What is the sum of the solutions to ${m(`${poly(P)} = 0`)}?`, accepted: [fstr(sum)], value: sum[0] / sum[1],
        expl: `Sum of solutions ${m(`= -\\frac{b}{a} = ${ftex(fr(-P[1], P[0]))}`)}.`, steps: ["Identify a and b", "Use sum = -b/a (or factor and add the roots)"] };
    }
    // H: equation needs rearranging first: x^2 = kx + c, then answer = product or larger root difference
    const P = pmul([1, -p], [1, -q]);
    const k = -P[1], c = -P[2];
    return { stem: `${m(`x^{2} = ${poly([k, c])}`)}<br>If ${m("a")} and ${m("b")} are the solutions to the given equation and ${m("a > b")}, what is the value of ${m("a - b")}?`,
      accepted: [String(p - q)], value: p - q, expl: `${m(`${poly(P)} = 0`)} factors as ${m(`${fac(1, -p)}${fac(1, -q)}`)}, so ${m(`a = ${p}`)}, ${m(`b = ${q}`)}, ${m(`a - b = ${p - q}`)}.`,
      steps: ["Move every term to one side", "Factor", "Find both roots", "Subtract"] };
  },
},
{
  id: "P.nle.discriminant", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["discriminant", "number-of-solutions"],
  gen(r, d) {
    if (d === "M" && r.next() < 0.5) {
      // which equation has exactly one / no real solution(s)? (choices are equations; each wrong one a named misread)
      const want = r.pick(["one", "none"]), h = r.int(2, 9), a = r.pick([1, 1, 2, 3]);
      const B = -2 * a * h, C1 = a * h * h;                       // a x^2 + Bx + C1 has one solution
      const right = want === "one" ? `${poly([a, B, C1])} = 0` : `${poly([a, B, C1 + a * r.int(1, 5)])} = 0`;
      const cands = [
        [`${poly([a, B, -C1])} = 0`, "negative constant: discriminant is positive (two solutions)"],
        [`${poly([a, -B, -C1])} = 0`, "flipped both signs: still two solutions"],
        [`${poly([a, 0, -C1])} = 0`, "difference of squares has two solutions"],
        [`${poly([a, B, 0])} = 0`, "no constant term: x = 0 is one of two solutions"],
        [want === "one" ? `${poly([a, B, C1 + a])} = 0` : `${poly([a, B, C1])} = 0`, want === "one" ? "a constant slightly too large gives no real solution" : "a perfect square trinomial has exactly one solution"],
        [`${poly([a, B, C1 - a])} = 0`, "a constant slightly too small gives two solutions"],
      ];
      return { stem: `Which of the following equations has ${want === "one" ? "exactly one distinct real solution" : "no real solutions"}?`,
        ...mcq(m(right), distract(right, cands, (z) => z).map(([e, w]) => [m(e), w])),
        expl: `Check ${m("b^{2} - 4ac")}: it must be ${want === "one" ? "0" : "negative"}. For ${m(right)}, it is ${want === "one" ? "0" : "negative"}.`,
        steps: ["Compute b² - 4ac for each choice", want === "one" ? "Pick the one equal to 0" : "Pick the negative one"], value: m(right) };
    }
    if (d === "M") {
      const kind = r.pick([0, 1, 2]);
      const a = r.pick([1, 2, 3]), b = r.nonzero(-10, 10);
      let c;
      const disc0 = b * b / (4 * a);
      if (kind === 1 && Number.isInteger(disc0)) c = disc0; else if (kind === 0) c = Math.floor(disc0) + r.int(1, 6); else c = Math.ceil(disc0) - r.int(1, 8);
      if (c === 0) c = -1;
      const D = b * b - 4 * a * c, n = D > 0 ? 2 : D === 0 ? 1 : 0;
      const ch = ["Exactly two distinct real solutions", "Exactly one real solution", "No real solutions", "Infinitely many real solutions"];
      const right = n === 2 ? 0 : n === 1 ? 1 : 2;
      const order = [right, ...[0, 1, 2, 3].filter((i) => i !== right)];
      return { stem: `How many distinct real solutions does the equation ${m(`${poly([a, b, c])} = 0`)} have?`, choices: order.map((i) => ch[i]), answer: 0,
        mistakes: Object.fromEntries(order.slice(1).map((i, j) => [j + 1, i === 3 ? "confused with a linear identity" : "discriminant sign error"])),
        expl: `Discriminant ${m(`b^{2} - 4ac = ${b * b} - (${4 * a * c}) = ${D}`)}, which is ${D > 0 ? "positive: two" : D === 0 ? "zero: one" : "negative: no real"} solution${n === 1 ? "" : "s"}.`,
        steps: ["Identify a, b, c", "Compute b² - 4ac", "Read the sign"], value: ch[right] };
    }
    // H: constant k making exactly one solution: x^2 + bx + k = 0 -> k = b^2/4 ; b even
    const b = 2 * r.nonzero(-9, 9), a = r.pick([1, 1, 2]);
    const kNum = b * b, kDen = 4 * a, k = fr(kNum, kDen);
    const wrong = distract(k, [[fr(b, 2), "used b/2 without squaring"], [fr(-kNum, kDen), "sign error"], [fr(b * b, 1), "forgot to divide by 4a"], [fr(b * b, 2 * a), "divided by 2a"],
      [fr(b * b, 4), "ignored the leading coefficient"], [fr(-b, 2 * a), "found the vertex x-value instead"], [fr(Math.abs(b), 2), "took half of b"], [fr(b * b * a, 4), "multiplied by a instead of dividing"], [fr(b), "set k equal to b"], [fr(-b * b, 4), "sign error and ignored a"]], fstr);
    return { stem: `The equation ${m(`${poly([a, b, 0]).replace(/ \+ 0$/, "")} + k = 0`)} has only one real solution for exactly one value of the constant ${m("k")}. What is that value?`,
      ...mcq(m(ftex(k)), wrong.map(([v, w]) => [m(ftex(v)), w])), expl: `Exactly one solution means ${m(`b^{2} - 4ak = 0`)}: ${m(`${b * b} - ${4 * a}k = 0`)}, so ${m(`k = ${ftex(k)}`)}.`,
      steps: ["Set the discriminant equal to 0", "Solve for k"], value: k[0] / k[1] };
  },
},
{
  id: "P.nle.radical", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["radical", "extraneous"],
  gen(r, d) {
    if (d === "M") { // sqrt(x + a) = b
      const b = r.int(2, 9), a = r.nonzero(-10, 10), x = b * b - a;
      const wrong = distract(x, [[b - a, "forgot to square"], [b * b + a, "sign error"], [2 * b - a, "doubled instead of squaring"], [b * b, "squared but forgot to undo the constant"], [b * b * b - a, "cubed instead of squaring"],
        [(b - a) * (b - a), "moved the constant before squaring"], [Math.sqrt(b) === Math.round(Math.sqrt(b)) ? Math.sqrt(b) - a : null, "took the square root instead of squaring"], [x + 1, "arithmetic slip"]]);
      return { stem: `What value of ${m("x")} satisfies ${m(`\\sqrt{x ${sg(a)}} = ${b}`)}?`, ...mcq(m(x), wrong.map(([v, w]) => [m(v), w])),
        expl: `Square both sides: ${m(`x ${sg(a)} = ${b * b}`)}, so ${m(`x = ${x}`)}.`, steps: ["Square both sides", "Solve the linear equation", "Check"], value: x };
    }
    // H: sqrt(x + c) = x - k with one extraneous root
    // choose roots: real root R > k, extraneous E < k; (x-k)^2 = x + c  -> x^2 - (2k+1)x + k^2 - c = 0, roots R,E with R+E = 2k+1
    // R >= k + 2 keeps E < k: E = k would make the right side 0 at x = E, a REAL second solution (sqrt 0 = 0)
    const k = r.int(1, 6), R = k + r.int(2, 7), E = 2 * k + 1 - R, c = R * E - k * k; void c;
    const cc = k * k - R * E;  // x^2 -(2k+1)x + (k^2 - cc) ... recompute: product R*E = k^2 - c => c = k^2 - R*E
    const C = k * k - R * E;
    void cc;
    if (C === 0 || E === 0) return this.gen(r, d);   // no "sqrt(x + 0)" or "... + 0 = 0"
    const both = (u, v) => `${m(u)} and ${m(v)}`;
    const wrongH = distract(m(String(R)), [[m(String(E)), "kept the extraneous root and rejected the valid one"], [both(R, E), "didn't check for extraneous roots"],
      ["There is no solution.", "rejected the valid root too"], [m(String(-R)), "sign error solving the quadratic"], [both(-R, -E), "sign errors when factoring"],
      [m(String(k)), "set the right side equal to 0"], [m(String(k * k - C)), "squared the right side as x² − k² (forgot the middle term)"]], (z) => z);
    return { stem: `What are all the solutions to ${m(`\\sqrt{x ${sg(C)}} = x - ${k}`)}?`, ...mcq(m(String(R)), wrongH),
      expl: `Square: ${m(`x ${sg(C)} = x^{2} - ${2 * k}x + ${k * k}`)}, so ${m(`x^{2} - ${2 * k + 1}x ${sg(k * k - C)} = 0`)}, roots ${R} and ${E}. Check: ${m(`x = ${E}`)} makes the right side negative, so it's extraneous.`,
      steps: ["Square both sides", "Solve the quadratic", "Check each root in the original equation"], value: m(String(R)) };
  },
},
{
  id: "P.nle.system", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["system", "parabola", "line"],
  gen(r, d) {
    // y = x^2 + bx + c and y = mx + n intersect at roots p,q of x^2 + (b-m)x + (c-n) = 0
    const p = r.nonzero(-6, 6); let q = r.nonzero(-6, 6); if (q === p) q = -p || 3;
    const M = r.nonzero(-4, 5), N = r.int(-8, 8);
    const b = M - (p + q), c = N + p * q;
    const ask = d === "M" ? "x" : "y";
    const vals = ask === "x" ? [p, q] : [M * p + N, M * q + N];
    const lo = Math.min(...vals), hi = Math.max(...vals);
    if (d === "M") {
      const wrong = distract(hi, [[-hi, "sign error"], [lo === hi ? hi + 1 : lo, "picked the other intersection"], [p + q, "added the roots"], [hi + 1, "arithmetic slip"], [hi - 1, "arithmetic slip"]]);
      return { stem: `$\\begin{aligned} y &= ${poly([1, b, c])} \\\\ y &= ${poly([M, N])} \\end{aligned}$<br>The graphs of the equations in the given system intersect at two points. What is the greater of the two ${m("x")}-coordinates?`,
        ...mcq(m(Math.max(p, q)), distract(Math.max(p, q), [[-Math.max(p, q), "sign error (took the root's opposite from the factor)"], [Math.min(p, q), "picked the smaller root"], [p + q, "added the roots"], [-Math.min(p, q), "took the signs from the factors"],
          [M * Math.max(p, q) + N, "gave the y-coordinate instead"], [p * q, "multiplied the roots"], [Math.max(-b, b), "read a coefficient of the parabola as the root"], [Math.max(p, q) + 1, "arithmetic slip"]]).map(([v, w]) => [m(v), w])),
        expl: `Set equal: ${m(`${poly([1, b - M, c - N])} = 0`)} = ${m(`${fac(1, -p)}${fac(1, -q)}`)}, so ${m(`x = ${p}`)} or ${m(`x = ${q}`)}.`,
        steps: ["Set the two expressions for y equal", "Move to one side and factor", "Pick the greater root"], value: Math.max(p, q) };
    }
    const wrong = distract(hi, [[Math.max(p, q), "gave the x-coordinate"], [lo, "picked the other point"], [-hi, "sign error"], [Math.max(M * -p + N, M * -q + N), "used the opposite x-values (signs from the factors)"],
      [Math.max(p * p + b * p + c - 2 * b * p, q * q + b * q + c - 2 * b * q), "sign error on bx when substituting into the parabola"], [N, "gave the line's y-intercept"], [c, "gave the parabola's y-intercept"], [hi + M, "arithmetic slip"], [hi + 1, "arithmetic slip"]]);
    return { stem: `$\\begin{aligned} y &= ${poly([1, b, c])} \\\\ y &= ${poly([M, N])} \\end{aligned}$<br>The graphs of the given equations intersect at two points. What is the greater of the two ${m("y")}-coordinates?`,
      ...mcq(m(hi), wrong.map(([v, w]) => [m(v), w])),
      expl: `Set equal and factor: ${m(`${fac(1, -p)}${fac(1, -q)} = 0`)}. Then ${m(`y = ${coef(M)} ${sg(N)}`)} gives ${m(vals[0])} and ${m(vals[1])}; the greater is ${hi}.`,
      steps: ["Set the equations equal", "Factor to find both x-values", "Substitute into the line", "Compare the y-values"], value: hi };
  },
},
{
  id: "P.nle.abs", skill: "P.nle", fmt: "spr", diffs: ["E", "M", "H"], tags: ["absolute-value"],
  gen(r, d) {
    const a = r.nonzero(-9, 9), b = r.int(2, 12);
    const s1 = b - a, s2 = -b - a;
    if (d === "E") return { stem: `${m(`|x ${sg(a)}| = ${b}`)}<br>What is the greater solution to the given equation?`, accepted: [String(Math.max(s1, s2))], value: Math.max(s1, s2),
      expl: `${m(`x ${sg(a)} = ${b}`)} or ${m(`x ${sg(a)} = -${b}`)}: ${m(`x = ${s1}`)} or ${m(`x = ${s2}`)}.`, steps: ["Split into two cases (±)", "Solve each case"] };
    if (d === "H") {
      // official H: a coefficient inside, |px + q| = b, sum of solutions -2q/p (often a fraction)
      const p = r.pick([2, 3, 4, 5, 6, -2, -3, -5]), q = r.nonzero(-20, 20), bb = r.int(3, 40);
      const sum = fr(-2 * q, p), t1 = fr(bb - q, p), t2 = fr(-bb - q, p);
      const acc = [fstr(sum)]; if (sum[1] !== 1 && [2, 4, 5].includes(sum[1])) acc.push(String(sum[0] / sum[1]));
      return { stem: `${m(`|${coef(p)} ${sg(q)}| = ${bb}`)}<br>What is the sum of the solutions to the given equation?`, accepted: acc, value: sum[0] / sum[1],
        expl: `${m(`${coef(p)} ${sg(q)} = ${bb}`)} gives ${m(`x = ${ftex(t1)}`)}; ${m(`${coef(p)} ${sg(q)} = -${bb}`)} gives ${m(`x = ${ftex(t2)}`)}. The sum is ${m(ftex(sum))}.`,
        steps: ["Split into two cases (±)", "Solve each case", "Add the solutions"] };
    }
    return { stem: `${m(`|x ${sg(a)}| = ${b}`)}<br>What is the sum of the solutions to the given equation?`, accepted: [String(s1 + s2)], value: s1 + s2,
      expl: `Solutions ${s1} and ${s2}; sum ${m(`= ${s1 + s2}`)}.`, steps: ["Split into two cases (±)", "Solve each case", "Add"] };
  },
},
...more,
...NLE2,
...P_NLE,
...P4_NLE,
];
