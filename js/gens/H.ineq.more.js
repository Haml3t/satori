// H.ineq coverage-gap templates (imported by H.ineq.js): shaded half-plane graphs; word problem -> choose the
// inequality system; systems of inequalities -> range; at-least/at-most two-item optimization; range of a total.
import { fr, ftex, lin, lin2, m, distract, mcq, money, num } from "./lib.js";
import { plane, win } from "./graph.js";

const OPS = { "<": "<", ">": ">", "<=": "\\le", ">=": "\\ge" };
const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
const strictToggle = { "<": "<=", "<=": "<", ">": ">=", ">=": ">" };

export default [
{
  id: "H.ineq.graph", skill: "H.ineq", fmt: "mcq", diffs: ["M", "H"], tags: ["graph", "half-plane", "shaded-region"],
  gen(r, d) {
    const q = d === "M" ? 1 : r.pick([2, 3]), p = r.nonzero(-3, 3), sl = fr(p, q), b = r.nonzero(-5, 5);
    const op = r.pick(["<", ">", "<=", ">="]);
    const f = (x) => (sl[0] / sl[1]) * x + b;
    const w = win([[-q, b - p], [0, b], [q, b + p]], { pad: 3, min: 10 });
    const fig = plane({ ...w, curves: [{ f, dash: op.length === 1 }], shade: [{ f, side: op[0] === ">" ? "above" : "below" }] });
    const rhs = (s, c) => (s[1] === 1 ? lin(s[0], c) : `${s[0] < 0 ? "-" : ""}\\frac{${Math.abs(s[0])}}{${s[1]}}x ${c < 0 ? "-" : "+"} ${Math.abs(c)}`);
    const ineq = (o, s = sl, c = b) => `y ${OPS[o]} ${rhs(s, c)}`;
    const right = ineq(op);
    const wrong = distract(right, [[ineq(flip[op]), "shaded side reversed"], [ineq(strictToggle[op]), op.length === 1 ? "a dashed line means a strict inequality" : "a solid line includes the boundary (not strict)"],
      [ineq(op, fr(-sl[0], sl[1])), "slope sign error"], [ineq(op, sl, -b), "y-intercept sign error"], [ineq(flip[op], fr(-sl[0], sl[1])), "reversed both the slope sign and the shading"],
      sl[0] !== 0 ? [ineq(op, fr(sl[1], sl[0])), "used run over rise for the slope"] : [null, ""], [ineq(strictToggle[flip[op]]), "shaded side and boundary both wrong"]].filter(([v]) => v), (z) => z);
    return { passage: fig, stem: `Every point in the shaded region of the graph, and no other point, satisfies a certain inequality. Which inequality could it be?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])),
      expl: `The boundary has ${m("y")}-intercept ${b} and slope ${m(ftex(sl))}. The line is ${op.length === 1 ? "dashed (strict)" : "solid (boundary included)"}, and the shading is ${op[0] === ">" ? "above" : "below"} it: ${m(right)}.`,
      steps: ["Write the boundary line from the graph", "Dashed means < or >, solid means ≤ or ≥", "Shading above means y >, below means y <"], value: m(right) };
  },
},
{
  id: "H.ineq.choose", skill: "H.ineq", fmt: "mcq", diffs: ["H"], tags: ["modeling", "word-problem", "choose-system"],
  gen(r) {
    if (r.next() < 0.5) {
      const a = r.int(8, 20), c = r.int(3, a - 2), N = r.int(10, 40), B = r.int(20, 80) * 10;
      const right = `\\begin{aligned} x + y &\\ge ${N} \\\\ ${a}x + ${c}y &\\le ${B} \\end{aligned}`;
      const sysT = (o1, e2, o2) => `\\begin{aligned} x + y &${o1} ${N} \\\\ ${e2} &${o2} ${B} \\end{aligned}`;
      const wrong = distract(right, [[sysT("\\le", `${a}x + ${c}y`, "\\ge"), "reversed both inequalities"], [sysT("\\ge", `${c}x + ${a}y`, "\\le"), "matched each price to the wrong ticket"],
        [sysT("\\le", `${a}x + ${c}y`, "\\le"), "read 'at least' as 'at most'"], [sysT("\\ge", `${a}x + ${c}y`, "\\ge"), "read 'no more than' as 'at least'"],
        [`\\begin{aligned} x + y &\\ge ${B} \\\\ ${a}x + ${c}y &\\le ${N} \\end{aligned}`, "swapped the ticket count and the budget"], [sysT("\\ge", `${a + c}(x + y)`, "\\le"), "combined both prices"]], (z) => z);
      return { stem: `A club is buying tickets to a science museum. Adult tickets cost ${money(a)} each and student tickets cost ${money(c)} each. The club needs at least ${N} tickets and can spend no more than ${money(B)}. Which system of inequalities represents this situation, where ${m("x")} is the number of adult tickets and ${m("y")} is the number of student tickets?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `"At least ${N} tickets": ${m(`x + y \\ge ${N}`)}. "No more than ${B} dollars": ${m(`${a}x + ${c}y \\le ${B}`)}.`,
        steps: ["Translate the count condition", "Translate the cost condition", "Check each direction"], value: m(right) };
    }
    // walk + bus: walks w hours at s1 mph, rides b hours at s2 mph, at least D miles, total time at most T hours
    const s1 = r.int(2, 4), s2 = r.pick([15, 20, 25, 30, 40]), D = r.int(30, 120), T = r.int(3, 8);
    const right = `\\begin{aligned} ${s1}w + ${s2}b &\\ge ${D} \\\\ w + b &\\le ${T} \\end{aligned}`;
    const S = (e1, o1, c1, e2, o2, c2) => `\\begin{aligned} ${e1} &${o1} ${c1} \\\\ ${e2} &${o2} ${c2} \\end{aligned}`;
    const wrong = distract(right, [[S(`${s1}w + ${s2}b`, "\\le", D, "w + b", "\\ge", T), "reversed both inequalities"], [S(`${s2}w + ${s1}b`, "\\ge", D, "w + b", "\\le", T), "matched each speed to the wrong mode"],
      [S(`w + b`, "\\ge", D, `${s1}w + ${s2}b`, "\\le", T), "put the speeds in the time inequality"], [S(`\\frac{w}{${s1}} + \\frac{b}{${s2}}`, "\\ge", D, "w + b", "\\le", T), "divided distance by speed instead of multiplying time by speed"],
      [S(`${s1}w + ${s2}b`, "\\ge", T, "w + b", "\\le", D), "swapped the distance and time limits"], [S(`${s1}w + ${s2}b`, "\\le", D, "w + b", "\\le", T), "read 'at least' as 'at most'"]], (z) => z);
    return { stem: `Jordan travels at least ${D} miles each week, partly by walking at an average speed of ${s1} miles per hour and partly by bus at an average speed of ${s2} miles per hour. Jordan spends no more than ${T} hours each week traveling. Which system of inequalities represents this situation, where ${m("w")} is the number of hours walking and ${m("b")} is the number of hours on the bus?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `Distance = speed × time: ${m(`${s1}w + ${s2}b \\ge ${D}`)}. Time: ${m(`w + b \\le ${T}`)}.`,
      steps: ["Distance = rate × time for each mode", "Add and compare to the distance goal", "Write the time limit"], value: m(right) };
  },
},
{
  id: "H.ineq.system", skill: "H.ineq", fmt: "mcq", diffs: ["M", "H"], tags: ["system-of-inequalities", "range", "table"],
  gen(r, d) {
    if (d === "M") {
      // which table gives values of x and y that are all solutions of y > ax + b
      const a = r.nonzero(-4, 4), b = r.nonzero(-6, 6), op = r.pick([">", "<"]);
      const xs = [r.int(-3, -1), r.int(0, 1), r.int(2, 4)];
      const good = xs.map((x) => a * x + b + (op === ">" ? r.int(1, 3) : -r.int(1, 3)));
      const tb = (ys) => `\\begin{array}{c|c} x & y \\\\ \\hline ${xs.map((x, i) => `${x} & ${ys[i]}`).join(" \\\\ ")} \\end{array}`;
      const right = tb(good);
      const onLine = xs.map((x) => a * x + b), rev = xs.map((x, i) => 2 * (a * x + b) - good[i]);
      const mixed = good.map((y, i) => (i === 1 ? rev[i] : y)), neg = xs.map((x, i) => -a * x + b + (op === ">" ? 1 : -1) * (i + 1));
      const swapped = xs.map((x, i) => (a * good[i] + b > x === (op === ">") ? good[i] : good[i]));
      void swapped;
      const intc = xs.map((x, i) => a * x - b + (op === ">" ? 1 : -1));
      const cands = [[tb(onLine), "points on the boundary line don't satisfy a strict inequality"], [tb(rev), "reversed the inequality direction"],
        [tb(mixed), "checked only the first and last rows"], [tb(neg), "used the wrong sign on the slope"], [tb(intc), "used the wrong sign on the intercept"],
        [tb(good.map((y, i) => (i === 2 ? onLine[i] : y))), "a boundary point in the last row (not strict)"],
        [tb(xs.map((x) => a * x - b)), "points on the line with the intercept's sign flipped"], [tb(xs.map((x, i) => (op === ">" ? -1 : 1) * (Math.abs(a * x + b) + i + 1))), "used the absolute value of ax + b"],
        [tb(xs.map((x) => b + (op === ">" ? -1 : 1))), "ignored the x-term"], [tb(good.map((y, i) => (i === 0 ? rev[i] : y))), "checked only the last two rows"]];
      const okT = (ys) => ys.every((y, i) => (op === ">" ? y > a * xs[i] + b : y < a * xs[i] + b));
      const wrong = distract(right, cands.filter(([t]) => !okT(t.match(/& (-?\d+)/g).map((s) => +s.slice(2)))), (z) => z);
      return { stem: `${m(`y ${op} ${lin(a, b)}`)}<br>For which of the following tables are all the values of ${m("x")} and their corresponding values of ${m("y")} solutions to the given inequality?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `Substitute each row. In the correct table, every ${m("y")} is ${op === ">" ? "greater" : "less"} than ${m(lin(a, b))} at that ${m("x")}.`,
        steps: ["Compute ax + b for each x", "Compare each y with that value", "All three rows must work"], value: m(right) };
    }
    // H: y < ax + b and y > cx + e: the x-values for which a solution exists lie where the lines... -> give y > c and y < ax + b, what values of x?
    const lo = r.int(-8, 8), a = r.int(2, 6); let b = r.int(-10, 10); if (b === lo) b += 3;
    // y >= lo (horizontal) and y <= a x + b ... solutions need a x + b >= lo -> x >= (lo - b)/a
    const xb = fr(lo - b, a);
    const strict = r.next() < 0.5;
    const o = strict ? ">" : "\\ge";
    const right = `x ${o} ${ftex(xb)}`;
    const ofl = strict ? "<" : "\\le";
    const wrong = distract(right, [[`x ${ofl} ${ftex(xb)}`, "flipped the direction"], [`x ${o} ${ftex(fr(lo + b, a))}`, "added b instead of subtracting"], [`x ${o} ${ftex(fr(lo - b))}`, "forgot to divide by the slope"],
      [`x ${o} ${ftex(fr(b - lo, a))}`, "subtracted in the wrong order"], [`x ${o} ${lo}`, "used the y-bound as the x-bound"], [`x ${strict ? "\\ge" : ">"} ${ftex(xb)}`, strict ? "included the boundary (the inequalities are strict)" : "made the boundary strict"],
      [`x ${o} ${ftex(fr(lo * a - b))}`, "multiplied by the slope instead of dividing"], [`x ${o} ${ftex(fr(lo - a, b === 0 ? 1 : b))}`, "swapped the slope and the intercept"], [`x ${o} ${b}`, "used the intercept as the bound"]], (z) => z);
    return { stem: `$\\begin{aligned} y &${strict ? "<" : "\\le"} ${lin(a, b)} \\\\ y &${o} ${lo} \\end{aligned}$<br>For which values of ${m("x")} does the given system of inequalities have a solution ${m("(x, y)")} in the ${m("xy")}-plane?`,
      ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `A solution needs ${m(`${lo} ${strict ? "<" : "\\le"} y ${strict ? "<" : "\\le"} ${lin(a, b)}`)}, so ${m(`${lin(a, b)} ${o} ${lo}`)}: ${m(right)}.`,
      steps: ["Chain the two inequalities on y", "Drop y: the upper bound must exceed the lower bound", "Solve for x"], value: m(right) };
  },
},
{
  id: "H.ineq.optimize", skill: "H.ineq", fmt: "spr", diffs: ["M", "H"], tags: ["word-problem", "at-least-at-most", "range"],
  gen(r, d) {
    if (d === "M") {
      // range of a total: n days, each between lo and hi; total T => ask min or max possible total
      const n = r.int(8, 25), lo = r.int(40, 80), hi = lo + r.int(3, 9);
      const ask = r.pick(["least", "greatest"]), v = (ask === "least" ? lo : hi) * n;
      return { stem: `A delivery driver drove between ${lo} and ${hi} miles each day, inclusive, for ${n} days. What is the ${ask} possible total number of miles the driver could have driven over these ${n} days?`,
        accepted: [String(v)], value: v, expl: `Total ranges from ${m(`${n}(${lo}) = ${lo * n}`)} to ${m(`${n}(${hi}) = ${hi * n}`)}; the ${ask} is ${num(v)}.`,
        steps: [`Use the ${ask === "least" ? "minimum" : "maximum"} daily amount`, "Multiply by the number of days"] };
    }
    // two items, at least A total units and at most B weight: max number of the heavy item
    const wl = 5 * r.int(3, 8), wh = wl + 5 * r.int(2, 8), N = r.int(10, 30);   // box weights in pounds a van really carries
    const k = r.int(2, N - 2), cap = wl * (N - k) + wh * k + r.int(0, wh - wl - 1);
    // need x + y >= N, wl*x + wh*y <= cap. max y: take x = N - y -> wl(N - y) + wh y <= cap -> y <= (cap - wl N)/(wh - wl)
    const ymax = Math.floor((cap - wl * N) / (wh - wl));
    return { stem: `A delivery van has a load limit of ${num(cap)} pounds. On one trip it carries small boxes that weigh ${wl} pounds each and large boxes that weigh ${wh} pounds each, and the trip must include at least ${N} boxes in all. At most how many large boxes can be on the trip?`,
      accepted: [String(ymax)], value: ymax,
      expl: `With ${m("y")} large boxes, use the fewest small boxes: ${m(`${N} - y`)}. Then ${m(`${wl}(${N} - y) + ${wh}y \\le ${cap}`)}, so ${m(`${wh - wl}y \\le ${cap - wl * N}`)} and ${m(`y \\le ${((cap - wl * N) / (wh - wl)).toFixed(2).replace(/\.00$/, "")}`)}. The greatest whole number is ${ymax}.`,
      steps: ["Write the count and weight inequalities", "Use the fewest small boxes to leave room for large ones", "Solve and round down"] };
  },
},
];
void lin2;
