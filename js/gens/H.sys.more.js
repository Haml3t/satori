// H.sys coverage-gap templates (imported by H.sys.js): solution read from two graphed lines; word problem ->
// choose the system; systems with parameters / structure (intersection at a given point, dependent system,
// "which could be the second equation").
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, money, gcd, aN } from "./lib.js";
import { plane, win } from "./graph.js";
const sys = (e1, e2) => `$\\begin{aligned} ${e1} \\\\ ${e2} \\end{aligned}$`;
const sysM = (e1, e2) => `\\begin{aligned} ${e1} \\\\ ${e2} \\end{aligned}`;
// TeX for const + k*v with fraction parts, tidy signs: affine([3,1],[-2,5],"r") -> "3 - \frac{2}{5}r"
export function affine(c, k, v) {
  const kt = (f) => (f[1] === 1 ? coef(f[0], v) : `${f[0] < 0 ? "-" : ""}\\frac{${Math.abs(f[0])}}{${f[1]}}${v}`);
  if (k[0] === 0) return ftex(c);
  if (c[0] === 0) return kt(k);
  return `${ftex(c)} ${k[0] < 0 ? "-" : "+"} ${kt([Math.abs(k[0]), k[1]])}`;
}

export default [
{
  id: "H.sys.graph", skill: "H.sys", fmt: "mcq", diffs: ["E", "M"], tags: ["graph", "solution", "intersection"],
  gen(r, d) {
    const x0 = r.nonzero(-4, 4), y0 = r.nonzero(-4, 4);
    let m1 = r.nonzero(-3, 3), m2 = r.nonzero(-3, 3); while (m2 === m1) m2 = r.nonzero(-3, 3);
    const b1 = y0 - m1 * x0, b2 = y0 - m2 * x0;
    // far-off y-intercepts force a tall equal-aspect window that is ~70 px wide on a phone: keep them near the origin
    if (Math.abs(b1) > 7 || Math.abs(b2) > 7) return this.gen(r, d);
    const w = win([[x0, y0], [0, b1], [0, b2]], { pad: 2, min: 10 });
    const fig = plane({ ...w, curves: [{ f: (x) => m1 * x + b1 }, { f: (x) => m2 * x + b2 }] });
    if (d === "E") {
      const right = `(${x0}, ${y0})`;
      const wrong = distract(right, [[`(${y0}, ${x0})`, "swapped the coordinates"], [`(0, ${b1})`, "picked a y-intercept, not the intersection"], [`(0, ${b2})`, "picked the other y-intercept"],
        [`(${-x0}, ${y0})`, "misread the sign of x"], [`(${x0}, ${-y0})`, "misread the sign of y"], [`(${x0}, 0)`, "dropped to the x-axis"]], (z) => z);
      return { passage: fig, stem: `The graphs of two linear equations are shown in the ${m("xy")}-plane. What is the solution ${m("(x, y)")} to the system of these two equations?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `The solution of a system is the point where the lines intersect: ${m(right)}.`,
        steps: ["Find where the two lines cross", "Read its coordinates (x first)"], value: m(right) };
    }
    // M: the system written out; which choice is the system graphed? (two lines shown)
    const right = sysM(`y = ${lin(m1, b1)}`, `y = ${lin(m2, b2)}`);
    const wrong = distract(right, [
      [sysM(`y = ${lin(-m1, b1)}`, `y = ${lin(-m2, b2)}`), "slope signs reversed"],
      [sysM(`y = ${lin(m1, -b1)}`, `y = ${lin(m2, -b2)}`), "intercept signs reversed"],
      [sysM(`y = ${lin(m1, b2)}`, `y = ${lin(m2, b1)}`), "paired each slope with the other line's intercept"],
      [sysM(`y = ${lin(b1 || 1, m1)}`, `y = ${lin(b2 || 1, m2)}`), "swapped slope and intercept"],
      [sysM(`y = ${lin(m1, b1)}`, `y = ${lin(-m2, b2)}`), "one slope sign wrong"],
      [sysM(`x = ${lin(m1, b1, "y")}`, `x = ${lin(m2, b2, "y")}`), "swapped x and y"],
    ], (z) => z);
    return { passage: fig, stem: `Which system of equations is represented by the lines shown in the ${m("xy")}-plane?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `One line crosses the ${m("y")}-axis at ${b1} with slope ${m1}; the other at ${b2} with slope ${m2}. Both pass through ${m(`(${x0}, ${y0})`)}.`,
      steps: ["Read each line's y-intercept", "Count each line's slope", "Match both equations"], value: m(right) };
  },
},
{
  id: "H.sys.choose", skill: "H.sys", fmt: "mcq", diffs: ["M", "H"], tags: ["modeling", "word-problem", "choose-system"],
  gen(r, d) {
    if (d === "M") {
      // pick the counts first so the system has a whole-number solution (a student who checks by solving finds real counts)
      const a = r.int(2, 6), b = a + r.int(1, 5), x = r.int(8, 70), y = r.int(8, 70), N = x + y, T = a * x + b * y;
      const S = r.pick([["muffins", "cookies", "a bake sale", "baked goods"], ["adult tickets", "child tickets", "a school play", "tickets"], ["notebooks", "folders", "a supply drive", "supplies"],
        ["large plants", "small plants", "a garden club sale", "plants"]]);
      const [X, Y, ev, all] = [S[1], S[0], S[2], S[3]];
      const right = sysM(`x + y = ${N}`, `${a}x + ${b}y = ${T}`);
      const wrong = distract(right, [[sysM(`x + y = ${T}`, `${a}x + ${b}y = ${N}`), "swapped the count total and the money total"], [sysM(`x + y = ${N}`, `${b}x + ${a}y = ${T}`), "matched each price to the wrong item"],
        [sysM(`x + y = ${N}`, `${a + b}(x + y) = ${T}`), "combined both prices"], [sysM(`${a}x + y = ${N}`, `x + ${b}y = ${T}`), "put one price in each equation"],
        [sysM(`x - y = ${N}`, `${a}x + ${b}y = ${T}`), "subtracted the counts"], [sysM(`x + y = ${N}`, `\\frac{x}{${a}} + \\frac{y}{${b}} = ${T}`), "divided by the prices"]], (z) => z);
      const stem = r.pick([
        `At ${ev}, ${X} cost ${money(a)} each and ${Y} cost ${money(b)} each. Altogether ${N} ${all} were sold, and the sales brought in ${money(T)}. If ${m("x")} ${X} and ${m("y")} ${Y} were sold, which system of equations models these sales?`,
        `${ev[0].toUpperCase() + ev.slice(1)} sold ${N} ${all} in all: ${X} at ${money(a)} each and ${Y} at ${money(b)} each. The money collected was ${money(T)}. If ${m("x")} is the number of ${X} sold and ${m("y")} is the number of ${Y} sold, which system of equations represents this situation?`,
      ]);
      return { stem, ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `Count: ${m(`x + y = ${N}`)}. Money: ${m(`${a}x + ${b}y = ${T}`)}. (It is solved by ${m(`x = ${x}`)}, ${m(`y = ${y}`)}.)`,
        steps: ["Write the count equation", "Write the value equation (price times count)"], value: m(right) };
    }
    // H: mixture of two solutions with total volume and concentration, percents as decimals.
    // The final percent is chosen so the two volumes are whole numbers.
    const p1 = r.pick([10, 15, 20, 25]), p2 = r.pick([40, 50, 60, 75]), V = r.int(4, 20) * 5;
    const xs = []; for (let x = 5; x < V; x += 5) if ((p1 * x + p2 * (V - x)) % V === 0) xs.push(x);
    if (!xs.length) return this.gen(r, d);
    const xv = r.pick(xs), p = (p1 * xv + p2 * (V - xv)) / V;
    const dp = (x) => (x / 100).toFixed(2), tot = ((p * V) / 100).toFixed(2).replace(/\.?0+$/, "");
    const right = sysM(`x + y = ${V}`, `${dp(p1)}x + ${dp(p2)}y = ${tot}`);
    const wrong = distract(right, [[sysM(`x + y = ${V}`, `${dp(p1)}x + ${dp(p2)}y = ${dp(p)}`), "used the final percent instead of the amount of acid"],
      [sysM(`x + y = ${V}`, `${p1}x + ${p2}y = ${tot}`), "used percents as whole numbers"], [sysM(`x + y = ${tot}`, `${dp(p1)}x + ${dp(p2)}y = ${V}`), "swapped the volume and acid totals"],
      [sysM(`x + y = ${V}`, `${dp(p2)}x + ${dp(p1)}y = ${tot}`), "matched the concentrations to the wrong solutions"], [sysM(`x + y = ${V}`, `${dp(p1 + p2)}(x + y) = ${tot}`), "added the concentrations"],
      [sysM(`x + y = ${V}`, `${dp(p1)}x + ${dp(p2)}y = ${dp(p)}(${V})(100)`), "scaled the total twice"]], (z) => z);
    return { stem: `A lab technician mixes ${m("x")} milliliters of ${aN(p1)} ${p1}% acid solution with ${m("y")} milliliters of ${aN(p2)} ${p2}% acid solution to make ${V} milliliters of ${aN(p)} ${p}% acid solution. Which system of equations represents this situation?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `Volume: ${m(`x + y = ${V}`)}. Acid: ${m(`${dp(p1)}x + ${dp(p2)}y = ${dp(p)}(${V}) = ${tot}`)}.`,
      steps: ["Write the volume equation", "Acid = concentration times volume for each part", "Total acid = final concentration times total volume"], value: m(right) };
  },
},
{
  id: "H.sys.param", skill: "H.sys", fmt: "spr", diffs: ["H"], tags: ["constant", "intersection", "structure"],
  gen(r) {
    const kind = r.pick(["point", "point", "inf"]);
    if (kind === "point") {
      // y = a x + b and y = w x + c meet at (q, Y): find w (q found from the first line)
      const a = r.nonzero(-6, 7), q = r.nonzero(-6, 8), b = r.int(-15, 20), Y = a * q + b;
      let w = r.nonzero(-9, 9); while (w === a) w = r.nonzero(-9, 9); const c = Y - w * q;
      return { stem: `${sys(`y = ${lin(a, b)}`, `y = wx${c === 0 ? "" : c < 0 ? ` - ${-c}` : ` + ${c}`}`)}<br>In the given system, ${m("w")} is a constant. If the graphs of the equations intersect at the point ${m(`(q, ${Y})`)}, what is the value of ${m("w")}?`,
        accepted: [String(w)], value: w,
        expl: `The point is on the first line: ${m(`${Y} = ${lin(a, b, "q")}`)}, so ${m(`q = ${q}`)}. It's also on the second: ${m(`${Y} = ${coef(q, "w")}${c === 0 ? "" : c < 0 ? ` - ${-c}` : ` + ${c}`}`)}, so ${m(`w = ${w}`)}.`,
        steps: ["Substitute the known y into the equation without the constant", "Solve for q", "Substitute (q, y) into the other equation", "Solve for w"] };
    }
    // fractions: (1/p)x + (1/q) y = c  and Ax + ky = D, infinitely many: find k
    const p = r.pick([2, 3, 4, 5]); let q = r.pick([2, 3, 4, 6, 8]); if (q === p) q = p + 1;
    const s = p * r.pick([2, 3, 4, 6, q, 2 * q]), c = r.int(2, 9);   // multiplier s: k = s/q may be a fraction
    // multiply first by s: (s/p)x + (s/q) y = s c
    const k = fr(s, q), A = s / p, D = s * c;
    return { stem: `${sys(`\\frac{1}{${p}}x + \\frac{1}{${q}}y = ${c}`, `${coef(A)} + ky = ${D}`)}<br>For one value of the constant ${m("k")}, the two equations above describe the same line, so the system has infinitely many solutions. What is that value of ${m("k")}?`,
      accepted: [fstr(k)], value: k[0] / k[1],
      expl: `The second equation must be a multiple of the first. Compare the ${m("x")}-terms: ${m(`${A} \\div \\frac{1}{${p}} = ${s}`)}. Then ${m(`k = ${s} \\cdot \\frac{1}{${q}} = ${ftex(k)}`)} (and ${m(`${s} \\cdot ${c} = ${D}`)} checks).`,
      steps: ["Find the multiplier from the x-coefficients", "Apply it to the y-coefficient", "Check the constants"] };
  },
},
{
  id: "H.sys.structure", skill: "H.sys", fmt: "mcq", diffs: ["H"], tags: ["number-of-solutions", "dependent", "structure"],
  gen(r) {
    if (r.next() < 0.5) {
      // dependent system: ax + by = c ; ka x + kb y = kc. Which point lies on both for each real r?
      let a = r.nonzero(-5, 6), b = r.nonzero(-5, 6); while (Math.abs(a) === Math.abs(b) || gcd(a, b) !== 1) { a = r.nonzero(-5, 6); b = r.nonzero(-5, 6); }
      const c = b * r.nonzero(-6, 6), k = r.pick([2, 3, -2, 4]);
      // solve for x: x = (c - b y)/a. Write as point (r, (c - a r)/b): need b | a,c? use y = (c - a x)/b with c multiple of b
      const yr = (aa, cc) => affine(fr(cc, b), fr(-aa, b), "r");
      const pt = (aa, cc) => `\\left(r, ${yr(aa, cc)}\\right)`;
      const right = pt(a, c);
      const wrong = distract(right, [[pt(-a, c), "sign error on the r-term when solving for y"], [pt(a, -c), "sign error on the constant"], [`\\left(${yr(a, c)}, r\\right)`, "swapped the coordinates"],
        [pt(b, c), "used the y-coefficient as the x-coefficient"], [pt(a, k * c), "used the second equation's constant without dividing by its y-coefficient"], [pt(a, c + b), "arithmetic slip moving the constant"]], (z) => z);
      return { stem: `${sys(`${lin2(a, b)} = ${c}`, `${lin2(k * a, k * b)} = ${k * c}`)}<br>Which of the following points is on the graph of each equation above for every real number ${m("r")}?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `The second equation is ${k} times the first, so both graphs are the same line. Solve the first for ${m("y")} with ${m("x = r")}: ${m(`y = ${yr(a, c)}`)}.`,
        steps: ["Notice the equations are multiples (same line)", "Let x = r", "Solve for y"], value: m(right) };
    }
    // one equation given; system has no solution; which could be the second equation?
    let a = r.nonzero(-6, 7), b = r.nonzero(-6, 7); while (Math.abs(a) === Math.abs(b)) b = r.nonzero(-6, 7);
    const c = r.nonzero(-12, 12), k = r.pick([2, 3, 4, -2]), e = k * c + r.pick([1, 2, 3, -1, -5]);
    const right = `${lin2(k * a, k * b)} = ${e}`;
    const wrong = distract(right, [[`${lin2(k * a, k * b)} = ${k * c}`, "same line: infinitely many solutions"], [`${lin2(k * a, -k * b)} = ${e}`, "one coefficient sign flipped: lines intersect"],
      [`${lin2(k * b, k * a)} = ${e}`, "swapped coefficients: lines intersect"], [`${lin2(k * a, k * b + 1)} = ${e}`, "coefficients not proportional: one solution"],
      [`${lin2(a, k * b)} = ${c}`, "scaled only one term"], [`${lin2(-b, a)} = ${e}`, "perpendicular line: one solution"]], (z) => z);
    return { stem: `One of the two equations in a system of linear equations is ${m(`${lin2(a, b)} = ${c}`)}. The system has no solution. Which equation could be the second equation in the system?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `No solution means parallel, distinct lines: the left side must be a multiple of ${m(lin2(a, b))} (here ${k} times) while the constant is not ${k} times ${c}. ${m(right)} works.`,
      steps: ["No solution: same slope, different intercept", "Check that the coefficients are proportional", "Check that the constant breaks the proportion"], value: m(right) };
  },
},
];
void fstr;
