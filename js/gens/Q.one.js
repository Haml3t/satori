// One-variable data: distributions, center and spread.
// Survey patterns (pattern study only, no CB text reused):
//  E: mean of a short list/table, range, read a bar graph / frequency table, compare means when a value is added
//  M: mean from a frequency table, which list has the smallest SD, value unchanged when one value is corrected,
//     same shape shifted dot plots (mean differs, SD same), "could be the median" from grouped counts
//  H: combined mean of two groups (weighted), missing value given the new mean, removing the top score,
//     effect of an outlier on mean vs median (dot plot), compare means of two frequency tables
import { m, num } from "./lib.js";
import { nmcq, tmcq, table, dotplot, bars, mean, median, range, sum, rd } from "./Q.svg.js";
import { Q4_ONE } from "./gaps4-q.js";
import { ONE } from "./Q.gaps.js";   // coverage-gap templates
import { ONE2, ONE3 } from "./gaps2-b.js";   // histogram / box-plot gap templates

const fmt = (v) => num(rd(v, 2));
const CTX = [
  ["the height, in centimeters, of a plant", "height, in centimeters,", "plants"],
  ["the number of pages read by a student in one day", "number of pages read", "students"],
  ["the mass, in grams, of an apple", "mass, in grams,", "apples"],
  ["the time, in minutes, a customer waited", "wait time, in minutes,", "customers"],
  ["the number of goals scored by a team in one season", "number of goals", "teams"],
];
// list of n integers with integer mean
function intMeanList(r, n, lo, hi) {
  const a = Array.from({ length: n }, () => r.int(lo, hi));
  const rem = sum(a) % n; if (rem) a[n - 1] += n - rem;
  return a;
}

