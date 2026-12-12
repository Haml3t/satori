// Coverage-gap templates for Q.two, Q.one, Q.inf and Q.prob (imported and appended by those skill files).
// Survey patterns (pattern study only, no CB text reused):
//  Q.two M: which value is closest to the slope of the line of best fit; which equation could be the line (sign pattern);
//        average rate of change read from a graph (SPR); E: how many data points lie above the line (SPR);
//        H: how the line of best fit changes when the data set is modified (I/II/III)
//  Q.one H: compare means and medians of two frequency tables; what changes when a value is added (I/II/III)
//  Q.inf E: estimate a total from the mean of randomly sampled parcels
//  Q.prob H: probability of "even and at most K" style events from {1, ..., N}
import { m, num, fr, ftex } from "./lib.js";
import { nmcq, tmcq, table, scatter, dotplot, mean, median, range, sum, rd, fracAccept, fracFits } from "./Q.svg.js";
import { romanMcq, romanList } from "./roman.js";

const CTX = [
  { x: "Time (hours)", y: "Distance (miles)", xs: "time, in hours,", ys: "distance, in miles," },
  { x: "Age (years)", y: "Value (thousands of dollars)", xs: "age, in years,", ys: "value, in thousands of dollars," },
  { x: "Price (dollars)", y: "Units sold (hundreds)", xs: "price, in dollars,", ys: "number of units sold, in hundreds," },
  { x: "Rainfall (inches)", y: "Crop yield (bushels per acre)", xs: "rainfall, in inches,", ys: "crop yield, in bushels per acre," },
];
const ols = (P) => { const xb = mean(P.map((p) => p[0])), yb = mean(P.map((p) => p[1]));
  const sxy = sum(P.map((p) => (p[0] - xb) * (p[1] - yb))), sxx = sum(P.map((p) => (p[0] - xb) ** 2)); const b = sxy / sxx; return [b, yb - b * xb]; };
// axes for a line y = s x + b over x in [0, 10*xstep]
function plotFor(r, sign) {
  const xstep = r.pick([1, 2]), ystep = r.pick([1, 2, 5]), xmax = 10 * xstep, ymax = 10 * ystep;
  // slope as rise over 10 grid squares: the line drops/rises between 4 and 8.5 squares across the plot
  const squares = r.int(40, 85) / 10, s = rd((sign * squares * ystep) / xmax, 2);
  const b = sign < 0 ? rd(ystep * r.int(Math.ceil(squares + 1), 9) + (r.next() < 0.5 ? 0 : ystep / 2), 2) : rd(ystep * r.int(0, Math.floor(9 - squares)) + ystep * r.pick([0.3, 0.5, 0.8]), 2);
  return { xstep, ystep, xmax, ymax, s, b, f: (x) => s * x + b };
}
function cloud(r, P, n = 9, noise = 1.4) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = rd(P.xstep * (0.6 + (i * 9) / n + r.next() * 0.6), 1), y = rd(P.f(x) + (r.next() - 0.5) * P.ystep * noise, 1);
    if (y > 0.2 * P.ystep && y < P.ymax - 0.2 * P.ystep && x < P.xmax) pts.push([x, y]);
  }
  return pts;
}

