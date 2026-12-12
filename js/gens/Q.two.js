// Two-variable data: models and scatterplots.
// Survey patterns (pattern study only, no CB text reused):
//  E: read a prediction off a line of best fit; describe the association; linear function from a table; constant rate -> linear
//  M: which equation could be the line of best fit (sign of slope, intercept); difference between actual and predicted;
//     linear vs nonlinear table
//  H: estimated slope and its meaning, predicted change for a k-unit increase, exponential decrease by a percent,
//     linear vs exponential growth comparison
import { m, num, money, lin } from "./lib.js";
import { nmcq, tmcq, table, scatter, rd } from "./Q.svg.js";
import { Q4_TWO } from "./gaps4-q.js";
import { TWO } from "./Q.gaps.js";   // coverage-gap templates
import { TWO2 } from "./gaps2-b.js";   // curved-model scatterplot gap templates
import { QD } from "./gaps3-qs.js";   // graph read-off / interpret-with-figure gap templates

const CTX = [
  { x: "Temperature (°C)", y: "Number of visitors", xs: "the average temperature, in degrees Celsius,", ys: "the number of visitors to a beach", per: "visitors", ask: (X) => `how many visitors are predicted on a day when the average temperature is ${X} degrees Celsius` },
  { x: "Hours studied", y: "Test score", xs: "the number of hours a student studied", ys: "the student's test score", per: "points", ask: (X) => `what test score is predicted for a student who studied for ${X} hours` },
  { x: "Age of tree (years)", y: "Height (feet)", xs: "the age, in years, of a tree", ys: "the tree's height, in feet", per: "feet", ask: (X) => `what height, in feet, is predicted for a tree that is ${X} years old` },
  { x: "Years since planting", y: "Harvest (pounds)", xs: "the number of years since an orchard was planted", ys: "the weight, in pounds, of the fruit harvested from it that year", per: "pounds", ask: (X) => `what harvest weight, in pounds, is predicted for the year ${X} years after the orchard was planted` },
  { x: "Distance (miles)", y: "Delivery cost (dollars)", xs: "the delivery distance, in miles,", ys: "the delivery cost, in dollars", per: "dollars", ask: (X) => `what delivery cost, in dollars, is predicted for a delivery distance of ${X} miles` },
];
// pick a "nice" line + scattered points that hug it; ranges chosen so the line hits grid crossings
function nicePlot(r, sign = 1) {
  const xstep = r.pick([1, 2, 5]), xmax = xstep * 10;
  const ystep = r.pick([2, 5, 10, 20]), ymax = ystep * 10;
  // rise dy grid squares per dx grid squares; total change over the plot = 10*dy/dx squares (4 to 7.5)
  const [dy, dx] = r.pick([[1, 2], [2, 5], [3, 5], [3, 4], [1, 2]]);
  const slope = sign * (ystep * dy) / (xstep * dx), span = Math.ceil((10 * dy) / dx);
  const b = sign > 0 ? ystep * r.int(1, 9 - span) : ystep * r.int(span + 1, 9);
  const f = (x) => slope * x + b;
  const pts = [];
  for (let i = 1; i <= 9; i++) {
    const x = rd(xstep * (i + (r.next() - 0.5) * 0.6), 2), y = f(x) + (r.next() - 0.5) * ystep * 1.6;
    if (y > 0 && y < ymax) pts.push([x, rd(y, 2)]);
  }
  return { xstep, xmax, ystep, ymax, slope, b, f, pts, dx, dy };
}