export default [
{
  id: "Q.one.mean-spr", skill: "Q.one", fmt: "spr", diffs: ["E", "M", "H"], tags: ["mean", "frequency-table"],
  gen(r, d) {
    if (d === "E") {
      const n = r.int(4, 8), a = intMeanList(r, n, 2, 25), [what] = r.pick(CTX);
      return { stem: `Each number in this list is ${what}:<br>${m(a.join(",\\ "))}<br>Find the mean of the ${n} numbers.`,
        accepted: [String(mean(a))], value: mean(a), expl: `Sum ${m(`= ${sum(a)}`)}; mean ${m(`= ${sum(a)} \\div ${n} = ${mean(a)}`)}.`,
        steps: ["Add all the values", `Divide by the number of values, ${n}`] };
    }
    if (d === "M") {
      // mean from a frequency table
      const base = r.int(0, 2), vals = [base, base + 1, base + 2, base + 3, base + 4];
      let fr = vals.map(() => r.int(1, 9)); const tot = sum(fr);
      let s = sum(vals.map((v, i) => v * fr[i]));
      // force integer-or-.5 mean? adjust last freq until mean has <=2 decimals and fits
      let N = sum(fr), mu = s / N;
      while (String(rd(mu, 4)).length > 5 || Math.abs(mu * 100 - Math.round(mu * 100)) > 1e-9) { fr[r.int(0, 4)] += 1; N = sum(fr); s = sum(vals.map((v, i) => v * fr[i])); mu = s / N; }
      void tot;
      const tbl = table(["Number of pets", "Number of households"], vals.map((v, i) => [v, fr[i]]));
      return { passage: tbl, stem: `The frequency table summarizes the number of pets in each of ${N} households in a survey. What is the mean number of pets per household for these ${N} households?`,
        accepted: [String(rd(mu, 2))], value: rd(mu, 2),
        expl: `Total pets ${m(`= ${vals.map((v, i) => `${v}(${fr[i]})`).join(" + ")} = ${s}`)}. Mean ${m(`= ${s} \\div ${N} = ${rd(mu, 2)}`)}.`,
        steps: ["Multiply each value by its frequency", "Add the products", `Divide by the total frequency, ${N}`] };
    }
    // H: combined mean or missing value
    if (r.next() < 0.5) {
      let n1 = r.int(2, 9) * 5, n2 = r.int(2, 9) * 5, m1 = r.int(10, 70), m2 = r.int(10, 90);
      while (((n1 * m1 + n2 * m2) % (n1 + n2)) !== 0 || m1 === m2) { m2 = r.int(10, 90); n2 = r.int(2, 9) * 5; }
      const c = (n1 * m1 + n2 * m2) / (n1 + n2);
      return { stem: `In one grove, ${n1} trees have a mean height of ${m1} feet. In a second grove, ${n2} trees have a mean height of ${m2} feet. What is the mean height, in feet, of all ${n1 + n2} trees taken together?`,
        accepted: [String(c)], value: c, expl: `Total height ${m(`= ${n1}(${m1}) + ${n2}(${m2}) = ${n1 * m1 + n2 * m2}`)}. Mean ${m(`= ${n1 * m1 + n2 * m2} \\div ${n1 + n2} = ${c}`)}.`,
        steps: ["Find each group's total (count × mean)", "Add the totals", "Divide by the combined count (do not average the means)"] };
    }
    const n = r.int(6, 9), a = intMeanList(r, n, 30, 50), mu = mean(a), newMu = mu + r.int(1, 3), x = newMu * (n + 1) - sum(a);
    return { stem: `A list of ${n + 1} positive integers has a mean of ${newMu}. Here are ${n} of them:<br>${m(a.join(",\\ "))}<br>These ${n} integers have a mean of ${mu}. What is the missing integer?`,
      accepted: [String(x)], value: x, expl: `Sum of all ${n + 1} values ${m(`= ${n + 1}(${newMu}) = ${(n + 1) * newMu}`)}. Sum of the ${n} shown ${m(`= ${n}(${mu}) = ${sum(a)}`)}. Missing value ${m(`= ${(n + 1) * newMu} - ${sum(a)} = ${x}`)}.`,
      steps: ["New total = new count × new mean", "Old total = old count × old mean", "Subtract"] };
  },
},
{
  id: "Q.one.read", skill: "Q.one", fmt: "mcq", diffs: ["E", "M"], tags: ["range", "median", "bar-graph", "frequency-table"],
  gen(r, d) {
    if (d === "E") {
      if (r.next() < 0.5) {
        const labels = ["A", "B", "C", "D"], vals = labels.map(() => 2 * r.int(1, 9)), pick = r.int(0, 3);
        const tot = sum(vals), svg = bars(labels, vals, 20, 2, "Prize", "Number of helpers");
        return { passage: svg, stem: `At the end of a beach cleanup, each of the ${tot} helpers picked one prize: A, B, C, or D. The bar graph shows how many helpers picked each prize. How many helpers picked prize ${labels[pick]}?`,
          ...nmcq(vals[pick], [...vals.filter((_, i) => i !== pick).map((v, i) => [v, "read the bar for a different prize"]), [tot - vals[pick], "found the helpers who did NOT pick it"], [tot, "gave the total number of helpers"], [vals[pick] % 2 ? null : vals[pick] / 2, "counted gridlines as 1 each instead of 2"], [vals[pick] * 2, "doubled the bar height"], [vals[pick] + 1, "misread the scale"]]),
          expl: `The bar for prize ${labels[pick]} reaches ${vals[pick]}.`, steps: [`Find bar ${labels[pick]}`, "Read its height on the vertical scale"], value: vals[pick] };
      }
      const n = r.int(8, 12), a = Array.from({ length: n }, () => r.int(15, 30)), rg = range(a);
      const tbl = table(["Hour", "Number of parts made"], a.map((v, i) => [String(i + 1), v]));
      return { passage: tbl, stem: `The table shows the number of parts a machine made during each of ${n} consecutive one-hour periods. What is the range of the number of parts made for these ${n} periods?`,
        ...nmcq(rg, [[Math.max(...a), "gave the maximum"], [rd(mean(a), 1), "found the mean"], [median(a), "found the median"], [rg + 1, "counted values instead of subtracting"], [Math.min(...a), "gave the minimum"], [Math.max(...a) + Math.min(...a), "added the maximum and minimum"], [n, "gave the number of periods"], [rd(rg / 2, 1), "halved the range"]]),
        expl: `Range = max − min = ${m(`${Math.max(...a)} - ${Math.min(...a)} = ${rg}`)}.`, steps: ["Find the greatest and least values", "Subtract"], value: rg };
    }
    // M: median from a frequency table (odd count)
    const base = r.int(2, 10), vals = Array.from({ length: 6 }, (_, i) => base + i);
    let f = vals.map(() => r.int(1, 8)); if (sum(f) % 2 === 0) f[r.int(0, 5)] += 1;
    const data = vals.flatMap((v, i) => Array(f[i]).fill(v)), md = median(data), N = data.length;
    const mode = vals[f.indexOf(Math.max(...f))];
    return { passage: table(["Data value", "Frequency"], vals.map((v, i) => [v, f[i]])), stem: `The frequency table summarizes the ${N} values in a data set. What is the median of the data set?`,
      ...nmcq(md, [[rd(median(vals), 2), "took the median of the listed values, ignoring frequencies"], [mode, "gave the mode"], [rd(mean(data), 2), "found the mean"], [median(f), "found the median of the frequencies"], [vals[5] - vals[0], "gave the range"], [vals[5], "gave the greatest value"], [(N + 1) / 2, "gave the median position instead of the value"], [md + 1, "counted off by one"], [md - 1, "counted off by one"]]),
      expl: `There are ${N} values, so the median is the ${(N + 1) / 2}th value. Counting through the frequencies, it is ${md}.`,
      steps: [`Total count ${N}: median is value number ${(N + 1) / 2}`, "Add frequencies until you reach that position"], value: md };
  },
},
{
  id: "Q.one.effect", skill: "Q.one", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["outlier", "mean-vs-median", "standard-deviation"],
  gen(r, d) {
    if (d === "E") {
      // Y = X plus one value that is above, below, or equal to the mean of X, so every comparison can be the key
      const a = [r.int(6, 12)]; for (let i = 0; i < 3; i++) a.push(a[i] + r.int(0, 5));
      const sum = a.reduce((s, x) => s + x, 0), mx = sum / 4;
      const kind = r.pick(["gt", "gt", "lt", "eq"]);
      if (kind === "eq" && !Number.isInteger(mx)) return this.gen(r, d);
      const v = kind === "gt" ? Math.max(...a) + r.int(2, 15) : kind === "lt" ? r.int(0, Math.min(...a) - 1) : mx;
      const b = [...a, v].sort((x, y) => x - y);
      const S = { lt: "The mean of data set X is less than the mean of data set Y.", gt: "The mean of data set X is greater than the mean of data set Y.", eq: "The mean of data set X is equal to the mean of data set Y." };
      const right = kind === "gt" ? S.lt : kind === "lt" ? S.gt : S.eq;
      const wrongs = [
        ...(kind !== "gt" ? [[S.lt, "thought adding a value always raises the mean"]] : []),
        ...(kind !== "lt" ? [[S.gt, "thought adding a value lowers the mean"]] : []),
        ...(kind !== "eq" ? [[S.eq, "thought the shared values make the means equal"]] : []),
        ["There is not enough information to compare the means.", "did not compare the added value with the mean of X"],
        ...(v !== 0 ? [[`The mean of data set Y is exactly ${v} greater than the mean of data set X.`, "thought the added value raises the mean by its full amount"]] : []),
        ...(v !== 0 && kind !== "eq" ? [[`The mean of data set Y is exactly ${rd(v / 5, 2)} greater than the mean of data set X.`, "divided the added value by 5 without accounting for the old mean"]] : []),
      ];
      return { stem: `Data set X: ${m(a.join(",\\ "))}<br>Data set Y: ${m(b.join(",\\ "))}<br>Data set Y is data set X with one extra value included. How do the means of the two data sets compare?`,
        ...tmcq(right, wrongs),
        expl: `The mean of X is ${m(rd(mx, 2))}. Y adds ${m(v)}, which is ${kind === "gt" ? "greater than" : kind === "lt" ? "less than" : "equal to"} that mean, so it ${kind === "gt" ? "pulls the mean up" : kind === "lt" ? "pulls the mean down" : "leaves the mean unchanged"}: the mean of Y is ${m(rd((sum + v) / 5, 2))}.`,
        steps: ["Find which value was added", "Compare it with the mean of X", "A value above the mean raises it; below lowers it; equal keeps it"] };
    }
    if (d === "M") {
      const kind = r.pick(["fix", "sd", "shift"]);
      if (kind === "fix") {
        const n = r.int(9, 25), [thing, unit, meas] = r.pick([["horses in a stable", "pounds", "weights"], ["packages in a delivery", "ounces", "weights"], ["runners on a team", "seconds", "race times"]]), k = r.int(2, 12);
        const low = r.next() < 0.5;
        return { stem: `The ${meas}, in ${unit}, of ${n} ${thing} were recorded, and the mean, median, range, and standard deviation were found. The ${low ? "least" : "greatest"} recorded value was found to be ${k} ${unit} ${low ? "less" : "greater"} than its actual value. Which of these values remains unchanged when the data are corrected?`,
          ...tmcq("Median", [["Mean", "forgot that every value counts toward the mean"], ["Range", "forgot that the extreme value sets the range"], ["Standard deviation", "thought spread ignores the extremes"],
            ["Mean and median", "thought a small correction leaves the mean unchanged"], ["Median and range", "forgot the corrected value is the extreme that sets the range"], ["Median and standard deviation", "thought standard deviation ignores a single value"], ["None of these values", "thought every statistic uses every value"]]),
          expl: `Correcting the ${low ? "least" : "greatest"} value by ${k} changes the sum (mean), the extreme (range), and spread (SD). It stays the ${low ? "least" : "greatest"} value, so the middle value (median) is unchanged.`,
          steps: ["Which measures use every value or the extremes?", "The median uses only the middle position"] };
      }
      if (kind === "sd") {
        const c = r.int(10, 40), sets = [
          [c, c, c + 1, c + 1, c + 1], [c - 6, c - 3, c, c + 3, c + 6], [c - 10, c, c, c, c + 10], [c - 12, c - 11, c, c + 11, c + 12], [c - 2, c - 1, c, c + 1, c + 2], [c, c, c, c, c + 6],
        ];
        const show = (s) => m(s.join(",\\ "));
        return { stem: "Of the four lists below, which one has the values that are least spread out, that is, the smallest standard deviation?",
          ...tmcq(show(sets[0]), [[show(sets[1]), "compared the means instead of the spread"], [show(sets[2]), "looked only at the repeated middle values"], [show(sets[3]), "looked at the median only"], [show(sets[4]), "thought consecutive values have the least spread"], [show(sets[5]), "focused on the many repeated values and ignored the outlier"]]),
          expl: `Standard deviation measures spread from the mean. ${show(sets[0])} has values within 1 of each other, the least spread.`, steps: ["Estimate how far values are from the center", "Least spread = smallest SD"] };
      }
      const lo = r.int(1, 6), k = r.int(8, 15), cnt = [1, 2, 3, 4, 5, 3, 1].slice(0, 5).map(() => r.int(1, 5));
      const A = {}, B = {}; cnt.forEach((c, i) => { A[lo + i] = c; B[lo + k + i] = c; });
      const pa = dotplot(A, lo, lo + 4, "Class A"), pb = dotplot(B, lo + k, lo + k + 4, "Class B");
      return { passage: pa + "<br>" + pb, stem: `Each dot plot shows the number of books read last summer by the students in a class. Which statement best compares the standard deviations of the two data sets?`,
        ...tmcq("The standard deviations are equal.", [["The standard deviation of class B is greater.", "confused larger values with larger spread"], ["The standard deviation of class A is greater.", "confused smaller values with more spread"], ["There is not enough information to compare them.", "did not notice the plots have the same shape"], [`The standard deviation of class B is ${k} greater.`, "shifted the spread along with the values"], [`The standard deviation of class B is about ${rd((lo + k + 2) / (lo + 2), 1)} times as great.`, "scaled the spread by the ratio of the centers"]]),
        expl: `Class B's dots are exactly class A's dots shifted ${k} to the right. Shifting changes the mean but not the spread, so the SDs are equal.`, steps: ["Compare the shapes of the dot plots", "Shifting every value does not change spread"] };
    }
    // H: outlier added to a dot plot; compare new mean/median
    const lo = r.int(36, 60), counts = {}; let N = 0;   // lo >= 36 keeps the low outlier a believable value (>= 14)
    for (let v = lo; v <= lo + 6; v++) { counts[v] = r.int(0, 3); N += counts[v]; }
    counts[lo + 3] += 1; N += 1; if (N % 2 === 0) { counts[lo + 3] += 1; N += 1; }
    const data = Object.entries(counts).flatMap(([v, c]) => Array(c).fill(+v));
    const out = lo - r.int(12, 22), nd = [...data, out];
    const mdS = Math.sign(rd(median(nd) - median(data), 6)), muS = Math.sign(mean(nd) - mean(data));
    const desc = (ms, mds) => `The mean of the new data set is ${ms < 0 ? "less than" : ms > 0 ? "greater than" : "equal to"} the mean of the original data set, and the median of the new data set is ${mds < 0 ? "less than" : mds > 0 ? "greater than" : "equal to"} the median of the original data set.`;
    const thing = r.pick([["Commute time (minutes)", "commute times"], ["Points scored", "game scores"], ["Number of push-ups", "fitness test results"]]);
    return { passage: dotplot(counts, lo, lo + 6, thing[0]), stem: `The dot plot represents a data set of ${N} ${thing[1]}. A new value of ${out} is added to create a data set of ${N + 1} values. Which statement best compares the mean and median of the new data set to those of the original data set?`,
      ...tmcq(desc(muS, mdS), [[desc(0, 0), "thought one value cannot change either measure"], [desc(muS, mdS ? 0 : -1), mdS ? "thought the median is unaffected by any added value" : "thought the median shifts as much as the mean"], [desc(0, mdS || -1), "mixed up which measure is resistant to outliers"], [desc(-muS, mdS), "reversed the direction of the change"],
        ...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [desc(a, b), a !== muS && b !== mdS ? "misjudged the effect on both the mean and the median" : a !== muS ? (a === 0 ? "thought the mean resists an outlier" : "got the direction of the mean's change wrong") : (b === 0 ? "thought the median cannot move" : "got the direction of the median's change wrong")]))]),
      expl: `${out} is far below every value, so it pulls the mean down a lot. ${mdS === 0 ? `The median does not move: it was ${m(rd(median(data), 2))}, and the two middle values of the new data set are both ${m(rd(median(nd), 2))}.` : `The median moves down only slightly, from ${m(rd(median(data), 2))} to ${m(rd(median(nd), 2))}, the average of the two new middle values.`}`,
      steps: ["An outlier pulls the mean toward it", "Find the old and new middle positions for the median"] };
  },
},
{
  id: "Q.one.compare", skill: "Q.one", fmt: "mcq", diffs: ["M", "H"], tags: ["median", "grouped-data", "mean-comparison"],
  gen(r, d) {
    if (d === "M") {
      // removing the highest score -> find it
      const n = r.int(6, 11), m2 = r.int(8, 20), m1 = m2 + r.int(1, 4) + 0.5 * r.int(0, 1);
      const top = n * m1 - (n - 1) * m2;
      if (!Number.isInteger(top)) return this.gen(r, d);
      return { stem: `After a game, the ${n} players had a mean score of ${m1} points. Leaving out the player with the top score, the other ${n - 1} players had a mean of ${m2} points. What was the top score?`,
        ...nmcq(top, [[rd(m1 - m2, 2), "subtracted the means"], [rd((m1 + m2), 2), "added the means"], [n * m1, "found the total, not the removed score"], [rd(top - m1, 2), "subtracted one extra mean"], [(n - 1) * m2, "found the total of the remaining players"], [rd(2 * m1 - m2, 2), "used only the change in the mean"], [top + m2, "arithmetic slip"]]),
        expl: `Total of ${n}: ${m(`${n}(${m1}) = ${n * m1}`)}. Total of ${n - 1}: ${m(`${n - 1}(${m2}) = ${(n - 1) * m2}`)}. Removed score ${m(`= ${top}`)}.`,
        steps: ["Total = count × mean (before)", "Total = count × mean (after)", "Subtract the totals"], value: top };
    }
    // H: grouped table "could be the median"
    const groups = [[2, 7], [8, 13], [14, 19], [20, 25], [26, 31]];
    let f = groups.map(() => r.int(1, 7)); if (sum(f) % 2 === 0) f[r.int(0, 4)] += 1;
    const N = sum(f), pos = (N + 1) / 2; let c = 0, gi = 0; for (; gi < 5; gi++) { c += f[gi]; if (c >= pos) break; }
    const [glo, ghi] = groups[gi];
    const pickIn = (k) => groups[k][0] + r.int(1, 4);
    const right = pickIn(gi), others = [0, 1, 2, 3, 4].filter((k) => k !== gi);
    const modeG = f.indexOf(Math.max(...f));
    const why = (k) => (k === modeG ? "chose a value in the most common group" : k === 2 ? "chose the middle group without using frequencies" : "chose a group from the wrong position");
    return { passage: table(["Number of employees", "Number of cafes"], groups.map((g, i) => [`${g[0]} to ${g[1]}`, f[i]])),
      stem: `A town has ${N} cafes. The table groups the cafes by how many people each one employs. Which of the following could be the median number of employees for these ${N} cafes?`,
      ...nmcq(right, [...r.shuffle(others).map((k) => [pickIn(k), why(k)]), [pos >= glo && pos <= ghi ? null : pos, "gave the median position, not a data value"], [N >= glo && N <= ghi ? null : N, "gave the number of restaurants"], [groups[4][1] + r.int(2, 6), "chose a value beyond every group"]]),
      expl: `With ${N} cafes, the median is the ${pos}th value. Cumulative counts reach ${pos} in the ${glo} to ${ghi} group, so the median is between ${glo} and ${ghi}.`,
      steps: [`Median position: ${m(`\\frac{${N} + 1}{2} = ${pos}`)}`, "Add frequencies from the top until you pass that position"], value: right };
  },
},
...ONE,
...ONE2,
...ONE3,
...Q4_ONE,
];
