// Coverage-gap templates for Q.two (Q.D), Q.pct (Q.B), S.trig (S.C) and S.av (S.A).
// Imported and appended by those skill files; index.js only loads js/gens/<skill id>.js.
// Patterns studied from the official bank (pattern only — no CB text, wording or ids reused):
//  Q.D read-graph: read a value off a categorical line graph / scatterplot, pick the extreme category,
//     greatest change between consecutive points, which statement is true, rate read from a cumulative graph
//  Q.D interpret: scatterplot with a line of best fit -> describe the association / interpret the slope
//  Q.B table-graph: percent read from a table or bar graph, cross-tab percent, percent increase from a table,
//     "C is p% of A" (SPR), percent decrease read from a line graph (SPR), doubling a percent increase
//  S.C multi-figure: right-triangle figure with an angle and one side (expression answer), area from a drawn
//     altitude, rectangle diagonal (SPR), special-right-triangle sides (SPR)
//  S.A composite: L-shaped region area as MCQ (official S.A:composite is MCQ only)
import { m, num, mcq, money } from "./lib.js";
import { nmcq, tmcq, table, scatter, bars, rd } from "./Q.svg.js";
import { triFig, rightTriPts, fit, poly, seg, dashed, rightMark, sideLabel, text, fig, polyLabels } from "./geo.js";

const r1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const FONT = `font-family="sans-serif" font-size="12" fill="#000"`;   // 12 in a 400-wide viewBox stays >= 10px on a 390px phone

// Categorical line graph: black line + filled points, light grid, labeled axes.
// o = { labels, vals, ymax, ystep, xlabel, ylabel }
export function lineGraph(o) {
  const n = o.labels.length, W = 400, H = 252, L = 58, R = 40, T = 14, B = 52;
  const pw = W - L - R, ph = H - T - B;
  const X = (i) => r1(L + (n === 1 ? pw / 2 : (i * pw) / (n - 1)));
  const Y = (v) => r1(T + ph - (v / o.ymax) * ph);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="line graph" style="max-width:100%;height:auto;display:block;margin:0 auto" xmlns="http://www.w3.org/2000/svg">`;
  for (let v = 0; v <= o.ymax + 1e-9; v += o.ystep) {
    s += `<line x1="${L}" y1="${Y(v)}" x2="${L + pw}" y2="${Y(v)}" stroke="#ccc" stroke-width="0.7"/>`;
    const ls = o.labelStep || o.ystep;
    if (Math.abs(v / ls - Math.round(v / ls)) < 1e-9) s += `<text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" ${FONT}>${num(v)}</text>`;
  }
  s += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<polyline points="${o.vals.map((v, i) => `${X(i)},${Y(v)}`).join(" ")}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  o.vals.forEach((v, i) => { s += `<circle cx="${X(i)}" cy="${Y(v)}" r="3.4" fill="#000"/>`; });
  o.labels.forEach((lb, i) => { s += `<text x="${X(i)}" y="${T + ph + 17}" text-anchor="middle" ${FONT}>${esc(lb)}</text>`; });
  s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" ${FONT}>${esc(o.xlabel)}</text>`;
  s += `<text x="14" y="${T + ph / 2}" text-anchor="middle" transform="rotate(-90 14 ${T + ph / 2})" ${FONT}>${esc(o.ylabel)}</text>`;
  return s + "</svg>";
}

// Vertical bar chart with a light grid every gridStep and axis labels every labelStep,
// so bar heights stay readable on the printed grid. o = { labels, vals, ymax, gridStep, labelStep, xlabel, ylabel }
export function barChart(o) {
  const W = 400, H = 244, L = 50, R = 16, T = 14, B = 50;
  const pw = W - L - R, ph = H - T - B, bw = pw / o.labels.length;
  const Y = (v) => r1(T + ph - (v / o.ymax) * ph);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="bar chart" style="max-width:100%;height:auto;display:block;margin:0 auto" xmlns="http://www.w3.org/2000/svg">`;
  for (let v = 0; v <= o.ymax + 1e-9; v += o.gridStep) {
    s += `<line x1="${L}" y1="${Y(v)}" x2="${L + pw}" y2="${Y(v)}" stroke="#ccc" stroke-width="0.7"/>`;
    if (Math.abs(v / o.labelStep - Math.round(v / o.labelStep)) < 1e-9) s += `<text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" ${FONT}>${v}</text>`;
  }
  o.vals.forEach((v, i) => {
    const x = r1(L + i * bw + bw * 0.22);
    s += `<rect x="${x}" y="${Y(v)}" width="${r1(bw * 0.56)}" height="${r1(T + ph - Y(v))}" fill="#e6e6e6" stroke="#000" stroke-width="1.1"/>`;
  });
  o.labels.forEach((lb, i) => { s += `<text x="${r1(L + i * bw + bw / 2)}" y="${T + ph + 16}" text-anchor="middle" ${FONT}>${esc(lb)}</text>`; });
  s += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" ${FONT}>${esc(o.xlabel)}</text>`;
  s += `<text x="13" y="${T + ph / 2}" text-anchor="middle" transform="rotate(-90 13 ${T + ph / 2})" ${FONT}>${esc(o.ylabel)}</text>`;
  return s + "</svg>";
}

// ---------------------------------------------------------------- series helpers

function poolOf(step, hi) {
  const out = [];
  for (let v = step; v <= hi + 1e-9; v += step) out.push(v);
  return out;
}
function seriesOf(r, n, step, hi) {
  const pool = poolOf(step, hi);
  if (pool.length < n) return null;
  return r.sample(pool, n);
}
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// q: noun phrase that reads after "the ... was the greatest"; ylab: vertical axis title
const YEAR_Q = [
  { q: "number of 3-D movies released", short: "number of 3-D movies released", ylab: "3-D movies released", step: 4, hi: 32 },
  { q: "number of graduates who enrolled in college within 24 months", short: "number of graduates", ylab: "Graduates enrolled", step: 20, hi: 160 },
  { q: "estimated number of deer living in a nature preserve", short: "number of deer", ylab: "Deer (estimated)", step: 20, hi: 160 },
  { q: "number of season passes sold by a ski resort", short: "number of season passes", ylab: "Season passes sold", step: 25, hi: 200 },
  { q: "number of tornadoes recorded in a county", short: "number of tornadoes", ylab: "Tornadoes", step: 5, hi: 40 },
  { q: "number of books checked out of a public library", short: "number of books", ylab: "Books checked out", step: 50, hi: 400 },
];
const DAY_Q = [
  { q: "probability of snow", short: "probability of snow", ylab: "Probability of snow (percent)", step: 10, hi: 80, pct: true },
  { q: "number of hours a solar panel produced power", short: "number of hours of power", ylab: "Hours of power", step: 1, hi: 8 },
  { q: "number of customers who visited the coffee shop", short: "number of customers", ylab: "Customers", step: 20, hi: 140 },
  { q: "number of plants sold at the plant store", short: "number of plants sold", ylab: "Plants sold", step: 5, hi: 40 },
];
// a value as the stem prints it: percents carry their sign ("50%", not a bare "50")
const qv = (C, k) => (C.pct ? `${k}%` : num(k));

function timeSeries(r, C, fam, n) {
  let labels, xlabel, unit, from, to;
  if (fam === "year") {
    const y0 = r.int(1993, 2013);
    labels = Array.from({ length: n }, (_, i) => `${y0 + i}`);
    xlabel = "Year"; unit = "year";
  } else {
    const start = r.int(0, 7 - n);
    labels = WEEKDAYS.slice(start, start + n);
    xlabel = "Day"; unit = "day";
  }
  const vals = seriesOf(r, n, C.step, C.hi);
  if (!vals) return null;
  return { C, labels, vals, xlabel, unit, from: labels[0], to: labels[n - 1] };
}

// index of the unique extremum of the diffs, or -1
function uniqueBest(d, mode) {
  if (mode === "change") {
    const a = d.map((v) => Math.abs(v)), mx = Math.max(...a);
    return mx > 0 && a.filter((x) => x === mx).length === 1 ? a.indexOf(mx) : -1;
  }
  if (mode === "increase") {
    const mx = Math.max(...d);
    return mx > 0 && d.filter((x) => x === mx).length === 1 ? d.indexOf(mx) : -1;
  }
  const mn = Math.min(...d);
  return mn < 0 && d.filter((x) => x === mn).length === 1 ? d.indexOf(mn) : -1;
}

