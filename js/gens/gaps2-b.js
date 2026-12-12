// Coverage-gap templates (Assessment Framework v4, Tables A36/A37 bullets with no template yet):
//  Q.one: histograms and box plots (read, count in a range, median interval, compare, match a data set)
//  Q.two: quadratic and exponential models fitted to scatterplots (model type, growth/decay factor, equation, prediction)
//  P.nle: simple rational equations (solve, extraneous roots, sum of solutions); polynomial equations in factored form
// Pattern study only (official items studied are listed privately); no College Board text reused.
// Imported by Q.one.js (ONE2), Q.two.js (TWO2) and P.nle.js (NLE2) and appended to their template arrays.
import { m, num, fr, ftex, fstr } from "./lib.js";
import { nmcq, tmcq, scatter, mean, median, sum, sd, rd } from "./Q.svg.js";
import { poly, fac, sg } from "./alg.js";
import { histogram, boxplot } from "./gaps2-b-svg.js";

// re-roll guard: keep only items whose trap pool has at least n named candidates
const pool5 = (q, n = 5) => q.choices.length - 1 >= n;
// build an MCQ that may throw on a tiny pool; null tells the caller to re-roll
const tryQ = (fn) => { try { return fn(); } catch (e) { if (/need 3 distractors/.test(e.message)) return null; throw e; } };
const unit = (u, v) => (u ? `${num(v)} ${u}` : num(v));
const ord = (k) => `${k}${["th", "st", "nd", "rd"][(k % 100 > 10 && k % 100 < 14) || k % 10 > 3 ? 0 : k % 10]}`;
// first index whose cumulative count reaches position p (1-based)
const binOf = (counts, p) => { let c = 0; for (let i = 0; i < counts.length; i++) { c += counts[i]; if (c >= p) return i; } return counts.length - 1; };


// group names for two-data-set comparisons
const GROUPS = [["Data set A", "Data set B"], ["Sample 1", "Sample 2"], ["Group P", "Group Q"], ["Group 1", "Group 2"], ["Sample X", "Sample Y"], ["Data set K", "Data set M"]];
const short = (g) => g.replace(/^Data set /, "data set ");

// ---------- one-variable data: histograms ----------
const HCTX = [
  { things: "students", x: "Time spent on homework (minutes)", what: "homework time", unit: "minutes", w: [10, 15, 20], lo: [0] },
  { things: "plants", x: "Height (centimeters)", what: "height", unit: "centimeters", w: [5, 10], lo: [10, 20, 30] },
  { things: "trips", x: "Distance (miles)", what: "distance", unit: "miles", w: [5, 10, 20], lo: [0] },
  { things: "customers", x: "Wait time (minutes)", what: "wait time", unit: "minutes", w: [2, 4, 5], lo: [0] },
  { things: "books", x: "Length (pages)", what: "length", unit: "pages", w: [50, 100], lo: [100, 200] },
  { things: "runners", x: "Race time (minutes)", what: "race time", unit: "minutes", w: [4, 5, 10], lo: [20, 30] },
];
const VCTX = [
  { things: "families", x: "Number of pets", what: "number of pets", v0: [0, 1] },
  { things: "students", x: "Number of books read", what: "number of books read", v0: [1, 2, 3] },
  { things: "games", x: "Number of goals scored", what: "number of goals scored", v0: [0, 1] },
  { things: "classrooms", x: "Number of windows", what: "number of windows", v0: [2, 3, 4] },
  { things: "households", x: "Number of cars", what: "number of cars", v0: [0, 1] },
];
const yAxis = (mx) => { const ymax = mx + (mx % 2 ? 1 : 2); return { ymax, ystep: 1, ylab: ymax > 12 ? 4 : 2 }; };