export default [
{
  id: "Q.two.predict", skill: "Q.two", fmt: "spr", diffs: ["E", "M"], tags: ["scatterplot", "line-of-best-fit", "prediction"],
  gen(r, d) {
    const P = nicePlot(r, r.next() < 0.75 ? 1 : -1);
    // x on a grid line where the line crosses a grid intersection
    const X = P.xstep * P.dx * r.int(1, Math.floor(10 / P.dx));
    const Y = rd(P.f(X), 2), C = r.pick(CTX);
    const svg = scatter({ pts: P.pts, xmax: P.xmax, ymax: P.ymax, xstep: P.xstep, ystep: P.ystep, xlabel: C.x, ylabel: C.y, line: [P.slope, P.b] });
    if (d === "E")
      return { passage: svg, stem: `The scatterplot shows the relationship between ${C.xs} and ${C.ys}. The line drawn through the data is a line of best fit. Using that line, ${C.ask(num(X))}?`,
        accepted: [String(Y)], value: Y, expl: `Go up from ${m(`x = ${X}`)} to the line, then across: the line passes through ${m(`(${X}, ${Y})`)}.`,
        steps: [`Find ${num(X)} on the horizontal axis`, "Go straight up to the LINE (not a data point)", "Read across to the vertical axis"] };
    // M: data point vs predicted value
    // M: both values must be READ off the grid, so put the data point at an x where the line crosses a grid
    // intersection (every horizontal gridline is labeled) and a whole number of gridlines above/below it
    const xi = P.xstep * P.dx * r.int(1, Math.floor(9 / P.dx)), yi = rd(P.f(xi) + P.ystep * r.pick([-3, -2, -1, 1, 2, 3]), 2);
    if (yi <= 0 || yi >= P.ymax) return this.gen(r, d);
    const pts = [...P.pts.filter((q) => Math.abs(q[0] - xi) > P.xstep * 0.5), [xi, yi]];
    const svg2 = scatter({ pts, xmax: P.xmax, ymax: P.ymax, xstep: P.xstep, ystep: P.ystep, xlabel: C.x, ylabel: C.y, line: [P.slope, P.b] });
    const diff = rd(Math.abs(yi - P.f(xi)), 2);
    return { passage: svg2, stem: `The scatterplot shows the relationship between ${C.xs} and ${C.ys}, along with a line of best fit. For the data point with ${m(`x = ${xi}`)}, what is the positive difference between its actual ${m("y")}-value and the ${m("y")}-value predicted by the line of best fit?`,
      accepted: [String(diff)], value: diff, expl: `The data point is at ${m(`(${xi}, ${yi})`)}; the line gives ${m(`y = ${rd(P.f(xi), 2)}`)} there. Difference ${m(`= ${diff}`)}.`,
      steps: ["Read the actual y of the data point", "Read the line's y at the same x", "Subtract"] };
  },
},
{
  id: "Q.two.fit-eq", skill: "Q.two", fmt: "mcq", diffs: ["M", "H"], tags: ["line-of-best-fit", "slope", "equation"],
  gen(r, d) {
    const sign = r.next() < 0.5 ? 1 : -1, P = nicePlot(r, sign), C = { x: "x", y: "y" };
    const svg = scatter({ pts: P.pts, xmax: P.xmax, ymax: P.ymax, xstep: P.xstep, ystep: P.ystep, xlabel: C.x, ylabel: C.y, line: [P.slope, P.b] });
    const s = rd(P.slope, 3), b = P.b;
    if (d === "M") {
      const right = m(`y = ${lin(s, b)}`);
      return { passage: svg, stem: `The scatterplot shows data for two variables, ${m("x")} and ${m("y")}, and the line of best fit for the data. Which equation describes that line?`,
        ...tmcq(right, [[m(`y = ${lin(-s, b)}`), "slope sign wrong (check rising vs falling)"], [m(`y = ${lin(rd(1 / s, 3), b)}`), "used run over rise"], [m(`y = ${lin(s, b + P.ystep * 2)}`), "misread the y-intercept"], [m(`y = ${lin(rd(-1 / s, 3), b)}`), "used run over rise with the wrong sign"], [m(`y = ${lin(b, s)}`), "swapped the slope and the intercept"], [m(`y = ${lin(rd(2 * s, 3), b)}`), "misread the run on the x-axis"], [m(`y = ${lin(-s, b + P.ystep * 2)}`), "wrong slope sign and misread intercept"], [m(`y = ${lin(rd(s / 2, 3), b)}`), "misread the rise on the y-axis"]]),
        expl: `The line crosses the y-axis at ${b} and ${sign > 0 ? "rises" : "falls"} ${P.ystep * P.dy} for every ${P.xstep * P.dx} to the right: slope ${m(`${s}`)}.`,
        steps: ["Read the y-intercept where the line meets the y-axis", "Pick two grid points on the line: slope = rise/run", "Check the sign: rising means positive"] };
    }
    // H: predicted change for k-unit increase, from a stated estimated slope in context
    const C2 = r.pick(CTX), sl = r.pick([12, 15, 23, 38, 45, 57, 64]) * (C2.per === "dollars" ? 0.1 : 1), k = r.pick([2, 3, 4, 5, 10]);
    const sl2 = rd(sl, 2), v = rd(sl2 * k, 2);
    return { stem: `A line of best fit for data relating ${C2.xs} (${m("x")}) to ${C2.ys} (${m("y")}) has a slope of approximately ${sl2}. Based on this estimate, by how much is ${C2.ys} predicted to increase for each increase of ${k} in ${C2.xs.replace(/, in [^,]+,/, "")}?`,
      ...nmcq(v, [[sl2, "gave the change for a 1-unit increase"], [rd(sl2 / k, 2), "divided by the change instead of multiplying"], [rd(sl2 + k, 2), "added the change to the slope"], [rd(k / sl2, 3), "divided the change by the slope"], [rd(sl2 * (k + 1), 2), "counted one extra unit"], [rd(sl2 * k * 2, 2), "doubled the predicted change"], [rd(sl2 - k, 2), "subtracted the change from the slope"]]),
      expl: `Slope ${sl2} means ${sl2} ${C2.per} per 1 unit of ${m("x")}; for ${k} units: ${m(`${k} \\times ${sl2} = ${v}`)}.`,
      steps: ["Slope = predicted change in y per 1 unit of x", `Multiply by ${k}`], value: v };
  },
},
{
  id: "Q.two.interpret", skill: "Q.two", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["interpret-model", "slope", "intercept"],
  gen(r, d) {
    const S = r.pick([
      { n: "value of the car", y: "the estimated value, in dollars, of a used car", x: "the age of the car, in years", a: r.int(18, 30) * 500, b: -r.int(8, 25) * 100, u: "dollars", xs: "year", mon: true },
      { n: "height of the plant", y: "the height, in centimeters, of a plant", x: "the number of days since it was planted", a: r.int(2, 9), b: rd(r.int(3, 18) / 10, 2), u: "centimeters", xs: "day" },
      { n: "amount of water in the tank", y: "the amount of water, in gallons, in a tank", x: "the number of minutes since it began draining", a: r.int(200, 600), b: -r.int(3, 15), u: "gallons", xs: "minute" },
      { n: "total cost of the membership", y: "the total cost, in dollars, of a gym membership", x: "the number of months of membership", a: r.int(5, 15) * 10, b: r.int(20, 60), u: "dollars", xs: "month", mon: true },
    ]);
    const eq = m(`y = ${num(S.a).replace(",", "{,}")} ${S.b < 0 ? "-" : "+"} ${Math.abs(S.b) === 1 ? "" : Math.abs(S.b)}x`);
    const askSlope = d !== "E" ? true : r.next() < 0.5;
    const up = S.b > 0, val = (v) => (S.mon ? money(v) : `${v} ${S.u}`);
    if (d === "H") {
      // which is the best interpretation of the slope in context with "predicted" (model is estimate)
      const right = `For each additional ${S.xs}, the predicted ${S.n} ${up ? "increases" : "decreases"} by ${val(Math.abs(S.b))}.`;
      return { stem: `The equation ${eq} models ${S.y}, ${m("y")}, in terms of ${S.x}, ${m("x")}. Which of the following is the best interpretation of the number ${Math.abs(S.b)} in this context?`,
        ...tmcq(right, [[`The predicted ${S.n} when ${m("x = 0")} is ${val(Math.abs(S.b))}.`, "confused the slope with the intercept"],
          [`For each additional ${S.xs}, the predicted ${S.n} is ${val(Math.abs(S.b))}.`, "read the rate as a total"],
          [`For each additional ${S.xs}, the predicted ${S.n} ${up ? "decreases" : "increases"} by ${val(Math.abs(S.b))}.`, "missed the sign of the slope"],
          [`The predicted ${S.n} when ${m("x = 0")} is ${val(S.a)}, which increases by ${val(Math.abs(S.b))} in total.`, "mixed the intercept and slope into one total"],
          [`For each additional ${S.xs}, the predicted ${S.n} ${up ? "increases" : "decreases"} by ${Math.abs(S.b)} percent.`, "read a constant change as a percent change"],
          [`It takes ${Math.abs(S.b)} ${S.xs}s for the predicted ${S.n} to ${up ? "increase" : "decrease"} by 1 ${S.mon ? "dollar" : S.u.replace(/s$/, "")}.`, "inverted the rate (x per y instead of y per x)"]]),
        expl: `${Math.abs(S.b)} is the coefficient of ${m("x")} (the slope): the change in ${m("y")} per one ${S.xs}. The sign ${up ? "+" : "−"} means ${up ? "increase" : "decrease"}.`,
        steps: ["Identify the coefficient of x as the rate of change", "Check the sign for direction", "Say 'predicted' because it is a model"] };
    }
    if (!askSlope) {
      const right = `The ${S.n} when ${m("x = 0")}`;
      return { stem: `The equation ${eq} models ${S.y}, ${m("y")}, in terms of ${S.x}, ${m("x")}. What does the number ${S.a} represent in this model?`,
        ...tmcq(right, [[`The change in the ${S.n} per ${S.xs}`, "confused the intercept with the slope"], [`The value of ${m("x")} when ${m("y = 0")}`, "confused the y-intercept with the x-intercept"], [`The total change over all ${S.xs}s`, "read the intercept as a total"],
          [`The ${S.n} after 1 ${S.xs}`, "evaluated at x = 1 instead of x = 0"], [`The greatest possible ${S.n}`, "assumed the starting value is a maximum"], [`The number of ${S.xs}s until the ${S.n} ${up ? "doubles" : "reaches 0"}`, "treated the constant as a time"]]),
        expl: `When ${m("x = 0")}, ${m(`y = ${S.a}`)}: the starting value.`, steps: ["Set x = 0", "The constant term is the starting value"] };
    }
    const right = `${up ? "Increase" : "Decrease"} of ${val(Math.abs(S.b))} per ${S.xs}`;
    return { stem: `The equation ${eq} models ${S.y}, ${m("y")}, in terms of ${S.x}, ${m("x")}. According to the model, how does the ${S.n} change as ${m("x")} increases by 1?`,
      ...tmcq(right, [[`${up ? "Decrease" : "Increase"} of ${val(Math.abs(S.b))} per ${S.xs}`, "missed the sign of the slope"], [`${up ? "Increase" : "Decrease"} of ${val(S.a)} per ${S.xs}`, "used the intercept as the rate"], [`${up ? "Increase" : "Decrease"} of ${val(rd(S.a + S.b, 2))} per ${S.xs}`, "computed y at x = 1 instead of the change"], [`${up ? "Decrease" : "Increase"} of ${val(S.a)} per ${S.xs}`, "used the intercept with the wrong sign"], [`${up ? "Increase" : "Decrease"} of ${val(rd(Math.abs(S.b) * 10, 2))} per ${S.xs}`, "place-value slip"], [`${up ? "Increase" : "Decrease"} of ${val(rd(Math.abs(S.b) * 2, 2))} per ${S.xs}`, "counted the change over 2 units"], [`${up ? "Increase" : "Decrease"} of ${rd(Math.abs(S.b) / S.a * 100, 1)}% per ${S.xs}`, "read the constant change as a percent of the starting value"], [`No change per ${S.xs}`, "thought the starting value stays fixed"]]),
      expl: `The slope is ${S.b}: each 1-unit increase in ${m("x")} changes ${m("y")} by ${S.b}.`, steps: ["Find the coefficient of x", "Read its sign"] };
  },
},
{
  id: "Q.two.growth", skill: "Q.two", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["linear-vs-exponential", "table"],
  gen(r, d) {
    if (d === "E" && r.next() < 0.5) {
      // E: verbal description of a situation -> type of function (no table)
      const c = r.pick([
        ["A tank drains at a constant rate of %a gallons per minute.", "Decreasing linear"], ["A savings account balance grows by %p% each year.", "Increasing exponential"],
        ["A plant grows %a centimeters each week.", "Increasing linear"], ["The value of a car decreases by %p% each year.", "Decreasing exponential"],
        ["An airplane descends at a constant rate of %b feet per minute.", "Decreasing linear"], ["A bacteria population doubles every %a hours.", "Increasing exponential"],
        ["A runner's distance from the finish line decreases by %a meters every second.", "Decreasing linear"], ["The mass of a sample of a substance decreases by half every %a days.", "Decreasing exponential"]]);
      const txt = c[0].replace("%a", r.int(2, 9)).replace("%p", r.pick([3, 5, 8, 12, 20])).replace("%b", r.int(3, 9) * 100);
      const all = ["Increasing linear", "Decreasing linear", "Increasing exponential", "Decreasing exponential"];
      const why = (k) => (k.split(" ")[0] !== c[1].split(" ")[0] ? (k.split(" ")[1] !== c[1].split(" ")[1] ? "mixed up both the direction and the type" : "mixed up increasing and decreasing") : c[1].endsWith("linear") ? "treated a constant amount of change as a percent change" : "treated a percent change as a constant amount");
      return { stem: `${txt} Which of the following best describes the relationship between the quantity and time?`,
        ...tmcq(c[1], [...all.filter((k) => k !== c[1]).map((k) => [k, why(k)]), ["Neither linear nor exponential", "did not recognize a constant rate or a constant percent change"], ["Constant", "confused a constant rate of change with a constant quantity"]]),
        expl: c[1].endsWith("linear") ? "The quantity changes by the same AMOUNT each time unit: linear." : "The quantity changes by the same PERCENT (factor) each time unit: exponential.",
        steps: ["Same amount each step: linear; same factor each step: exponential", "Increasing or decreasing?"] };
    }
    if (d === "E" || d === "M") {
      const kind = r.pick(["inc-lin", "dec-lin", "inc-exp", "dec-exp"]);
      const x0 = r.int(-1, 1), xs = [x0, x0 + 1, x0 + 2, x0 + 3];
      // M uses messier numbers: exponential factors 1.5 / 0.5-type and linear steps that look multiplicative at first
      const a = r.int(6, 40), s = d === "M" ? r.int(5, 30) : r.int(2, 9), b = d === "M" ? r.pick([1.5, 2.5, 3, 4]) : r.pick([2, 3]);
      let ys;
      if (kind === "inc-lin") ys = xs.map((_, i) => a + s * i);
      if (kind === "dec-lin") ys = xs.map((_, i) => a + 3 * s - s * i);
      const c0 = d === "M" ? r.pick([8, 16, 32]) : r.int(1, 6);
      if (kind === "inc-exp") ys = xs.map((_, i) => rd(c0 * b ** i, 2));
      if (kind === "dec-exp") ys = xs.map((_, i) => rd(c0 * b ** (3 - i), 2));
      const tbl = table([m("x"), m("f(x)")], xs.map((x, i) => [m(x), m(ys[i])]));
      const names = { "inc-lin": "Increasing linear", "dec-lin": "Decreasing linear", "inc-exp": "Increasing exponential", "dec-exp": "Decreasing exponential" };
      const why = (k) => (k.slice(0, 3) !== kind.slice(0, 3) ? (k.slice(4) !== kind.slice(4) ? "mixed up both direction and type" : "mixed up increasing and decreasing") : kind.endsWith("lin") ? "assumed the outputs grow by a constant factor without checking differences" : "checked only that the outputs change, not that the differences are equal");
      const extra = [["Neither linear nor exponential", "did not test differences and ratios"], [kind.endsWith("lin") ? "Constant" : "Linear with a slope of " + rd(ys[1] - ys[0], 2), kind.endsWith("lin") ? "confused a constant rate with a constant output" : "used only the first difference as a slope"]];
      return { passage: tbl, stem: `The table shows selected values of function ${m("f")}. Which of the following is the best description of function ${m("f")}?`,
        ...tmcq(names[kind], [...Object.keys(names).filter((k) => k !== kind).map((k) => [names[k], why(k)]), ...extra]),
        expl: kind.endsWith("lin") ? `Each step adds the same amount (${rd(ys[1] - ys[0], 2)}): linear.` : `Each step multiplies by the same factor (${rd(ys[1] / ys[0], 3)}): exponential.`,
        steps: ["Check differences between consecutive outputs", "Equal differences: linear; equal ratios: exponential", "Increasing or decreasing?"] };
    }
    // H: account A grows p% compounded yearly on P1 vs account B adds fixed c per year
    // B's fixed amount is set relative to A's first-year interest so both outcomes (A ahead from the start, or behind
    // at first and ahead later) come up equally often
    const p = r.pick([4, 5, 6, 8, 10]), P1 = r.pick([500, 800, 1000, 1200]), P2 = P1 + r.pick([200, 500, 1000]);
    const first = P1 * p / 100;
    const ahead = r.next() < 0.5, c = ahead ? first - 5 * r.int(1, Math.max(1, Math.floor((first - 5) / 5))) : first + 5 * r.int(1, 6);
    if (c <= 0) return this.gen(r, d);
    const right = ahead ? "Account A earns more money per year than Account B, and the yearly amount A earns keeps growing." : "Account A earns less money per year than Account B at first, but eventually earns more per year.";
    const tbl = table(["", "Amount invested", "Balance increase"], [["Account A", money(P1), `${p}% annual interest, compounded yearly`], ["Account B", money(P2), `${money(c)} per year`]]);
    return { passage: tbl, stem: "The table describes two savings accounts. Which statement about the amount of money each account earns per year is true?",
      ...tmcq(right, [
        [ahead ? "Account A earns less money per year than Account B at first, but eventually earns more per year." : "Account A earns more money per year than Account B, and the yearly amount A earns keeps growing.", "compared the first year incorrectly"],
        ["Account A always earns less money per year than Account B.", "compared starting balances instead of yearly growth"],
        ["Both accounts earn the same amount of money every year.", "thought percent and fixed growth are equivalent"],
        ["Account A earns more money per year at first, but eventually earns less per year than Account B.", "thought exponential growth slows down"],
        ["Account B always earns the same percent of its balance each year as Account A.", "confused a fixed amount with a fixed percent"],
        ["Account A earns the same amount of money every year.", "thought compound interest pays a fixed amount"]]),
      expl: `Year 1: A earns ${m(`${p / 100} \\times ${P1} = ${first}`)} dollars, B earns ${c}. A's yearly earnings grow (exponential); B's stay ${c} (linear). Exponential growth eventually wins.`,
      steps: ["Compute first-year earnings for each", "Percent growth: earnings grow each year", "Fixed growth: earnings stay constant"] };
  },
},
...TWO,
...TWO2,
...QD,
...Q4_TWO,
];
