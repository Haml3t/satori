// Linear functions. Survey patterns: evaluate f(a); solve f(x)=k; find b from f(a)=k;
// equation from two points / slope+point / f(a),f(b); interpret slope or intercept in context;
// H: piecewise-ish rental ("first day then each additional"), shifted graph.
import { fr, sfr, ftex, fstr, lin, coef, m, distract, mcq, money } from "./lib.js";
import more from "./H.linf.more.js";
import { H_LINF } from "./gaps3-hp.js";

import { H4_LINF } from "./gaps4-h.js";
const fmtLine = (a, b, f = "f") => m(`${f}(x) = ${lin(a, b)}`);
const fmtLineF = (sl, b, f = "f") => m(`${f}(x) = ${sl[1] === 1 ? lin(sl[0], b) : `${ftex(sl)}x ${b < 0 ? "-" : "+"} ${Math.abs(b)}`}`);

export default [
{
  id: "H.linf.evaluate", skill: "H.linf", fmt: "mcq", diffs: ["E"], tags: ["function-notation"],
  gen(r) {
    const f = r.pick(["f", "g", "h"]), a = r.nonzero(-9, 9), b = r.nonzero(-15, 15), x = r.nonzero(-8, 12), v = a * x + b;
    const wrong = distract(v, [[a * -x + b, "sign error with a negative input"], [Math.abs(a) === 1 ? null : a + x + b, "added the coefficient to the input instead of multiplying"], [a * x - b, "subtracted the constant instead of adding"], [a * (x + b), "added before multiplying (order of operations)"],
      [(x - b) / a, "solved f(x) = input instead of evaluating"], [-(a * x + b), "dropped a negative"], [a * x, "forgot the constant term"], [x + b, "ignored the coefficient"], [v + 1, "arithmetic slip"]].filter(([u]) => u != null && Number.isInteger(u)));
    return { stem: `The function ${m(f)} is defined by ${fmtLine(a, b, f)}. What is the value of ${m(`${f}(${x})`)}?`,
      ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
      expl: `${m(`${f}(${x}) = ${a === 1 ? "" : a === -1 ? "-" : a}(${x}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${v}`)}.`,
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
    return { stem: `${m(`f(x) = ${coef(a)} + b`)}<br>In the linear function above, ${m("b")} is a constant. If ${m(`f(${x}) = ${v}`)}, what is ${m("b")}?`,
      accepted: [String(b)], value: b,
      expl: `${m(`${a}(${x}) + b = ${v}`)}, so ${m(`b = ${v} - (${a * x}) = ${b}`)}.`,
      steps: [`Substitute x = ${x}`, "Solve for b"] };
  },
},
{
  id: "H.linf.two-points", skill: "H.linf", fmt: "mcq", diffs: ["M"], tags: ["slope", "equation-of-line"],
  gen(r, d) {
    // M: f(0)=b and f(x1)=y1 ; H: f(x1)=y1, f(x2)=y2 with fractional slope possible
    const f = r.pick(["f", "g", "h"]);
    // official labels both forms Medium (points incl. (0, b), and two values f(x1), f(x2))
    if (r.next() < 0.5) {
      const a = r.nonzero(-6, 9), b = r.nonzero(-12, 20), x1 = r.int(2, 9), y1 = a * x1 + b;
      const right = m(`${f}(x) = ${lin(a, b)}`);
      const wrong = distract(right, [[m(`${f}(x) = ${lin(b, a)}`), "swapped slope and intercept"],
        [m(`${f}(x) = ${lin(-a, b)}`), "slope sign error"], [m(`${f}(x) = ${lin(y1, b)}`), "used a y-value as the slope"],
        [m(`${f}(x) = ${lin(a, y1)}`), "used the wrong point for the intercept"], [m(`${f}(x) = ${lin(a, -b)}`), "intercept sign error"], [m(`${f}(x) = ${lin(-a, -b)}`), "sign errors"], [m(`${f}(x) = ${lin(x1, b)}`), "used the x-value as the slope"], [m(`${f}(x) = ${lin(a + 1, b)}`), "slope arithmetic"]]);
      return { stem: `The points ${m(`(0, ${b})`)} and ${m(`(${x1}, ${y1})`)} both lie on the graph of a linear function ${m(f)} in the ${m("xy")}-plane. Which of these equations defines ${m(f)}?`,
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
      { what: "the number of sample cups of soup a deli still has left to hand out", x: "hours", unit: "cups", start: [80, 160], rate: [-12, -4] },
      { what: "the length, in centimeters, of a crystal", x: "years", unit: "centimeters", start: [150, 300], rate: [3, 12] },
      { what: "the number of gallons of water left in a tank", x: "minutes", unit: "gallons", start: [200, 600], rate: [-15, -5] },
      { what: "the total savings, in dollars, in an account", x: "weeks", unit: "dollars", start: [40, 300], rate: [10, 35] },
    ]);
    const b = r.int(...S.start), a = r.int(...S.rate), t = r.int(2, 8), v = b + a * t;
    if (v < 0) return this.gen(r, d);   // a count or amount left can't be negative (-12(8) + 95 = -1 cups)
    if (d === "E" && r.next() < 0.5) {
      // described in words, no equation given (official E style: starting value + constant rate)
      const wrong = distract(v, [[b + a, "added one period's change only"], [b - a * t, "sign error on the rate"], [a * t, "forgot the starting amount"], [b * t, "multiplied the starting amount"], [b, "picked the starting value"], [b + a * (t + 1), "counted one period too many"], [b + a * (t - 1), "counted one period too few"]]);
      return { stem: `When record keeping began, ${S.what} was ${b}. It ${a < 0 ? "decreased" : "increased"} at a constant rate of ${Math.abs(a)} ${S.unit} per ${S.x.replace(/s$/, "")}. According to this, what was this amount ${t} ${S.x} after record keeping began?`,
        ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])), expl: `Start + rate × time: ${m(`${b} ${a < 0 ? "-" : "+"} ${Math.abs(a)}(${t}) = ${v}`)}.`,
        steps: ["Write start + rate × time", "Compute"], value: v };
    }
    if (d === "E") {
      const wrong = distract(v, [[b + a, "evaluated at 1"], [b - a * t, "sign error on the rate"], [a * t, "forgot the starting amount"], [b, "picked the starting value"], [(b + a) * t, "multiplied the whole expression by the input"], [b * t + a, "swapped slope and intercept"], [b + a + t, "added the input instead of multiplying"]]);
      return { stem: `The function ${m(`f(x) = ${lin(a, b)}`)} gives ${S.what} after ${m("x")} ${S.x}. What is the value of ${m(`f(${t})`)}?`,
        ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])), expl: `${m(`f(${t}) = ${a}(${t}) + ${b} = ${v}`)}.`,
        steps: [`Substitute ${t}`, "Compute"], value: v };
    }
    if (a < 0 && r.next() < 0.5) {
      // interpret f(z) = 0 (official M): when the quantity runs out
      const z = Math.ceil(b / -a), B = -a * z, per = S.x.replace(/s$/, "");
      const right2 = `${z} ${S.x} after the start, the amount remaining is 0 ${S.unit}.`;
      const ws2 = [[`The amount decreases by ${z} ${S.unit} each ${per}.`, "read the input as a rate"], [`At the start, there are ${z} ${S.unit}.`, "read the input as the starting amount"], [`0 ${S.x} after the start, there are ${z} ${S.unit} remaining.`, "swapped input and output"],
        [`After ${z} ${S.x}, ${B} ${S.unit} have been given away in total per ${per}.`, "mixed the starting amount into the rate"], [`It takes ${-a} ${S.x} for the amount to reach 0.`, "read the slope as the time"], [`After ${z} ${S.x}, the amount has decreased by 0 ${S.unit}.`, "read the output 0 as no change"]];
      return { stem: `The function ${m(`f(x) = ${B} - ${-a}x`)} gives ${S.what} after ${m("x")} ${S.x}. What does ${m(`f(${z}) = 0`)} mean in this situation?`,
        ...mcq(right2, ws2), expl: `The input ${z} is the number of ${S.x}; the output 0 is ${S.what}. So after ${z} ${S.x}, nothing remains.`,
        steps: ["Identify input (time) and output (amount)", "Translate f(input) = output into words"], value: right2 };
    }
    const right = `${a < 0 ? "Decrease" : "Increase"} of ${Math.abs(a)} ${S.unit} per ${S.x.replace(/s$/, "")}`;
    const ws = [[`${a < 0 ? "Decrease" : "Increase"} of ${b} ${S.unit} per ${S.x.replace(/s$/, "")}`, "mixed up slope and intercept"],
      [`Total of ${Math.abs(a)} ${S.unit} after ${b} ${S.x}`, "read the slope as a total"],
      [`${a < 0 ? "Increase" : "Decrease"} of ${Math.abs(a)} ${S.unit} per ${S.x.replace(/s$/, "")}`, "sign of the slope"],
      [`The amount at the start is ${Math.abs(a)} ${S.unit}`, "read the slope as the initial value"], [`It takes ${Math.abs(a)} ${S.x} for the amount to change by ${b} ${S.unit}`, "inverted the rate"],
      [`${a < 0 ? "Decrease" : "Increase"} of ${Math.abs(a)}% per ${S.x.replace(/s$/, "")}`, "treated a constant change as a percent change"]];
    return { stem: `The function ${m(`f(x) = ${lin(a, b)}`)} gives ${S.what} after ${m("x")} ${S.x}. What is the best interpretation of ${m(String(Math.abs(a)))} in this context?`,
      ...mcq(right, ws), expl: `${a} is the slope: the change per ${S.x.replace(/s$/, "")}. It is ${a < 0 ? "negative, so the amount decreases" : "positive, so the amount increases"}.`,
      steps: ["Identify slope vs. intercept", "Attach units and direction"], value: right };
  },
},
{
  id: "H.linf.change", skill: "H.linf", fmt: "mcq", diffs: ["H"], tags: ["slope", "rate-of-change", "interpretation"],
  gen(r) {
    // f(x) = (p/q)(x - c) + d ; input increases by D -> output increases by (p/q)D  (the shift c and d are traps)
    const [p, q] = r.pick([[9, 5], [5, 9], [3, 2], [5, 2], [4, 3], [7, 4], [2, 5], [3, 4]]), c = r.pick([32, 40, 100, 273, 15, 60]), dd = r.int(5, 50);
    const D = q * r.int(2, 12), inc = p * D / q;
    const wrong = distract(inc, [[q * D / p, "used the reciprocal of the slope"], [inc + dd, "added the constant term"], [p * D, "multiplied by the numerator only"], [D, "assumed the output changes by the same amount"], [inc - dd, "subtracted the constant term"], [p * (D - c) / q, "subtracted the shift from the change"], [p * (D - c) / q + dd, "evaluated the function at the change"]].filter(([v]) => Number.isFinite(v) && Math.abs(v - Math.round(v * 100) / 100) < 1e-9).map(([v, w]) => [Math.round(v * 100) / 100, w]));
    const ctxs = [["F", "the reading on scale B that corresponds to a reading of $x$ on scale A"], ["C", "the cost, in dollars, of a job that uses $x$ pounds of material"], ["T", "the temperature, in degrees, of a liquid $x$ minutes after a heater is switched on"]];
    const [F, what] = r.pick(ctxs);
    const fx = `\\frac{${p}}{${q}}(x - ${c}) + ${dd}`;
    return { stem: `${m(`${F}(x) = ${fx}`)}<br>The function ${m(F)} gives ${what}. If the value of ${m("x")} increases by ${D}, by how much does ${m(`${F}(x)`)} increase?`,
      ...mcq(m(inc), wrong.map(([v, w]) => [m(v), w])),
      expl: `${m(F)} is linear with slope ${m(`\\frac{${p}}{${q}}`)}, so each 1-unit increase in ${m("x")} adds ${m(`\\frac{${p}}{${q}}`)}. An increase of ${D} adds ${m(`\\frac{${p}}{${q}}(${D}) = ${inc}`)}. The ${c} and ${dd} only shift the graph; they don't affect changes.`,
      steps: ["Identify the slope (rate of change)", "Multiply the slope by the change in x"], value: inc };
  },
},
{
  id: "H.linf.extrapolate", skill: "H.linf", fmt: "spr", diffs: ["H"], tags: ["modeling", "two-points", "word-problem"],
  gen(r) {
    // linear model through (Y1, P1) and (Y2, P2); value at Y3 (nearest whole number)
    const Y1 = r.int(1980, 2000), span = r.pick([10, 12, 15, 16, 20, 24, 25]), Y2 = Y1 + span, ext = r.int(3, 9), Y3 = Y2 + ext;
    const P1 = r.int(20, 200), P2 = P1 + r.int(40, 300);
    const v = P2 + (P2 - P1) * ext / span, ans = Math.round(v);
    const thing = r.pick(["population, in thousands, of a city", "number, in thousands, of registered vehicles in a county", "enrollment, in hundreds, at a university"]);
    return { stem: `Analysts fit a linear model to the ${thing} for the years ${Y1} through ${Y3}. According to the model, the value is ${P1} for ${Y1} and ${P2} for ${Y2}. The model's value for ${Y3} is ${m("x")}. What is ${m("x")}, rounded to the nearest whole number?`,
      accepted: [String(ans)], value: ans,
      expl: `Rate ${m(`= \\frac{${P2} - ${P1}}{${Y2} - ${Y1}} = \\frac{${P2 - P1}}{${span}}`)} per year. From ${Y2} to ${Y3} is ${ext} years: ${m(`x = ${P2} + \\frac{${P2 - P1}}{${span}}(${ext}) \\approx ${Math.round(v * 100) / 100}`)}, so ${ans}.`,
      steps: ["Find the rate of change per year", "Count the years from the known point", "Add rate × years and round"] };
  },
},
{
  id: "H.linf.rental", skill: "H.linf", fmt: "mcq", diffs: ["H"], tags: ["modeling", "word-problem"],
  gen(r) {
    if (r.next() < 0.4) {
      // first session free, second half price, rest full price (x >= 2): f(x) = p(x - 2) + p/2 = p x - 1.5p
      const p = r.pick([18, 22, 24, 26, 28, 30, 34, 36, 40, 44]), c = 1.5 * p, place = r.pick(["yoga studio", "climbing gym", "music school", "swim center"]);
      const fm = (k) => (Number.isInteger(k) ? `${k}` : k.toFixed(1));
      const right = m(`f(x) = ${p}x - ${fm(c)}`);
      const wrong = distract(right, [[m(`f(x) = ${p}x - ${fm(p / 2)}`), "only subtracted the half-price discount"], [m(`f(x) = ${p}x - ${p}`), "only removed the free session"], [m(`f(x) = ${p}x + ${fm(p / 2)}`), "added the half-price session on top of x full sessions"], [m(`f(x) = ${fm(p / 2)}x`), "charged half price for every session"], [m(`f(x) = ${p}x - ${2 * p}`), "made both of the first two sessions free"], [m(`f(x) = ${p}x - ${fm(p / 2 + 2 * p)}`), "subtracted the half-price amount on top of two free sessions"]]);
      return { stem: `A ${place} normally charges ${money(p)} per session. With a new-member offer, session 1 costs nothing, session 2 costs half the normal price, and every later session costs the normal price. Which function ${m("f")} gives the total cost, in dollars, of ${m("x")} sessions bought with the offer, for ${m("x \\ge 2")}?`,
        ...mcq(right, wrong), expl: `Session 1 costs 0, session 2 costs ${fm(p / 2)}, and the other ${m("x - 2")} sessions cost ${p} each: ${m(`f(x) = ${fm(p / 2)} + ${p}(x - 2) = ${p}x - ${fm(c)}`)}.`,
        steps: ["Price each kind of session", "Add: half price + full price × (x - 2)", "Simplify"], value: right };
    }
    const first = r.int(15, 50) * 10, more = r.int(5, Math.min(25, first / 10 - 2)) * 10, item = r.pick(["backhoe", "canopy tent", "pressure washer", "kayak trailer"]);
    const right = m(`y = ${more}x + ${first - more}`);
    const wrong = distract(right, [[m(`y = ${more}x + ${first}`), "charged the first day twice"], [m(`y = ${first}x + ${more}`), "swapped the two prices"],
      [m(`y = ${first + more}x`), "added the prices"], [m(`y = ${more}x - ${first}`), "subtracted the first-day cost"],
      [m(`y = ${first}x - ${first - more}`), "charged the first-day rate for every day"], [m(`y = ${more}x + ${first + more}`), "added the extra-day rate to the first day"], [m(`y = ${more}x`), "dropped the first-day charge"]]);
    return { stem: `A shop rents out a ${item} for at most 10 days. Day 1 costs ${money(first)}, and each day after that costs ${money(more)}. Which equation gives the total cost ${m("y")}, in dollars, of a rental lasting ${m("x")} days, where ${m("x")} is a whole number from 1 to 10?`,
      ...mcq(right, wrong), expl: `${m(`y = ${first} + ${more}(x - 1) = ${more}x + ${first - more}`)}.`,
      steps: ["Write first day + additional days × rate", "Expand and simplify"], value: right };
  },
},
...more,
...H_LINF,
...H4_LINF,
];