export const ONE2 = [
{
  id: "Q.one.histogram", skill: "Q.one", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["histogram", "frequency", "median", "mean"],
  gen(r, d) {
    if (d === "H") { // single-value bars: weighted mean
      const C = r.pick(VCTX), v0 = r.pick(C.v0), vals = [0, 1, 2, 3, 4].map((i) => v0 + i);
      let f, N, S, tries = 0;
      do { f = vals.map(() => r.int(1, 9)); N = sum(f); S = sum(f.map((c, i) => c * vals[i])); tries++; } while ((S % N || S / N === vals[2] || Math.max(...f) < 4) && tries < 500);
      if (S % N || S / N === vals[2]) return this.gen(r, d);
      const mu = S / N, data = vals.flatMap((v, i) => Array(f[i]).fill(v)), md = median(data), mode = vals[f.indexOf(Math.max(...f))];
      const out = { passage: histogram({ counts: f, labels: vals, ...yAxis(Math.max(...f)), xlabel: C.x, ylabel: "Frequency" }),
        stem: `The histogram summarizes the ${C.what} for each of ${N} ${C.things}. ${r.pick([`What is the mean ${C.what} for these ${N} ${C.things}?`, `What is the average ${C.what} per ${C.things.replace(/(ies|s)$/, (z) => (z === "ies" ? "y" : ""))}?`, `What is the mean of the data shown?`])}`,
        ...nmcq(mu, [[mean(vals), "averaged the values on the axis without weighting by frequency"], [rd(N / vals.length, 2), "averaged the bar heights"],
          [md, "found the median"], [mode, "gave the most common value (tallest bar)"], [rd(S / vals.length, 2), "divided the total by the number of bars instead of the number of values"],
          [rd(mean(f), 2) === rd(N / 5, 2) ? null : rd(mean(f), 2), "averaged the frequencies"], [S, "found the total but did not divide"], [vals[4], "gave the greatest value"], [rd(S / (N - 1), 2), "divided by one less than the number of values"], [mu + 1, "arithmetic slip"]], (v) => num(rd(v, 2))),
        expl: `Total of the values: ${m(f.map((c, i) => `${vals[i]}(${c})`).join(" + ") + ` = ${S}`)}. There are ${m(`${f.join(" + ")} = ${N}`)} values, so the mean is ${m(`\\frac{${S}}{${N}} = ${mu}`)}.`,
        steps: ["Multiply each value by its frequency (bar height)", "Add the products for the total", "Add the bar heights for the number of values", "Divide total by number of values"], value: mu };
      return pool5(out) ? out : this.gen(r, d);
    }
    const C = r.pick(HCTX), w = r.pick(C.w), lo = r.pick(C.lo), edges = [0, 1, 2, 3, 4, 5, 6].map((i) => lo + i * w);
    let f; do { f = edges.slice(1).map(() => r.int(1, 10)); } while (Math.max(...f) < 5);
    const N = sum(f), fig = histogram({ counts: f, edges, ...yAxis(Math.max(...f)), xlabel: C.x, ylabel: "Frequency" });
    const intro = `The histogram summarizes the ${C.what} for each of ${N} ${C.things}. Each interval includes its left endpoint but not its right endpoint.`;
    if (d === "E") { // how many in a range
      const k = r.int(1, 5), kind = r.pick(["atleast", "less", "between"]);
      const S = (a, b) => sum(f.slice(Math.max(0, a), Math.min(6, b)));
      let right, stem, cands, how;
      if (kind === "atleast") {
        right = S(k, 6); stem = `How many of the ${C.things} had a ${C.what} of at least ${unit(C.unit, edges[k])}?`; how = `add the bars from ${edges[k]} up: ${m(f.slice(k).join(" + ") + ` = ${right}`)}`;
        cands = [[N - right, "counted the other side of the boundary (the complement)"], [S(k - 1, 6), "included the bar just below the boundary"], [S(k + 1, 6), "left out the bar that starts at the boundary"],
          [f[k], "read only the bar at the boundary"], [6 - k, "counted bars instead of adding their heights"], [N, "gave the total number of values"], [Math.max(...f), "gave the height of the tallest bar"]];
      } else if (kind === "less") {
        right = S(0, k); stem = `How many of the ${C.things} had a ${C.what} of less than ${unit(C.unit, edges[k])}?`; how = `add the bars below ${edges[k]}: ${m(f.slice(0, k).join(" + ") + ` = ${right}`)}`;
        cands = [[N - right, "counted the other side of the boundary (the complement)"], [S(0, k + 1), "included the bar that starts at the boundary"], [S(0, k - 1), "left out the last bar below the boundary"],
          [f[k - 1], "read only the bar next to the boundary"], [k, "counted bars instead of adding their heights"], [N, "gave the total number of values"], [Math.max(...f), "gave the height of the tallest bar"]];
      } else {
        const a = r.int(1, 3), b = a + r.int(2, 6 - a); right = S(a, b);
        stem = `How many of the ${C.things} had a ${C.what} of at least ${unit(C.unit, edges[a])} but less than ${unit(C.unit, edges[b])}?`; how = `add the bars from ${edges[a]} to ${edges[b]}: ${m(f.slice(a, b).join(" + ") + ` = ${right}`)}`;
        cands = [[N - right, "counted the values outside the range"], [S(a, b + 1), "included the bar that starts at the upper boundary"], [S(a - 1, b), "included the bar just below the lower boundary"],
          [S(a + 1, b), "left out the bar that starts at the lower boundary"], [b - a, "counted bars instead of adding their heights"], [f[a] + f[b - 1] === right ? null : f[a] + f[b - 1], "added only the two end bars"], [N, "gave the total number of values"]];
      }
      return { passage: fig, stem: `${intro} ${stem}`, ...nmcq(right, [...cands, [right + 1, "arithmetic slip"], [right - 1, "arithmetic slip"]]),
        expl: `Read each bar's height on the frequency axis and ${how}.`, steps: ["Find the bars inside the range (watch the endpoint rule)", "Read each bar's height", "Add the heights"], value: right };
    }
    // M: interval containing the median
    const odd = N % 2 === 1, p1 = odd ? (N + 1) / 2 : N / 2, b1 = binOf(f, p1);
    if (!odd && binOf(f, p1 + 1) !== b1) return this.gen(r, d);
    const lab = (i) => `${num(edges[i])} to ${num(edges[i + 1])}`;
    const mode = f.indexOf(Math.max(...f)), medH = [...f].sort((a, b) => a - b)[3], hIdx = f.indexOf(medH);
    // each wrong interval gets the most likely mistake that lands there
    const rev = 5 - binOf([...f].reverse(), odd ? p1 : p1 + 1);
    const rules = [[mode, "chose the interval with the tallest bar (the mode)"], [rev, "counted the median position from the wrong end of the axis"], [b1 - 1, "stopped the running total one interval too early"], [b1 + 1, "went one interval past the median position"],
      [hIdx, "found the median of the bar heights instead of the data"], [binOf(f, Math.ceil(N / 4)), "counted only to the first-quartile position"], [binOf(f, Math.ceil((3 * N) / 4)), "counted on to the third-quartile position"],
      [2, "picked the middle of the horizontal axis, ignoring the bar heights"], [3, "picked the middle of the horizontal axis, ignoring the bar heights"], [binOf(f, Math.floor(N / 2) - 2), "miscounted the running total"]];
    const lbl = {}; for (const [i, w] of rules) if (i >= 0 && i <= 5 && i !== b1 && !lbl[i]) lbl[i] = w;
    const others = [0, 1, 2, 3, 4, 5].filter((i) => i !== b1 && lbl[i]);
    if (others.length < 4) return this.gen(r, d);
    const cum = []; f.reduce((a, c) => (cum.push(a + c), a + c), 0);
    return { passage: fig, stem: `${intro} Which interval contains the median ${C.what}?`,
      ...tmcq(lab(b1), others.map((i) => [lab(i), lbl[i]])),
      expl: `There are ${N} values, so the median is the ${odd ? `${ord(p1)} value` : `average of the ${ord(p1)} and ${ord(p1 + 1)} values`}. Running totals of the bars: ${cum.join(", ")}. The ${ord(odd ? p1 : p1 + 1)} value falls in the interval ${lab(b1)}.`,
      steps: ["Add the bar heights to get the number of values", "Find the median position(s)", "Keep a running total from the left until you pass that position"], value: lab(b1) };
  },
},
{
  id: "Q.one.hist-compare", skill: "Q.one", fmt: "mcq", diffs: ["M", "H"], tags: ["histogram", "compare-distributions", "mean", "standard-deviation"],
  gen(r, d) {
    const C = r.pick(VCTX), v0 = r.pick(C.v0), vals = [0, 1, 2, 3, 4].map((i) => v0 + i), [GA, GB] = r.pick(GROUPS), [gA, gB] = [short(GA), short(GB)];
    const ex = (f) => vals.flatMap((v, i) => Array(f[i]).fill(v));
    const ask = r.pick(["Which statement best compares", "Which of the following correctly compares", "Which choice best describes the relationship between"]);
    if (d === "M") { // compare means: mirrored histograms (half) or two independent distributions
      const capS = (t) => t.charAt(0).toUpperCase() + t.slice(1);
      const mirror = r.next() < 0.5;
      let fA, fB;
      if (mirror) { do { fA = vals.map(() => r.int(1, 12)); } while (Math.abs(mean(ex(fA)) - mean(ex([...fA].reverse()))) < 0.3 || Math.max(...fA) < 5); fB = [...fA].reverse(); }
      else { do { fA = vals.map(() => r.int(1, 12)); fB = vals.map(() => r.int(1, 12)); } while (Math.abs(mean(ex(fA)) - mean(ex(fB))) < 0.4 || Math.max(...fA) < 5 || Math.max(...fB) < 5); }
      const mA = mean(ex(fA)), mB = mean(ex(fB)), gt = mA > mB, NA = sum(fA), NB = sum(fB);
      const S = (rel) => `The mean ${C.what} for ${gA} is ${rel} the mean ${C.what} for ${gB}.`;
      const right = S(gt ? "greater than" : "less than"), wrongRel = S(gt ? "less than" : "greater than");
      const Ya = yAxis(Math.max(...fA, ...fB));
      const figs = histogram({ counts: fA, labels: vals, ...Ya, xlabel: C.x, ylabel: "Frequency", title: GA }) + "<br>" + histogram({ counts: fB, labels: vals, ...Ya, xlabel: C.x, ylabel: "Frequency", title: GB });
      const traps = [[wrongRel, "reversed the comparison (the taller bars on the right pull the mean up)"], [S("equal to"), mirror ? "thought the same values and the same number of values give the same mean" : "thought histograms with the same values have the same mean"],
        ["There is not enough information to compare the means.", "thought a histogram cannot show a mean"],
        [`The means are equal because both groups have the same range.`, "thought equal ranges mean equal means"]];
      if (mirror) traps.push([`The means are equal because the two histograms have the same bar heights.`, "thought the same bar heights in a different order give the same mean"]);
      const meanTex = (f, n) => m(`= \\frac{${f.map((c, i) => `${vals[i]}(${c})`).join(" + ")}}{${n}}`);
      return { passage: figs, stem: `The histograms summarize the ${C.what} for ${NA} ${C.things} in ${gA} and ${NB} ${C.things} in ${gB}. ${ask} the means of the two groups?`,
        ...tmcq(right, traps),
        expl: `${mirror ? `The bars for ${gB} are the bars for ${gA} in reverse order. ` : ""}Mean for ${gA} ${meanTex(fA, NA)} ${m(`\\approx ${rd(mA, 2)}`)}; mean for ${gB} ${mirror ? "" : meanTex(fB, NB) + " "}${m(`\\approx ${rd(mB, 2)}`)}. ${capS(gt ? gA : gB)} has more of its values at the high end, so its mean is greater.`,
        steps: ["Notice where each data set has most of its values", "Estimate or compute each mean (value × frequency, divided by count)", "Compare"], value: right };
    }
    // H: same center and range, different spread
    let fA, fB; do {
      const pk = r.int(5, 11), s1 = r.int(1, 4), e1 = r.int(1, 2); fA = [e1, s1 + 1, pk, s1 + 1, e1];
      const e2 = r.int(4, 9), s2 = r.int(1, 3), c2 = r.int(1, 2); fB = [e2, s2, c2, s2, e2];
    } while (Math.abs(sd(ex(fA)) - sd(ex(fB))) < 0.3);
    const flip = r.next() < 0.5, fX = flip ? fB : fA, fY = flip ? fA : fB;   // fX is drawn first (GA)
    const conc = flip ? gB : gA, spread = flip ? gA : gB;
    const S = (x, rel, y) => `The standard deviation of the ${C.what} for ${x} is ${rel} that for ${y}.`;
    const right = S(spread, "greater than", conc), Y = yAxis(Math.max(...fX, ...fY));
    const figs = histogram({ counts: fX, labels: vals, ...Y, xlabel: C.x, ylabel: "Frequency", title: GA }) + "<br>" + histogram({ counts: fY, labels: vals, ...Y, xlabel: C.x, ylabel: "Frequency", title: GB });
    return { passage: figs, stem: `The histograms summarize the ${C.what} for ${sum(fX)} ${C.things} in ${gA} and ${sum(fY)} ${C.things} in ${gB}. ${ask} the standard deviations of the two groups?`,
      ...tmcq(right, [[S(conc, "greater than", spread), "read the tall middle bar as more spread"], [S(gA, "equal to", gB), "thought the same center means the same spread"],
        ["The standard deviations are equal because both groups have the same range.", "thought equal ranges mean equal standard deviations"], ["There is not enough information to compare the standard deviations.", "thought spread cannot be judged from a histogram"],
        [`The standard deviation for ${conc} is greater because its histogram has the tallest bar.`, "confused the height of a bar with spread"]]),
      expl: `Both data sets are symmetric about ${vals[2]}, so they have the same mean. ${spread[0].toUpperCase() + spread.slice(1)} has most of its values at the ends (${vals[0]} and ${vals[4]}), far from the mean, while ${conc} has most of its values at the center. Values farther from the mean give a greater standard deviation.`,
      steps: ["Find the center of each data set", "Ask where most values sit relative to the center", "More values far from the center means a greater standard deviation"], value: right };
  },
},
];

// ---------- one-variable data: box plots ----------
const BCTX = [
  { what: "the number of minutes each of N students spent reading", x: "Minutes spent reading", s: [5, 10] },
  { what: "the heights, in inches, of N plants", x: "Height (inches)", s: [1, 2] },
  { what: "the scores of N students on a quiz", x: "Score", s: [2, 5] },
  { what: "the prices, in dollars, of N books", x: "Price (dollars)", s: [1, 2] },
  { what: "the ages, in years, of N people at a concert", x: "Age (years)", s: [2, 5] },
];
// five-number summary on grid steps of size s: lo + s*[a..e]
function five(r, s) {
  const lo = s * r.int(0, 6) * (s >= 5 ? 2 : 1);
  const g = [r.int(1, 2), r.int(1, 3), r.int(1, 3), r.int(1, 3), r.int(1, 3)];
  const k = [g[0]]; for (let i = 1; i < 5; i++) k.push(k[i - 1] + g[i]);
  if (k[4] > 12) return five(r, s);
  return { lo, hi: lo + s * 13, q: k.map((v) => lo + s * v) };
}