// label distractors: dedupe against the right label, then pad from the remaining labels
function labelWrongs(labels, right, cands) {
  const seen = new Set([right]), out = [];
  for (const [lab, why] of cands) { if (lab == null || seen.has(lab)) continue; seen.add(lab); out.push([lab, why]); }
  for (const lab of labels) { if (seen.has(lab)) continue; seen.add(lab); out.push([lab, "misread the graph"]); }
  return out.slice(0, 6);
}

// ---------------------------------------------------------------- Q.D: read a graph

const QD = [
{
  id: "Q.two.read-line-extreme", skill: "Q.two", fmt: "mcq", diffs: ["E"],
  tags: ["line-graph", "read-graph", "greatest-value", "figure"],
  gen(r) {
    const fam = r.next() < 0.7 ? "year" : "day";
    const C = fam === "year" ? r.pick(YEAR_Q) : r.pick(DAY_Q);
    let S = null;
    for (let t = 0; t < 20 && !S; t++) S = timeSeries(r, C, fam, r.int(4, 6));
    if (!S) return this.gen(r);
    const { labels, vals, xlabel, unit, from, to } = S;
    const dir = r.next() < 0.5 ? "greatest" : "smallest";
    const key = dir === "greatest" ? Math.max(...vals) : Math.min(...vals);
    const idx = vals.indexOf(key), right = labels[idx];
    const ranked = vals.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    const other = (k) => labels[ranked[k][1]];
    const n = labels.length;
    const wrong = labelWrongs(labels, right, [
      [other(dir === "greatest" ? 1 : n - 2), "picked the point next to the highest (lowest) one"],
      [other(dir === "greatest" ? n - 1 : 0), "chose the other extreme of the graph"],
      [labels[0], "read the first point on the graph"],
      [labels[n - 1], "read the last point on the graph"],
      [labels[(idx + 2) % n], "misread the vertical scale"],
      [labels[(idx + n - 2) % n], "misread the vertical scale"],
    ]);
    return {
      passage: lineGraph({ labels, vals, ymax: C.hi, ystep: C.step, xlabel, ylabel: C.ylab }),
      stem: `The line graph shows the ${C.q} for each ${unit} from ${from} to ${to}. According to the line graph, for which ${unit} was the ${C.short} the ${dir}?`,
      ...tmcq(right, wrong),
      expl: `The ${dir === "greatest" ? "highest" : "lowest"} point on the graph is above ${right}, where the value is ${qv(C, key)}; every other point is ${dir === "greatest" ? "lower" : "higher"}.`,
      steps: ["Find the highest (or lowest) point on the line", "Follow it down to the horizontal axis", "Match that label to the choices"],
    };
  },
},
{
  id: "Q.two.read-line-value", skill: "Q.two", fmt: "mcq", diffs: ["E"],
  tags: ["line-graph", "read-graph", "read-off", "figure"],
  gen(r) {
    const fam = r.next() < 0.55 ? "year" : "day";
    const C = fam === "year" ? r.pick(YEAR_Q) : r.pick(DAY_Q);
    let S = null;
    for (let t = 0; t < 20 && !S; t++) S = timeSeries(r, C, fam, r.int(4, 6));
    if (!S) return this.gen(r);
    const { labels, vals, xlabel, unit, from, to } = S, n = labels.length;
    const idx = r.int(0, n - 1), k = vals[idx], right = labels[idx];
    const wrong = labelWrongs(labels, right, [
      [labels[(idx + 1) % n], "picked the point after the answer"],
      [labels[(idx + n - 1) % n], "picked the point before the answer"],
      [labels[0], "read the first point on the graph"],
      [labels[n - 1], "read the last point on the graph"],
      [labels[vals.indexOf(Math.max(...vals))], "found the greatest value instead"],
      [labels[vals.indexOf(Math.min(...vals))], "found the smallest value instead"],
    ]);
    return {
      passage: lineGraph({ labels, vals, ymax: C.hi, ystep: C.step, xlabel, ylabel: C.ylab }),
      stem: `The line graph shows the ${C.q} for each ${unit} from ${from} to ${to}. According to the line graph, for which ${unit} was the ${C.short} ${qv(C, k)}?`,
      ...tmcq(right, wrong),
      expl: `The value ${qv(C, k)} on the vertical axis lines up with the point above ${right}.`,
      steps: ["Locate the given value on the vertical axis", "Move horizontally to the plotted line", "Read the label straight down from that point"],
    };
  },
},
{
  id: "Q.two.read-line-change", skill: "Q.two", fmt: "mcq", diffs: ["E"],
  tags: ["line-graph", "read-graph", "greatest-change", "figure"],
  gen(r) {
    const fam = r.next() < 0.68 ? "year" : "day";
    const C = fam === "year" ? r.pick(YEAR_Q) : r.pick(DAY_Q);
    const mode = r.pick(["increase", "decrease", "change"]);
    let S = null, idx = -1, d = [];
    for (let t = 0; t < 120 && idx < 0; t++) {
      S = timeSeries(r, C, fam, r.int(5, 6));
      if (!S) continue;
      d = S.vals.slice(1).map((v, i) => v - S.vals[i]);
      idx = uniqueBest(d, mode);
    }
    if (idx < 0) return this.gen(r);
    const { labels, vals, xlabel, unit, from, to } = S, n = labels.length;
    const pair = (i) => `${labels[i]}\u2013${labels[i + 1]}`;
    const right = pair(idx);
    const ranked = d.map((v, i) => [Math.abs(v), i]).sort((a, b) => b[0] - a[0]);
    const seenP = new Set([right]), wrong = [];
    for (const cand of [
      [pair(ranked[1][1]), "picked the second largest change"],
      [pair(Math.max(0, vals.indexOf(Math.max(...vals)) - 1)), "confused the greatest value with the greatest change"],
      [pair(0), "read the first pair on the graph"],
      [pair(n - 2), "read the last pair on the graph"],
      [pair(Math.min(n - 2, vals.indexOf(Math.min(...vals)))), "looked at the smallest value instead"],
      [pair(ranked[2][1]), "picked a middle pair"],
    ]) {
      if (seenP.has(cand[0])) continue;
      seenP.add(cand[0]); wrong.push(cand);
    }
    for (let i = 0; i < n - 1 && wrong.length < 3; i++) {
      const p = pair(i);
      if (seenP.has(p)) continue;
      seenP.add(p); wrong.push([p, "picked a middle pair"]);
    }
    const verb = mode === "increase" ? "increase" : mode === "decrease" ? "decrease" : "change";
    return {
      passage: lineGraph({ labels, vals, ymax: C.hi, ystep: C.step, xlabel, ylabel: C.ylab }),
      stem: `The line graph shows the ${C.q} for each ${unit} from ${from} to ${to}. Between which two consecutive ${unit}s was the ${verb} in the ${C.short} the greatest?`,
      ...tmcq(right, wrong),
      expl: `Compare the vertical distance between neighboring points. The ${verb === "decrease" ? "largest drop" : verb === "increase" ? "largest rise" : "largest jump, up or down,"} is between ${labels[idx]} and ${labels[idx + 1]}, a change of ${C.pct ? `${Math.abs(d[idx])} percentage points` : num(Math.abs(d[idx]))}.`,
      steps: ["Compare each pair of neighboring points", "Measure the change for each pair", "Pick the pair with the largest change"],
    };
  },
},
{
  id: "Q.two.read-scatter-value", skill: "Q.two", fmt: "spr", diffs: ["E"],
  tags: ["scatterplot", "read-graph", "read-off", "figure"],
  gen(r) {
    const C = r.pick([
      { ctx: "An orchard owner recorded the total weight, in pounds, of the nectarines that grew on a dwarf tree during each growing season after the tree was transplanted.", yname: "weight, in pounds,", xname: "growing season", xpl: "growing seasons", xlab: "Growing season after transplant", ylab: "Weight (pounds)", ystep: 5, ymax: 60 },
      { ctx: "A meteorologist recorded the high temperature, in degrees Fahrenheit, in a northern city on each of the first several days of January.", yname: "high temperature, in degrees Fahrenheit,", xname: "day of January", xpl: "days", xlab: "Day of January", ylab: "High temperature (F)", ystep: 4, ymax: 32 },
      { ctx: "A park ranger recorded the number of visitors on each of the first several days of a music festival.", yname: "number of visitors", xname: "day of the festival", xpl: "days of the festival", xlab: "Day of the festival", ylab: "Number of visitors", ystep: 20, ymax: 240 },
    ]);
    const n = r.int(6, 9);
    const xs = Array.from({ length: n }, (_, i) => i + 1);
    let ys = seriesOf(r, n, C.ystep, C.ymax);
    for (let t = 0; t < 20 && !ys; t++) ys = seriesOf(r, n, C.ystep, C.ymax);
    if (!ys) ys = xs.map((_, i) => C.ystep * (i + 1));
    const pts = xs.map((x, i) => [x, ys[i]]);
    const fig = scatter({ pts, xmax: n, ymax: C.ymax, xstep: 1, ystep: C.ystep, xlabel: C.xlab, ylabel: C.ylab });
    if (r.next() < 0.6) {
      const k = r.int(1, n), yv = ys[k - 1];
      return {
        passage: fig,
        stem: `${C.ctx} The scatterplot shows the ${C.yname} recorded for each ${C.xname}. According to the scatterplot, what was the ${C.yname} when the ${C.xname} was ${k}?`,
        accepted: [String(yv)], value: yv,
        expl: `The point whose horizontal coordinate is ${k} sits at a height of ${num(yv)}, so the ${C.yname} was ${num(yv)}.`,
        steps: ["Find the given x-value on the horizontal axis", "Move vertically to the plotted point", "Read its y-value on the vertical axis"],
      };
    }
    // a level that is not one of the plotted values, so "greater than" is unambiguous
    const sorted = ys.slice().sort((a, b) => a - b);
    let level = sorted[r.int(1, n - 1)];
    for (let t = 0; t < 12 && ys.includes(level); t++) level = sorted[0] + C.ystep * r.int(1, Math.floor((sorted[n - 1] - sorted[0]) / C.ystep));
    if (ys.includes(level)) level = level + C.ystep / 2;
    const cnt = ys.filter((y) => y > level).length;
    if (cnt < 1 || cnt > n - 1) return this.gen(r);
    return {
      passage: fig,
      stem: `${C.ctx} The scatterplot shows the ${C.yname} recorded for each ${C.xname}. How many of the ${C.xpl} had a ${C.yname} greater than ${num(level)}?`,
      accepted: [String(cnt)], value: cnt,
      expl: `Exactly ${cnt} points sit above the height ${num(level)} on the vertical axis.`,
      steps: ["Imagine the horizontal line at the given value", "Count only the points strictly above it"],
    };
  },
},
{
  id: "Q.two.read-scatter-true", skill: "Q.two", fmt: "mcq", diffs: ["M"],
  tags: ["scatterplot", "read-graph", "average", "which-statement", "figure"],
  gen(r) {
    const C = r.pick([
      { who: "The owner of a restaurant supply store", what: "cutting boards", prop: "width", unit: "centimeters", val: "average sale price", xlab: "Width (cm)", ylab: "Sale price (dollars)" },
      { who: "A gym owner", what: "kettlebells", prop: "weight", unit: "pounds", val: "average price", xlab: "Weight (lb)", ylab: "Price (dollars)" },
      { xlab: "Height (in)", ylab: "Price (dollars)", who: "A plant shop owner", what: "saplings", prop: "height", unit: "inches", val: "average price" },
      { xlab: "Weight (lb)", ylab: "Price (dollars)", who: "A shop owner", what: "outdoor speakers", prop: "weight", unit: "pounds", val: "average price" },
      { xlab: "Length (cm)", ylab: "Price (dollars)", who: "A pet store owner", what: "aquariums", prop: "length", unit: "centimeters", val: "average price" },
    ]);
    const t = r.int(4, 7) * 6;
    const xs = r.sample([12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72], 10).sort((a, b) => a - b);
    const idxLo = xs.map((_, i) => i).filter((i) => xs[i] < t), idxHi = xs.map((_, i) => i).filter((i) => xs[i] >= t);
    if (idxLo.length < 2 || idxHi.length < 2) return this.gen(r);
    const base = r.int(6, 15);
    // re-draw the prices until both group averages are exact to the cent: a statement printed as "$106.40"
    // for 745/7 = 106.428... would be false, and a student who computes correctly would find no matching choice
    const avgOf = (ys, idxs) => idxs.reduce((a, i) => a + ys[i], 0) / idxs.length;
    const cents = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
    let ys = null;
    for (let tr = 0; tr < 60 && !ys; tr++) {
      const y = xs.map((_, i) => 5 * (base + Math.round((i * 3) / 2) + r.int(-1, 1)));
      if (cents(avgOf(y, idxLo)) && cents(avgOf(y, idxHi))) ys = y;
    }
    if (!ys) return this.gen(r);
    const aLo = Math.round(avgOf(ys, idxLo) * 100) / 100, aHi = Math.round(avgOf(ys, idxHi) * 100) / 100;
    if (aLo === aHi) return this.gen(r);
    const pts = xs.map((x, i) => [x, ys[i]]);
    const fig = scatter({ pts, xmax: 78, ymax: Math.max(...ys) + 10, xstep: 6, ystep: 10, xlabel: C.xlab, ylabel: C.ylab });
    const gLo = `${C.what} with a ${C.prop} less than ${t} ${C.unit}`;
    const gHi = `${C.what} with a ${C.prop} of at least ${t} ${C.unit}`;
    const st = (g, v) => `The ${g} have an ${C.val} of ${money(v)}.`;
    const right = st(gHi, aHi);
    const wrong = [
      [st(gLo, aHi), `applied the other group's ${C.val} to this group`],
      // (no statement about the other group with ITS true average: that statement would also be true)
      ...(cents(avgOf(ys, xs.map((_, i) => i))) && avgOf(ys, xs.map((_, i) => i)) !== aHi ? [[st(gHi, avgOf(ys, xs.map((_, i) => i))), "averaged all the items, not just this group"]] : []),
      [st(gHi, aLo), "mixed the two group averages"],
      [st(gHi, Math.max(...ys)), "reported the highest price instead of the average"],
      [st(gHi, idxHi.length), "reported the number of items instead of the average"],
      [st(gLo, Math.min(...ys)), "reported the lowest price instead of the average"],
    ].filter(([s]) => s !== right);
    return {
      passage: fig,
      stem: `${C.who} selected ${xs.length} ${C.what} to put on sale. The scatterplot shows the ${C.prop}, in ${C.unit}, of each one and its price, in dollars. ${r.next() < 0.5 ? "Which statement about" : "Which of the following statements about"} the ${C.what} with a ${C.prop} of at least ${t} ${C.unit} is true?`,
      ...tmcq(right, wrong),
      expl: `The ${idxHi.length} ${C.what} with a ${C.prop} of at least ${t} ${C.unit} have prices that add to ${num(idxHi.reduce((a, i) => a + ys[i], 0))}, so their ${C.val} is ${money(aHi)}; the others average ${money(aLo)}.`,
      steps: [`Split the points at ${t} ${C.unit}`, "Add the prices in the group being described", "Divide by the number of points in that group"],
    };
  },
},
{
  id: "Q.two.read-line-rate", skill: "Q.two", fmt: "mcq", diffs: ["H"],
  tags: ["line-graph", "rate", "which-statement", "figure"],
  gen(r) {
    const C = r.pick([
      { q: "total snowfall", unit: "centimeters", xlab: "Time (hours)", ylab: "Total snowfall (cm)", name: "snowfall", tu: "hour" },
      { q: "total distance", unit: "miles", xlab: "Time (hours)", ylab: "Total distance (miles)", name: "distance", tu: "hour" },
      { q: "total amount of water", unit: "gallons", xlab: "Time (minutes)", ylab: "Water in the tank (gal)", name: "water", tu: "minute" },
      { q: "total number of pages read", unit: "pages", xlab: "Time (days)", ylab: "Pages read", name: "number of pages read", tu: "day" },
    ]);
    const askInterval = r.next() < 0.45;
    const a = r.int(2, 4), flatLen = askInterval ? 1 : r.int(2, 3), flatEnd = a + flatLen, end = flatEnd + r.int(2, 3);
    // whole-number rates so every point sits on a gridline; the last part rises every step (exactly one flat segment)
    // and more slowly than the first part (so "greatest rate at the end" is false)
    const rate = r.int(2, 3), A = rate * a, ts = r.int(1, rate - 1);
    const C2 = A + ts * (end - flatEnd);
    const labels = Array.from({ length: end + 1 }, (_, i) => `${i}`);
    const vals = labels.map((x) => {
      const i = +x;
      if (i <= a) return rate * i;
      if (i <= flatEnd) return A;
      return A + ts * (i - flatEnd);
    });
    const ymax = Math.ceil((C2 + 1) / 2) * 2, grid = { ystep: 1, labelStep: ymax > 10 ? 2 : 1 };
    const per = `per ${C.tu}`;
    const intro = `The line graph shows the ${C.q}, ${m("y")}, in ${C.unit}, over a period of ${end} ${C.tu}s, where ${m("x")} is the number of ${C.tu}s since the start of the period.`;
    if (askInterval) {
      // interval question: where was the rate 0
      const pair = (i) => `${m("x = " + i)} to ${m("x = " + (i + 1))}`;
      const right = pair(a);
      const seen = new Set([right]), uniq = [];
      for (const p of [pair(0), pair(flatEnd), pair(end - 1), pair(a + 1), pair(Math.max(0, a - 1))]) {
        if (seen.has(p)) continue;
        seen.add(p); uniq.push(p);
      }
      return {
        passage: lineGraph({ labels, vals, ymax, ...grid, xlabel: C.xlab, ylabel: C.ylab }),
        stem: `${intro} Between which two consecutive values of ${m("x")} was the rate of change 0 ${C.unit} ${per}?`,
        ...tmcq(right, [
          [uniq[0] || "", "picked the segment with the greatest rise"],
          [uniq[1] || "", "picked the last segment"],
          [uniq[2] || "", "picked the first segment"],
          [uniq[3] || "", "picked a segment with a nonzero rate"],
        ].filter(([t]) => t && t !== right)),
        expl: `A segment with rate 0 is horizontal: the total did not change between ${m("x = " + a)} and ${m("x = " + flatEnd)}. Every other segment rises.`,
        steps: ["A rate of 0 means the graph is flat", "Find the horizontal segment", "Read its endpoints on the horizontal axis"],
      };
    }
    const right = `The rate of change was 0 ${C.unit} ${per} between ${m("x = " + a)} and ${m("x = " + flatEnd)}.`;
    const wrong = [
      [`The rate of change was ${A} ${C.unit} ${per} between ${m("x = " + a)} and ${m("x = " + flatEnd)}.`, "read the total as the rate"],
      [`The rate of change was greatest between ${m("x = " + flatEnd)} and ${m("x = " + end)}.`, "picked the flattest rising segment"],
      [`The total ${C.name} increased between ${m("x = " + a)} and ${m("x = " + flatEnd)}.`, "missed the horizontal segment"],
      [`The rate of change was ${A} ${C.unit} ${per} between ${m("x = 0")} and ${m("x = " + a)}.`, "read the final total as the rate"],
      [`The total ${C.name} was 0 between ${m("x = " + a)} and ${m("x = " + flatEnd)}.`, "confused a zero rate with a zero total"],
    ];
    return {
      passage: lineGraph({ labels, vals, ymax, ...grid, xlabel: C.xlab, ylabel: C.ylab }),
      stem: `${intro} Which statement about this period is true?`,
      ...tmcq(right, wrong),
      expl: `A horizontal segment means the total did not change, so the rate was 0 there. The steepest part of the graph is the first segment (from ${m("x = 0")} to ${m("x = " + a)}), where the rate is ${rate} ${C.unit} ${per}.`,
      steps: ["The slope of a total graph is the rate of change", "A flat segment has slope 0", "Compare segment slopes to find the greatest rate"],
    };
  },
},
{
  id: "Q.two.interpret-fig", skill: "Q.two", fmt: "mcq", diffs: ["E", "M"],
  tags: ["scatterplot", "line-of-best-fit", "interpret-model", "figure"],
  gen(r, d) {
    const C = r.pick([
      { x: "elevation, in feet", y: "high temperature, in degrees Fahrenheit", xs: "elevation", ys: "temperature", xlab: "Elevation (feet)", ylab: "High temperature (F)", slope: -0.01, step: 1000, per: "1,000 feet of elevation", perW: "100 feet of elevation", ystep: 10, xstep: 1000, ymax: 100, xmax: 5000, who: "weather stations", unitName: "locations" },
      { x: "number of seeds planted", y: "number of seeds that germinated", xs: "number of seeds planted", ys: "number of seeds that germinated", xlab: "Seeds planted", ylab: "Seeds germinated", slope: 0.6, step: 100, per: "100 seeds planted", perW: "1,000 seeds planted", ystep: 20, xstep: 100, ymax: 500, xmax: 500, who: "gardeners", unitName: "gardeners" },
      { x: "hours of practice", y: "score on a skills test", xs: "hours of practice", ys: "score", xlab: "Hours of practice", ylab: "Test score", slope: 4, step: 1, per: "hour of practice", perW: "10 hours of practice", ystep: 10, xstep: 2, ymax: 100, xmax: 12, who: "students", unitName: "students" },
      { x: "weeks since it was planted", y: "height of a sapling in inches", xs: "time in weeks", ys: "height", xlab: "Weeks since planting", ylab: "Height (inches)", slope: 2, step: 1, per: "week of growth", perW: "10 weeks", ystep: 10, xstep: 2, ymax: 80, xmax: 12, who: "saplings", unitName: "saplings" },
      { x: "number of hours a candle has burned", y: "height of the candle in centimeters", xs: "hours burned", ys: "height", xlab: "Hours burned", ylab: "Height (cm)", slope: -1.5, step: 1, per: "hour of burning", perW: "10 hours burned", ystep: 5, xstep: 2, ymax: 60, xmax: 12, who: "candles", unitName: "candles" },
    ]);
    const up = C.slope > 0;
    const b = C.xmax === 5000 ? 78 : C.xmax === 500 ? 30 : 40;
    const f = (x) => b + C.slope * x;
    const pts = [];
    const nPts = r.int(7, 9);
    for (let i = 0; i < nPts; i++) {
      const x = Math.round((C.xmax * (i + 0.9)) / (nPts + 1) / (C.step === 100 ? 20 : 1)) * (C.step === 100 ? 20 : 1);
      pts.push([x, Math.max(0, Math.min(C.ymax - 4, r1(f(x) + r.int(-2, 2) * (C.ystep / 2))))]);
    }
    const fig = scatter({ pts, xmax: C.xmax, ymax: C.ymax, xstep: C.xstep, ystep: C.ystep, xlabel: C.xlab, ylabel: C.ylab, line: [C.slope, b] });
    if (d === "E") {
      const right = `As the ${C.xs} increases, the ${C.ys} tends to ${up ? "increase" : "decrease"}.`;
      const wrong = [
        [`As the ${C.xs} increases, the ${C.ys} tends to ${up ? "decrease" : "increase"}.`, "read the slope with the wrong sign"],
        // each false statement describes a DIFFERENT pattern (the old "x decreases -> y increases" and the swapped-roles
        // statement both restated the first one, so two choices were the same claim)
        [`There is no association between the ${C.xs} and the ${C.ys}.`, "ignored the clear linear pattern"],
        [`The ${C.ys} is the same no matter what the ${C.xs} is.`, "read the trend line as horizontal"],
        [`As the ${C.xs} increases, the ${C.ys} tends to ${up ? "increase at first and then decrease" : "decrease at first and then increase"}.`, "saw a curve in a linear pattern"],
        [`The ${C.ys} tends to ${up ? "increase" : "decrease"} only when the ${C.xs} is greater than ${num(C.xmax / 2)}.`, "looked at only part of the graph"],
      ];
      return {
        passage: fig,
        stem: `${nPts === 7 ? "Seven" : nPts === 8 ? "Eight" : "Nine"} ${C.who} are shown in the scatterplot, with a line of best fit. Which of the following best describes the association between the ${C.xs} and the ${C.ys}?`,
        ...tmcq(right, wrong),
        expl: `The line of best fit slopes ${up ? "upward" : "downward"}, so the ${C.ys} tends to ${up ? "increase" : "decrease"} as the ${C.xs} increases.`,
        steps: ["Look at the direction of the line of best fit", "An upward slope is a positive association, a downward slope a negative one"],
      };
    }
    const per = Math.abs(rd(C.slope * C.step, 1));
    const right = `The predicted ${C.ys} ${up ? "increases" : "decreases"} by about ${per} for every additional ${C.per}.`;
    const wrong = [
      [`The predicted ${C.ys} ${up ? "increases" : "decreases"} by about ${per} for every additional ${C.perW}.`, "misread the scale of the horizontal axis"],
      [`The predicted ${C.ys} ${up ? "decreases" : "increases"} by about ${per} for every additional ${C.per}.`, "missed the sign of the slope"],
      [`The predicted ${C.ys} is ${per} when the ${C.xs} is 0.`, "read the slope as the intercept"],
      [`The predicted ${C.ys} changes by about ${per} in total over the whole graph.`, "read the rate as a total"],
      [`Each additional ${C.per} causes exactly a ${per} ${up ? "increase" : "decrease"}, with no error.`, "read the line as an exact rule"],
    ];
    return {
      passage: fig,
      stem: `${nPts === 7 ? "Seven" : nPts === 8 ? "Eight" : "Nine"} ${C.who} are shown in the scatterplot, with a line of best fit. What does the slope of that line mean in this context?`,
      ...tmcq(right, wrong),
      expl: `The line ${up ? "rises" : "falls"} by about ${per} on the vertical axis for every ${C.step} ${C.step === 1 ? "unit" : "units"} on the horizontal axis, so the predicted ${C.ys} ${up ? "increases" : "decreases"} by about ${per} per additional ${C.per}.`,
      steps: ["Slope = change in y per change in x", "Read the rise and run using the tick labels", "The slope describes a predicted change, not a guaranteed one"],
    };
  },
},
];

