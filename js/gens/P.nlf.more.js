// P.nlf coverage-gap templates (imported by P.nlf.js): parabola / exponential graphs; exponential models from
// words (doubling period, "increased by p% of the previous", decline per year, period conversion); interpret
// f(a) = b in context; extras (shifted polynomial, a*sqrt(x+b) sign reasoning, -a^x + b, min of p).
import { fr, ftex, fstr, m, distract, mcq, money, num } from "./lib.js";
import { poly, fac, pmul, sg } from "./alg.js";
import { plane, win } from "./graph.js";

const vform = (a, h, k) => `${a === 1 ? "" : a === -1 ? "-" : a}(x ${sg(-h)})^{2} ${sg(k)}`.replace(/ \+ 0$/, "").replace(/\(x \+ 0\)|\(x - 0\)/, "x");

export default [
{
  id: "P.nlf.graph-parabola", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["graph", "quadratic", "vertex", "zeros"],
  gen(r, d) {
    // parabola with integer zeros p < q (vertex at half-integer allowed in H) and leading a = +-1
    const a = r.pick([1, -1]); const p = r.int(-6, 3); let q = p + 2 * r.int(1, 3) + (d === "H" ? r.pick([0, 1]) : 0);
    if (q === p) q += 2;
    const h = (p + q) / 2, k = -a * ((q - p) / 2) ** 2, f = (x) => a * (x - p) * (x - q);
    const vy = k, c0 = a * p * q;
    const w = win([[p, 0], [q, 0], [h, vy], [0, c0 > 14 ? 14 : c0 < -14 ? -14 : c0]], { pad: 2, min: 10 });
    const fig = plane({ ...w, curves: [{ f }] });
    if (d === "E") {
      // which is the vertex / y-intercept?
      // only ask about a point that is inside the window and on a labeled horizontal gridline
      const yl = w.ylab || 2 * (w.ystep || 1), onLab = (y) => y > w.ymin && y < w.ymax && Math.abs(y / yl - Math.round(y / yl)) < 1e-9;
      const opts = [...(Number.isInteger(h) && onLab(vy) ? ["vertex"] : []), ...(onLab(c0) ? ["yint"] : [])];
      if (!opts.length) return this.gen(r, d);
      const ask = r.pick(opts);
      const right = ask === "vertex" ? `(${h}, ${vy})` : `(0, ${c0})`;
      const wrong = distract(right, [[`(${vy}, ${h})`, "swapped the coordinates"], [`(${p}, 0)`, "picked an x-intercept"], [`(${q}, 0)`, "picked the other x-intercept"],
        [ask === "vertex" ? `(0, ${c0})` : `(${h}, ${vy})`, ask === "vertex" ? "picked the y-intercept" : "picked the vertex"], [`(0, ${-c0})`, "misread the sign of the y-intercept"], [`(${-h}, ${vy})`, "misread the sign of the vertex's x-coordinate"],
        [`(${c0}, 0)`, "put the y-intercept on the x-axis"], [`(${h}, ${-vy})`, "misread the sign of the vertex's y-coordinate"], [`(0, ${p})`, "used an x-intercept as the y-intercept"], [`(0, ${vy})`, "moved the vertex onto the y-axis"]], (z) => z);
      return { passage: fig, stem: `The graph of ${m("y = f(x)")} is shown, where ${m("f")} is a quadratic function. What is the ${ask === "vertex" ? "vertex" : m("y") + "-intercept"} of the graph?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: ask === "vertex" ? `The turning point of the parabola is ${m(right)}.` : `The graph crosses the ${m("y")}-axis at ${m(right)}.`,
        steps: [ask === "vertex" ? "Find the turning point" : "Find where the graph crosses the y-axis", "Read its coordinates (x first)"], value: m(right) };
    }
    if (d === "M") {
      const right = `f(x) = ${a === 1 ? "" : "-"}${fac(1, -p)}${fac(1, -q)}`;
      const wf = (s, P, Q) => [`f(x) = ${s === 1 ? "" : "-"}${fac(1, -P)}${fac(1, -Q)}`, (x) => s * (x - P) * (x - Q)];
      // equivalence is checked by evaluation: a candidate that equals f (or an earlier candidate) as a function is dropped
      const same = (g1, g2) => [-3, -1, 0.5, 2, 4.5].every((x) => Math.abs(g1(x) - g2(x)) < 1e-9);
      const pool = [[...wf(a, -p, -q), "took the zeros' signs into the factors"], [...wf(-a, p, q), "wrong direction of opening"], [...wf(-a, -p, -q), "sign of the zeros and the opening both wrong"],
        [...wf(a, p, -q), "sign error on one zero"], [`f(x) = ${vform(a, -h, k)}`, (x) => a * (x + h) ** 2 + k, "vertex x-coordinate sign error"],
        [...wf(a, p, q + 1), "misread one x-intercept"], [...wf(a, p - 1, q), "misread the other x-intercept"]];
      const kept = [];
      for (const [t, g, w] of pool) if (!same(g, f) && !kept.some(([, g2]) => same(g, g2))) kept.push([t, g, w]);
      const wrong = kept.map(([t, , w]) => [t, w]);
      return { passage: fig, stem: `The graph of the quadratic function ${m("f")} is shown, where ${m("y = f(x)")}. Which equation could define ${m("f")}?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `The graph crosses the ${m("x")}-axis at ${p} and ${q} and opens ${a > 0 ? "up" : "down"}, so ${m(right)} (check: ${m(`f(0) = ${c0}`)}).`,
        steps: ["Read the x-intercepts", "Write a factor (x - r) for each", "Use the opening direction for the sign"], value: m(right) };
    }
    // H: f shown; g(x) = f(x - s) + t ; which point is on g / what is the minimum of g / sum of zeros of f(x + s)
    const s = r.nonzero(-4, 4), t = r.nonzero(-5, 5);
    const ask = r.pick(["vertex", "zeros"]);
    if (ask === "vertex" || !Number.isInteger(h)) {
      const vx = h + s, vyy = vy + t;
      // both coordinates as exact fractions (a half-integer vertex gives y in quarters): never mix 7/2 with -4.25
      const fx = (v) => (Number.isInteger(v) ? String(v) : ftex(fr(Math.round(4 * v), 4)));
      const T = (x, y) => `(${fx(x)}, ${fx(y)})`;
      const right = T(vx, vyy);
      const wrong = distract(right, [[T(h - s, vyy), "shifted the wrong way horizontally"], [T(vx, vy - t), "shifted the wrong way vertically"], [T(h - s, vy - t), "both shifts reversed"],
        [T(h, vy), "gave the vertex of f, not g"], [T(h + t, vy + s), "swapped the horizontal and vertical shifts"], [T(vx, vy), "forgot the vertical shift"], [T(h, vyy), "forgot the horizontal shift"],
        [T(h - t, vy - s), "swapped and reversed both shifts"], [T(vyy, vx), "swapped the coordinates"]], (z) => z);
      return { passage: fig, stem: `The graph of the quadratic function ${m("f")} is shown, where ${m("y = f(x)")}. The function ${m("g")} is defined by ${m(`g(x) = f(x ${sg(-s)}) ${sg(t)}`)}. What are the coordinates of the vertex of the graph of ${m("y = g(x)")}?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `The vertex of ${m("f")} is ${m(T(h, vy))}. ${m(`f(x ${sg(-s)})`)} moves it ${Math.abs(s)} unit${Math.abs(s) === 1 ? "" : "s"} ${s > 0 ? "right" : "left"}, and ${m(sg(t))} moves it ${Math.abs(t)} ${t > 0 ? "up" : "down"}: ${m(right)}.`,
        steps: ["Read the vertex of f", "Inside shift: x - s moves right by s", "Outside shift: + t moves up by t"], value: m(right) };
    }
    const sum = p + q + 2 * s;
    const wrong = distract(sum, [[p + q - 2 * s, "shifted the zeros the wrong way"], [p + q, "ignored the shift"], [p + q + s, "shifted only one zero"], [-(p + q + 2 * s), "sign error"], [p * q, "multiplied the zeros"], [p + q + 2 * t, "used the vertical shift"], [p + q + 2 * s + 1, "misread a zero by one unit"], [q - p, "subtracted the zeros"], [(p + s) * (q + s), "multiplied the shifted zeros"]]);
    return { passage: fig, stem: `The graph of the quadratic function ${m("f")} is shown, where ${m("y = f(x)")}. What is the sum of the zeros of the function ${m("g")} defined by ${m(`g(x) = f(x ${sg(-s)})`)}?`,
      ...mcq(m(sum), wrong.map(([v, wh]) => [m(v), wh])), expl: `The zeros of ${m("f")} are ${p} and ${q}. Replacing ${m("x")} with ${m(`x ${sg(-s)}`)} moves the graph ${Math.abs(s)} ${s > 0 ? "right" : "left"}, so the zeros of ${m("g")} are ${p + s} and ${q + s}, with sum ${sum}.`,
      steps: ["Read the zeros of f", "Shift each zero by s", "Add"], value: sum };
  },
},
{
  id: "P.nlf.graph-exp", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["graph", "exponential"],
  gen(r, d) {
    const a = r.pick([1, 2, 3, 4, 5, 6, 8, 10]), b = r.pick([2, 2, 3, 4]), up = r.next() < 0.6;
    const base = up ? fr(b) : fr(1, b), f = (x) => a * (up ? b ** x : b ** -x);
    // grid step = a, so f(0) = a and f(+-1) = ab sit on labeled grid lines (readable, like the official figures)
    const xm = 3, ystep = a, ymax = a * (b === 2 ? 5 : b === 3 ? 10 : 17);
    const fig = plane({ xmin: -xm - 1, xmax: xm + 1, ymin: -ystep, ymax, ystep, ylab: ystep, xlab: 1, square: false, size: 300,
      curves: [{ f }], pts: [[0, a], [up ? 1 : -1, a * b]] });
    const bt = (f2) => (f2[1] === 1 ? `(${f2[0]})` : `\\left(\\frac{${f2[0]}}{${f2[1]}}\\right)`);
    const E = (A, B) => `y = ${A === 1 ? "" : A}${bt(B)}^{x}`;
    if (d === "M") {
      const right = E(a, base);
      const wrong = distract(right, [[E(a, fr(base[1], base[0])), up ? "picked a decreasing function for an increasing graph" : "picked an increasing function for a decreasing graph"], [E(a * b, base), "used the point at x = 1 as the starting value"],
        [`y = ${a}x^{${b}}`.replace(/^y = 1x/, "y = x"), "used a power function instead of an exponential"], [a === 1 ? null : `y = ${b}(${a})^{x}`, "swapped the starting value and the base"], [`y = ${up ? "" : "-"}${b}x + ${a}`.replace("y = 1x", "y = x"), "used a line through the two marked points' trend"],
        [E(a + 1, base), "misread the y-intercept"]], (z) => z);
      return { passage: fig, stem: `Which equation could represent the graph shown in the ${m("xy")}-plane?`,
        ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])), expl: `The graph crosses the ${m("y")}-axis at ${a} and the value is multiplied by ${up ? b : `1/${b}`} for each increase of 1 in ${m("x")} (it passes through ${m(`(${up ? 1 : -1}, ${a * b})`)}). So ${m(right)}.`,
        steps: ["Read the y-intercept (starting value a)", "Find the growth factor from a second point", "Write y = a·b^x"], value: m(right) };
    }
    // H: f(x) = a*b^x shown; value of f(k) for a larger k (SPR-like MCQ) or percent change
    const k = up ? r.int(4, 6) : -r.int(3, 5), v = f(k);
    const wrong = distract(v, [[a * b * k, "treated the growth as linear in x"], [a + b ** Math.abs(k), "added the starting value instead of multiplying"], [(a * b) ** Math.abs(k), "raised the starting value to the power too"],
      [a * b ** (Math.abs(k) - 1), "used one fewer factor of the base"], [b ** Math.abs(k), "forgot the starting value"], [a * Math.abs(k) ** b, "swapped base and exponent"],
      [a * b ** (Math.abs(k) + 1), "used one extra factor of the base"], [a * b + Math.abs(k) - 1, "added 1 per step instead of multiplying"], [a * (b + 1) ** Math.abs(k), "used b + 1 as the growth factor"], [(a + 1) * b ** Math.abs(k), "misread the y-intercept"]]);
    return { passage: fig, stem: `The graph of the exponential function ${m("f")} is shown, where ${m("y = f(x)")}. What is the value of ${m(`f(${k})`)}?`,
      ...mcq(m(num(v)), wrong.map(([u, wh]) => [m(num(u)), wh])), expl: `From the graph, ${m(`f(0) = ${a}`)} and ${m(`f(${up ? 1 : -1}) = ${a * b}`)}, so ${m(`f(x) = ${a === 1 ? "" : a}${bt(base)}^{x}`)}. Then ${m(`f(${k}) = ${num(v)}`)}.`,
      steps: ["Read f(0) for the starting value", "Use a second point to get the base", "Evaluate at the new input"], value: v };
  },
},
{
  id: "P.nlf.exp-words", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["exponential", "modeling", "word-problem"],
  gen(r, d) {
    const A = r.pick([200, 300, 500, 800, 1200, 1500, 2500, 3000, 4000, 6000]), AN = num(A).replace(/,/g, "{,}");
    if (d === "E") {
      const N = r.pick([5, 8, 10, 12, 20]), [thing, noun] = r.pick([["the population of a town", "the town's population"], ["the number of trees in a park", "the number of trees in the park"], ["the number of users of an app", "the number of users of the app"], ["the number of species of birds seen at a nature reserve", "the number of species seen"]]);
      const right = `f(t) = ${AN}(2)^{\\frac{t}{${N}}}`;
      const wrong = distract(right, [[`f(t) = ${AN}(2)^{${N}t}`, "multiplied t by the doubling time"], [`f(t) = 2(${AN})^{\\frac{t}{${N}}}`, "swapped the starting value and the base"],
        [`f(t) = ${AN}(${N})^{\\frac{t}{2}}`, "used the period as the base"], [`f(t) = ${AN} + 2^{\\frac{t}{${N}}}`, "added instead of multiplying"], [`f(t) = ${AN}(2)^{t}`, "doubled every year"], [`f(t) = ${AN}(0.5)^{\\frac{t}{${N}}}`, "used halving instead of doubling"]], (z) => z);
      return { stem: `In ${r.pick([2000, 2005, 2010, 2015])}, ${thing} was ${num(A)}. It doubled every ${N} years after that. Which function ${m("f")} gives ${noun} ${m("t")} years after that year?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Start ${num(A)}, multiply by 2 each time ${m("t")} increases by ${N}: exponent ${m(`\\frac{t}{${N}}`)}.`,
        steps: ["Starting value is the coefficient", "Base 2 for doubling", "Exponent = t divided by the doubling time"], value: m(right) };
    }
    if (d === "M") {
      // "increased by P% of the previous hour" (P can be > 100) or "declined p% per year"
      if (r.next() < 0.5) {
        const P = r.pick([40, 60, 90, 150, 190, 210]), base = ((100 + P) / 100).toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
        const right = `B(h) = ${AN}(${base})^{h}`;
        const wrong = distract(right, [[`B(h) = ${AN}(${(P / 100).toFixed(2).replace(/0$/, "").replace(/\.0$/, "")})^{h}`, "used the percent increase as the growth factor"], [`B(h) = ${AN}(${P})^{h}`, "used the percent as a whole number"],
          [`B(h) = ${AN}(1 + ${P})^{h}`, "added the percent without converting to a decimal"], [`B(h) = ${AN} + ${P / 100}h`.replace(/\.?0+h$/, "h"), "treated the growth as linear"], [`B(h) = ${AN}(${base})h`, "multiplied by h instead of raising to the power h"],
          [`B(h) = ${AN}(${((100 - P) / 100).toFixed(2)})^{h}`.replace("(-", "(-"), "subtracted the percent"]].filter(([v]) => !/\(-/.test(v)), (z) => z);
        const stem = r.pick([
          `A biologist started with ${num(A)} bacteria in a dish. Each hour, the number of bacteria increased by ${P}% of the number in the dish the previous hour. Which function gives the number of bacteria ${m("h")} hours after the start?`,
          `A new online video had ${num(A)} views at the end of its first hour. In each hour after that, the number of views grew by ${P}% compared with the end of the previous hour. Which function ${m("B")} gives the number of views ${m("h")} hours after the end of the first hour?`,
          `A pond had ${num(A)} lily pads when a gardener first counted them. Each week during the summer, the number of lily pads increased by ${P}% compared with one week earlier. Which function ${m("B")} models the number of lily pads ${m("h")} weeks after the first count?`,
        ]);
        return { stem,
          ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Increasing by ${P}% means multiplying by ${m(`1 + ${P / 100} = ${base}`)} each hour: ${m(right)}.`,
          steps: ["Convert the percent to a decimal", "Growth factor = 1 + rate", "Raise it to the number of periods"], value: m(right) };
      }
      const p = r.pick([4, 6, 8, 12, 15, 20, 25]), base = ((100 - p) / 100).toFixed(2);
      const right = `V(t) = ${AN}(${base})^{t}`;
      const wrong = distract(right, [[`V(t) = ${AN}(${(p / 100).toFixed(2)})^{t}`, "used the percent lost as the factor"], [`V(t) = ${AN}(${((100 + p) / 100).toFixed(2)})^{t}`, "used growth instead of decay"],
        [`V(t) = ${AN} - ${p}t`, "treated the decline as linear"], [`V(t) = ${AN}(1 - ${p})^{t}`, "forgot to convert the percent"], [`V(t) = ${AN}(${base})t`, "multiplied by t instead of raising to the power"], [`V(t) = ${AN} - ${(A * p) / 100}t`, "linear decrease by the first year's loss"]], (z) => z);
      return { stem: `The value of a machine was ${money(A)} when it was bought. Its value declined by ${p}% per year after that. Which function gives the value, in dollars, of the machine ${m("t")} years after it was bought?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Losing ${p}% keeps ${100 - p}% each year: factor ${base}. So ${m(right)}.`,
        steps: ["Decay factor = 1 - rate", "Raise it to the number of years"], value: m(right) };
    }
    // H: period conversion. f(t) = A(b)^t per year; rewrite in quarter-years (q quarters): A(b^{1/4})^q ; or per month t/12
    const b = r.pick(["1.08", "1.12", "1.2", "0.9", "1.16"]), unit = r.pick([["quarter", 4], ["month", 12]]);
    const AT = num(A).replace(/,/g, "{,}");   // thousands comma without TeX's list spacing
    const right = `g(q) = ${AT}(${b})^{\\frac{q}{${unit[1]}}}`;
    const wrong = distract(right, [[`g(q) = ${AT}(${b})^{${unit[1]}q}`, "multiplied by the number of periods instead of dividing"], [`g(q) = ${AT}(${b})^{q}`, "kept the yearly exponent"],
      [`g(q) = ${AT}\\left(\\frac{${b}}{${unit[1]}}\\right)^{q}`, "divided the factor instead of the exponent"], [`g(q) = \\frac{${AT}}{${unit[1]}}(${b})^{q}`, "divided the starting value"],
      [`g(q) = ${AT}(${b})^{q - ${unit[1]}}`, "subtracted the periods"], [`g(q) = ${unit[1]}(${AT})(${b})^{q}`, "multiplied the starting value"]], (z) => z);
    return { stem: `The function ${m(`f(t) = ${AT}(${b})^{t}`)} models a quantity ${m("t")} years after it was first measured. Which function ${m("g")} models the same quantity ${m("q")} ${unit[0]}s after it was first measured?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `${m("q")} ${unit[0]}s is ${m(`\\frac{q}{${unit[1]}}`)} years, so substitute ${m(`t = \\frac{q}{${unit[1]}}`)}: ${m(right)}.`,
      steps: ["Write years in terms of the new unit", "Substitute into the exponent"], value: m(right) };
  },
},
{
  id: "P.nlf.interpret", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M"], tags: ["interpretation", "function-notation", "context"],
  gen(r, d) {
    const S = r.pick([
      { f: "P", v: "t", what: "the number of birds in a wildlife area", unit: "years after 2010", out: "birds" },
      { f: "K", v: "s", what: "the stopping distance, in feet, of a car", unit: "miles per hour, the car's speed", out: "feet", speed: true },
      { f: "C", v: "n", what: "the total cost, in dollars, to produce", unit: "units", out: "dollars", units: true },
    ]);
    // M: the model is given too (more to read past); its output at a is b
    const a = r.int(4, 40), k = r.int(2, 9), F = r.int(20, 300), g = r.int(3, 12), P0 = r.int(100, 500);
    const b = d === "M" ? (S.speed ? Math.round((a * a) * 5 + a * 100) / 100 : S.units ? k * a + F : P0 + g * a) : r.int(50, 900);
    const model = d !== "M" ? "" : S.speed ? ` It is modeled by ${m("K(s) = 0.05s^{2} + s")}.` : S.units ? ` It is defined by ${m(`C(n) = ${k}n + ${F}`)}.` : ` It is defined by ${m(`P(t) = ${P0} + ${g}t`)}.`;
    const right = S.speed ? `A car moving at ${a} miles per hour has a stopping distance of ${b} feet.` : S.units ? `The total cost to produce ${a} units is ${money(b)}.` : `There were ${b} birds in the wildlife area ${a} years after 2010.`;
    const wrong = S.speed ? [[`A car moving at ${b} miles per hour has a stopping distance of ${a} feet.`, "swapped input and output"], [`The stopping distance increases by ${b} feet for each increase of ${a} miles per hour.`, "read it as a rate of change"],
      [`A car stops ${a} seconds after moving ${b} feet.`, "invented a time quantity"], [`A car moving at ${a} miles per hour travels ${b} miles.`, "confused distance traveled with stopping distance"], [`The car's speed is ${a} miles per hour after it has traveled ${b} feet.`, "read the output as a distance already traveled"]]
      : S.units ? [[`The total cost to produce ${b} units is ${money(a)}.`, "swapped input and output"], [`Each unit costs ${money(b)}.`, "read the total as a per-unit cost"], [`The cost increases by ${money(b)} for every ${a} units.`, "read it as a rate of change"],
        [`Producing ${a} units saves ${money(b)}.`, "invented a saving"], [`The cost to produce each of the ${a} units is ${money(b)}.`, "read the total as the cost of each unit"]]
      : [[`There were ${a} birds in the wildlife area ${b} years after 2010.`, "swapped input and output"], [`The number of birds increased by ${b} in ${a} years.`, "read it as a change, not a value"], [`There were ${b} birds in the year ${a}.`, "read the input as a calendar year"],
        [`The number of birds increases by ${b} each year.`, "read it as a rate"], [`There were ${b} birds in 2010.`, "ignored the input"]];
    wrong.push([S.speed ? `A car moving at ${a} miles per hour takes ${b} seconds to stop.` : S.units ? `Producing one more unit after ${a} units costs ${money(b)}.` : `There were ${b} more birds in ${2010 + a} than in 2010.`, S.speed ? "used the wrong unit for the output" : "confused a value with a change from the start"]);
    const fn = S.speed ? `${S.f}(s)` : `${S.f}(${S.v})`;
    const desc = S.speed ? `The function ${m(S.f)} gives the stopping distance, in feet, of a car moving at ${m("s")} miles per hour.` : S.units ? `The function ${m(S.f)} gives the total cost, in dollars, to produce ${m("n")} units of a product.` : `The function ${m(S.f)} gives the number of birds in a wildlife area ${m("t")} years after 2010.`;
    void fn;
    return { stem: `${desc}${model} What does ${m(`${S.f}(${a}) = ${b}`)} tell you in this situation?`,
      ...mcq(right, distract(right, wrong, (z) => z)), expl: `${m(`${S.f}(${a}) = ${b}`)} means the input is ${a} and the output is ${b}. ${right}`,
      steps: ["Identify the input (inside the parentheses)", "Identify the output (the value)", "Translate both with units"], value: right };
  },
},
{
  id: "P.nlf.structure", skill: "P.nlf", fmt: "spr", diffs: ["H"], tags: ["parameters", "structure", "polynomial"],
  gen(r) {
    const kind = r.pick(["shift", "minp", "negexp", "parity"]);
    if (kind === "shift") {
      // f(x) = (x - p)(x - q)(x + s); g(x) = f(x) + c ; g(a) given at a zero of f -> c ; ask g(b) at another point
      const p = r.int(1, 6), q = -r.int(1, 5), s = r.int(1, 5), c = r.nonzero(-20, 30), x0 = r.pick([p, q, -s]);
      const P = pmul(pmul([1, -p], [1, -q]), [1, s]), x1 = r.int(-2, 3), v = P.reduce((acc, co) => acc * x1 + co, 0) + c;
      return { stem: `The function ${m("f")} is defined by ${m(`f(x) = ${fac(1, -p)}${fac(1, -q)}${fac(1, s)}`)}. The function ${m("g")} is defined by ${m("g(x) = f(x) + k")}, where ${m("k")} is a constant. If ${m(`g(${x0}) = ${c}`)}, what is the value of ${m(`g(${x1})`)}?`,
        accepted: [String(v)], value: v, expl: `${m(`f(${x0}) = 0`)} (it's a zero), so ${m(`k = ${c}`)}. Then ${m(`g(${x1}) = f(${x1}) ${sg(c)} = ${v - c} ${sg(c)} = ${v}`)}.`,
        steps: ["Notice the given input is a zero of f", "So g at that input equals k", "Evaluate f at the new input and add k"] };
    }
    if (kind === "minp") {
      // p(x) + c = (x - h)^2 + e*? ; p(x) + c = x^2 - 2hx + ... find minimum of p
      const h = r.nonzero(-9, 9), c = r.int(10, 80), K = r.int(-30, 30);
      // p(x) = x^2 - 2h x + (h^2 + K) - c -> min = K - c
      const C0 = h * h + K;
      const v = K - c;
      return { stem: `For the quadratic function ${m("p")}, ${m(`p(x) + ${c} = ${poly([1, -2 * h, C0])}`)}. What is the minimum value of ${m("p(x)")}?`,
        accepted: [String(v)], value: v, expl: `${m(`${poly([1, -2 * h, C0])} = (x ${sg(-h)})^{2} ${sg(K)}`)}, so ${m(`p(x) = (x ${sg(-h)})^{2} ${sg(K - c)}`)}. The minimum is ${v}.`,
        steps: ["Complete the square on the right side", "Subtract the constant to isolate p(x)", "Read the minimum (vertex y-value)"] };
    }
    if (kind === "negexp") {
      // f(x) = -a^x + b passes through (0, y0) and (1, y1): find a + b  (a>1)
      const a = r.int(2, 9), b = r.int(5, 40), y0 = -1 + b, y1 = -a + b;
      return { stem: `Let ${m("f(x) = -a^{x} + b")} for some positive constants ${m("a")} and ${m("b")}. The points ${m(`(0, ${y0})`)} and ${m(`(1, ${y1})`)} are on the graph of ${m("y = f(x)")}. Find ${m("a + b")}.`,
        accepted: [String(a + b)], value: a + b, expl: `${m(`f(0) = -1 + b = ${y0}`)}, so ${m(`b = ${b}`)}. ${m(`f(1) = -a + ${b} = ${y1}`)}, so ${m(`a = ${a}`)}. Sum ${a + b}.`,
        steps: ["Use a^0 = 1 at x = 0 to find b", "Use x = 1 to find a", "Add"] };
    }
    // parity: y = a x^2 + b x + c with vertex (h, k) and x-intercept at x0: find a + b + c (= f(1))
    const h = r.nonzero(-4, 4), d = r.int(1, 5), A = r.pick([1, -1, 2, -2]), x0 = h + d, K = -A * d * d;
    const B = -2 * A * h, C = A * h * h + K, v = A + B + C;
    return { stem: `The graph of ${m("y = ax^{2} + bx + c")}, where ${m("a")}, ${m("b")}, and ${m("c")} are constants, has its vertex at ${m(`(${h}, ${K})`)} and crosses the ${m("x")}-axis at ${m(`(${x0}, 0)`)}. What is the value of ${m("a + b + c")}?`,
      accepted: [String(v)], value: v, expl: `${m(`y = a(x ${sg(-h)})^{2} ${sg(K)}`)}. At ${m(`x = ${x0}`)}: ${m(`0 = a(${d * d}) ${sg(K)}`)}, so ${m(`a = ${A}`)}. ${m("a + b + c")} is ${m("y")} at ${m("x = 1")}: ${m(`${A}(1 ${sg(-h)})^{2} ${sg(K)} = ${v}`)}.`,
      steps: ["Write vertex form", "Use the x-intercept to find a", "Notice a + b + c = y(1)", "Evaluate"] };
  },
},
{
  id: "P.nlf.sqrt-sign", skill: "P.nlf", fmt: "mcq", diffs: ["H"], tags: ["radical", "graph", "sign-reasoning"],
  gen(r) {
    // f(x) = a sqrt(x + b) + c; given graph-free description: which could be true about a, b?
    const aNeg = r.next() < 0.5, bNeg = r.next() < 0.5;
    const a = (aNeg ? -1 : 1) * r.int(1, 5), b = (bNeg ? -1 : 1) * r.int(1, 9);
    const start = -b, startTxt = `(${start}, 0)`;
    const dir = aNeg ? "decreasing" : "increasing";
    const right = `${aNeg ? "a < 0" : "a > 0"} \\text{ and } ${bNeg ? "b < 0" : "b > 0"}`;
    const combos = [["a > 0", "b > 0"], ["a > 0", "b < 0"], ["a < 0", "b > 0"], ["a < 0", "b < 0"]].map(([u, v]) => `${u} \\text{ and } ${v}`);
    const why = (t) => {
      const wa = t.startsWith("a > 0") === aNeg, wb = t.includes("b > 0") === bNeg;
      return wa && wb ? "read both signs backwards" : wa ? "matched an increasing graph to a negative coefficient (or the reverse)" : "took the sign of b from the starting x-value instead of its opposite";
    };
    const wrong = combos.filter((t) => t !== right).map((t) => [t, why(t)]);
    wrong.push([`${aNeg ? "a < 0" : "a > 0"} \\text{ and } b = ${start}`, "took b equal to the starting x-value instead of its opposite"], [`${aNeg ? "a > 0" : "a < 0"} \\text{ and } b = 0`, "assumed the graph starts at the origin"]);
    return { stem: `The function ${m("f")} is defined by ${m("f(x) = a\\sqrt{x + b}")}, where ${m("a")} and ${m("b")} are constants. The graph of ${m("y = f(x)")} in the ${m("xy")}-plane starts at the point ${m(startTxt)} and is ${dir} for all ${m(`x > ${start}`)}. Which of the following must be true?`,
      ...mcq(m(right), distract(right, wrong, (z) => z).map(([v, w]) => [m(v), w])),
      expl: `The graph starts where ${m("x + b = 0")}, so ${m(`x = -b = ${start}`)} and ${m(`b = ${b}`)}. A square root increases, so ${dir} means ${m(aNeg ? "a < 0" : "a > 0")}.`,
      steps: ["The starting x-value makes the radicand zero: x = -b", "The square root grows, so the sign of a sets the direction"], value: m(right) };
  },
},
];
void fstr;
