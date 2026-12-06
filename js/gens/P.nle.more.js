// P.nle coverage-gap templates (imported by P.nle.js): line/parabola systems from a graph; systems and quadratics
// with a constant (tangent line -> b, no real solutions -> largest integer q, two intersections -> possible c).
import { m, distract, mcq, fr, ftex, fstr } from "./lib.js";
import { poly, fac, pmul, sg } from "./alg.js";
import { plane, win } from "./graph.js";

export default [
{
  id: "P.nle.graph", skill: "P.nle", fmt: "mcq", diffs: ["E", "M"], tags: ["graph", "system", "parabola", "line"],
  gen(r, d) {
    // parabola y = a(x - p)(x - q) + L(x) style: build so intersections are lattice points (x1, y1), (x2, y2)
    const x1 = r.int(-4, 0), x2 = x1 + r.int(2, 5), M = r.nonzero(-2, 2), N = r.int(-3, 3), a = r.pick([1, -1]);
    const line = (x) => M * x + N, par = (x) => a * (x - x1) * (x - x2) + line(x);
    const P1 = [x1, line(x1)], P2 = [x2, line(x2)];
    const h = (x1 + x2 - M / a) / 2; void h;
    const w = win([P1, P2, [(x1 + x2) / 2, par((x1 + x2) / 2)]], { pad: 2, min: 10 });
    const fig = plane({ ...w, curves: [{ f: par }, { f: line }] });
    if (d === "E") {
      const right = `(${P2[0]}, ${P2[1]})`;
      const vtx = [(x1 + x2 - M / a) / 2]; void vtx;
      const wrong = distract(right, [[`(${P2[1]}, ${P2[0]})`, "swapped the coordinates"], [`(0, ${N})`, "picked the line's y-intercept"], [`(0, ${par(0)})`, "picked the parabola's y-intercept"],
        [`(${-P2[0]}, ${P2[1]})`, "misread the sign of x"], [`(${P2[0]}, 0)`, "dropped the point to the x-axis"], [`(${P2[0]}, ${-P2[1]})`, "misread the sign of y"],
        [`(${P1[0]}, ${P1[1]})`, "picked the other intersection (x not greater)"], [`(${P2[0]}, ${par(P2[0] + 1)})`, "read the parabola one unit off the intersection"], [`(${x1 + x2}, 0)`, "added the x-coordinates"], [`(${P2[0] + 1}, ${line(P2[0] + 1)})`, "picked a point on the line only"]], (z) => z);
      return { passage: fig, stem: `The graphs of a linear equation and a quadratic equation are shown in the ${m("xy")}-plane. Which point is a solution to the system of these two equations, and has an ${m("x")}-coordinate greater than ${x1}?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `Solutions of a system are the intersection points: ${m(`(${P1[0]}, ${P1[1]})`)} and ${m(right)}. The one with the greater ${m("x")} is ${m(right)}.`,
        steps: ["Find where the graphs cross", "Pick the intersection that fits the condition"], value: m(right) };
    }
    // M: how many solutions does a system have when the line is moved (y = k horizontal line vs parabola)?
    const vx = x1 + 0; void vx;
    const ys = [P1[1], P2[1]];
    const right = `${P1[0] + P2[0]}`;
    const wrong = distract(right, [[`${P1[1] + P2[1]}`, "added the y-coordinates"], [`${P1[0] * P2[0]}`, "multiplied the x-coordinates"], [`${-(P1[0] + P2[0])}`, "sign error"],
      [`${P2[0]}`, "used only one intersection"], [`${P2[0] - P1[0]}`, "subtracted the x-coordinates"], [`${Math.max(...ys)}`, "gave a y-coordinate"],
      [`${P1[0]}`, "used only the other intersection"], [`${P1[0] + P2[0] + P1[1] + P2[1]}`, "added all four coordinates"], [`${P1[0] + P2[1]}`, "added a + d instead of a + c"], [`${P1[1] + P2[0]}`, "added b + c instead of a + c"], [`${P1[0] + P2[0] + 1}`, "misread an x-coordinate by one unit"]], (z) => z);
    return { passage: fig, stem: `The graphs of a line and a parabola are shown in the ${m("xy")}-plane. If ${m("(a, b)")} and ${m("(c, d)")} are the solutions to the system of their equations, what is the value of ${m("a + c")}?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `The graphs intersect at ${m(`(${P1[0]}, ${P1[1]})`)} and ${m(`(${P2[0]}, ${P2[1]})`)}, so ${m(`a + c = ${P1[0]} + (${P2[0]}) = ${right}`)}.`,
      steps: ["Read both intersection points", "Add the x-coordinates"], value: m(right) };
  },
},
{
  id: "P.nle.param", skill: "P.nle", fmt: "mcq", diffs: ["H"], tags: ["discriminant", "tangent", "parameter"],
  gen(r) {
    const kind = r.pick(["tangent", "noreal", "two"]);
    if (kind === "tangent") {
      // y = x^2 + p x + q and y = mx + b meet at exactly one point: b = q - (p - m)^2 / 4
      const p = r.int(-8, 8), m0 = r.nonzero(-6, 6); let dpm = p - m0; if (dpm % 2) { dpm += 1; } if (dpm === 0) dpm = r.pick([2, -2, 4, -4]);
      const P = m0 + dpm, q = r.int(-10, 12), b = q - (dpm * dpm) / 4;
      const wrong = distract(b, [[q + (dpm * dpm) / 4, "sign error solving for b"], [q - dpm * dpm, "forgot to divide by 4"], [q - dpm / 2, "used half the coefficient without squaring"],
        [q - (P * P) / 4, "ignored the line's slope in the x-coefficient"], [-b, "sign error"], [q, "set b equal to the parabola's constant"], [q - (dpm * dpm) / 2, "divided by 2 instead of 4"], [q - (P * P - m0 * m0) / 4, "subtracted the squares instead of squaring the difference"], [(dpm * dpm) / 4 - q, "moved q to the wrong side"], [b + m0, "added the slope to the answer"]].filter(([x]) => Number.isInteger(x)));
      return { stem: `$\\begin{aligned} y &= ${poly([1, P, q])} \\\\ y &= ${m0 === 1 ? "" : m0 === -1 ? "-" : m0}x + b \\end{aligned}$<br>In the given system, ${m("b")} is a constant. If the system has exactly one distinct real solution, what is the value of ${m("b")}?`,
        ...mcq(m(b), wrong.map(([v, w]) => [m(v), w])),
        expl: `Set equal: ${m(`${poly([1, dpm, q])} - b = 0`)}${dpm ? "" : ""}. One solution means discriminant 0: ${m(`(${dpm})^{2} - 4(${q} - b) = 0`)}, so ${m(`b = ${q} - \\frac{${dpm * dpm}}{4} = ${b}`)}.`,
        steps: ["Set the two expressions for y equal", "Move everything to one side", "Set the discriminant equal to 0", "Solve for b"], value: b };
    }
    if (kind === "noreal") {
      // r^2 + q r + C = 0 with no real solutions (written as r^2 + qr = s r - C): largest integer q
      const s = r.int(-6, 6), C = r.pick([5, 7, 10, 12, 18, 20, 23, 30, 40, 55]);
      // (q - s)^2 < 4C -> q < s + 2 sqrt(C)
      const bound = s + 2 * Math.sqrt(C); const ans = Math.ceil(bound) - 1;
      const wrong = distract(ans, [[Math.floor(2 * Math.sqrt(C)) + (Number.isInteger(2 * Math.sqrt(C)) ? -1 : 0), "ignored the term on the right side"], [ans + 1, "allowed the discriminant to equal 0"], [Math.floor(Math.sqrt(C)) + s, "used √C instead of 2√C"],
        [Math.floor(s - 2 * Math.sqrt(C)) + 1, "gave the smallest integer instead"], [Math.floor(Math.sqrt(4 * C + s * s)), "added s² inside the root"], [Math.ceil(-bound) + 1, "sign error moving the right side"], [Math.ceil(s + Math.sqrt(4 * C)) , "rounded the bound up"], [Math.ceil(2 * Math.sqrt(C)) - 1 - s, "subtracted s instead of adding it"], [4 * C, "used 4C as the bound"], [C + s, "used C as the bound"]]);
      const qs = s === 0 ? "q" : `(q ${sg(-s)})`;
      return { stem: `${m(`x^{2} + qx = ${poly([s, -C])}`)}<br>In the given equation, ${m("q")} is an integer constant. If the equation has no real solutions, what is the greatest possible value of ${m("q")}?`,
        ...mcq(m(ans), wrong.map(([v, w]) => [m(v), w])),
        expl: `Rewrite: ${m(`x^{2} + ${qs}x + ${C} = 0`)}. No real solutions: ${m(`${qs}^{2} - ${4 * C} < 0`)}, so ${m(`|${qs.replace(/^\(|\)$/g, "")}| < 2\\sqrt{${C}} \\approx ${(2 * Math.sqrt(C)).toFixed(2)}`)}. The greatest integer ${m("q")} is ${ans}.`,
        steps: ["Move all terms to one side", "Write the discriminant", "Require it to be negative", "Pick the greatest integer"], value: ans };
    }
    // two: y = x^2 - k and y = x + c ... "which could be the value of c" (two intersections) -> c > -k - 1/4
    const k = r.int(2, 12), thr = fr(-4 * k - 1, 4); // need c > -k - 1/4
    const good = -k + r.int(0, 6), bad = [-k - 1, -k - 2 - r.int(0, 3), -k - 5 - r.int(0, 4)];
    const right = `${good}`;
    const wrong = distract(right, [[`${bad[0]}`, "rounded the threshold -k - 1/4 down to a whole number (the line misses the parabola)"], [`${bad[1]}`, "reversed the inequality (picked c below the threshold)"], [`${bad[2]}`, "set the discriminant negative instead of positive"],
      [`${-k - 3}`, "assumed any negative c works"], [`${-2 * k}`, "doubled k"], [`${-k * k}`, "squared k"], [`${-4 * k - 1}`, "solved 1 + 4k + c > 0 (forgot to multiply c by 4) the wrong way"], [`${-k - 10}`, "thought a lower line always crosses an upward parabola twice"]].filter(([v]) => +v < thr[0] / thr[1]), (z) => z);
    return { stem: `$\\begin{aligned} y &= x^{2} - ${k} \\\\ y &= x + c \\end{aligned}$<br>In the given system, ${m("c")} is a constant. The graphs of the equations intersect at exactly two points. Which of the following could be the value of ${m("c")}?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
      expl: `${m(`x^{2} - x - (${k} + c) = 0`)} needs a positive discriminant: ${m(`1 + 4(${k} + c) > 0`)}, so ${m(`c > ${ftex(thr)}`)}. Only ${right} works.`,
      steps: ["Set the expressions equal", "Write the discriminant", "Two intersections: discriminant > 0", "Test the choices"], value: good };
  },
},
];
void fac; void pmul; void fstr;