export const TWO = [
{
  id: "Q.two.slope-est", skill: "Q.two", fmt: "mcq", diffs: ["M"], tags: ["scatterplot", "line-of-best-fit", "slope", "estimate"],
  gen(r) {
    const sign = r.next() < 0.5 ? -1 : 1, P = plotFor(r, sign), pts = cloud(r, P);
    const svgOpts = { pts, xmax: P.xmax, ymax: P.ymax, xstep: P.xstep, ystep: P.ystep, xlabel: "x", ylabel: "y", line: [P.s, P.b] };
    if (Math.abs(Math.abs(P.s) - 1) < 0.35 || pts.length < 6) return this.gen(r);
    if (r.next() < 0.55) {
      // which is closest to the slope
      const s = P.s, sq = rd((s * P.xstep) / P.ystep, 2);
      return { passage: scatter(svgOpts), stem: `The scatterplot shows the relationship between two variables, ${m("x")} and ${m("y")}. A line of best fit is also shown. Which of the following is closest to the slope of the line of best fit?`,
        ...nmcq(s, [[-s, "right size, wrong sign (check whether the line rises or falls)"], [rd(1 / s, 2), "used run over rise"], [rd(-1 / s, 2), "used run over rise with the wrong sign"],
          [sq === s ? null : sq, "counted grid squares without using the axis scales"], [P.b, "gave the y-intercept"], [rd(-P.b / s, 2), "gave the x-intercept"], [rd(3 * s, 2), "misread the run on the x-axis"], [rd(s / 3, 2), "misread the rise on the y-axis"]], (v) => num(rd(v, 2))),
        expl: `The line passes near ${m(`(0, ${P.b})`)} and ${m(`(${P.xmax / 2}, ${rd(P.f(P.xmax / 2), 2)})`)}. Slope ${m(`= \\frac{${rd(P.f(P.xmax / 2), 2)} - ${P.b}}{${P.xmax / 2} - 0} \\approx ${s}`)}.`,
        steps: ["Pick two points on the LINE (not data points), read with the axis scales", "Slope = change in y ÷ change in x", "Check the sign: falling means negative"], value: s };
    }
    // sign pattern: which equation could be the line (axes without the y-intercept region info hidden)
    const a = P.b, s = P.s, f = (A, B) => `${A < 0 ? "-" : ""}${Math.abs(A)} ${B < 0 ? "-" : "+"} ${Math.abs(B) === 1 ? "" : Math.abs(B)}x`;
    const right = m(`y = ${f(a, s)}`);
    return { passage: scatter(svgOpts), stem: `The scatterplot shows data for two variables, ${m("x")} and ${m("y")}, with a line of best fit drawn. Which equation could describe that line?`,
      ...tmcq(right, [[m(`y = ${f(a, -s)}`), "wrong sign on the slope"], [m(`y = ${f(-a, s)}`), "wrong sign on the y-intercept"], [m(`y = ${f(-a, -s)}`), "wrong signs on both the slope and the y-intercept"],
        [m(`y = ${f(Math.abs(s), sign * a)}`), "swapped the slope and the y-intercept"], [m(`y = ${f(-Math.abs(s), sign * a)}`), "swapped the slope and the y-intercept and changed a sign"],
        [m(`y = ${f(a, rd(s * 10, 2))}`), "misjudged the slope by a factor of 10"], [m(`y = ${f(rd(a / 10, 2), s)}`), "misread the y-intercept by a factor of 10"]]),
      expl: `The line crosses the y-axis at about ${m(a)} (${a > 0 ? "positive" : "negative"} intercept) and ${s < 0 ? "falls" : "rises"} from left to right (${s < 0 ? "negative" : "positive"} slope, about ${m(s)}). Only ${right} matches both.`,
      steps: ["Read where the line meets the y-axis: sign and size of the intercept", "Rising or falling: sign of the slope", "Estimate the slope's size from two points on the line"], value: right };
  },
},
{
  id: "Q.two.above-line", skill: "Q.two", fmt: "spr", diffs: ["E"], tags: ["scatterplot", "line-of-best-fit", "residuals"],
  gen(r) {
    const P = plotFor(r, r.next() < 0.5 ? -1 : 1), n = r.int(9, 13), pts = []; let above = 0;
    for (let i = 0; i < n; i++) {
      const x = rd(P.xstep * (0.5 + (i * 9.2) / n), 1), up = r.next() < 0.5, dy = P.ystep * (0.45 + r.next() * 0.8) * (up ? 1 : -1), y = rd(P.f(x) + dy, 1);
      if (y <= 0.1 * P.ystep || y >= P.ymax - 0.1 * P.ystep) continue;
      pts.push([x, y]); if (up) above++;
    }
    if (pts.length < 8 || above === 0 || above === pts.length) return this.gen(r);
    // a line of BEST fit splits the points roughly evenly (official items: 5 above / 6 below); 10 of 12 above looks wrong
    const L = pts.length; if (above < Math.ceil(0.35 * L) || above > Math.floor(0.65 * L)) return this.gen(r);
    const C = r.pick(CTX);
    return { passage: scatter({ pts, xmax: P.xmax, ymax: P.ymax, xstep: P.xstep, ystep: P.ystep, xlabel: C.x, ylabel: C.y, line: [P.s, P.b] }),
      stem: `The scatterplot shows ${pts.length} data points, with ${C.xs.replace(/,$/, "")} on the horizontal axis and ${C.ys.replace(/,$/, "")} on the vertical axis, along with a line of best fit. How many of the data points have a ${m("y")}-value greater than the ${m("y")}-value predicted by the line of best fit?`,
      accepted: [String(above)], value: above,
      expl: `A data point's actual ${m("y")} is greater than the predicted ${m("y")} exactly when the point lies above the line. ${above} of the ${pts.length} points are above the line.`,
      steps: ["Actual y > predicted y means the point is ABOVE the line", "Count the points above the line (not the ones below)"] };
  },
},
{
  id: "Q.two.avg-rate", skill: "Q.two", fmt: "spr", diffs: ["M"], tags: ["average-rate-of-change", "graph"],
  gen(r) {
    // piecewise-linear graph through grid vertices
    const xstep = r.pick([1, 2]), ystep = r.pick([1, 2, 5, 10]), xmax = 10 * xstep, ymax = 10 * ystep;
    // gentle random walk (mostly one direction, like a real process), steps of 1-3 grid units, never flat
    const vx = [0, 2, 4, 6, 8, 10].map((k) => k * xstep), trend = r.next() < 0.5 ? 1 : -1, vy = [ystep * (trend > 0 ? r.int(1, 3) : r.int(7, 9))];
    for (let i = 1; i < vx.length; i++) {
      let g = vy[i - 1] / ystep + (r.next() < 0.75 ? trend : -trend) * r.int(1, 3);
      g = Math.max(1, Math.min(9, g)); if (g === vy[i - 1] / ystep) g += g < 9 ? 1 : -1;
      vy.push(ystep * g);
    }
    const f = (x) => { for (let i = 1; i < vx.length; i++) if (x <= vx[i] + 1e-9) return vy[i - 1] + ((vy[i] - vy[i - 1]) * (x - vx[i - 1])) / (vx[i] - vx[i - 1]); return vy[vy.length - 1]; };
    let i = r.int(0, 3), j = r.int(i + 2, 5);
    const x1 = vx[i], x2 = vx[j], d = vy[j] - vy[i];
    if (d === 0 || !fracFits(d, x2 - x1)) return this.gen(r);
    const C = r.pick([["Time (minutes)", "Temperature (°F)", "the temperature, in degrees Fahrenheit, of a liquid", "minutes", "degrees Fahrenheit per minute"],
      ["Time (days)", "Height (centimeters)", "the height, in centimeters, of a plant", "days", "centimeters per day"],
      ["Time (hours)", "Water level (feet)", "the water level, in feet, in a reservoir", "hours", "feet per hour"]]);
    const acc = fracAccept(d, x2 - x1), v = d / (x2 - x1);
    return { passage: scatter({ pts: vx.map((x, k) => [x, vy[k]]), xmax, ymax, xstep, ystep, xlabel: C[0], ylabel: C[1], fn: f }),
      stem: `The graph shows ${C[2]} over a period of ${xmax} ${C[3]}. What is the average rate of change, in ${C[4]}, from ${m(`x = ${x1}`)} to ${m(`x = ${x2}`)}?`,
      accepted: acc, value: v,
      expl: `Read the graph: ${m(`(${x1}, ${vy[i]})`)} and ${m(`(${x2}, ${vy[j]})`)}. Average rate ${m(`= \\frac{${vy[j]} - ${vy[i]}}{${x2} - ${x1}} = ${ftex(fr(d, x2 - x1))}`)}.`,
      steps: ["Read the y-values at the two x-values", "Average rate of change = change in y ÷ change in x", "Keep the sign (decrease is negative)"] };
  },
},
{
  id: "Q.two.modified", skill: "Q.two", fmt: "mcq", diffs: ["H"], tags: ["line-of-best-fit", "modified-data", "outlier"],
  gen(r) {
    const sign = r.next() < 0.5 ? -1 : 1, P = plotFor(r, sign), pts = cloud(r, P, 9, 1.0);
    if (pts.length < 7) return this.gen(r);
    const kind = r.pick(["mult", "remove", "add-on", "add-off"]);
    let pts2, desc, k = 1, shown = pts;
    if (kind === "mult") { k = r.pick([2, 3, 0.5]); pts2 = pts.map(([x, y]) => [x, y * k]); desc = `Each ${m("y")}-value in the data set is multiplied by ${m(k)} to form a new data set; the ${m("x")}-values do not change.`; }
    if (kind === "remove" || kind === "add-off") {
      // an outlier near one end, far from the line
      const end = r.next() < 0.5, x = rd(end ? P.xstep * r.pick([1, 1.5]) : P.xstep * r.pick([8.5, 9]), 1), off = (r.next() < 0.5 ? 1 : -1) * P.ystep * r.pick([3, 3.5, 4]);
      let y = rd(P.f(x) + off, 1); if (y < 0.3 * P.ystep || y > P.ymax - 0.3 * P.ystep) y = rd(P.f(x) - off, 1);
      if (y < 0.3 * P.ystep || y > P.ymax - 0.3 * P.ystep) return this.gen(r);
      if (kind === "remove") { shown = [...pts, [x, y]]; pts2 = pts; desc = `The data point ${m(`(${x}, ${y})`)} is removed from the data set to form a new data set.`; }
      else { pts2 = [...pts, [x, y]]; desc = `The data point ${m(`(${x}, ${y})`)} is added to the data set to form a new data set.`; }
    }
    const L0 = ols(shown);
    if (kind === "add-on") { pts2 = [...shown, [P.xmax * 0.9, L0[0] * P.xmax * 0.9 + L0[1]]]; desc = "A new data point that lies exactly on the line of best fit is added to the data set to form a new data set."; }
    const L1 = ols(pts2), ts = 0.03 * P.ystep / P.xstep, ti = 0.05 * P.ystep;
    const cmp = (a, b, tol) => (Math.abs(a - b) < 1e-7 ? 0 : Math.abs(a - b) < tol ? null : a > b ? 1 : -1);
    const cs = cmp(L1[0], L0[0], ts), ci = cmp(L1[1], L0[1], ti), x0 = P.xmax;
    const cp = cmp(L1[0] * x0 + L1[1], L0[0] * x0 + L0[1], ti);
    const pool = [];
    const add = (c, s, t, inc, exc) => { if (c !== null) pool.push({ s, t, why: [inc, exc] }); };
    add(cs, `The slope of the line of best fit for the new data set is greater than the slope for the original data set.`, cs === 1, "assumed the slope goes up; check which way the change pulls the line", "missed that the change tilts the line upward");
    add(cs, `The slope of the line of best fit for the new data set is less than the slope for the original data set.`, cs === -1, "assumed the slope goes down; check which way the change pulls the line", "missed that the change tilts the line downward");
    add(cs, `The slope of the line of best fit for the new data set is equal to the slope for the original data set.`, cs === 0, "thought the slope stays the same", "did not see that this change leaves the slope unchanged");
    add(ci, `The ${m("y")}-intercept of the line of best fit for the new data set is greater than that of the original data set.`, ci === 1, "assumed the y-intercept goes up", "missed that the line moves up at x = 0");
    add(ci, `The ${m("y")}-intercept of the line of best fit for the new data set is less than that of the original data set.`, ci === -1, "assumed the y-intercept goes down", "missed that the line moves down at x = 0");
    if (kind === "mult" || kind === "add-on") {
      add(cs === null ? null : 0, kind === "mult" ? `The slope of the line of best fit for the new data set is ${k} times the slope for the original data set.` : `The line of best fit for the new data set is the same line as for the original data set.`, true,
        "", kind === "mult" ? "did not see that scaling every y-value scales the slope by the same factor" : "did not see that a point on the line leaves the line unchanged");
      if (kind === "mult") add(0, `The ${m("y")}-intercept of the line of best fit for the new data set is equal to the ${m("y")}-intercept for the original data set.`, Math.abs(L0[1]) < 1e-7, "thought multiplying y-values leaves the intercept alone; it is scaled too", "");
    }
    add(cp, `At ${m(`x = ${x0}`)}, the new line of best fit predicts a greater ${m("y")}-value than the original line does.`, cp === 1, `assumed the prediction at x = ${x0} goes up`, `missed that the prediction at x = ${x0} goes up`);
    if (pool.length < 3) return this.gen(r);
    // prefer a mix of true and false statements
    let st = r.sample(pool, 3), tries = 0;
    while (tries++ < 8 && (st.every((x) => x.t) || st.every((x) => !x.t))) st = r.sample(pool, 3);
    const passage = scatter({ pts: shown, xmax: P.xmax, ymax: P.ymax, xstep: P.xstep, ystep: P.ystep, xlabel: "x", ylabel: "y", line: L0 });
    const f2 = (v) => rd(v, 2);
    return { passage, stem: `The scatterplot shows a data set and its line of best fit. ${desc} Which of the following statements is (are) true?${romanList(st.map((x) => x.s))}`,
      ...romanMcq(st.map((x) => x.t), st.map((x) => x.why)),
      expl: `Original line: slope about ${m(f2(L0[0]))}, y-intercept about ${m(f2(L0[1]))}. New line: slope about ${m(f2(L1[0]))}, y-intercept about ${m(f2(L1[1]))}. ` +
        (kind === "mult" ? `Multiplying every y-value by ${k} multiplies the whole line by ${k}: slope and intercept both scale.` : kind === "add-on" ? "A point with zero residual does not pull the line in any direction." :
          `The ${kind === "remove" ? "removed" : "added"} point is far from the line near one end, so it tilts the line (it pivots near the middle of the data).`),
      steps: ["Decide how the change pulls the line: up, down, or tilting around the middle", "A point far from the line near an end changes the slope most", "Test each statement separately"] };
  },
},
];