export const ONE3 = [
{
  id: "Q.one.boxplot", skill: "Q.one", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["box-plot", "median", "interquartile-range", "quartiles"],
  gen(r, d) {
    const C = r.pick(BCTX), s = r.pick(C.s), B = five(r, s), [mn, q1, md, q3, mx] = B.q;
    const N = r.pick([20, 24, 28, 32, 36, 40, 48, 60, 72, 80, 100, 120, 200]);
    const fig = boxplot({ plots: [{ q: B.q }], lo: B.lo, hi: B.hi, step: s, lab: s * 2, xlabel: C.x });
    const intro = `The box plot summarizes ${C.what.replace("N", N)}.`;
    if (d === "E") {
      const out = { passage: fig, stem: `${intro} ${r.pick(["What is the median of the data?", "Based on the box plot, what is the median of the data?", "What is the median of the data summarized by the box plot?", "Which value is the median of the data?"])}`,
        ...nmcq(md, [[q1, "gave the first quartile (left side of the box)"], [q3, "gave the third quartile (right side of the box)"], [(mn + mx) / 2, "took the middle of the whiskers (midrange)"],
          [(q1 + q3) / 2, "took the middle of the box instead of the line inside it"], [mx - mn, "gave the range"], [mn, "gave the minimum"], [mx, "gave the maximum"]]),
        expl: `The median is the vertical line inside the box: ${m(String(md))}.`, steps: ["Find the line inside the box", "Read its value on the number line"], value: md };
      return pool5(out) ? out : this.gen(r, d);
    }
    if (d === "M") {
      const iqr = q3 - q1;
      const out = { passage: fig, stem: `${intro} ${r.pick(["What is the interquartile range of the data?", "Based on the box plot, what is the interquartile range of the data?", "What is the interquartile range of the data summarized by the box plot?", "Which value is the interquartile range of the data?"])}`,
        ...nmcq(iqr, [[mx - mn, "gave the range (whisker to whisker)"], [q3, "gave the third quartile"], [q1, "gave the first quartile"], [md, "gave the median"],
          [q3 - md, "subtracted the median from the third quartile"], [md - q1, "subtracted the first quartile from the median"], [mx - q1, "used the maximum instead of the third quartile"], [q3 - mn, "used the minimum instead of the first quartile"]]),
        expl: `IQR = Q3 − Q1 = ${m(`${q3} - ${q1} = ${iqr}`)} (the length of the box).`, steps: ["Read Q1 (left edge of the box)", "Read Q3 (right edge of the box)", "Subtract Q1 from Q3"], value: iqr };
      return pool5(out) ? out : this.gen(r, d);
    }
    // H: about how many values above/below a quartile marker
    const marks = [[q1, 0.25, "first quartile"], [md, 0.5, "median"], [q3, 0.75, "third quartile"]], [v, p] = r.pick(marks), above = r.next() < 0.5;
    const frac = above ? 1 - p : p, right = N * frac;
    const prop = Math.round((N * (above ? mx - v : v - mn)) / (mx - mn));
    const out = { passage: fig, stem: `${intro} Based on the box plot, approximately how many of the ${N} values are ${above ? "greater" : "less"} than ${num(v)}?`,
      ...nmcq(right, [[N - right, `found the values ${above ? "below" : "above"} ${v} instead`], [N * 0.25, "thought each section of the plot always holds a quarter in that direction"], [N * 0.5, "thought half the data is on each side of every line"],
        [N * 0.75, "assumed three of the four sections"], [prop, "used the length of the plot on the number line instead of the quartile counts"], [frac * 100, "gave the percent instead of the number of values"], [N, "gave the total number of values"], [v, "gave the data value instead of a count"], [N * frac / 2, "halved the count (thought each half of the box is a quarter of that side)"]]),
      expl: `${num(v)} is the ${marks.find((x) => x[0] === v)[2]}, so about ${frac * 100}% of the values are ${above ? "greater" : "less"} than it: ${m(`${frac} \\times ${N} = ${right}`)}.`,
      steps: ["Identify which quartile the value is", "Each of the four sections holds about 25% of the values", "Multiply the percent by the number of values"], value: right };
    return pool5(out) ? out : this.gen(r, d);
  },
},
{
  id: "Q.one.boxplot-compare", skill: "Q.one", fmt: "mcq", diffs: ["M"], tags: ["box-plot", "compare-distributions", "median", "interquartile-range", "range"],
  gen(r) {
    const C = r.pick(BCTX), s = r.pick(C.s), lo = s * r.int(0, 4) * (s >= 5 ? 2 : 1), [GA, GB] = r.pick(GROUPS), [gA, gB] = [short(GA), short(GB)];
    const mk = () => { const g = [r.int(0, 3), r.int(1, 3), r.int(1, 3), r.int(1, 3), r.int(1, 3)], k = [g[0]]; for (let i = 1; i < 5; i++) k.push(k[i - 1] + g[i]); return k.map((v) => lo + s * v); };
    let A, B, tries = 0;
    do { A = mk(); B = mk(); tries++; } while ((Math.max(A[4], B[4]) > lo + 13 * s || A[2] === B[2] || A[3] - A[1] === B[3] - B[1] || A[4] - A[0] === B[4] - B[0]) && tries < 500);
    if (tries >= 500) return this.gen(r);
    const nA = r.int(12, 40), nB = r.int(12, 40);
    const meas = [["median", (q) => q[2]], ["interquartile range", (q) => q[3] - q[1]], ["range", (q) => q[4] - q[0]]];
    const why = { median: ["read the median lines in the wrong order", "thought overlapping boxes must have the same median"],
      "interquartile range": ["compared the positions of the boxes instead of their lengths", "thought the boxes are the same length"],
      range: ["compared the maximum values instead of maximum minus minimum", "thought the whiskers cover the same distance"] };
    const dn = (x) => (/^data set/i.test(x) ? x : `the ${x} data`), capS = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const st = (name, x, rel, y) => `The ${name} of ${dn(x)} is ${rel} the ${name} of ${dn(y)}.`;
    const fig = boxplot({ plots: [{ label: GA, q: A }, { label: GB, q: B }], lo, hi: lo + 13 * s, step: s, lab: 2 * s, xlabel: C.x });
    const intro = `The box plots summarize ${C.what.replace("N", `${nA + nB}`)}: ${nA} in ${gA} and ${nB} in ${gB}.`;
    const expl = `${capS(gA)}: median ${A[2]}, IQR ${m(`${A[3]} - ${A[1]} = ${A[3] - A[1]}`)}, range ${m(`${A[4]} - ${A[0]} = ${A[4] - A[0]}`)}. ${capS(gB)}: median ${B[2]}, IQR ${m(`${B[3]} - ${B[1]} = ${B[3] - B[1]}`)}, range ${m(`${B[4]} - ${B[0]} = ${B[4] - B[0]}`)}.`;
    const steps = ["Read the five-number summary of each plot", "Median = line in the box; IQR = box length; range = whisker to whisker", "Compare"];
    if (r.next() < 0.5) { // one named measure: by how much / which is greater
      const [name, f] = r.pick(meas), [big, small] = f(A) > f(B) ? [gA, gB] : [gB, gA], diff = Math.abs(f(A) - f(B));
      const other = meas.filter((x) => x[0] !== name).map(([nm, g]) => [Math.abs(g(A) - g(B)), `compared the ${nm} instead of the ${name}`]);
      const qOf = (q) => q[name === "median" ? 2 : 3];
      const out = tryQ(() => ({ passage: fig, stem: `${intro} How much greater is the ${name} of the ${big} data than the ${name} of the ${small} data?`,
        ...nmcq(diff, [...other, [Math.abs(qOf(A) - qOf(B)) === diff ? null : Math.abs(qOf(A) - qOf(B)), name === "median" ? "compared the third quartiles" : "compared the third quartiles instead of the box lengths"],
          [Math.abs(A[4] - B[4]), "compared the maximum values"], [Math.abs(A[0] - B[0]), "compared the minimum values"], [f(A) > f(B) ? f(A) : f(B), `gave the larger ${name} instead of the difference`], [diff + s, "misread the scale by one grid step"]]),
        expl: `${expl} Difference in ${name}: ${m(`${Math.max(f(A), f(B))} - ${Math.min(f(A), f(B))} = ${diff}`)}.`, steps, value: diff }));
      return out && pool5(out) ? out : this.gen(r);
    }
    const trues = [], falses = [];
    for (const [name, f] of meas) {
      const [big, small] = f(A) > f(B) ? [gA, gB] : [gB, gA];
      trues.push(st(name, big, "greater than", small));
      falses.push([st(name, small, "greater than", big), why[name][0]], [/^data set/i.test(gA) ? `The ${name}s of ${gA} and ${gB} are equal.` : `The ${name}s of the ${gA} and ${gB} data are equal.`, why[name][1]]);
    }
    const right = trues[r.int(0, 2)];
    return { passage: fig, stem: `${intro} ${r.pick(["Which of the following statements is true?", "Which statement about the two data sets is true?", "Based on the box plots, which statement must be true?"])}`,
      ...tmcq(right, falses), expl: `${expl} Only "${right}" matches.`, steps, value: right };
  },
},
{
  id: "Q.one.boxplot-match", skill: "Q.one", fmt: "mcq", diffs: ["M", "H"], tags: ["box-plot", "five-number-summary", "quartiles"],
  gen(r, d) {
    // 9 values [mn, q1, q1, a, md, b, q3, q3, mx]: the quartiles agree under both the exclusive and inclusive conventions
    const C = r.pick(BCTX), s = r.pick(C.s.filter((x) => x <= 5)), base = s * r.int(0, 3);
    const mn = r.int(1, 6), q1 = mn + r.int(2, 4), md = q1 + r.int(2, 4), q3 = md + r.int(2, 4), mx = q3 + r.int(2, 4);
    const a = r.int(q1, md), b = r.int(md, q3), sc = (v) => base + s * v;
    const set = [mn, q1, q1, a, md, b, q3, q3, mx].map(sc);
    const five9 = (v) => { const t = [...v].sort((x, y) => x - y); return [t[0], (t[1] + t[2]) / 2, t[4], (t[6] + t[7]) / 2, t[8]]; };
    const perm = r.pick([[3, 0, 7, 5, 1, 8, 2, 6, 4], [6, 2, 8, 0, 4, 1, 7, 3, 5], [1, 5, 3, 8, 0, 6, 4, 2, 7], [8, 4, 0, 6, 2, 7, 1, 5, 3]]);
    const order = (v) => { const t = [...v].sort((x, y) => x - y); return d === "H" ? perm.map((i) => t[i]) : t; };
    const show = (v) => m(order(v).join(",\\ "));
    const key = (v) => five9(v).join("|"), Q = five9(set);
    const hi = Math.max(base + 14 * s, Math.ceil((sc(mx) + 2 * s) / (2 * s)) * 2 * s);
    const fig = boxplot({ plots: [{ q: Q }], lo: base, hi, step: s, lab: 2 * s, xlabel: C.x });
    const what = C.what.replace("N", "9");
    if (r.next() < 0.5) { // one value of the listed data set is unknown
      const pos = r.pick([0, 1, 4, 6, 8]), xv = [...set].sort((x, y) => x - y)[pos];
      const rest = [...set].sort((x, y) => x - y); rest.splice(pos, 1);
      // k must be the ONLY number that keeps this box plot (repeated values let a whole range of k fit)
      let fits = 0; for (let v = sc(mn) - 3 * s; v <= sc(mx) + 3 * s; v += 0.5) if (key([...rest, v]) === key(set)) fits++;
      if (fits !== 1) return this.gen(r, d);
      const shown = order([...rest, -1]).map((v) => (v === -1 ? "k" : v));
      if (d === "M") { shown.sort((x, y) => (x === "k" ? xv : x) - (y === "k" ? xv : y)); }
      const names = ["minimum", "first quartile", "", "", "median", "", "third quartile", "", "maximum"];
      const cands = [[Q[0], "gave the minimum"], [Q[1], "gave the first quartile"], [Q[2], "gave the median"], [Q[3], "gave the third quartile"], [Q[4], "gave the maximum"],
        [xv + s, "read the plot one grid step off"], [xv - s, "read the plot one grid step off"], [Q[4] - Q[0], "gave the range"], [Q[3] - Q[1], "gave the interquartile range"], [(Q[0] + Q[4]) / 2, "took the middle of the whiskers"]]
        .filter(([v]) => v !== xv && key([...rest, v]) !== key(set))
        .map(([v, w]) => [v, w.startsWith("gave the " + names[pos]) ? "slip" : w]);
      const out = tryQ(() => ({ passage: fig, stem: `The box plot summarizes ${what}. The data are ${m(shown.join(",\\ "))}, where ${m("k")} is one of the values. What is the value of ${m("k")}?`,
        ...nmcq(xv, cands),
        expl: `The box plot shows minimum ${Q[0]}, first quartile ${Q[1]}, median ${Q[2]}, third quartile ${Q[3]}, and maximum ${Q[4]}. Ordered, the 9 values are ${m([...set].sort((x, y) => x - y).join(",\\ "))}; the missing value is the ${names[pos]}, so ${m(`k = ${xv}`)}.`,
        steps: ["Read the five-number summary", "Order the known values", "Find which summary value is missing (min, Q1, median, Q3, or max)"], value: xv }));
      return out && pool5(out) ? out : this.gen(r, d);
    }
    const variants = [
      [[mn, q1, q1, a, md, b, q3, q3, mx + r.int(1, 3)], "checked the box but not the maximum"],
      [[mn - r.int(1, Math.min(2, mn)) || mn - 1, q1, q1, a, md, b, q3, q3, mx], "checked the box but not the minimum"],
      [[mn, q1, q1, md, Math.min(md + 1, q3), b, q3, q3, mx], "matched the minimum, maximum, and quartiles but not the median"],
      [[mn, q1 - 1, q1 + 1 > a ? q1 : q1 + 1, a, md, b, q3, q3, mx], "checked only the minimum, median, and maximum, not the first quartile"],
      [[mn, q1, q1, a, md, b, q3 - 1 < b ? q3 : q3 - 1, q3 + 1, mx], "checked only the minimum, median, and maximum, not the third quartile"],
      [[mn, mn + 1, q1, a, md, b, q3, mx - 1, mx], "matched the minimum, median, and maximum but placed the quartiles by eye"],
      [[mn, q1, q1, a, md, b, q3, q3, mx].map((x) => x + 1), "chose a data set with the same shape shifted by one grid step"],
    ].map(([v, w]) => [v.map(sc), w]);
    const seen = new Set([key(set)]), wrongs = [];
    for (const [v, why] of variants) { const k = key(v); if (seen.has(k) || v.some((x) => x < 0)) continue; seen.add(k); wrongs.push([show(v), why]); }
    if (wrongs.length < 5) return this.gen(r, d);
    return { passage: fig,
      stem: `The box plot summarizes ${what}. ${r.pick(["Which of the following data sets could be represented by the box plot?", "Which list of values could be the data summarized by the box plot?", "The box plot could represent which of the following data sets?"])}`,
      ...tmcq(show(set), wrongs),
      expl: `The box plot shows minimum ${Q[0]}, first quartile ${Q[1]}, median ${Q[2]}, third quartile ${Q[3]}, and maximum ${Q[4]}. Ordered, the correct data set is ${m([...set].sort((x, y) => x - y).join(",\\ "))}: the 5th of 9 values is ${Q[2]}; the lower four values have median ${Q[1]}; the upper four have median ${Q[3]}.`,
      steps: ["Read the five-number summary from the plot", "Order each data set", "Check minimum, maximum, median (5th value), Q1 and Q3 (medians of each half)"], value: show(set) };
  },
},
];

