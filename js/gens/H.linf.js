// Linear functions. Survey patterns: evaluate f(a); solve f(x)=k; find b from f(a)=k;
// equation from two points / slope+point / f(a),f(b); interpret slope or intercept in context;
// H: piecewise-ish rental ("first day then each additional"), shifted graph.
import { fr, sfr, ftex, fstr, lin, coef, m, distract, mcq, money } from "./lib.js";

const fmtLine = (a, b, f = "f") => m(`${f}(x) = ${lin(a, b)}`);
const fmtLineF = (sl, b, f = "f") => m(`${f}(x) = ${sl[1] === 1 ? lin(sl[0], b) : `${ftex(sl)}x ${b < 0 ? "-" : "+"} ${Math.abs(b)}`}`);

export default [
{
  id: "H.linf.evaluate", skill: "H.linf", fmt: "mcq", diffs: ["E"], tags: ["function-notation"],
  gen(r) {
    const f = r.pick(["f", "g", "h"]), a = r.nonzero(-9, 9), b = r.nonzero(-15, 15), x = r.nonzero(-8, 12), v = a * x + b;
    const wrong = distract(v, [[a * -x + b, "sign error with a negative input"], [a + x + b, "added instead of multiplying"], [a * x - b, "sign slip on the constant"], [v + a, "arithmetic slip"], [v - a, "arithmetic slip"], [v + 1, "arithmetic slip"], [v - 2, "arithmetic slip"]]);
    return { stem: `The function ${m(f)} is defined by ${fmtLine(a, b, f)}. What is the value of ${m(`${f}(${x})`)}?`,
      ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
      expl: `${m(`${f}(${x}) = ${a}(${x}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${v}`)}.`,
      steps: [`Substitute ${x} for x`, "Multiply, then add"], value: v };
  },
},
{
  id: "H.linf.find-b", skill: "H.linf", fmt: "spr", diffs: ["E", "M"], tags: ["function-notation", "constant"],
  gen(r, d) {
    const a = r.nonzero(-9, 9), b = r.nonzero(-40, 60), x = r.int(2, 12), v = a * x + b;
    if (d === "E") {
      const k = r.nonzero(-30, 60), sol = r.int(-9, 12), A = r.int(2, 9), B = k - A * sol;
      return { stem: `The function ${m("f")} is defined by ${fmtLine(A, B)}. For what value of ${m("x")} does ${m(`f(x) = ${k}`)}?`,
        accepted: [String(sol)], value: sol,
        expl: `${m(`${lin(A, B)} = ${k}`)}, so ${m(`${coef(A)} = ${k - B}`)} and ${m(`x = ${sol}`)}.`,
        steps: ["Set the function equal to the value", "Solve for x"] };
    }
    return { stem: `${m(`f(x) = ${coef(a)} + b`)}<br>For the linear function ${m("f")}, ${m("b")} is a constant and ${m(`f(${x}) = ${v}`)}. What is the value of ${m("b")}?`,
      accepted: [String(b)], value: b,
      expl: `${m(`${a}(${x}) + b = ${v}`)}, so ${m(`b = ${v} - (${a * x}) = ${b}`)}.`,
      steps: [`Substitute x = ${x}`, "Solve for b"] };
  },
},
{
  id: "H.linf.two-points", skill: "H.linf", fmt: "mcq", diffs: ["M", "H"], tags: ["slope", "equation-of-line"],
  gen(r, d) {
    // M: f(0)=b and f(x1)=y1 ; H: f(x1)=y1, f(x2)=y2 with fractional slope possible
    const f = r.pick(["f", "g", "h"]);
    if (d === "M") {
      const a = r.nonzero(-6, 9), b = r.nonzero(-12, 20), x1 = r.int(2, 9), y1 = a * x1 + b;
      const right = m(`${f}(x) = ${lin(a, b)}`);
      const wrong = distract(right, [[m(`${f}(x) = ${lin(b, a)}`), "swapped slope and intercept"],
        [m(`${f}(x) = ${lin(-a, b)}`), "slope sign error"], [m(`${f}(x) = ${lin(y1, b)}`), "used a y-value as the slope"],
        [m(`${f}(x) = ${lin(a, y1)}`), "used the wrong point for the intercept"], [m(`${f}(x) = ${lin(a, -b)}`), "intercept sign error"], [m(`${f}(x) = ${lin(-a, -b)}`), "sign errors"], [m(`${f}(x) = ${lin(a + 1, b)}`), "slope arithmetic"]]);
      return { stem: `In the ${m("xy")}-plane, the graph of the linear function ${m(f)} contains the points ${m(`(0, ${b})`)} and ${m(`(${x1}, ${y1})`)}. Which equation defines ${m(f)}?`,
        ...mcq(right, wrong), expl: `Slope ${m(`= \\frac{${y1} - (${b})}{${x1} - 0} = ${a}`)}; the intercept is ${b}.`,
        steps: ["Compute the slope", "Read the y-intercept", "Write the equation"], value: right };
    }
    const sl = fr(r.nonzero(-9, 9), r.pick([1, 2, 3, 4])), x1 = sl[1] * r.int(2, 10), x2 = x1 + sl[1] * r.int(1, 4);
    const b = r.nonzero(-20, 30), y1 = sl[0] * x1 / sl[1] + b, y2 = sl[0] * x2 / sl[1] + b;
    const right = fmtLineF(sl, b, f);
    const wrong = distract(right, [[fmtLineF(fr(-sl[0], sl[1]), b, f), "slope sign error"], [fmtLineF(fr(sl[1], sl[0]), b, f), "slope upside down (run over rise)"],
      [fmtLineF(sl, y1, f), "used f(x1) as the intercept"], [fmtLineF(sl, b + (sl[0] > 0 ? 1 : -1) * x1, f), "intercept arithmetic"], [fmtLineF(sl, -b, f), "intercept sign error"], [fmtLineF(fr(-sl[1], sl[0]), b, f), "used the perpendicular slope"], [fmtLineF(fr(-sl[0], sl[1]), -b, f), "sign errors"]]);
    return { stem: `For the linear function ${m(f)}, ${m(`${f}(${x1}) = ${y1}`)} and ${m(`${f}(${x2}) = ${y2}`)}. Which equation defines ${m(f)}?`,
      ...mcq(right, wrong), expl: `Slope ${m(`= \\frac{${y2} - (${y1})}{${x2} - ${x1}} = ${ftex(sl)}`)}. Then ${m(`${y1} = ${ftex(sl)}(${x1}) + b`)}, so ${m(`b = ${b}`)}.`,
      steps: ["Compute the slope from two points", "Substitute one point to find b", "Write the equation"], value: right };
  },
},
{
  id: "H.linf.context", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"], tags: ["interpretation", "word-problem"],
  gen(r, d) {
    const S = r.pick([
      { what: "the number of free muffins that remain to be given away", x: "hours", unit: "muffins", start: [80, 160], rate: [-12, -4] },
      { what: "the length, in centimeters, of a crystal", x: "years", unit: "centimeters", start: [150, 300], rate: [3, 12] },
      { what: "the gallons of water left in a tank", x: "minutes", unit: "gallons", start: [200, 600], rate: [-15, -5] },
      { what: "the total savings, in dollars, in an account", x: "weeks", unit: "dollars", start: [40, 300], rate: [10, 35] },
    ]);
    const b = r.int(...S.start), a = r.int(...S.rate), t = r.int(2, 8), v = b + a * t;
    if (d === "E") {
      const wrong = distract(v, [[b + a, "evaluated at 1"], [b - a * t, "sign error on the rate"], [a * t, "forgot the starting amount"], [b, "picked the starting value"]]);
      return { stem: `The function ${m(`f(x) = ${lin(a, b)}`)} gives ${S.what} after ${m("x")} ${S.x}. What is the value of ${m(`f(${t})`)}?`,
        ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])), expl: `${m(`f(${t}) = ${a}(${t}) + ${b} = ${v}`)}.`,
        steps: [`Substitute ${t}`, "Compute"], value: v };
    }
    const right = `${a < 0 ? "Decrease" : "Increase"} of ${Math.abs(a)} ${S.unit} per ${S.x.replace(/s$/, "")}`;
    const ws = [[`${a < 0 ? "Decrease" : "Increase"} of ${b} ${S.unit} per ${S.x.replace(/s$/, "")}`, "mixed up slope and intercept"],
      [`Total of ${Math.abs(a)} ${S.unit} after ${b} ${S.x}`, "read the slope as a total"],
      [`${a < 0 ? "Increase" : "Decrease"} of ${Math.abs(a)} ${S.unit} per ${S.x.replace(/s$/, "")}`, "sign of the slope"]];
    return { stem: `The function ${m(`f(x) = ${lin(a, b)}`)} gives ${S.what} after ${m("x")} ${S.x}. What is the best interpretation of ${m(String(Math.abs(a)))} in this context?`,
      ...mcq(right, ws), expl: `${a} is the slope: the change per ${S.x.replace(/s$/, "")}. It is ${a < 0 ? "negative, so the amount decreases" : "positive, so the amount increases"}.`,
      steps: ["Identify slope vs. intercept", "Attach units and direction"], value: right };
  },
},
{
  id: "H.linf.rental", skill: "H.linf", fmt: "mcq", diffs: ["H"], tags: ["modeling", "word-problem"],
  gen(r) {
    const first = r.int(15, 50) * 10, more = r.int(5, Math.min(25, first / 10 - 2)) * 10, item = r.pick(["backhoe", "canopy tent", "pressure washer", "kayak trailer"]);
    const right = m(`y = ${more}x + ${first - more}`);
    const wrong = distract(right, [[m(`y = ${more}x + ${first}`), "charged the first day twice"], [m(`y = ${first}x + ${more}`), "swapped the two prices"],
      [m(`y = ${first + more}x`), "added the prices"], [m(`y = ${more}x - ${first}`), "subtracted the first-day cost"]]);
    return { stem: `The cost of renting a ${item} for up to 10 days is ${money(first)} for the first day and ${money(more)} for each additional day. Which equation gives the cost ${m("y")}, in dollars, of renting the ${item} for ${m("x")} days, where ${m("x")} is a positive integer and ${m("x \\le 10")}?`,
      ...mcq(right, wrong), expl: `${m(`y = ${first} + ${more}(x - 1) = ${more}x + ${first - more}`)}.`,
      steps: ["Write first day + additional days × rate", "Expand and simplify"], value: right };
  },
},
];