// ---------------------------------------------------------------- Q.B: percent from a table / graph

const QB = [
{
  id: "Q.pct.table-parts", skill: "Q.pct", fmt: "mcq", diffs: ["E"],
  tags: ["percent", "table", "bar-graph", "figure"],
  gen(r) {
    const split = r.pick([[40, 25, 20, 15], [35, 30, 20, 15], [45, 25, 20, 10], [50, 20, 15, 15], [30, 30, 25, 15], [55, 20, 15, 10], [40, 30, 20, 10], [35, 25, 25, 15], [45, 20, 20, 15], [50, 25, 15, 10]]);
    const names = r.sample(["doctor", "Internet", "television", "newspapers", "radio", "social media"], 4);
    const ART = { doctor: "a doctor", Internet: "the Internet", television: "television", newspapers: "newspapers", radio: "radio", "social media": "social media" };
    const per = r.shuffle(split);
    const total = r.pick([800, 1000, 1200, 1500, 2000]);
    const two = r.sample([0, 1, 2, 3], 2).sort((a, b) => a - b);
    const sum = per[two[0]] + per[two[1]];
    const right = (total * sum) / 100;
    const wrongs = [
      [(total * per[two[0]]) / 100, "counted only the first group"],
      [(total * per[two[1]]) / 100, "counted only the second group"],
      [(total * Math.abs(per[two[0]] - per[two[1]])) / 100, "subtracted the percents instead of adding"],
      [Math.round((total * per[two[0]] * per[two[1]]) / 10000), "multiplied the two percents"],
      [(total * sum) / 1000, "divided by 1,000 instead of 100"],
      [total - (total * sum) / 100, "found the complement"],
    ].map(([v, w]) => [Math.round(v), w]);
    const asBar = r.next() < 0.4;
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const passage = asBar
      ? barChart({ labels: names.map(cap), vals: per, ymax: 100, gridStep: 5, labelStep: 20, xlabel: "Source", ylabel: "Percent of responses" })
      : table(["Source of medical information", "Percent of responses"], names.map((s, i) => [cap(s), `${per[i]}%`]));
    return {
      passage,
      stem: `In a survey, ${num(total)} people each named their main source of health advice. The ${asBar ? "bar graph" : "table"} shows what percent chose each source. How many of the people surveyed named either ${ART[names[two[0]]]} or ${ART[names[two[1]]]}?`,
      ...nmcq(right, wrongs),
      expl: `${per[two[0]]}% + ${per[two[1]]}% = ${sum}%, and ${m(`${sum}\\% \\times ${num(total).replace(",", "{,}")} = ${num(right).replace(",", "{,}")}`)}.`,
      steps: ["Add the percents for the two groups", "A percent of a total is (percent / 100) x total", "Check that the answer is a few hundred, not a few thousand"],
    };
  },
},
{
  id: "Q.pct.table-increase", skill: "Q.pct", fmt: "mcq", diffs: ["E"],
  tags: ["percent-increase", "table", "figure"],
  gen(r) {
    const p = r.pick([10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120]);
    const a = r.pick([20, 40, 60, 80, 100, 120, 150, 200, 250, 300]);
    const b = (a * (100 + p)) / 100;
    if (!Number.isInteger(b)) return this.gen(r);
    const y0 = r.int(1985, 2005), n = r.int(4, 6), i0 = r.int(0, n - 2);
    const NAME = r.pick(["average price of a ticket, in dollars", "number of employees", "population of the town", "annual membership fee, in dollars"]);
    const vals = new Array(n);
    vals[i0] = a; vals[i0 + 1] = b;
    for (let i = i0 - 1; i >= 0; i--) vals[i] = Math.max(2, Math.round(vals[i + 1] / (1 + r.int(3, 8) / 100)));
    for (let i = i0 + 2; i < n; i++) vals[i] = Math.round(vals[i - 1] * (1 + r.int(3, 9) / 100));
    const wrongs = [
      [b - a, "gave the difference, not the percent"],
      [rd(((b - a) / b) * 100, 1), "divided by the new value instead of the original"],
      [rd((b / a) * 100, 1), "gave the ratio as a percent"],
      [rd((a / b) * 100, 1), "inverted the ratio"],
      [rd((b - a) / 100, 2), "divided by 100 instead of the original value"],
    ];
    return {
      passage: table(["Year", NAME.charAt(0).toUpperCase() + NAME.slice(1)], vals.map((v, i) => [`${y0 + i}`, m(num(v).replace(",", "{,}"))])),
      stem: `The table shows the ${NAME}${NAME.includes(",") ? "," : ""} for each of several years. What was the percent increase in the ${NAME.split(",")[0]} from ${y0 + i0} to ${y0 + i0 + 1}?`,
      ...nmcq(p, wrongs, (v) => `${v}%`),
      expl: `Percent increase ${m(`= \\frac{${b} - ${a}}{${a}} \\times 100 = \\frac{${b - a}}{${a}} \\times 100 = ${p}\\%`)}. The original (earlier) value goes in the denominator.`,
      steps: ["Find the amount of the increase", "Divide by the original, earlier value", "Multiply by 100"],
    };
  },
},
{
  id: "Q.pct.crosstab", skill: "Q.pct", fmt: "mcq", diffs: ["E"],
  tags: ["percent", "two-way-table", "figure"],
  gen(r) {
    const emp = ["Agent 1", "Agent 2", "Agent 3", "Agent 4"].slice(0, r.int(3, 4));
    const cells = emp.map(() => [0, 1, 2, 3].map(() => r.int(10, 46)));
    const rowT = cells.map((row) => row.reduce((a, b) => a + b, 0));
    const colT = [0, 1, 2, 3].map((c) => cells.reduce((a, row) => a + row[c], 0));
    const grand = rowT.reduce((a, b) => a + b, 0);
    const e = r.int(0, emp.length - 1), star = r.int(0, 3);
    const p = Math.round((cells[e][star] / rowT[e]) * 100);
    const cands = [
      [Math.round((cells[e][star] / grand) * 100), "divided by all the calls instead of that employee's calls"],
      [Math.round((cells[e][star] / colT[star]) * 100), "divided by the column total instead of the row total"],
      [100 - p, "found the complement"],
      [Math.round((rowT[e] / grand) * 100), "found the employee's share of all calls"],
      [Math.round((colT[star] / grand) * 100), "found the rating's share of all calls"],
      [Math.round((cells[e][(star + 1) % 4] / rowT[e]) * 100), "read the neighboring cell"],
    ].map(([v, w]) => [`${v}%`, w]).filter(([t]) => t !== `${p}%`);
    if (new Set(cands.map((c) => c[0])).size < 3) return this.gen(r);
    return {
      passage: table(["", "1 star", "2 stars", "3 stars", "4 stars", "Total"],
        [...cells.map((row, i) => [emp[i], ...row.map((c) => m(num(c))), m(num(rowT[i]))]),
        ["Total", ...colT.map((c) => m(num(c))), m(num(grand))]]),
      stem: `A help desk manager scored ${num(grand)} support calls handled by ${emp.length} employees, giving each call a score of 1, 2, 3, or 4 stars. The table shows the counts. Of the calls handled by ${emp[e]}, what percent received ${star + 1} star${star ? "s" : ""}, rounded to the nearest whole percent?`,
      ...tmcq(`${p}%`, cands),
      expl: `${emp[e]} took ${m(num(rowT[e]))} calls, and ${m(num(cells[e][star]))} of them were rated ${star + 1} star${star ? "s" : ""}: ${m(`\\frac{${cells[e][star]}}{${rowT[e]}} \\approx ${p}\\%`)}. The denominator is the row total.`,
      steps: ["Find the row for that employee", "Read the cell and the row total", "Divide the cell by the row total and round"],
    };
  },
},
{
  id: "Q.pct.table-share", skill: "Q.pct", fmt: "spr", diffs: ["M"],
  tags: ["percent", "table", "reverse-percent", "figure"],
  gen(r) {
    const NOUN = [
      ["objects", "objects"], ["books", "books"], ["tickets", "tickets"], ["seedlings", "seedlings"],
      ["coins", "coins"], ["boxes", "boxes"], ["stamps", "stamps"], ["marbles", "marbles"],
    ];
    const [noun] = r.pick(NOUN);
    const base = r.pick([150, 200, 240, 300, 375, 400, 500, 600]);
    const p = r.pick([40, 60, 80, 120, 150, 175, 184, 200, 250]);
    const big = (base * p) / 100;
    if (!Number.isInteger(big)) return this.gen(r);
    const gl = ["A", "B", "C", "D"];
    const pick2 = r.sample([0, 1, 2, 3], 2);
    const gBig = gl[pick2[0]], gBase = gl[pick2[1]];
    const cnt = gl.map((g, i) => (i === pick2[0] ? big : i === pick2[1] ? base : r.int(20, 90)));
    const tot = cnt.reduce((a, b) => a + b, 0);
    return {
      passage: table(["Group", `Number of ${noun}`], gl.map((g, i) => [g, m(num(cnt[i]))]).concat([["Total", m(num(tot))]])),
      stem: `The table lists how many ${noun} are in each of four groups. Group ${gBig} has ${m("p\\%")} as many ${noun} as group ${gBase}. What is ${m("p")}?`,
      accepted: [String(p)], value: p,
      expl: `${m(big)} is ${m("p\\%")} of ${m(base)}, so ${m(`${big} = \\frac{p}{100}(${base})`)}, which gives ${m(`${big} = ${rd(base / 100, 4)}p`)} and ${m(`p = ${p}`)}.`,
      steps: ["Write the relationship as an equation", "Divide both sides by the base / 100", "Check that p times the base divided by 100 returns the other count"],
    };
  },
},
{
  id: "Q.pct.table-double", skill: "Q.pct", fmt: "mcq", diffs: ["H"],
  tags: ["percent-increase", "table", "multi-step", "figure"],
  gen(r) {
    const v1 = r.pick([400, 500, 800, 1000, 1200, 2000, 2500, 4000, 5600, 6400]);
    const p1 = r.pick([4, 5, 6, 8, 10, 12, 15, 20, 25]);
    const v2 = (v1 * (100 + p1)) / 100, v3 = (v2 * (100 + 2 * p1)) / 100;
    if (!Number.isInteger(v2) || !Number.isInteger(v3)) return this.gen(r);
    const y0 = r.int(2008, 2016);
    const NOUN = r.pick([["subscriptions sold", "subscriptions"], ["tickets sold", "tickets"], ["memberships sold", "memberships"], ["downloads", "downloads"], ["newsletters mailed", "newsletters"]]);
    const wrongs = [
      [Math.round(v2 * (1 + p1 / 100)), "used the same percent again"],
      [v2 + 2 * (v2 - v1), "doubled the amount instead of the percent"],
      [Math.round(v1 * (1 + (2 * p1) / 100)), "applied the doubled percent to the wrong year"],
      [Math.round(v2 * (1 - (2 * p1) / 100)), "subtracted instead of added"],
      [Math.round(v2 * (1 + p1 / 50)), "halved the doubled percent"],
    ].map(([v, w]) => [v, w]);
    return {
      passage: table(["Year", NOUN[0].charAt(0).toUpperCase() + NOUN[0].slice(1)], [[`${y0}`, m(num(v1))], [`${y0 + 1}`, m(num(v2))]]),
      stem: `The table gives the number of ${NOUN[0]} in two years. A planner predicts that the percent growth from ${y0 + 1} to ${y0 + 2} will be twice the percent growth from ${y0} to ${y0 + 1}. Based on this prediction, how many ${NOUN[1]} are expected in ${y0 + 2}?`,
      ...nmcq(v3, wrongs, (v) => num(v)),
      expl: `From ${y0} to ${y0 + 1} the increase is ${m(`\\frac{${v2} - ${v1}}{${v1}} \\times 100 = ${p1}\\%`)}. Double that is ${2 * p1}%, so the expected value is ${m(`${v2}\\left(1 + \\frac{${2 * p1}}{100}\\right) = ${v3}`)}.`,
      steps: ["Find the first percent increase", "Double the percent, not the amount", "Apply the doubled percent to the second year's value"],
    };
  },
},
{
  id: "Q.pct.graph-decrease", skill: "Q.pct", fmt: "spr", diffs: ["H"],
  tags: ["percent-decrease", "line-graph", "figure"],
  gen(r) {
    // every plotted value is a multiple of 5 and sits on a gridline (grid every 5; labels every 10 on tall axes)
    const pairs = [[10, 75], [20, 60], [25, 50], [20, 75], [40, 50], [15, 40], [30, 40], [15, 25], [45, 40], [60, 25], [5, 75], [35, 50],
      [30, 25], [35, 30], [45, 25], [10, 80], [15, 70], [20, 50], [40, 20], [25, 75]];
    const [v2, p] = r.pick(pairs);
    const v1 = (v2 * 100) / (100 - p);
    if (!Number.isInteger(v1) || v1 % 5) return this.gen(r);
    const y0 = r.int(2001, 2012), n = 6;
    const vals = [];
    for (let i = 0; i < n; i++) vals.push(Math.max(5, 5 * Math.round((v1 * (0.45 + 0.11 * i)) / 5 + r.int(-1, 1))));
    const i1 = r.int(0, 1), i2 = i1 + r.int(1, 2);
    vals[i1] = v1; vals[i2] = v2;
    const ymax = Math.ceil((Math.max(...vals) + 4) / 10) * 10;
    if (ymax > 50 && (v1 % 10 || v2 % 10)) return this.gen(r);   // the two values to read sit on LABELED lines (labels every 10)
    return {
      passage: lineGraph({
        labels: Array.from({ length: n }, (_, i) => `${y0 + i}`), vals, ymax,
        ystep: 5, labelStep: ymax > 50 ? 10 : 5, xlabel: "Year", ylabel: "Snowfall (inches)",
      }),
      stem: `The line graph gives a town's total winter snowfall, in inches, for the winters of ${y0} through ${y0 + n - 1}. The snowfall in ${y0 + i2} was ${m("p")} percent less than the snowfall in ${y0 + i1}. What is ${m("p")}?`,
      accepted: [String(p)], value: p,
      expl: `The graph shows ${m(v1)} inches in ${y0 + i1} and ${m(v2)} inches in ${y0 + i2}. Percent decrease ${m(`= \\frac{${v1} - ${v2}}{${v1}} \\times 100 = ${p}\\%`)}.`,
      steps: ["Read both values off the graph", "Subtract to get the decrease", "Divide by the original value and multiply by 100"],
    };
  },
},
];