// ---------- two-variable data: curved models ----------
const niceMax = (v) => { const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500]; for (const s of steps) if (v <= 10 * s) return { ymax: 10 * s, ystep: s }; return { ymax: 10000, ystep: 1000 }; };
const KIND = { ie: "Increasing exponential", de: "Decreasing exponential", il: "Increasing linear", dl: "Decreasing linear", q: "Quadratic" };
// noisy points following f on x = 1..n
function pts(r, f, n, amp, xmax = 10) {
  const out = []; for (let i = 0; i < n; i++) { const x = rd(0.5 + (i * (xmax - 1)) / (n - 1) + (r.next() - 0.5) * 0.4, 1), y = rd(f(x) + (r.next() - 0.5) * 2 * amp, 1); out.push([x, Math.max(y, amp * 0.3)]); }
  return out;
}


// contexts for curved-model scatterplots: x/y axis labels and prose
const SCTX = [
  // ok: the curve shapes the context makes sense for (eu/ed exponential up/down, lu/ld linear, qu/qd parabola opening up/down)
  { x: "Time (hours)", y: "Number of bacteria (thousands)", xs: "time, in hours,", ys: "the number of bacteria, in thousands,", ok: ["eu", "lu"] },
  { x: "Years since purchase", y: "Value (hundreds of dollars)", xs: "the number of years since a car was purchased", ys: "its value, in hundreds of dollars,", ok: ["ed", "ld"] },
  { x: "Day", y: "Number of users (hundreds)", xs: "the day number", ys: "the number of users of an app, in hundreds,", ok: ["eu", "lu", "ld", "qd"] },
  { x: "Time (minutes)", y: "Temperature (°F)", xs: "time, in minutes,", ys: "the temperature of a liquid, in degrees Fahrenheit,", ok: ["ed", "lu", "ld", "qu"] },
  { x: "Speed (tens of mph)", y: "Fuel used (gallons)", xs: "a car's steady speed, in tens of miles per hour,", ys: "the fuel it uses on a 200-mile trip, in gallons,", ok: ["qu"] },
  { x: "Time (seconds)", y: "Height (meters)", xs: "time, in seconds,", ys: "the height of a ball, in meters,", ok: ["qd"] },
  { x: "Price (dollars)", y: "Profit (hundreds of dollars)", xs: "the price of an item, in dollars,", ys: "the profit, in hundreds of dollars,", ok: ["qd"] },
  { x: "Week", y: "Plant mass (grams)", xs: "the week number", ys: "the mass of a plant, in grams,", ok: ["eu", "lu"] },
  { x: "x", y: "y", xs: "two variables, $x$", ys: "$y$", ok: ["eu", "ed", "lu", "ld", "qu", "qd"] },
];
// a context whose real-world behavior matches the curve (no car value growing exponentially, no profit lowest at a middle price)
const ctxFor = (r, shape) => r.pick(SCTX.filter((c) => c.ok.includes(shape)));
const relIntro = (C) => C.x === "x" ? `The scatterplot shows the relationship between two variables, ${m("x")} and ${m("y")}` : `The scatterplot shows the relationship between ${C.xs} ${m("x")}, and ${C.ys} ${m("y")}`;

