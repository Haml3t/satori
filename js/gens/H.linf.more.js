// H.linf coverage-gap templates (imported by H.linf.js): read a line from a graph; choose the function
// from a word description (official Hard: hidden unit conversion / amount still left).
import { fr, ftex, fstr, lin, fcoef, m, distract, mcq, money } from "./lib.js";
import { plane, win } from "./graph.js";

// y = (p/q)x + b as TeX
export const lineTex = (sl, b, v = "x") => (sl[0] === 0 ? `${b}` : `${fcoef(sl, v)}${b === 0 ? "" : b < 0 ? ` - ${-b}` : ` + ${b}`}`);
// a line graph through (0, b) with slope p/q, dots on two lattice points
export function lineFig(sl, b, extra = {}) {
  const [p, q] = sl, P1 = [0, b], P2 = [q, b + p], P0 = [-q, b - p];
  const w = win([P0, P1, P2, ...(extra.also || [])], { pad: 2, min: 10 });
  return plane({ ...w, curves: [{ f: (x) => (p / q) * x + b }], pts: extra.noDots ? [] : [P1, P2], ...extra.opt });
}

export default [
{
  id: "H.linf.graph", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"], tags: ["graph", "equation-of-line", "slope"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]);
    const q = d === "E" ? 1 : r.pick([2, 3, 2]), p = d === "E" ? r.nonzero(-4, 4) : r.pick([1, -1, 2, -2, 3, -3, 4, -4, 5, -5]).valueOf();
    const sl = fr(p, q); const b = r.nonzero(-5, 5);
    const right = `${f}(x) = ${lineTex(sl, b)}`;
    const inv = sl[0] ? fr(sl[1], sl[0]) : null;
    const xint = fr(-b * sl[1], sl[0]);
    const cands = [
      [`${f}(x) = ${lineTex(fr(-sl[0], sl[1]), b)}`, "slope sign error (read rise as positive while the line falls, or vice versa)"],
      [`${f}(x) = ${lineTex(sl, -b)}`, "y-intercept sign error"],
      inv ? [`${f}(x) = ${lineTex(inv, b)}`, "used run over rise for the slope"] : null,
      xint[1] === 1 && xint[0] !== b ? [`${f}(x) = ${lineTex(sl, xint[0])}`, "used the x-intercept as b"] : null,
      sl[1] === 1 && b !== sl[0] ? [`${f}(x) = ${lin(b, sl[0])}`, "swapped the slope and the y-intercept"] : null,
      inv ? [`${f}(x) = ${lineTex(fr(-inv[0], inv[1]), b)}`, "used the negative reciprocal (perpendicular) slope"] : null,
      [`${f}(x) = ${lineTex(fr(-sl[0], sl[1]), -b)}`, "sign errors on both slope and intercept"],
      [`${f}(x) = ${lineTex(fr(sl[0] + (sl[0] > 0 ? 1 : -1), sl[1]), b)}`, "miscounted the rise between the marked points"],
      [`${f}(x) = ${lineTex(sl, b + p)}`, "used the other marked point's y-value as the intercept"],
      b + p !== 0 ? [`${f}(x) = ${lineTex(fr(b + p, q), b)}`, "found the slope from the origin to a marked point"] : null,
    ].filter(Boolean);
    const wrong = distract(right, cands, (z) => z);
    return { passage: lineFig(sl, b), stem: `The graph of ${m(`y = ${f}(x)`)} is shown. Which equation defines the linear function ${m(f)}?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
      expl: `The line crosses the ${m("y")}-axis at ${m(`(0, ${b})`)}. From there it moves ${q === 1 ? "1 unit right" : `${q} units right`} and ${Math.abs(p)} unit${Math.abs(p) === 1 ? "" : "s"} ${p > 0 ? "up" : "down"}, so the slope is ${m(ftex(sl))}. So ${m(right)}.`,
      steps: ["Read the y-intercept", "Count rise over run between two grid points", "Write y = mx + b"], value: m(right) };
  },
},
{
  id: "H.linf.graph-spr", skill: "H.linf", fmt: "spr", diffs: ["M", "H"], tags: ["graph", "evaluate", "extrapolate"],
  gen(r, d) {
    const q = r.pick([1, 2, 3]), p = r.nonzero(-4, 4), b = r.nonzero(-5, 5), sl = fr(p, q);
    if (d === "M") {
      const x = sl[1] * r.int(5, 12) * (r.next() < 0.3 ? -1 : 1), v = (sl[0] * x) / sl[1] + b;
      if (v === 0) return this.gen(r, d);   // f(x) = 0 is the x-intercept: read straight off the figure
      return { passage: lineFig(sl, b), stem: `The line shown is the graph of ${m("y = f(x)")} for a linear function ${m("f")}. Find ${m(`f(${x})`)}.`,
        accepted: [String(v)], value: v,
        expl: `From the graph, the ${m("y")}-intercept is ${b} and the slope is ${m(ftex(sl))}, so ${m(`f(x) = ${lineTex(sl, b)}`)} and ${m(`f(${x}) = ${ftex(sl)}(${x}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${v}`)}.`,
        steps: ["Read the y-intercept and slope from the graph", "Write f(x)", "Substitute the x-value"] };
    }
    // H: g(x) = f(x) + c graph shown is f; asks for x where g(x) = target (hidden step: undo the shift, then solve)
    const c = r.nonzero(-9, 9), x = sl[1] * r.nonzero(-8, 12), tgt = (sl[0] * x) / sl[1] + b + c;
    return { passage: lineFig(sl, b), stem: `The line shown is the graph of ${m("y = f(x)")} for a linear function ${m("f")}. A new function is given by ${m(`g(x) = f(x) ${c < 0 ? "-" : "+"} ${Math.abs(c)}`)}. Which value of ${m("x")} makes ${m(`g(x) = ${tgt}`)} true?`,
      accepted: [String(x)], value: x,
      expl: `${m(`f(x) = ${lineTex(sl, b)}`)}, so ${m(`g(x) = ${lineTex(sl, b + c)}`)}. Setting ${m(`${lineTex(sl, b + c)} = ${tgt}`)} gives ${m(`x = ${x}`)}.`,
      steps: ["Write f(x) from the graph", "Add the shift to get g(x)", "Set g(x) equal to the value and solve"] };
  },
},
{
  id: "H.linf.choose", skill: "H.linf", fmt: "mcq", diffs: ["M", "H"], tags: ["modeling", "word-problem", "choose-function"],
  gen(r, d) {
    if (d === "M") {
      // amount still left: total D, already done S, each unit does A
      const A = r.pick([40, 50, 60, 75, 80, 120]), S = r.int(2, 9) * 25, D = S + A * r.int(6, 20);
      const [thing, unit, act, units] = r.pick([["deck", "can of stain", "stained", "cans of stain"], ["fence", "gallon of paint", "painted", "gallons of paint"], ["lawn", "bag of seed", "seeded", "bags of seed"]]);
      const right = `f(c) = ${D - S} - ${A}c`;
      const wrong = distract(right, [[`f(c) = ${D} - ${A}c`, `forgot the area already ${act}`], [`f(c) = ${S} + ${A}c`, `gave the area ${act} so far, not the area left`], [`f(c) = ${D - S} + ${A}c`, "added instead of subtracting"],
        [`f(c) = ${A}c - ${D - S}`, "reversed the subtraction"], [`f(c) = ${D} - ${A}(c + ${S})`, "added the area to the number of units"], [`f(c) = ${D - S}c - ${A}`, "swapped the rate and the starting amount"], [`f(c) = ${D + S} - ${A}c`, `added the area already ${act}`]], (z) => z);
      return { stem: `A ${thing} has a total area of ${D} square feet. So far, ${S} square feet of the ${thing} have been ${act}. Each ${unit} covers ${A} square feet. Which function ${m("f")} gives the area, in square feet, of the ${thing} that still needs to be ${act} after ${m("c")} more ${units} are used?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `Area left before any more ${units} are used: ${m(`${D} - ${S} = ${D - S}`)}. Each ${unit} takes away ${A}, so ${m(right)}.`,
        steps: ["Find the starting amount still left", "Subtract the rate times the number of units"], value: m(right) };
    }
    // H: unit conversion (cents per unit, dollars total)
    const F = r.int(8, 40), c = r.pick([5, 8, 12, 15, 25, 35, 45]);
    const [svc, u] = r.pick([["a phone plan", "minute"], ["an electric scooter rental", "minute"], ["a cloud storage plan", "gigabyte"], ["a parking garage pass", "hour"], ["a print shop account", "page"], ["a bike-share membership", "mile"]]);
    const dec = (c / 100).toFixed(2);
    const right = `C(x) = ${dec}x + ${F}`;
    const wrong = distract(right, [[`C(x) = ${c}x + ${F}`, "mixed cents and dollars"], [`C(x) = ${F}x + ${dec}`, "swapped the rate and the fixed fee"], [`C(x) = ${(c / 10).toFixed(1)}x + ${F}`, "moved the decimal point only one place"],
      [`C(x) = ${F} - ${dec}x`, "subtracted the usage charge"], [`C(x) = ${dec}(x + ${F})`, "applied the rate to the fee too"], [`C(x) = ${F * 100} + ${c}x`, "gave the cost in cents"], [`C(x) = ${c * 100}x + ${F}`, "multiplied by 100 instead of dividing"]], (z) => z);
    const stem = r.pick([
      `The monthly cost of ${svc} is a fixed fee of ${money(F)} plus ${c} cents for each ${u} used. Which function gives the total monthly cost ${m("C(x)")}, in dollars, when ${m("x")} ${u}s are used?`,
      `Each month, ${svc} charges ${c} cents per ${u} on top of a flat ${money(F)} fee. Which function ${m("C")} gives the month's total cost, in dollars, for ${m("x")} ${u}s?`,
    ]);
    return { stem,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
      expl: `${c} cents is ${money(c / 100)}, so the usage charge is ${m(`${dec}x`)} dollars. Add the fee: ${m(right)}.`,
      steps: ["Convert cents to dollars", "Rate times amount plus the fixed fee"], value: m(right) };
  },
},
];
void fstr;