export const ONE = [
{
  id: "Q.one.compare2", skill: "Q.one", fmt: "mcq", diffs: ["H"], tags: ["mean", "median", "frequency-table", "compare-distributions"],
  gen(r) {
    if (r.next() < 0.5) {
      // two frequency tables on the same values
      const v0 = r.pick([1, 2, 10, 20]), st = r.pick([1, 1, 2, 5]), vals = [0, 1, 2, 3, 4].map((i) => v0 + i * st);
      let fa = vals.map(() => r.int(1, 9)), fb = vals.map(() => r.int(1, 9));
      if (r.next() < 0.3) { const a = r.int(1, 6), b = r.int(1, 6), c = r.int(1, 9); fa = [a, b, c, b, a]; const a2 = r.int(1, 6), b2 = r.int(1, 6), c2 = r.int(1, 9); fb = [a2, b2, c2, b2, a2]; }
      if (r.next() < 0.3) fb = [...fa].reverse();
      const ex = (f) => vals.flatMap((v, i) => Array(f[i]).fill(v));
      const A = ex(fa), B = ex(fb), mA = mean(A), mB = mean(B), dA = median(A), dB = median(B);
      const c1 = Math.abs(mA - mB) < 1e-9 ? 0 : mA > mB ? 1 : -1, c2 = dA === dB ? 0 : dA > dB ? 1 : -1;
      if (c1 !== 0 && Math.abs(mA - mB) < 0.05) return this.gen(r);
      const W = { 1: "greater than", 0: "equal to", "-1": "less than" };
      const text = (a, b) => `The mean of data set A is ${W[a]} the mean of data set B, and the median of data set A is ${W[b]} the median of data set B.`;
      const wr = [];
      for (const a of [1, 0, -1]) for (const b of [1, 0, -1]) if (a !== c1 || b !== c2) wr.push([text(a, b), [a !== c1 ? "compared the means wrongly (weight each value by its frequency)" : null, b !== c2 ? "compared the medians wrongly (find the middle position in each table)" : null].filter(Boolean).join("; ")]);
      const tb = (f, nm) => table([`Value`, `Frequency`], vals.map((v, i) => [v, f[i]]), `Data set ${nm}`);
      return { passage: `<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">${tb(fa, "A")}${tb(fb, "B")}</div>`,
        stem: `The frequency tables summarize data sets A and B. Which of the following best compares the means and the medians of the two data sets?`,
        ...tmcq(text(c1, c2), wr),
        expl: `Data set A: ${A.length} values, mean ${m(`\\frac{${sum(A)}}{${A.length}} ${Number.isInteger(mA * 100) ? "=" : "\\approx"} ${rd(mA, 2)}`)}, median ${m(dA)}. Data set B: ${B.length} values, mean ${m(`\\frac{${sum(B)}}{${B.length}} ${Number.isInteger(mB * 100) ? "=" : "\\approx"} ${rd(mB, 2)}`)}, median ${m(dB)}.`,
        steps: ["Mean: multiply each value by its frequency, add, divide by the total frequency", "Median: find the middle position (n + 1)/2 and count down the table", "Compare each statistic separately"] };
    }
    // a value is added; which statistics increase / decrease
    // context first: its axis title and a plausible value range (no 17 goals per player in one match)
    const what = r.pick([["the number of books read last month by", "students", "Number of books read", [0, 1, 2, 10]], ["the number of goals scored in a season by", "players", "Number of goals scored", [0, 1, 2]], ["the number of pets owned by", "families", "Number of pets", [0, 1]]]);
    const lo = r.pick(what[3]), hi = lo + r.int(5, 8), n = r.int(9, 14), counts = {};
    const data = Array.from({ length: n }, () => lo + Math.min(hi - lo, Math.floor(r.next() ** 1.6 * (hi - lo + 1))));
    data.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
    const v = r.next() < 0.5 ? hi + r.int(2, 9) : r.int(lo, hi), D2 = [...data, v];
    if (Math.abs(mean(data) - v) < 1e-9) return this.gen(r);
    const up = r.next() < 0.75 ? v > mean(data) : v < mean(data), dir = up ? "greater" : "less", sgn = (a, b) => (up ? a > b + 1e-9 : a < b - 1e-9);
    const t = [sgn(mean(D2), mean(data)), sgn(median(D2), median(data)), sgn(range(D2), range(data))];
    const stmts = ["The mean", "The median", "The range"];
    const why = [[`thought the mean must be ${dir}; compare the new value with the old mean (${rd(mean(data), 2)})`, `missed that a value ${up ? "above" : "below"} the mean pulls the mean ${up ? "up" : "down"}`],
      [`thought the median must move; with ${n + 1} values the middle may stay put`, `missed that the middle position shifts toward the new value`],
      [v >= Math.min(...data) && v <= Math.max(...data) ? "thought the range changes; the new value is inside the old minimum and maximum" : `thought the range gets ${dir}; a new extreme value can only make the range larger`, `missed that the new value is a new ${up ? "maximum" : "minimum"}`]];
    why[0][0] = mean(D2) > mean(data) === up ? why[0][0] : `thought the mean must be ${dir}; the new value is ${v > mean(data) ? "above" : "below"} the old mean (${rd(mean(data), 2)}), so the mean moves the other way`;

    return { passage: dotplot(counts, lo, hi, what[2]),
      stem: `The dot plot shows ${what[0]} each of ${n} ${what[1]}. One more value, ${m(v)}, is then included, giving ${n + 1} values in all. Which of these statistics is (are) ${dir} after the new value is included than before?${romanList(stmts)}`,
      ...romanMcq(t, why),
      expl: `Original: mean ${m(rd(mean(data), 2))}, median ${m(median(data))}, range ${m(range(data))}. New: mean ${m(rd(mean(D2), 2))}, median ${m(median(D2))}, range ${m(range(D2))}.`,
      steps: ["Mean: is the new value above or below the old mean?", "Median: find the middle of n + 1 values", "Range: is the new value a new max or min?"] };
  },
},
];

