// Systems of two linear equations. Survey patterns: one equation already solved (E); substitution/
// elimination for x, y or x+y (M); word problems (wire cut, two prices); infinitely many / no solution
// constants (H).
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, money } from "./lib.js";
import more from "./H.sys.more.js";
import { H_SYS } from "./gaps3-hp.js";
import { H4_SYS } from "./gaps4-h.js";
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
      cands = [[x, "stopped at x"], [y, "gave y only"], [x - y, "subtracted instead of adding"], [a * x + y, "used a·x instead of x"], [a * x, "gave the right side of the first equation"],
        [2 * x - (y - x), "subtracted the constant when substituting"], [2 * x, "dropped the constant in y = x + b"], [ans + 1, "arithmetic slip"],
        [ans - 1, "arithmetic slip"], [ans + 2, "arithmetic slip"], [ans - 3, "arithmetic slip"], [ans + 3, "arithmetic slip"]];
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
      // named traps: other variable, sign error, and solutions of plausibly mis-solved systems
      const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
      // solutions of plausibly mis-solved systems (exact fractions allowed, like official distractors)
      const solve = (A1, B1, C1, A2, B2, C2) => { const D = A1 * B2 - A2 * B1; if (!D) return null; const Xn = C1 * B2 - C2 * B1, Yn = A1 * C2 - A2 * C1; return ask === "x" ? fr(Xn, D) : ask === "y" ? fr(Yn, D) : fr(Xn + Yn, D); };
      const small = (f) => (f && Math.abs(f[0]) <= 99 && f[1] <= 12 ? f : null);
      cands = [[fr(ask === "x" ? y : ask === "y" ? x : x - y), ask === "x + y" ? "subtracted instead of added" : "gave the other variable"], [fr(-ans), "sign error"],
        [small(solve(a1, b1, -c1, a2, b2, c2)), "flipped the sign of a constant when rearranging"], [small(solve(a1, b1, c1, a2, -b2, c2)), "sign error on a y-coefficient"],
        [small(solve(a1, b1, c1, a2 + a1, b2 + b1, c2 - c1)), "added the equations but subtracted the constants"], [small(solve(a1, -b1, c1, a2, b2, c2)), "sign error when substituting"],
        [small(solve(a1, b1, c1, b2, a2, c2)), "swapped the x- and y-coefficients in one equation"],
        [fr(ask === "x + y" ? x : x + y), ask === "x + y" ? "stopped at x" : "solved for the wrong variable"], [fr(ans + 1), "arithmetic slip"], [fr(ans - 2), "arithmetic slip"],
        [fr(ans + 2), "arithmetic slip"], [fr(ans - 1), "arithmetic slip"], [fr(ans + 3), "arithmetic slip"], [fr(ans - 3), "arithmetic slip"]];
      steps = d === "M" ? ["Substitute the solved equation into the other", "Solve for one variable", "Back-substitute"]
        : ["Scale an equation to match a coefficient", "Add/subtract to eliminate a variable", "Solve, then back-substitute"];
    }
    const fc = d === "E" ? cands.map(([v, w]) => [v == null ? v : Array.isArray(v) ? v : fr(v), w]) : cands;
    const wrong = distract(fr(ans), fc, fstr);
    return { stem: `${sys(e1, e2)}<br>The solution to the given system of equations is ${m("(x, y)")}. What is the value of ${m(ask)}?`,
      ...mcq(m(ans), wrong.map(([v, w]) => [m(ftex(v)), w])), expl: `Solving gives ${m(`x = ${x}`)}, ${m(`y = ${y}`)}, so ${m(`${ask} = ${ans}`)}.`, steps, value: ans };
  },
},
{
  id: "H.sys.word", skill: "H.sys", fmt: "spr", diffs: ["M", "H"], tags: ["word-problem", "modeling"],
  gen(r, d) {
    if (d === "M") {
      const k = r.int(2, 5), c = r.int(2, 8), y = r.int(5, 25), x = k * y + c, L = x + y;
      const C = r.pick([
        { s: `A ${L}-inch ribbon is cut into two pieces, one ${m("x")} inches long and the other ${m("y")} inches long. The longer piece, ${m("x")}, is ${c} inches more than ${k} times the length of the shorter piece. What is ${m("x")}?` },
        { s: `A school chess club has ${L} members, ${m("x")} juniors and ${m("y")} seniors. The number of juniors is ${c} more than ${k} times the number of seniors. How many juniors, ${m("x")}, are in the club?` },
        { s: `An orchard has ${L} trees: ${m("x")} apple trees and ${m("y")} pear trees. The number of apple trees is ${c} more than ${k} times the number of pear trees. What is ${m("x")}, the number of apple trees?` },
        { s: `The sum of two positive numbers, ${m("x")} and ${m("y")}, is ${L}. The number ${m("x")} is ${c} more than ${k} times ${m("y")}. What is the value of ${m("x")}?` },
        { s: `A hiker walked ${L} miles over two days: ${m("x")} miles on Saturday and ${m("y")} miles on Sunday. Saturday's distance was ${c} miles more than ${k} times Sunday's distance. How many miles, ${m("x")}, did the hiker walk on Saturday?` },
      ]);
      return { stem: C.s,
        accepted: [String(x)], value: x, expl: `${m(`x + y = ${L}`)} and ${m(`x = ${k}y + ${c}`)}. Substitute: ${m(`${k + 1}y + ${c} = ${L}`)}, ${m(`y = ${y}`)}, ${m(`x = ${x}`)}.`,
        steps: ["Write both equations", "Substitute", "Solve for y", "Find x"] };
    }
    if (r.next() < 0.5) {
      // two purchases at the same (unknown) prices: eliminate to find one price
      const P = r.pick([
        { a: "notebook", b: "pen", as: "notebooks", bs: "pens", w: "an office supply store" },
        { a: "sandwich", b: "drink", as: "sandwiches", bs: "drinks", w: "a deli" },
        { a: "adult ticket", b: "child ticket", as: "adult tickets", bs: "child tickets", w: "a science museum" },
        { a: "bag of soil", b: "flower pot", as: "bags of soil", bs: "flower pots", w: "a garden center" },
      ]);
      const pa = r.int(3, 15), pb = r.int(2, 12); if (pa === pb) return this.gen(r, d);
      const a1 = r.int(2, 6), b1 = r.int(1, 5), a2 = r.int(1, 6), b2 = r.int(2, 7);
      if (a1 * b2 === a2 * b1) return this.gen(r, d);
      const T1 = a1 * pa + b1 * pb, T2 = a2 * pa + b2 * pb;
      const nm = (n, one, many) => `${n} ${n === 1 ? one : many}`;
      return { stem: `At ${P.w}, every ${P.a} costs the same amount and every ${P.b} costs the same amount. Ana paid ${money(T1)} for ${nm(a1, P.a, P.as)} and ${nm(b1, P.b, P.bs)}. Ben paid ${money(T2)} for ${nm(a2, P.a, P.as)} and ${nm(b2, P.b, P.bs)}. What is the price, in dollars, of one ${P.a}?`,
        accepted: [String(pa)], value: pa,
        expl: `Let ${m("a")} be the price of one ${P.a} and ${m("b")} the price of one ${P.b}: ${m(`${coef(a1, "a")} + ${coef(b1, "b")} = ${T1}`)} and ${m(`${coef(a2, "a")} + ${coef(b2, "b")} = ${T2}`)}. Eliminating ${m("b")} gives ${m(`a = ${pa}`)} (and ${m(`b = ${pb}`)}).`,
        steps: ["Write one equation per purchase", "Eliminate one price", "Solve"] };
    }
    const p1 = r.int(2, 6), p2 = r.int(p1 + 1, 9), n1 = r.int(4, 20), n2 = r.int(4, 20), N = n1 + n2, T = p1 * n1 + p2 * n2;
    const B = r.pick([
      { s: `Laura spent ${money(T)} at a bake sale on a total of ${N} items. She bought tarts for ${money(p2)} each and muffins for ${money(p1)} each. How many tarts did she buy?`, v: ["t", "u"] },
      { s: `A garden club sold ${N} plants for a total of ${money(T)}. Large plants sold for ${money(p2)} each and small plants for ${money(p1)} each. How many large plants did the club sell?`, v: ["t", "u"] },
      { s: `A theater group sold ${N} snacks during intermission and collected ${money(T)}. Each bag of popcorn cost ${money(p2)} and each pretzel cost ${money(p1)}. How many bags of popcorn were sold?`, v: ["t", "u"] },
    ]);
    return { stem: B.s,
      accepted: [String(n2)], value: n2, expl: `Let ${m("t")} be the first kind and ${m("u")} the second: ${m(`t + u = ${N}`)}, ${m(`${p2}t + ${p1}u = ${T}`)}. Substitute ${m(`u = ${N} - t`)}: ${p2 - p1 === 1 ? m(`t = ${n2}`) : `${m(`${p2 - p1}t = ${T - p1 * N}`)}, so ${m(`t = ${n2}`)}`}.`,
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
      const wrong = distract(ans, [[c, "forgot to scale the constant"], [k * b, "scaled the wrong number"], [-ans, "sign error"], [k * a, "scaled the x-coefficient instead"], [ans + c, "added the constant instead of scaling"], [c + k, "added the scale factor"], [ans + k, "arithmetic slip"]]);
      return { stem: `${sys(`${lin2(a, b)} = ${c}`, `${lin2(k * a, k * b)} = n`)}<br>Here ${m("n")} is a constant, and every solution of one equation is also a solution of the other, so the system has infinitely many solutions. What is ${m("n")}?`,
        ...mcq(m(ans), wrong.map(([v, w]) => [m(v), w])), expl: `The second equation must be ${k} times the first, so ${m(`n = ${k}(${c}) = ${ans}`)}.`,
        steps: ["Find the scale factor between the x-terms", "Scale the constant"], value: ans };
    }
    const ans = k * b;
    const wrong = distract(ans, [[b, "forgot to scale"], [k * a, "scaled the wrong coefficient"], [-ans, "sign error"], [k * c, "matched the constants"], [-b, "negated instead of scaling"], [b + k, "added the scale factor"], [Math.trunc(b / k) === b / k ? b / k : null, "divided by the scale factor"], [ans + 1, "arithmetic slip"]]);
    return { stem: `${sys(`${lin2(a, b)} = ${c}`, `${coef(k * a)} + py = ${k * c + r.pick([1, 2, -1, 3])}`)}<br>In the given system, ${m("p")} is a constant. The system has no solution. What is the value of ${m("p")}?`,
      ...mcq(m(ans), wrong.map(([v, w]) => [m(v), w])), expl: `No solution means parallel lines: the second equation's left side is ${k} times the first, so ${m(`p = ${k}(${b}) = ${ans}`)}, and the constants don't match.`,
      steps: ["Find the scale factor between the x-terms", "Scale the y-coefficient", "Check constants differ"], value: ans };
  },
},
...more,
...H_SYS,
...H4_SYS,
];