// ---------------------------------------------------------------- S.C: multistep right-triangle figures

const TRI_ANG = [20, 25, 35, 40, 50, 55, 65, 70];

const SC = [
{
  id: "S.trig.multi-expr", skill: "S.trig", fmt: "mcq", diffs: ["H"],
  tags: ["right-triangle", "trig-ratios", "expression", "figure"],
  gen(r) {
    const a = r.pick(TRI_ANG), c = r.int(12, 40);
    // right angle at P (vertex 0); Q at the end of the horizontal leg PQ; R above P.
    // sides in triFig order: 0 = PQ (adjacent to Q), 1 = QR (hypotenuse), 2 = RP (opposite Q)
    const kind = r.pick(["hyp-op", "hyp-adj", "op-hyp", "adj-hyp", "op-adj", "adj-op"]);
    const sin = `\\sin ${a}^\\circ`, cos = `\\cos ${a}^\\circ`, tan = `\\tan ${a}^\\circ`;
    const right = {
      "hyp-op": `${c}${sin}`, "hyp-adj": `${c}${cos}`,
      "op-hyp": `\\frac{${c}}{${sin}}`, "adj-hyp": `\\frac{${c}}{${cos}}`,
      "op-adj": `\\frac{${c}}{${tan}}`, "adj-op": `${c}${tan}`,
    }[kind];
    const mainWrong = {
      "hyp-op": [`${c}${cos}`, "used cosine instead of sine"],
      "hyp-adj": [`${c}${sin}`, "used sine instead of cosine"],
      "op-hyp": [`\\frac{${c}}{${cos}}`, "used cosine instead of sine"],
      "adj-hyp": [`\\frac{${c}}{${sin}}`, "used sine instead of cosine"],
      "op-adj": [`${c}${tan}`, "multiplied instead of dividing"],
      "adj-op": [`\\frac{${c}}{${tan}}`, "divided instead of multiplying"],
    }[kind];
    const wrong = [
      mainWrong,
      [`${c}${tan}`, "used tangent instead of sine or cosine"],
      [`\\frac{${c}}{${tan}}`, "divided by the tangent"],
      [`${c}`, "assumed the other side equals the given length"],
      [`2\\cdot ${c}`, "doubled the given length"],
    ].filter(([t]) => t !== right);
    const ratio = Math.max(0.4, Math.min(1.5, Math.tan((a * Math.PI) / 180)));
    const sides = ["", "", ""];
    let ask = "PR";
    if (kind === "hyp-op") { sides[1] = String(c); sides[2] = "y"; ask = "PR"; }
    else if (kind === "hyp-adj") { sides[1] = String(c); sides[0] = "y"; ask = "PQ"; }
    else if (kind === "op-hyp") { sides[2] = String(c); sides[1] = "y"; ask = "QR"; }
    else if (kind === "adj-hyp") { sides[0] = String(c); sides[1] = "y"; ask = "QR"; }
    else if (kind === "op-adj") { sides[2] = String(c); sides[0] = "y"; ask = "PQ"; }
    else { sides[0] = String(c); sides[2] = "y"; ask = "PR"; }
    // kind = <given>-<asked>: the stem names the GIVEN side (first part), the question asks the other one
    const [gv, ak] = kind.split("-"), NAME = { hyp: "QR", op: "PR", adj: "PQ" }, givenName = NAME[gv];
    const pair = [gv, ak].sort().join("+");
    const rule = pair === "hyp+op" ? "$\\sin Q = \\frac{PR}{QR}$ (opposite over hypotenuse)"
      : pair === "adj+hyp" ? "$\\cos Q = \\frac{PQ}{QR}$ (adjacent over hypotenuse)" : "$\\tan Q = \\frac{PR}{PQ}$ (opposite over adjacent)";
    return {
      passage: triFig(rightTriPts(1, ratio), { sides, verts: ["P", "Q", "R"], angles: ["", `${a}°`, ""], right: 0 }),
      stem: `In right triangle ${m("PQR")} shown, ${m("\\angle P")} is a right angle, the measure of ${m("\\angle Q")} is ${m(`${a}^\\circ`)}, and ${m(`${givenName} = ${c}`)}. Which expression represents the length of ${m("\\overline{" + ask + "}")}?`,
      ...tmcq(`$${right}$`, wrong.map(([t, w]) => [`$${t}$`, w])),
      expl: `Relative to ${m("\\angle Q")}, ${m("PR")} is the opposite leg and ${m("PQ")} is the adjacent leg, while ${m("QR")} is the hypotenuse. Since ${rule}, ${m(`${NAME[ak]} = ${right}`)}.`,
      steps: ["Label the legs opposite and adjacent to angle Q", "Choose sine, cosine or tangent for the two sides involved", "Solve the ratio for the unknown side"],
    };
  },
},
{
  id: "S.trig.multi-altitude", skill: "S.trig", fmt: "mcq", diffs: ["H"],
  tags: ["triangle-area", "altitude", "sine", "figure"],
  gen(r) {
    const p = r.pick([22, 28, 32, 34, 38, 44, 46]);
    const q = r.pick([13, 15, 17, 21, 23, 29, 31]);
    const theta = r.pick([24, 32, 38, 41, 52, 57, 63, 67]);   // not 30/45/60: a special-angle sine would be left unevaluated
    const half = (p * q) / 2;
    if (!Number.isInteger(half)) return this.gen(r);
    const right = `${half}\\sin ${theta}^\\circ`;
    const wrong = [
      [`${half}`, "forgot the sine factor"],
      [`${p * q}\\sin ${theta}^\\circ`, "forgot the factor of 1/2"],
      [`${half}\\cos ${theta}^\\circ`, "used cosine instead of sine"],
      [`${half}\\tan ${theta}^\\circ`, "used tangent instead of sine"],
      [`${p * q}`, "forgot both the 1/2 and the sine"],
    ];
    const H = Math.max(0.6, Math.min(1.4, (q / p) * Math.sin((theta * Math.PI) / 180) * 2));
    const Q = fit([[0, 0], [1, 0], [0.35, H]]);
    const foot = [Q[0][0] + (Q[1][0] - Q[0][0]) * 0.35, Q[0][1]];
    let f = poly(Q);
    f += dashed(Q[2], foot);
    f += rightMark(foot, Q[1], Q[2], 8);
    f += sideLabel(Q[0], Q[1], String(p), [Q[2][0], Q[2][1] - 40], 16);
    f += sideLabel(Q[0], Q[2], String(q), [Q[1][0] + 30, Q[1][1]], 16);
    f += text([Q[0][0] + 26, Q[0][1] - 14], `${theta}°`);
    f += text([Q[0][0] - 14, Q[0][1] + 12], "X", "middle", `font-style="italic"`);
    f += text([Q[1][0] + 14, Q[1][1] + 12], "Y", "middle", `font-style="italic"`);
    f += text([Q[2][0], Q[2][1] - 16], "Z", "middle", `font-style="italic"`);
    return {
      passage: fig(f),
      stem: `Triangle ${m("XYZ")} is shown with a dashed altitude from ${m("Z")} to side ${m("\\overline{XY}")}. Side ${m("XY")} has length ${m(p)}, side ${m("XZ")} has length ${m(q)}, and angle ${m("X")} measures ${m(`${theta}^\\circ`)}. Which expression gives the area of triangle ${m("XYZ")}, in square units?`,
      ...tmcq(`$${right}$`, wrong.map(([t, w]) => [`$${t}$`, w])),
      expl: `The area using the two sides that meet at ${m("\\angle X")} is ${m(`\\frac{1}{2}(${p})(${q})\\sin ${theta}^\\circ = ${half}\\sin ${theta}^\\circ`)}.`,
      steps: ["Use area = (1/2)ab sin C with the included angle", "Multiply the two given sides and halve", "Keep the sine factor exact"],
    };
  },
},
{
  id: "S.trig.rect-diag", skill: "S.trig", fmt: "spr", diffs: ["H"],
  tags: ["rectangle", "diagonal", "pythagorean-theorem", "figure"],
  gen(r) {
    const TRI = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37], [11, 60, 61], [28, 45, 53], [33, 56, 65]];
    const [a, b, c] = r.pick(TRI), k = a === 3 ? r.int(2, 9) : r.int(1, 3);   // a bare 3-4-5 is too easy for H
    const A = a * k, B = b * k, D = c * k;
    const askB = r.next() < 0.5;
    const given = askB ? A : B, ans = askB ? B : A;
    const Q = fit([[0, 0], [B, 0], [B, A], [0, A]], 320, 220, 42);
    let f = poly(Q) + seg(Q[0], Q[2]);
    f += rightMark(Q[0], Q[1], Q[3], 9);
    f += sideLabel(Q[0], Q[1], askB ? "y" : String(B), [Q[2][0] + 20, Q[2][1]], 15);
    f += sideLabel(Q[1], Q[2], askB ? String(A) : "y", [Q[0][0], Q[0][1]], 15);
    f += sideLabel(Q[0], Q[2], String(D), [Q[3][0], Q[3][1]], 14);
    return {
      passage: fig(f),
      stem: `The figure shows a rectangle with a diagonal of length ${m(D)} centimeters. One side of the rectangle has length ${m(given)} centimeters, and the adjacent side is labeled ${m("y")}. What is the value of ${m("y")}?`,
      accepted: [String(ans)], value: ans,
      expl: `The diagonal splits the rectangle into two right triangles with legs ${m(given)} and ${m("y")} and hypotenuse ${m(D)}. So ${m(`${given}^2 + y^2 = ${D}^2`)} and ${m(`y = \\sqrt{${D * D} - ${given * given}} = \\sqrt{${D * D - given * given}} = ${ans}`)}.`,
      steps: ["Recognize a right triangle formed by two sides and the diagonal", "Apply the Pythagorean theorem", "Subtract the known square and take the square root"],
    };
  },
},
{
  id: "S.trig.special-spr", skill: "S.trig", fmt: "spr", diffs: ["M", "H"],
  tags: ["special-right-triangles", "radicals", "figure"],
  gen(r, d) {
    // M: one ratio step from a labeled figure; H: the long-leg division or the perimeter (coefficient matching) forms
    const kind = d === "H" ? r.pick(["30-long", "perimeter", "perimeter", "45-perimeter"]) : r.pick(["30-hyp", "45-hyp"]);
    if (kind === "30-hyp") {
      const x = r.int(2, 40);
      return {
        passage: triFig(rightTriPts(Math.sqrt(3), 1), { sides: ["", String(2 * x), "y"], angles: ["", "30°", "60°"], right: 0 }),
        stem: `In the right triangle shown, the hypotenuse has a length of ${m(2 * x)} and one acute angle measures ${m("30^\\circ")}. What is the value of ${m("y")}?`,
        accepted: [String(x)], value: x,
        expl: `A 30°-60°-90° triangle has sides ${m("x : x\\sqrt{3} : 2x")}. The side opposite the 30° angle is half the hypotenuse, so ${m(`y = \\frac{${2 * x}}{2} = ${x}`)}.`,
        steps: ["Identify the side opposite the 30° angle", "That side is half the hypotenuse"],
      };
    }
    if (kind === "45-hyp") {
      const L = r.int(2, 40);
      return {
        // the other leg is NOT labeled: it equals y, so labeling it would print the answer in the figure
        passage: triFig(rightTriPts(1, 1), { sides: ["y", `${L}\u221a2`, ""], angles: ["", "45°", "45°"], right: 0 }),
        stem: `In the right triangle shown, the hypotenuse has a length of ${m(`${L}\\sqrt{2}`)}. What is the value of ${m("y")}?`,
        accepted: [String(L)], value: L,
        expl: `An isosceles right triangle has legs ${m("x")} and hypotenuse ${m("x\\sqrt{2}")}. Here ${m(`x\\sqrt{2} = ${L}\\sqrt{2}`)}, so ${m(`y = ${L}`)}.`,
        steps: ["Recognize the 45°-45°-90° ratio", "Hypotenuse = leg x √2", "Divide by √2"],
      };
    }
    if (kind === "30-long") {
      const x = r.int(2, 40);
      return {
        passage: triFig(rightTriPts(Math.sqrt(3), 1), { sides: [`${x}\u221a3`, "", "y"], angles: ["", "30°", "60°"], right: 0 }),
        stem: `In the right triangle shown, the leg opposite the ${m("60^\\circ")} angle has a length of ${m(`${x}\\sqrt{3}`)}. What is the value of ${m("y")}?`,
        accepted: [String(x)], value: x,
        expl: `The long leg is the short leg times ${m("\\sqrt{3}")}, so ${m(`y = \\frac{${x}\\sqrt{3}}{\\sqrt{3}} = ${x}`)}.`,
        steps: ["Long leg = short leg x √3", "Divide the long leg by √3"],
      };
    }
    if (kind === "45-perimeter") {
      const x = r.int(2, 30);
      return {
        stem: `An isosceles right triangle has a perimeter of ${m(`${2 * x} + ${x}\\sqrt{2}`)} inches. What is the length, in inches, of one leg of the triangle?`,
        accepted: [String(x)], value: x,
        expl: `The sides are ${m("x, x, x\\sqrt{2}")}, so the perimeter is ${m("2x + x\\sqrt{2}")}. Matching ${m(`2x + x\\sqrt{2} = ${2 * x} + ${x}\\sqrt{2}`)} gives ${m(`x = ${x}`)}.`,
        steps: ["Write the sides as x, x, x√2", "Add them to form the perimeter", "Match the coefficients of 1 and √2"],
      };
    }
    const x = r.int(2, 30), longest = r.next() < 0.4;
    return {
      stem: `A triangle has angle measures of ${m("30^\\circ")}, ${m("60^\\circ")}, and ${m("90^\\circ")} and a perimeter of ${m(`${3 * x} + ${x}\\sqrt{3}`)} units. What is the length, in units, of the ${longest ? "longest" : "shortest"} side of the triangle?`,
      accepted: [String(longest ? 2 * x : x)], value: longest ? 2 * x : x,
      expl: `The sides are ${m("x, x\\sqrt{3}, 2x")}, so the perimeter is ${m("3x + x\\sqrt{3}")}. Matching ${m(`3x + x\\sqrt{3} = ${3 * x} + ${x}\\sqrt{3}`)} gives ${m(`x = ${x}`)}, so the ${longest ? `longest side is ${m(`2x = ${2 * x}`)}` : `shortest side is ${m(x)}`}.`,
      steps: ["Write the sides as x, x√3, 2x", "Add them to form the perimeter", "Match the coefficients of 1 and √3"],
    };
  },
},
];