export const INF = [
{
  id: "Q.inf.parcels", skill: "Q.inf", fmt: "mcq", diffs: ["E"], tags: ["sample-to-population", "mean", "estimate"],
  gen(r) {
    const S = r.pick([["forest", "acres", "1-acre parcels", "trees"], ["wheat field", "square meters", "1-square-meter plots", "wheat plants"], ["lake", "square miles", "1-square-mile sections", "fish nests"], ["park", "acres", "1-acre parcels", "bird nests"]]);
    const k = r.int(4, 6), A = r.int(12, 95) * (S[3] === "fish nests" ? 1 : 5), base = r.int(15, 80);
    const s = Array.from({ length: k }, () => base + r.int(-8, 8)); const rem = sum(s) % k; s[k - 1] += rem ? k - rem : 0;
    const mu = mean(s), est = mu * A;
    return { stem: `A ${S[0]} covers ${num(A)} ${S[1]}. A researcher picks ${k} of its ${S[2]} at random and counts the ${S[3]} in each: ${s.join(", ")}. Using these counts, about how many ${S[3]} are there in the whole ${S[0]}?`,
      ...nmcq(est, [[sum(s), "added the sample counts and stopped"], [mu, "gave the mean per parcel, not the total"], [sum(s) * A, "multiplied the sample total (not the mean) by the area"],
        [Math.max(...s) * A, "used the largest count instead of the mean"], [Math.min(...s) * A, "used the smallest count instead of the mean"], [mu * k, "multiplied the mean by the number of parcels sampled"], [rd((A / k) * mu / 10, 0), "place-value slip"], [A * k, "multiplied the area by the number of parcels"]]),
      expl: `Mean per parcel ${m(`= \\frac{${sum(s)}}{${k}} = ${mu}`)}. Total ${m(`\\approx ${mu} \\times ${A} = ${est}`)}.`,
      steps: ["Find the mean count per sampled parcel", "Multiply by the number of parcels in the whole region"], value: est };
  },
},
];

