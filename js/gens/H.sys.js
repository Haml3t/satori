// Systems of two linear equations. Survey patterns: one equation already solved (E); substitution/
// elimination for x, y or x+y (M); word problems (wire cut, two prices); infinitely many / no solution
// constants (H).
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, money } from "./lib.js";
const sys = (e1, e2) => `$\\begin{aligned} ${e1} \\\\ ${e2} \\end{aligned}$`;

export default [
{
  id: "H.sys.solve", skill: "H.sys", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["substitution", "elimination"],
  gen(r, d) {
    const x = r.nonzero(-8, 9), y = r.nonzero(-8, 9);
    let e1, e2, ask, ans, cands, steps;
    if (d === "E") {
      const b = r.nonzero(-9, 9), a = r.int(2, 6); // x = a? y = x + b
      e1 = `${a}x = ${a * x}`; e2 = `y = ${lin(1, y - x)}`;
      ask = "x + y"; ans = 2 * x + (y - x);
      cands = [[x, "stopped at x"], [y, "gave y only"], [x - y, "subtracted"], [ans + 1, "arithmetic slip"], [a * x + y, "used a·x instead of x"]];
      steps = ["Solve the one-variable equation", "Substitute into the other", "Add x + y"];
      void b;
    } else {
      let a1 = r.nonzero(-5, 6), b1 = r.nonzero(-5, 6), a2 = r.nonzero(-5, 6), b2 = r.nonzero(-5, 6);
      while (a1 * b2 - a2 * b1 === 0) b2 = r.nonzero(-5, 6);
      if (d === "M") { b1 = 1; a1 = -Math.abs(a1); e1 = `y = ${lin(-a1, a1 * x + y)}`; } // y = mx + c form
      else e1 = `${lin2(a1, b1)} = ${a1 * x + b1 * y}`;
      e2 = `${lin2(a2, b2)} = ${a2 * x + b2 * y}`;
      if (d === "M") e1 = `y = ${lin(-a1, y + a1 * x)}`;
      ask = r.pick(["x", "y", d === "H" ? "x + y" : "y"]);
      ans = ask === "x" ? x : ask === "y" ? y : x + y;
      cands = [[ask === "x" ? y : x, "gave the other variable"], [-ans, "sign error"], [ans + 1, "arithmetic slip"], [x - y, "subtracted instead of added"], [ans - 2, "arithmetic slip"], [ans + 2, "arithmetic slip"], [ans - 1, "arithmetic slip"]];
      steps = d === "M" ? ["Substitute the solved equation into the other", "Solve for one variable", "Back-substitute"]
        : ["Scale an equation to match a coefficient", "Add/subtract to eliminate a variable", "Solve, then back-substitute"];
    }
    const wrong = distract(ans, cands);
    return { stem: `${sys(e1, e2)}<br>The solution to the given system of equations is ${m("(x, y)")}. What is the value of ${m(ask)}?`,
      ...mcq(m(ans), wrong.map(([v, w]) => [m(v), w])), expl: `Solving gives ${m(`x = ${x}`)}, ${m(`y = ${y}`)}, so ${m(`${ask} = ${ans}`)}.`, steps, value: ans };
  },
},
{
  id: "H.sys.word", skill: "H.sys", fmt: "spr", diffs: ["M", "H"], tags: ["word-problem", "modeling"],
  gen(r, d) {
    if (d === "M") {
      const k = r.int(2, 5), c = r.int(2, 8), y = r.int(5, 25), x = k * y + c, L = x + y;
      return { stem: `A wire with a length of ${L} inches is cut into two parts. One part has a length of ${m("x")} inches, and the other part has a length of ${m("y")} inches. The value of ${m("x")} is ${c} more than ${k} times the value of ${m("y")}. What is the value of ${m("x")}?`,
        accepted: [String(x)], value: x, expl: `${m(`x + y = ${L}`)} and ${m(`x = ${k}y + ${c}`)}. Substitute: ${m(`${k + 1}y + ${c} = ${L}`)}, ${m(`y = ${y}`)}, ${m(`x = ${x}`)}.`,
        steps: ["Write both equations", "Substitute", "Solve for y", "Find x"] };
    }
    const p1 = r.int(2, 6), p2 = r.int(p1 + 1, 9), n1 = r.int(4, 20), n2 = r.int(4, 20), N = n1 + n2, T = p1 * n1 + p2 * n2;
    return { stem: `Laura spent ${money(T)} at a bake sale on a total of ${N} items. She bought tarts for ${money(p2)} each and muffins for ${money(p1)} each. How many tarts did she buy?`,
      accepted: [String(n2)], value: n2, expl: `${m(`t + u = ${N}`)}, ${m(`${p2}t + ${p1}u = ${T}`)}. Substitute ${m(`u = ${N} - t`)}: ${m(`${p2 - p1}t = ${T - p1 * N}`)}, ${m(`t = ${n2}`)}.`,
      steps: ["Write a count equation", "Write a cost equation", "Eliminate one variable", "Solve"] };
  },
},
{
  id: "H.sys.special", skill: "H.sys", fmt: "mcq", diffs: ["H"], tags: ["number-of-solutions", "constant"],
  gen(r) {
    // ax + by = c and (ka)x + (kb')y = c'  : find constant for no / infinite solutions
    let a = r.nonzero(-6, 7), b = r.nonzero(-6, 7); while (Math.abs(a) === Math.abs(b)) b = r.nonzero(-6, 7);
    const c = r.nonzero(-15, 15), k = r.pick([2, 3, 4, 5, -2, -3]);
    const kind = r.pick(["none", "inf"]);
    if (kind === "inf") {
      const ans = k * c;
      const wrong = distract(ans, [[c, "forgot to scale the constant"], [k * b, "scaled the wrong number"], [-ans, "sign error"], [ans + k, "arithmetic slip"], [ans + 1, "arithmetic slip"], [ans - 1, "arithmetic slip"]]);
      return { stem: `${sys(`${lin2(a, b)} = ${c}`, `${lin2(k * a, k * b)} = n`)}<br>In the given system, ${m("n")} is a constant. The system has infinitely many solutions. What is the value of ${m("n")}?`,
        ...mcq(m(ans), wrong.map(([v, w]) => [m(v), w])), expl: `The second equation must be ${k} times the first, so ${m(`n = ${k}(${c}) = ${ans}`)}.`,
        steps: ["Find the scale factor between the x-terms", "Scale the constant"], value: ans };
    }
    const ans = k * b;
    const wrong = distract(ans, [[b, "forgot to scale"], [k * a, "scaled the wrong coefficient"], [-ans, "sign error"], [k * c, "matched the constants"], [ans + 1, "arithmetic slip"], [ans - k, "arithmetic slip"]]);
    return { stem: `${sys(`${lin2(a, b)} = ${c}`, `${coef(k * a)} + py = ${k * c + r.pick([1, 2, -1, 3])}`)}<br>In the given system, ${m("p")} is a constant. The system has no solution. What is the value of ${m("p")}?`,
      ...mcq(m(ans), wrong.map(([v, w]) => [m(v), w])), expl: `No solution means parallel lines: the second equation's left side is ${k} times the first, so ${m(`p = ${k}(${b}) = ${ans}`)}, and the constants don't match.`,
      steps: ["Find the scale factor between the x-terms", "Scale the y-coefficient", "Check constants differ"], value: ans };
  },
},
];
