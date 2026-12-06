// Nonlinear equations in one variable and systems. Survey patterns: solve a factorable quadratic (positive
// solution / sum of solutions); discriminant: number of solutions or constant for exactly one solution;
// radical and rational equations (extraneous roots); line-parabola system intersections (H); absolute value.
import { m, distract, mcq, fr, ftex, fstr } from "./lib.js";
import { poly, fac, pmul, sg } from "./alg.js";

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
    const wrong = distract(k, [[fr(b, 2), "used b/2 without squaring"], [fr(-kNum, kDen), "sign error"], [fr(b * b, 1), "forgot to divide by 4a"], [fr(b * b, 2 * a), "divided by 2a"]], 3, fstr);
    return { stem: `In the equation ${m(`${poly([a, b, 0]).replace(/ \+ 0$/, "")} + k = 0`)}, ${m("k")} is a constant. If the equation has exactly one real solution, what is the value of ${m("k")}?`,
      ...mcq(m(ftex(k)), wrong.map(([v, w]) => [m(ftex(v)), w])), expl: `Exactly one solution means ${m(`b^{2} - 4ak = 0`)}: ${m(`${b * b} - ${4 * a}k = 0`)}, so ${m(`k = ${ftex(k)}`)}.`,
      steps: ["Set the discriminant equal to 0", "Solve for k"], value: k[0] / k[1] };
  },
},
{
  id: "P.nle.radical", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["radical", "extraneous"],
  gen(r, d) {
    if (d === "M") { // sqrt(x + a) = b
      const b = r.int(2, 9), a = r.nonzero(-10, 10), x = b * b - a;
      const wrong = distract(x, [[b - a, "forgot to square"], [b * b + a, "sign error"], [2 * b - a, "doubled instead of squaring"], [x + 1, "arithmetic slip"], [x - 1, "arithmetic slip"], [x + 2, "arithmetic slip"]]);
      return { stem: `What value of ${m("x")} satisfies ${m(`\\sqrt{x ${sg(a)}} = ${b}`)}?`, ...mcq(m(x), wrong.map(([v, w]) => [m(v), w])),
        expl: `Square both sides: ${m(`x ${sg(a)} = ${b * b}`)}, so ${m(`x = ${x}`)}.`, steps: ["Square both sides", "Solve the linear equation", "Check"], value: x };
    }
    // H: sqrt(x + c) = x - k with one extraneous root
    // choose roots: real root R > k, extraneous E < k; (x-k)^2 = x + c  -> x^2 - (2k+1)x + k^2 - c = 0, roots R,E with R+E = 2k+1
    const k = r.int(1, 6), R = k + r.int(1, 6), E = 2 * k + 1 - R, c = R * E - k * k; void c;
    const cc = k * k - R * E;  // x^2 -(2k+1)x + (k^2 - cc) ... recompute: product R*E = k^2 - c => c = k^2 - R*E
    const C = k * k - R * E;
    const ch = [`${R}`, `${E}`, `${R} and ${E}`, "There is no solution."];
    void cc;
    return { stem: `What are all the solutions to ${m(`\\sqrt{x ${sg(C)}} = x - ${k}`)}?`, choices: ch.map((t, i) => (i < 3 ? t.split(" and ").map((z) => m(z)).join(" and ") : t)), answer: 0,
      mistakes: { 1: "kept the extraneous root", 2: "didn't check for extraneous roots", 3: "rejected the valid root" },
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
        ...mcq(m(Math.max(p, q)), distract(Math.max(p, q), [[-Math.max(p, q), "sign error"], [Math.min(p, q), "picked the smaller root"], [p + q, "added the roots"], [Math.max(p, q) + 1, "arithmetic slip"], [Math.max(p, q) - 2, "arithmetic slip"], [Math.max(p, q) + 3, "arithmetic slip"], [Math.max(p, q) - 4, "arithmetic slip"]]).map(([v, w]) => [m(v), w])),
        expl: `Set equal: ${m(`${poly([1, b - M, c - N])} = 0`)} = ${m(`${fac(1, -p)}${fac(1, -q)}`)}, so ${m(`x = ${p}`)} or ${m(`x = ${q}`)}.`,
        steps: ["Set the two expressions for y equal", "Move to one side and factor", "Pick the greater root"], value: Math.max(p, q) };
    }
    const wrong = distract(hi, [[Math.max(p, q), "gave the x-coordinate"], [lo, "picked the other point"], [hi + M, "arithmetic slip"], [-hi, "sign error"], [hi + 1, "arithmetic slip"], [hi - 1, "arithmetic slip"], [hi + 2, "arithmetic slip"]]);
    return { stem: `$\\begin{aligned} y &= ${poly([1, b, c])} \\\\ y &= ${poly([M, N])} \\end{aligned}$<br>The graphs of the given equations intersect at two points. What is the greater of the two ${m("y")}-coordinates?`,
      ...mcq(m(hi), wrong.map(([v, w]) => [m(v), w])),
      expl: `Set equal and factor: ${m(`${fac(1, -p)}${fac(1, -q)} = 0`)}. Then ${m(`y = ${M}x ${sg(N)}`)} gives ${m(vals[0])} and ${m(vals[1])}; the greater is ${hi}.`,
      steps: ["Set the equations equal", "Factor to find both x-values", "Substitute into the line", "Compare the y-values"], value: hi };
  },
},
{
  id: "P.nle.abs", skill: "P.nle", fmt: "spr", diffs: ["E", "M"], tags: ["absolute-value"],
  gen(r, d) {
    const a = r.nonzero(-9, 9), b = r.int(2, 12);
    const s1 = b - a, s2 = -b - a;
    if (d === "E") return { stem: `${m(`|x ${sg(a)}| = ${b}`)}<br>What is the greater solution to the given equation?`, accepted: [String(Math.max(s1, s2))], value: Math.max(s1, s2),
      expl: `${m(`x ${sg(a)} = ${b}`)} or ${m(`x ${sg(a)} = -${b}`)}: ${m(`x = ${s1}`)} or ${m(`x = ${s2}`)}.`, steps: ["Split into two cases (±)", "Solve each case"] };
    return { stem: `${m(`|x ${sg(a)}| = ${b}`)}<br>What is the sum of the solutions to the given equation?`, accepted: [String(s1 + s2)], value: s1 + s2,
      expl: `Solutions ${s1} and ${s2}; sum ${m(`= ${s1 + s2}`)}.`, steps: ["Split into two cases (±)", "Solve each case", "Add"] };
  },
},
];