// ---------------------------------------------------------------- S.A: composite region as MCQ

const SAV = [
{
  id: "S.av.composite-mcq", skill: "S.av", fmt: "mcq", diffs: ["M", "H"],
  tags: ["composite-figure", "area", "figure"],
  gen(r) {
    const W = r.int(9, 20), H = r.int(8, 18), w = r.int(2, W - 3), h = r.int(2, H - 3);
    const A = W * H - w * h;
    const Q = fit([[0, 0], [W, 0], [W, H - h], [W - w, H - h], [W - w, H], [0, H]]);
    let body = poly(Q);
    body += polyLabels(Q, [[0, String(W)], [1, String(H - h)], [3, String(h)], [4, String(W - w)], [5, String(H)]]);
    for (const i of [0, 1, 5]) body += rightMark(Q[i], Q[(i + 1) % 6], Q[(i + 5) % 6], 9);
    const wrongs = [
      [W * H, "forgot to subtract the missing corner"],
      [W * H + w * h, "added the corner instead of subtracting"],
      [(W - w) * (H - h), "found the area of only one rectangular piece of the region"],
      [2 * (W + H), "found a perimeter instead of an area"],
      [w * h, "gave only the area of the missing corner"],
      [A + w, "arithmetic slip"],
      [A + 2 * w, "arithmetic slip"],
    ].map(([v, why]) => [m(v), why]);
    const seen = new Set([m(A)]), uniq = [];
    for (const [t, why] of wrongs) { if (seen.has(t)) continue; seen.add(t); uniq.push([t, why]); }
    if (uniq.length < 3) return this.gen(r);
    const C = r.pick([
      { noun: "room", part: "closet", u: "feet" },
      { noun: "courtyard", part: "shed", u: "meters" },
      { noun: "garden plot", part: "patio", u: "feet" },
      { noun: "parking lot", part: "planter box", u: "meters" },
      { noun: "patio", part: "hot tub", u: "feet" },
      { noun: "warehouse floor", part: "office", u: "meters" },
      { noun: "deck", part: "stairwell", u: "feet" },
      { noun: "classroom", part: "storage closet", u: "meters" },
    ]);
    const floor = r.next() < 0.5;
    const perp = r.next() < 0.5 ? "All the adjacent sides meet at right angles." : "Every corner of the region is a right angle.";
    const withFigure = r.next() < 0.4;
    const ask = floor
      ? `How many square ${C.u} of flooring are needed to cover the ${C.noun}?`
      : `What is the area, in square ${C.u}, of the ${C.noun}?`;
    // the part (closet, shed, ...) is the cut-out corner and NOT part of the region: say so, or "includes" reads both ways
    const an = (s) => (/^[aeiou]/.test(s) ? "an " : "a ") + s, uS = C.u === "feet" ? "foot" : "meter";
    const stem = withFigure
      ? `The figure shows the side lengths, in ${C.u}, of an L-shaped ${C.noun}. The missing corner is ${an(C.part)}, which is not part of the ${C.noun}. ${perp} ${ask}`
      : `${an(C.noun)[0].toUpperCase() + an(C.noun).slice(1)} is shaped like ${/^(8|11|18|8\d)$/.test(String(W)) ? "an" : "a"} ${W}-${uS} by ${H}-${uS} rectangle with ${/^(8|11|18|8\d)$/.test(String(w)) ? "an" : "a"} ${w}-${uS} by ${h}-${uS} corner taken out for ${an(C.part)}. The ${C.part} is not part of the ${C.noun}. ${perp} ${ask}`;
    return {
      passage: withFigure ? fig(body) : "",
      stem,
      ...mcq(m(A), uniq),
      expl: `Complete the region to the large rectangle: ${m(`${W} \\times ${H} = ${W * H}`)}. The missing corner is ${m(`${w} \\times ${h} = ${w * h}`)}, so the area is ${m(`${W * H} - ${w * h} = ${A}`)}.`,
      steps: ["Complete the figure to a large rectangle", "Find the dimensions of the missing corner", "Subtract the corner's area"],
      value: A,
    };
  },
},
];

export { QD, QB, SC, SAV };
export default { QD, QB, SC, SAV };