export const PROB = [
{
  id: "Q.prob.integer-set", skill: "Q.prob", fmt: "mcq", diffs: ["H"], tags: ["probability", "counting", "compound-event"],
  gen(r) {
    const N = r.pick([60, 80, 100, 120, 150, 160, 200]), K = r.int(2, N / 10 - 2) * 5;
    const A = r.pick([{ w: "an even number", f: (x) => x % 2 === 0 }, { w: "an odd number", f: (x) => x % 2 === 1 }, { w: "a multiple of 3", f: (x) => x % 3 === 0 }, { w: "a multiple of 5", f: (x) => x % 5 === 0 }]);
    const B = r.pick([{ w: `less than or equal to ${K}`, f: (x) => x <= K }, { w: `greater than ${K}`, f: (x) => x > K }]);
    const xs = Array.from({ length: N }, (_, i) => i + 1), nA = xs.filter(A.f).length, nB = xs.filter(B.f).length, nAB = xs.filter((x) => A.f(x) && B.f(x)).length;
    const F = (a, b) => m(ftex(fr(a, b)));
    const key = (a, b) => fr(a, b).join("/");
    const seen = new Set([key(nAB, N)]), w = [];
    for (const [a, b, why] of [[nA, N, `found only the probability of ${A.w}`], [nB, N, `found only the probability of a number ${B.w}`], [nA + nB, N, "added the two counts (counted the overlap twice)"],
      [nA + nB - nAB, N, "found 'or' instead of 'and'"], [nAB, nB, `divided by the count ${B.w} (a conditional probability)`], [nAB, nA, `divided by the count of ${A.w.replace(/^an? /, "")}s (a conditional probability)`],
      [nA * nB, N * N, "multiplied the two probabilities"], [nAB, N - nAB, "used odds (favorable to unfavorable) instead of probability"], [nAB + 1, N, "counted one extra number at the boundary"], [nAB, K, `divided by ${K} (the boundary) instead of the size of the set`], [N - nAB, N, "found the probability of NOT meeting both conditions"],
      [nAB, nA + nB, "divided by the sum of the two counts"]]) {
      if (!b || a <= 0 || a >= b) continue; const k2 = key(a, b); if (seen.has(k2)) continue; seen.add(k2); w.push([F(a, b), why]);
    }
    return { stem: `Set ${m("S")} consists of all the positive integers from ${m(1)} to ${m(N)}, inclusive, with no repeats. If one number is selected at random from set ${m("S")}, what is the probability that the number is ${A.w} and is ${B.w}?`,
      choices: [F(nAB, N), ...w.map((x) => x[0])], answer: 0, mistakes: Object.fromEntries(w.map((x, i) => [i + 1, x[1]])), value: nAB / N,
      expl: `Count the numbers that satisfy BOTH conditions: there are ${m(nAB)} of them among the ${m(N)} numbers. Probability ${m(`= \\frac{${nAB}}{${N}}` + (ftex(fr(nAB, N)) === `\\frac{${nAB}}{${N}}` ? "" : ` = ${ftex(fr(nAB, N))}`))}.`,
      steps: ["Restrict to the numbers meeting the second condition", "Count how many of those meet the first condition", "Divide by the total count of the set"] };
  },
},
];
void tmcq;