export const TWO2 = [
{
  id: "Q.two.model-type", skill: "Q.two", fmt: "mcq", diffs: ["E", "M"], tags: ["scatterplot", "exponential-model", "quadratic-model", "model-type"],
  gen(r, d) {
    const kind = d === "E" ? r.pick(["ie", "de", "il", "dl", "q", "ie", "de"]) : r.pick(["ie", "de", "q"]);
    let f, a, b, h, k;
    if (kind === "ie") { a = r.int(2, 9); b = r.pick([1.3, 1.35, 1.4, 1.45, 1.5]); f = (x) => a * b ** x; }
    else if (kind === "de") { a = r.int(8, 20) * 10; b = r.pick([0.6, 0.65, 0.7, 0.75]); f = (x) => a * b ** x; }
    else if (kind === "il") { a = r.int(2, 12); b = r.int(3, 9); f = (x) => a + b * x; }
    else if (kind === "dl") { a = r.int(60, 99); b = r.int(4, 8); f = (x) => a - b * x; }
    else { const up = r.next() < 0.5; h = r.int(3, 7); k = up ? r.int(4, 20) : r.int(55, 85); a = up ? r.pick([2, 3]) : -r.pick([2, 3]); f = (x) => a * (x - h) ** 2 + k; if (!up && f(0) < 2) return this.gen(r, d); }
    const C = ctxFor(r, kind === "q" ? (a > 0 ? "qu" : "qd") : { ie: "eu", de: "ed", il: "lu", dl: "ld" }[kind]);
    const P = pts(r, f, r.int(8, 14), 0); const top = Math.max(...P.map((p) => p[1])); const Y = niceMax(top * 1.08); const amp = Y.ymax * 0.025;
    const data = P.map(([x, y]) => [x, rd(Math.min(Y.ymax * 0.98, Math.max(Y.ymax * 0.02, y + (r.next() - 0.5) * 2 * amp)), 1)]);
    const fig = scatter({ pts: data, xmax: 10, ymax: Y.ymax, xstep: 1, ystep: Y.ystep, xlabel: C.x === "x" ? "x" : `${C.x}, x`, ylabel: C.y === "y" ? "y" : `${C.y}, y` });
    const intro = relIntro(C) + (data.length ? ` for ${data.length} ${r.pick(["observations", "data points", "measurements"])}.` : ".");
    if (d === "E") {
      const why = {
        ie: { de: "read the direction backwards", il: "missed that the increase speeds up (the points curve upward)", dl: "wrong direction and missed the curve", q: "thought any curved pattern is quadratic (a parabola turns around)" },
        de: { ie: "read the direction backwards", dl: "missed that the decrease slows down (the points level off)", il: "wrong direction and missed the curve", q: "thought any curved pattern is quadratic (a parabola turns around)" },
        il: { dl: "read the direction backwards", ie: "saw curvature in points that fall along a line", de: "wrong direction and saw a curve that isn't there", q: "thought the scatter means a curve" },
        dl: { il: "read the direction backwards", de: "saw curvature in points that fall along a line", ie: "wrong direction and saw a curve that isn't there", q: "thought the scatter means a curve" },
        q: { ie: "looked at only one side of the turning point", de: "looked at only one side of the turning point", il: "fit a line to a pattern that turns around", dl: "fit a line to a pattern that turns around" },
      }[kind];
      return { passage: fig, stem: `${intro} ${r.pick(["Which of the following best describes a model that fits the data?", "Which type of function best models the relationship between x and y?", "Which of the following best describes the relationship shown?"]).replace("x and y", `${m("x")} and ${m("y")}`)}`,
        ...tmcq(KIND[kind], [...Object.entries(why).map(([kk, w]) => [KIND[kk], w]), ["No association", "thought a curved pattern shows no association"]]),
        expl: kind === "q" ? "The points fall and then rise (or rise and then fall), turning around once: a quadratic model fits." : kind[1] === "e" ? `The points ${kind === "ie" ? "rise faster and faster" : "fall, but by less and less, leveling off toward 0"}: the change is not constant but by a constant factor, so ${/^[aeiou]/.test(KIND[kind].toLowerCase()) ? "an" : "a"} ${KIND[kind].toLowerCase()} model fits.` : `The points lie close to a straight line that ${kind === "il" ? "rises" : "falls"}: ${KIND[kind].toLowerCase()}.`,
        steps: ["Look at the direction (rising or falling)", "Check whether the change is constant (line), speeds up / levels off (exponential), or turns around (quadratic)"], value: KIND[kind] };
    }
    // M: which equation could model the data (no curve shown)
    if (kind === "q") {
      const up = a > 0, A = Math.abs(a);
      const eq = (s, hh, kk) => m(`y = ${s < 0 ? "-" : ""}${A}(x ${sg(-hh)})^{2} ${sg(kk)}`);
      const right = eq(a, h, k);
      return { passage: fig, stem: `${intro} ${r.pick(["Which of the following equations could model the data?", "Which equation best models the data?", "Which of the following could be an equation of a model that fits the data?"])}`,
        ...tmcq(right, [[eq(-a, h, k), `used a parabola that opens ${up ? "down" : "up"}`], [eq(a, -h, k), "put the turning point at the opposite x-value (sign of h)"], [eq(-a, -h, k), "wrong direction of opening and wrong sign of h"],
          [m(`y = ${up ? "" : "-"}${A}x ${sg(k)}`), "used a linear model for a pattern that turns around"], [m(`y = ${k}(${up ? "1.5" : "0.5"})^{x}`), "used an exponential model for a pattern that turns around"], [eq(a, h, up ? k + 40 : k - 40), "misread the y-value of the turning point"]]),
        expl: `The points ${up ? "fall then rise" : "rise then fall"}, turning near ${m(`(${h}, ${k})`)}. A parabola ${up ? "opening up" : "opening down"} with vertex ${m(`(${h}, ${k})`)} is ${right}.`,
        steps: ["Decide the model type from the shape", "Match the opening direction (sign of a)", "Match the turning point (h, k)"], value: right };
    }
    const g = kind === "ie", bb = b, inv = rd(g ? 1 / b : 1 / b, 2);
    const right = m(`y = ${a}(${bb})^{x}`);
    return { passage: fig, stem: `${intro} ${r.pick(["Which of the following equations could model the data?", "Which equation best models the data?", "Which of the following could be an equation of a model that fits the data?"])}`,
      ...tmcq(right, [[m(`y = ${a}(${inv})^{x}`), g ? "used a factor less than 1 for increasing data" : "used a factor greater than 1 for decreasing data"], [m(`y = ${bb}(${a})^{x}`), "swapped the starting value and the factor"],
        [m(`y = ${a} ${g ? "+" : "-"} ${g ? rd(a * (b - 1), 2) : rd(a * (1 - b), 2)}x`), "used a linear model for data that curve"], [m(`y = -${a}(${bb})^{x}`), "made the starting value negative"],
        [m(`y = ${a}(${bb})x`), "multiplied by the factor once instead of using it as the base of a power"], [m(`y = ${g ? a * 10 : rd(a / 10, 1)}(${bb})^{x}`), "misread the starting value on the y-axis"]]),
      expl: `The points ${g ? "rise faster and faster" : "drop quickly then level off"}, so the model is exponential, ${m("y = a(b)^{x}")} with ${g ? m("b > 1") : m("0 < b < 1")}. The value at ${m("x = 0")} is about ${a}, so ${right} fits.`,
      steps: ["Exponential shape: use y = a(b)^x", "Growth means b > 1; decay means 0 < b < 1", "a is the y-value at x = 0"], value: right };
  },
},
{
  id: "Q.two.exp-fit", skill: "Q.two", fmt: "mcq", diffs: ["M", "H"], tags: ["scatterplot", "exponential-model", "growth-factor", "percent-change"],
  gen(r, d) {
    const decay = d === "H" ? r.next() < 0.7 : r.next() < 0.5;
    const C = ctxFor(r, decay ? "ed" : "eu"), XL = C.x === "x" ? "x" : `${C.x}, x`, YL = C.y === "y" ? "y" : `${C.y}, y`;
    const b = decay ? r.int(75, 90) / 100 : r.int(110, 130) / 100;
    const xmax = r.pick([10, 12, 14]), xstep = 2;
    const a = decay ? r.pick([60, 80, 100, 120, 140]) : r.pick([5, 8, 10, 12, 15]);
    const f = (x) => a * b ** x, Y = niceMax(Math.max(f(0), f(xmax)) * 1.1);
    const data = pts(r, f, r.int(6, 10), Y.ymax * 0.03, xmax).map(([x, y]) => [x, rd(Math.min(y, Y.ymax * 0.97), 1)]);
    const fig = scatter({ pts: data, xmax, ymax: Y.ymax, xstep, ystep: Y.ystep, xlabel: XL, ylabel: YL, fn: f });
    if (d === "H") { // closest to b
      const cands = decay ? [[rd(1 + b, 2), "added 1, which would make the model grow"], [rd(1 / b, 2), "used the reciprocal (a growth factor)"], [a, "gave the starting value a"], [rd(1 - b, 2), "gave the rate of decrease instead of the factor"],
        [rd(a * b, 2), "gave the y-value at x = 1"], [rd(100 * (1 - b), 2), "gave the percent decrease"]]
        : [[rd(b - 1, 2), "gave the growth rate instead of the factor"], [rd(1 / b, 2), "used the reciprocal (a decay factor)"], [a, "gave the starting value a"], [rd(1 + b, 2), "added 1 to the factor"], [rd(a * b, 2), "gave the y-value at x = 1"], [rd(100 * (b - 1), 2), "gave the percent increase"]];
      return { passage: fig, stem: `${relIntro(C)} for ${data.length} ${r.pick(["data points", "observations", "measurements"])}, along with an exponential model. The model has the form ${m("y = a(b)^{x}")} for some positive constants ${m("a")} and ${m("b")}. Which value is closest to ${m("b")}?`,
        ...nmcq(b, cands, (v) => String(rd(v, 2))),
        expl: `The model ${decay ? "decreases" : "increases"}, so ${decay ? m("0 < b < 1") : m("b > 1")}. It passes near ${m(`(0, ${a})`)} and ${m(`(2, ${rd(f(2), 1)})`)}: ${m(`b^{2} \\approx \\frac{${rd(f(2), 1)}}{${a}}`)}, so ${m(`b \\approx ${b}`)}.`,
        steps: ["Decide growth (b > 1) or decay (0 < b < 1) from the curve", "Read a at x = 0", "Use a second point: b^x = y ÷ a"], value: b };
    }
    // M: percent change per unit from the given model equation
    const pc = rd(Math.abs(b - 1) * 100, 0), word = decay ? "decrease" : "increase";
    return { passage: fig, stem: `${relIntro(C)}. An exponential model for the data is ${m(`y = ${a}(${b})^{x}`)}, shown as a curve. According to the model, by what percent does ${m("y")} ${word} for each increase of 1 in ${m("x")}?`,
      ...nmcq(pc, [[b * 100, "gave the factor as a percent"], [rd(Math.abs(b - 1), 2), "left the rate as a decimal"], [b, "gave the factor"], [rd(Math.abs(1 / b - 1) * 100, 0), "used the reverse change (1 ÷ b)"],
        [a, "gave the starting value"], [rd(pc / 10, 1), "misplaced the decimal point"]], (v) => `${rd(v, 2)}%`),
      expl: `Each increase of 1 in ${m("x")} multiplies ${m("y")} by ${b}. ${m(`${b} = 1 ${decay ? "-" : "+"} ${rd(Math.abs(b - 1), 2)}`)}, so ${m("y")} ${word}s by ${pc}%.`,
      steps: ["Identify the factor b", "Compare b with 1", "Convert |b − 1| to a percent"], value: pc };
  },
},
{
  id: "Q.two.quad-fit", skill: "Q.two", fmt: "mcq", diffs: ["M", "H"], tags: ["scatterplot", "quadratic-model", "curve-of-best-fit"],
  gen(r, d) {
    const up = r.next() < 0.5, C = ctxFor(r, up ? "qu" : "qd"), A = r.pick(d === "H" ? [0.25, 0.5, 0.75] : [0.5, 1, 1.5, 2]), a = up ? A : -A, h = r.int(2, 8);
    const k = up ? r.int(1, 12) : r.int(14, 50);
    const bq = rd(-2 * a * h, 2), c = rd(a * h * h + k, 2);
    const f = (x) => a * (x - h) ** 2 + k, top = Math.max(f(0), f(10), k);
    if (top > 100 || f(0) < 0 || f(10) < 0 || Math.abs(f(0) - k) < 4) return this.gen(r, d);
    const Y = niceMax(top * 1.1), data = pts(r, f, r.int(8, 11), Y.ymax * 0.04).map(([x, y]) => [x, rd(Math.min(Math.max(y, Y.ymax * 0.02), Y.ymax * 0.97), 1)]);
    const fig = scatter({ pts: data, xmax: 10, ymax: Y.ymax, xstep: 1, ystep: Y.ystep, xlabel: C.x === "x" ? "x" : `${C.x}, x`, ylabel: C.y === "y" ? "y" : `${C.y}, y`, fn: f });
    const intro = `${relIntro(C)} for ${data.length} ${r.pick(["data points", "observations", "measurements"])}, along with a quadratic model.`;
    if (r.next() < (d === "H" ? 0.5 : 0.35)) { // read the model's vertex / intercept and interpret
      const askMax = d === "H" && r.next() < 0.5;
      if (askMax) {
        if (k % Y.ystep) return this.gen(r, d);   // the vertex value must sit on a gridline to be readable
        const out = { passage: fig, stem: `${intro} According to the model, what is the ${up ? "minimum" : "maximum"} value of ${m("y")} for ${m("0 \\le x \\le 10")}, to the nearest whole number?`,
          ...nmcq(k, [[h, "gave the x-coordinate of the vertex"], [c, "gave the y-intercept"], [rd(f(10), 0), "gave the value at the right end of the graph"], [up ? Math.round(Math.max(f(0), f(10))) : Math.round(Math.min(f(0), f(10))), `gave the ${up ? "maximum" : "minimum"} instead`],
            [Math.round(up ? Math.min(...data.map((q) => q[1])) : Math.max(...data.map((q) => q[1]))), "used the most extreme data point instead of the model"], [k + Y.ystep, "misread the scale by one grid line"]], (v) => num(rd(v, 1))),
          expl: `The model's ${up ? "lowest" : "highest"} point is its vertex, at about ${m(`(${h}, ${k})`)}, so the ${up ? "minimum" : "maximum"} value of ${m("y")} is ${k}.`,
          steps: ["Find the vertex of the curve (not a data point)", "Read its y-coordinate with the axis scale"], value: k };
        return pool5(out) ? out : this.gen(r, d);
      }
      const out = { passage: fig, stem: `${intro} According to the model, for what value of ${m("x")} is ${m("y")} ${up ? "least" : "greatest"}?`,
        ...nmcq(h, [[k, "gave the y-value of the vertex"], [0, "chose the y-intercept location"], [10, "chose the right end of the graph"], [rd(-bq, 2), "used −b instead of −b/(2a)"], [h + 1, "misread the vertex by one grid line"], [h - 1, "misread the vertex by one grid line"],
          [data.reduce((best, q) => ((up ? q[1] < best[1] : q[1] > best[1]) ? q : best))[0], "used the most extreme data point instead of the model"]], (v) => num(rd(v, 1))),
        expl: `The model is ${up ? "lowest" : "highest"} at its vertex, near ${m(`x = ${h}`)}.`, steps: ["Locate the vertex of the model curve", "Read its x-coordinate"], value: h };
      return pool5(out) ? out : this.gen(r, d);
    }
    const eq = (A2, B2, C2) => m(`y = ${poly([A2, B2, C2]).replace(/(^|[^\d.])1x\^/, "$1x^")}`);
    const right = eq(a, bq, c);
    const out = { passage: fig, stem: `${intro} ${r.pick(["Which of the following could be an equation for the model?", "Which equation could define the model shown?", "Which of the following equations could represent the quadratic model?"])}`,
      ...tmcq(right, [[eq(-a, -bq, -c), "flipped every sign (parabola opens the wrong way and starts below the x-axis)"], [eq(-a, bq, c), `used a parabola that opens ${up ? "down" : "up"}`], [eq(a, -bq, c), "put the vertex on the wrong side of the y-axis (sign of the x-term)"],
        [eq(a, bq, k), "used the vertex's y-value as the constant term (the y-intercept)"], [eq(a, bq, -c), "made the y-intercept negative"], [eq(c, bq, a), "swapped the x²-coefficient and the constant"], [eq(a, h, c), "used the vertex's x-value as the x-coefficient"]]),
      expl: `The parabola opens ${up ? "up, so the x²-coefficient is positive" : "down, so the x²-coefficient is negative"}. It crosses the y-axis near ${m(`y = ${c}`)} (the constant term). Its vertex is at about ${m(`x = ${h}`)}, so ${m(`-\\frac{b}{2a} = ${h}`)}, giving ${m(`b = ${bq}`)}. Only ${right} fits all three.`,
      steps: ["Sign of a from the opening direction", "Constant term = y-intercept read from the graph", "Vertex x = −b/(2a): check the sign of b"], value: right };
    return pool5(out) ? out : this.gen(r, d);
  },
},
{
  id: "Q.two.curve-predict", skill: "Q.two", fmt: "spr", diffs: ["E", "M"], tags: ["scatterplot", "exponential-model", "quadratic-model", "prediction"],
  gen(r, d) {
    const exp = r.next() < 0.5;
    let f, Y, tex, xs, k, C;
    if (exp) {
      const dec = r.next() < 0.5, b = dec ? 0.5 : 2, a = dec ? r.pick([160, 320, 640]) : r.pick([2, 3, 5, 10]);
      C = ctxFor(r, dec ? "ed" : "eu");
      f = (x) => a * b ** x; Y = niceMax(Math.max(f(0), f(6)) * 1.05); xs = 1;
      tex = `y = ${a}(${b})^{x}`;
      const ok = [1, 2, 3, 4, 5].filter((x) => Number.isInteger(f(x)) && f(x) % Y.ystep === 0 && f(x) > 0);
      if (!ok.length) return this.gen(r, d);
      k = r.pick(ok);
      // M: an x inside the plotted range where the curve falls BETWEEN gridlines, so the equation (not a read) gives the exact value
      if (d === "M") { const mk = [1, 2, 3, 4, 5, 6].filter((x) => Number.isInteger(f(x)) && f(x) % Y.ystep !== 0 && f(x) < Y.ymax); if (!mk.length) return this.gen(r, d); k = r.pick(mk); }
    } else {
      const up = r.next() < 0.5, a = up ? r.pick([1, 2]) : -r.pick([1, 2]), h = r.int(2, 4), kk = up ? r.int(1, 5) * 2 : r.int(10, 16) * 2;
      C = ctxFor(r, up ? "qu" : "qd");
      f = (x) => a * (x - h) ** 2 + kk; tex = `y = ${poly([a, -2 * a * h, a * h * h + kk]).replace(/^1x/, "x").replace(/^-1x/, "-x")}`; xs = 1;
      const top = Math.max(f(0), f(6), kk); if (Math.min(f(0), f(6)) < 0 || top > 100) return this.gen(r, d);
      Y = niceMax(top * 1.1);
      const ok = [0, 1, 2, 3, 4, 5, 6].filter((x) => f(x) % Y.ystep === 0 && x !== h);
      if (!ok.length) return this.gen(r, d);
      k = r.pick(ok);
      if (d === "M") { const mk = [1, 2, 3, 4, 5, 6].filter((x) => f(x) % Y.ystep !== 0 && x !== h);   /* x = 0 just returns the constant term */ if (!mk.length) return this.gen(r, d); k = r.pick(mk); }
    }
    const v = f(k);
    if (!Number.isInteger(v) || String(v).replace("-", "").length > 5) return this.gen(r, d);
    const data = pts(r, f, r.int(6, 10), Y.ymax * 0.035, 6).map(([x, y]) => [x, rd(Math.min(Math.max(y, Y.ymax * 0.02), Y.ymax * 0.97), 1)]);
    const fig = scatter({ pts: data, xmax: 6, ymax: Y.ymax, xstep: xs, ystep: Y.ystep, xlabel: C.x === "x" ? "x" : `${C.x}, x`, ylabel: C.y === "y" ? "y" : `${C.y}, y`, fn: f });
    if (d === "E") {
      return { passage: fig, stem: `${relIntro(C)} for ${data.length} ${r.pick(["data points", "observations", "measurements"])}, along with ${exp ? "an exponential" : "a quadratic"} curve of best fit. According to the curve of best fit, what is the predicted value of ${m("y")} when ${m(`x = ${k}`)}?`,
        accepted: [String(v)], value: v, expl: `Go up from ${m(`x = ${k}`)} to the curve (not to a data point) and across to the y-axis: ${m(`y = ${v}`)}.`,
        steps: ["Find x on the horizontal axis", "Go up to the CURVE, not the nearest point", "Read the y-value using the axis scale"] };
    }
    return { passage: fig, stem: `${relIntro(C)}. ${exp ? "An exponential" : "A quadratic"} model for the data is ${m(tex)}, shown as a curve. According to the model, what is the predicted value of ${m("y")} when ${m(`x = ${k}`)}?`,
      accepted: [String(v)], value: v, expl: `Substitute ${m(`x = ${k}`)}: ${m(`${tex.replace(/x/g, `(${k})`)} = ${v}`)}.`,
      steps: ["The curve is between gridlines here, so use the equation, not a read", `Substitute x = ${k}`, "Evaluate (exponent or square first)"] };
  },
},
];

// ---------- P.nle: rational equations and factored polynomial equations ----------
const den = (k) => (k === 0 ? "x" : `x ${sg(k)}`);
// random equation "product of factors = 0" for the counting templates; returns tex, distinct real roots D, degree, factor count, trap flags
function factEq(r) {
  const roots = new Set(), facs = [], flags = {}; let deg = 0, nf = 0;
  const nLin = r.int(1, 2);
  for (let i = 0; i < nLin; i++) { const v = r.nonzero(-9, 9); if (roots.has(v)) continue; roots.add(v); facs.push(fac(1, -v)); deg++; nf++; }
  if (r.next() < 0.5) { let v = r.nonzero(-9, 9); while (roots.has(v)) v = r.nonzero(-9, 9); roots.add(v); facs.push(`${fac(1, -v)}^{2}`); deg += 2; nf++; flags.sq = true; }
  if (r.next() < 0.4) { roots.add(0); facs.unshift("x"); deg++; nf++; flags.x = true; }
  const q = r.next();
  if (q < 0.35) { const c = r.int(1, 25); facs.push(`(x^{2} + ${c})`); deg += 2; nf++; flags.pos = true; }
  else if (q < 0.65) { const c = r.int(2, 9); if (!roots.has(c) && !roots.has(-c)) { roots.add(c); roots.add(-c); facs.push(`(x^{2} - ${c * c})`); deg += 2; nf++; flags.dsq = true; } }
  if (r.next() < 0.3) { const v = [...roots].filter((z) => z !== 0)[0]; if (v != null) { const kk = r.pick([2, 3]); facs.push(fac(kk, -kk * v)); deg++; nf++; flags.dup = true; } }
  const coef = r.next() < 0.3 ? r.pick([2, 3, 5]) : 1;
  return { tex: `${coef > 1 ? coef : ""}${facs.join("")} = 0`, D: roots.size, deg, nf, flags, coef, list: [...roots].sort((a, b) => a - b) };
}
const factExpl = (E) => `For ${m(E.tex)}: set each factor equal to 0. The real solutions are ${E.list.map((v) => m(String(v))).join(", ")}${E.flags.pos ? `; ${m("x^{2} + c = 0")} with ${m("c > 0")} has no real solutions` : ""}${E.flags.sq ? "; a squared factor gives its root only once" : ""}${E.flags.dup ? "; two factors share a root" : ""}. That is ${E.D} distinct real solution${E.D === 1 ? "" : "s"}.`;
export const NLE2 = [
{
  id: "P.nle.rational-solve", skill: "P.nle", fmt: "spr", diffs: ["E", "M", "H"], tags: ["rational-equation", "cross-multiply"],
  gen(r, d) {
    if (d === "E") { // a/(x + p) = b
      const x = r.int(-6, 12), p = r.nonzero(-9, 9), t = x + p, b = r.nonzero(-6, 6); if (t === 0) return this.gen(r, d);
      const a = b * t;
      return { stem: `${m(`\\frac{${a}}{${den(p)}} = ${b}`)}<br>What is the solution to the given equation?`, accepted: [String(x)], value: x,
        expl: `Multiply both sides by ${m(`${den(p)}`)}: ${m(`${a} = ${b}(${den(p)})`)}, so ${m(`${den(p)} = ${t}`)} and ${m(`x = ${x}`)}.`,
        steps: ["Multiply both sides by the denominator", "Divide by the constant", "Solve the linear equation", "Check the denominator isn't 0"] };
    }
    if (d === "M") { // a/(x+b) = c/(x+e)
      const a = r.int(2, 9); let c = r.int(2, 9); if (c === a) c += 1;
      const x = r.int(-8, 10), b = r.nonzero(-9, 9), t = (x + b) * a; // choose x + b so that c(x+b)/a is an integer
      const xb = x + b; if (xb === 0 || (c * xb) % a) return this.gen(r, d);
      const e = (c * xb) / a - x; void t;
      if (e === b || x + e === 0) return this.gen(r, d);
      return { stem: `${m(`\\frac{${a}}{${den(b)}} = \\frac{${c}}{${den(e)}}`)}<br>What value of ${m("x")} satisfies the given equation?`, accepted: [String(x)], value: x,
        expl: `Cross-multiply: ${m(`${a}(${den(e)}) = ${c}(${den(b)})`)}, so ${m(`${a}x${a * e ? " " + sg(a * e) : ""} = ${c}x${c * b ? " " + sg(c * b) : ""}`)}. Then ${m(`${a - c === 1 ? "" : a - c === -1 ? "-" : a - c}x = ${c * b - a * e}`)} and ${m(`x = ${x}`)}.`,
        steps: ["Cross-multiply", "Distribute", "Collect x-terms and solve", "Check neither denominator is 0"] };
    }
    // H: p/(x - a) + q/(x - b) = 1 -> sum of solutions = a + b + p + q
    for (let t = 0; t < 200; t++) {
      const A = r.nonzero(-6, 6), Bv = r.nonzero(-6, 6), p = r.nonzero(-8, 8), q = r.nonzero(-8, 8);
      if (A === Bv) continue;
      const S = A + Bv + p + q, Pd = A * Bv + p * Bv + q * A, disc = S * S - 4 * Pd;
      if (disc <= 0) continue;
      // roots must not be excluded values
      const bad = [A, Bv].some((z) => z * z - S * z + Pd === 0); if (bad || S === 0) continue;
      const t1 = `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{x ${sg(-A)}}`, t2 = `${q < 0 ? "-" : "+"} \\frac{${Math.abs(q)}}{x ${sg(-Bv)}}`;
      return { stem: `${m(`${t1} ${t2} = 1`)}<br>What is the sum of the solutions to the given equation?`, accepted: [String(S)], value: S,
        expl: `Multiply by ${m(`(x ${sg(-A)})(x ${sg(-Bv)})`)}: ${m(`${p}(x ${sg(-Bv)}) ${sg(q)}(x ${sg(-A)}) = (x ${sg(-A)})(x ${sg(-Bv)})`).replace(/\$1\(/, "$(")}. Rearranged: ${m(`${poly([1, -S, Pd])} = 0`)}. Neither ${A} nor ${Bv} is a root, so both roots count, and their sum is ${m(`-\\frac{b}{a} = ${S}`)}.`,
        steps: ["Multiply every term by the common denominator", "Rewrite as a quadratic = 0", "Check that no root makes a denominator 0", "Sum of roots = −b/a"] };
    }
    return this.gen(r, "M");
  },
},
{
  id: "P.nle.rational-extraneous", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["rational-equation", "extraneous"],
  gen(r, d) {
    if (d === "M") { // (x^2 - a^2)/(x ∓ a) = c, or (x - a)(x + b)/(x + b) = c
      const form = r.int(0, 2), a = r.int(2, 12), c = r.int(2, 20);
      let tex, x, excl, cancel;
      if (form === 0) { tex = `\\frac{x^{2} - ${a * a}}{x - ${a}} = ${c}`; x = c - a; excl = a; cancel = `x + ${a} = ${c}`; }
      else if (form === 1) { tex = `\\frac{x^{2} - ${a * a}}{x + ${a}} = ${c}`; x = c + a; excl = -a; cancel = `x - ${a} = ${c}`; }
      else { const b = r.int(2, 12); if (b === a) return this.gen(r, d); tex = `\\frac{(x - ${a})(x + ${b})}{x + ${b}} = ${c}`; x = c + a; excl = -b; cancel = `x - ${a} = ${c}`; }
      if (x === excl) return this.gen(r, d);
      const sgnA = form === 0 ? a : -a, wrong = [[c, "stopped after cancelling, before solving for x"], [form === 0 ? c + a : c - a, "solved with the wrong sign after cancelling"],
        [excl, "gave the value that makes the denominator 0"], [c * (form === 0 ? 1 : 1) * a, "multiplied instead of adding or subtracting"], [-x, "sign error on the final answer"],
        [Math.sqrt(c) % 1 === 0 ? Math.sqrt(c) : x + 2 * sgnA, Math.sqrt(c) % 1 === 0 ? "took a square root of the right side" : "cancelled the wrong factor"], [c * c, "squared the right side"]];
      const seen = new Set([x]), pool = [];
      for (const [v, w] of wrong) { if (seen.has(v)) continue; seen.add(v); pool.push([m(String(v)), w]); }
      if (pool.length < 5) return this.gen(r, d);
      return { stem: `${m(tex)}<br>What is the solution to the given equation?`, choices: [m(String(x)), ...pool.map((p) => p[0])], answer: 0, mistakes: Object.fromEntries(pool.map((p, i) => [i + 1, p[1]])),
        expl: `Factor the numerator and cancel the common factor (allowed because ${m(`x \\ne ${excl}`)}): ${m(cancel)}, so ${m(`x = ${x}`)}.`,
        steps: ["Factor the numerator", "Cancel the common factor (note the excluded value)", "Solve the linear equation", "Check x is not the excluded value"], value: m(String(x)) };
    }
    // H: one root is extraneous
    const k = r.nonzero(-7, 7); let R = r.nonzero(-9, 9); if (R === k) R = k + 3; if (R === 0) R = k + 2; if (R === k) return this.gen(r, d);
    const form = r.int(0, 1);
    const tex = form === 0 ? `\\frac{x^{2}}{x ${sg(-k)}} = \\frac{${poly([k + R, -k * R])}}{x ${sg(-k)}}` : `\\frac{x}{x ${sg(-k)}} ${(k + R) < 0 ? "+" : "-"} \\frac{${Math.abs(k + R)}}{x} = \\frac{${k * k}}{x(x ${sg(-k)})}`;
    if (form === 1 && (k + R === 0 || R === 0)) return this.gen(r, d);
    const cleared = form === 0 ? `x^{2} = ${poly([k + R, -k * R])}` : `x^{2} ${sg(-(k + R))}(x ${sg(-k)}) = ${k * k}`;
    const both = (u, v) => `${m(String(Math.min(u, v)))} and ${m(String(Math.max(u, v)))}`;
    const right = m(String(R));
    const out = { stem: `${m(tex)}<br>What are all the solutions to the given equation?`,
      ...tmcq(right, [[both(R, k), "did not check for extraneous solutions"], [m(String(k)), "kept the extraneous root and rejected the valid one"], ["There are no solutions.", "rejected the valid root as well"],
        [m(String(-R)), "sign error when factoring the quadratic"], [both(-R, -k), "sign errors when factoring"], [m(String(k + R)), "added the roots instead of finding them"], [m(String(-k)), "sign error, then kept the excluded value"], [both(R, -k), "sign error on the excluded root and did not check it"]]),
      expl: `Multiply by the common denominator: ${m(cleared)}, so ${m(`${poly([1, -(k + R), k * R])} = 0`)}, giving ${m(`(x ${sg(-k)})(x ${sg(-R)}) = 0`)}: ${m(`x = ${k}`)} or ${m(`x = ${R}`)}. But ${m(`x = ${k}`)} makes a denominator 0, so it is extraneous. The only solution is ${m(`x = ${R}`)}.`,
      steps: ["Note the excluded values (denominators ≠ 0)", "Multiply through by the common denominator", "Solve the quadratic", "Reject roots that make a denominator 0"], value: right };
    return pool5(out) ? out : this.gen(r, d);
  },
},
{
  id: "P.nle.factored", skill: "P.nle", fmt: "mcq", diffs: ["E", "M"], tags: ["polynomial", "factored-form", "zero-product", "number-of-solutions"],
  gen(r, d) {
    if (d === "E") { // solutions of a product of linear factors
      const n = r.pick([2, 2, 3]), roots = []; const zero = n === 3 && r.next() < 0.5;
      if (zero) roots.push(0);
      while (roots.length < n) { const v = r.nonzero(-12, 12); if (!roots.includes(v) && !roots.includes(-v)) roots.push(v); }
      const tex = roots.map((v) => fac(1, -v)).join("") + " = 0";
      const L = (vs) => vs.map((v) => m(`x = ${v}`)).join(n === 2 ? " and " : ", ").replace(/, ([^,]*)$/, ", and $1");
      const nz = roots.filter((v) => v !== 0);
      const cands = [[roots.map((v) => -v), "took each constant with the sign shown in the factor"], [roots.map((v, i) => (i === roots.length - 1 ? -v : v)), "sign error on one factor"],
        [roots.map((v, i) => (i === (zero ? 1 : 0) ? -v : v)), "sign error on one factor"], [zero ? nz : [roots[0]], zero ? "forgot that the factor x gives x = 0" : "set only the first factor equal to 0"],
        [nz.map((v) => Math.abs(v)).concat(zero ? [0] : []), "dropped the negative signs"], [[nz.reduce((p, v) => p * v, 1) * (nz.length % 2 ? -1 : 1)], "expanded and gave the constant term"]];
      const key = (vs) => [...vs].sort((a, b) => a - b).join(",");
      const seen = new Set([key(roots)]), pool = [];
      for (const [vs, w] of cands) { const k = key(vs); if (seen.has(k)) continue; seen.add(k); pool.push([L([...vs].sort((a, b) => a - b)), w]); }
      if (pool.length < 5) return this.gen(r, d);
      const right = L([...roots].sort((a, b) => a - b));
      return { stem: `${m(tex)}<br>What are the solutions to the given equation?`, ...tmcq(right, pool),
        expl: `A product is 0 only when a factor is 0. ${roots.map((v) => `${m(`${fac(1, -v).replace(/[()]/g, "")} = 0`)} gives ${m(`x = ${v}`)}`).join("; ")}.`,
        steps: ["Set each factor equal to 0 (zero product property)", "Solve each linear equation", "List every solution"], value: right };
    }
    // M: number of distinct real solutions (count) or which equation has exactly N (keeps 5+ named traps)
    if (r.next() < 0.5) {
      for (let t = 0; t < 300; t++) {
        const E = factEq(r), { D, deg, nf, flags } = E;
        const cands = [[deg, "counted the degree instead of the distinct solutions"], [nf, "counted one solution per factor"], [flags.x ? D - 1 : null, "forgot that the factor x gives x = 0"],
          [flags.pos ? D + 2 : null, "thought x² + c = 0 has two real solutions"], [flags.dsq ? D - 1 : null, "counted x² − c² = 0 as one solution instead of two"],
          [flags.sq ? D + 1 : null, "counted the squared factor's root twice"], [flags.dup ? D + 1 : null, "didn't notice two factors give the same root"], [E.coef > 1 ? D + 1 : null, "counted the constant factor as a solution"]];
        const seen = new Set([D]), named = cands.filter(([v]) => v != null && v >= 0 && !seen.has(v) && seen.add(v));
        if (named.length < 3) continue;
        return { stem: `${m(E.tex)}<br>How many distinct real solutions does the given equation have?`,
          ...nmcq(D, [...named, [D + 1, "arithmetic slip"], [D - 1, "arithmetic slip"], [D + 2, "arithmetic slip"]]),
          expl: factExpl(E), steps: ["Set each factor equal to 0", "Solve each (x² + c has none, x² − c² has two)", "Count each different value once"], value: D };
      }
    }
    for (let t = 0; t < 400; t++) {
      const E = factEq(r), N = E.D, wrongs = [], used = new Set([E.tex]);
      for (let u = 0; u < 400 && wrongs.length < 7; u++) {
        const W = factEq(r); if (W.D === N || used.has(W.tex)) continue;
        const why = W.deg === N ? "counted the degree instead of the distinct solutions" : W.nf === N ? "counted one solution per factor"
          : W.flags.pos && W.D + 2 === N ? "thought x² + c = 0 (c > 0) has two real solutions" : W.flags.sq && W.D + 1 === N ? "counted the squared factor's root twice"
            : W.flags.dup && W.D + 1 === N ? "didn't notice two factors give the same root" : W.flags.dsq && W.D - 1 === N ? "counted x² − c² = 0 as one solution instead of two"
              : W.flags.x && W.D - 1 === N ? "forgot that the factor x gives x = 0" : null;
        if (!why || wrongs.some((w) => w[1] === why)) continue;
        used.add(W.tex); wrongs.push([m(W.tex), why]);
      }
      if (wrongs.length < 5) continue;
      const right = m(E.tex);
      return { stem: `Which of the following equations has exactly ${N} distinct real solution${N === 1 ? "" : "s"}?`, ...tmcq(right, wrongs),
        expl: `${factExpl(E)} Each other choice has a different number (count each factor's real roots, once each).`,
        steps: ["For each choice, set each factor equal to 0", "x² + c (c > 0) gives no real roots; x² − c² gives two", "Count each different value once and compare with " + N], value: right };
    }
    return this.gen(r, "E");
  },
},
{
  id: "P.nle.factored-sum", skill: "P.nle", fmt: "spr", diffs: ["M", "H"], tags: ["polynomial", "factored-form", "sum-of-solutions", "product-of-solutions"],
  gen(r, d) {
    if (d === "M") { // sum of distinct solutions, one squared factor
      const rs = []; while (rs.length < 3) { const v = r.nonzero(-12, 12); if (!rs.includes(v)) rs.push(v); }
      const sq = r.int(0, 2), facs = rs.map((v, i) => `${fac(1, -v)}${i === sq ? "^{2}" : ""}`), S = sum(rs);
      const askProd = r.next() < 0.3, P = rs.reduce((p, v) => p * v, 1);
      const ans = askProd ? P : S;
      if (String(ans).replace("-", "").length > 5) return this.gen(r, d);
      return { stem: `${m(`${facs.join("")} = 0`)}<br>What is the ${askProd ? "product" : "sum"} of the distinct solutions to the given equation?`, accepted: [String(ans)], value: ans,
        expl: `The solutions are ${rs.map((v) => m(String(v))).join(", ")} (the squared factor gives ${rs[sq]} only once). ${askProd ? "Product" : "Sum"}: ${m(`${rs.map((v) => (v < 0 ? `(${v})` : v)).join(askProd ? " \\cdot " : " + ")} = ${ans}`)}.`,
        steps: ["Set each factor equal to 0", "Count a repeated root once", askProd ? "Multiply the distinct solutions" : "Add the distinct solutions"] };
    }
    // H: a factor (px + q) with a fraction root, plus x^2 - c^2 or x^2 + c; sum or product of all distinct real solutions
    for (let t = 0; t < 200; t++) {
      const p = r.pick([2, 3, 4, 5]), q = r.nonzero(-9, 9); if (q % p === 0) continue;
      const fRoot = fr(-q, p), v = r.nonzero(-9, 9), kind = r.next() < 0.5 ? "dsq" : "pos", c = r.int(2, 8);
      if (kind === "dsq" && Math.abs(v) === c) continue;
      const facs = [fac(p, q), `${fac(1, -v)}^{2}`, kind === "dsq" ? `(x^{2} - ${c * c})` : `(x^{2} + ${c * c})`];
      const roots = [fRoot, fr(v), ...(kind === "dsq" ? [fr(c), fr(-c)] : [])];
      const askProd = r.next() < 0.5;
      const val = askProd ? roots.reduce((a, b) => fr(a[0] * b[0], a[1] * b[1]), [1, 1]) : roots.reduce((a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), [0, 1]);
      if (val[0] === 0) continue;
      const s = fstr(val); if (s.replace("-", "").length > 5) continue;
      const lead = r.next() < 0.4 ? r.pick([2, 3]) : 1;
      const tex = `${lead > 1 ? lead : ""}${r.shuffle(facs).join("")} = 0`;
      const acc = [s]; if (val[1] !== 1) { const dec = String(rd(val[0] / val[1], 4)); if (dec.replace("-", "").length <= 5 && Math.abs(+dec - val[0] / val[1]) < 1e-9) acc.push(dec); }
      return { stem: `${m(tex)}<br>What is the ${askProd ? "product" : "sum"} of all distinct real solutions to the given equation?`, accepted: acc, value: val[0] / val[1],
        expl: `${m(`${fac(p, q).replace(/[()]/g, "")} = 0`)} gives ${m(`x = ${ftex(fRoot)}`)}; ${m(`${fac(1, -v)}^{2} = 0`)} gives ${m(`x = ${v}`)} (once); ${kind === "dsq" ? `${m(`x^{2} = ${c * c}`)} gives ${m(`x = \\pm ${c}`)}` : `${m(`x^{2} = -${c * c}`)} has no real solutions`}${lead > 1 ? `; the constant ${lead} never equals 0` : ""}. ${askProd ? "Product" : "Sum"} ${m(`= ${ftex(val)}`)}.`,
        steps: ["Set each factor equal to 0", "Solve px + q = 0 as a fraction", "x² − c² gives ±c; x² + c² gives no real roots", "Count a squared root once, then " + (askProd ? "multiply" : "add")] };
    }
    return this.gen(r, "M");
  },
},
];
