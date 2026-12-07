// One-variable data: distributions, center and spread.
// Survey patterns (pattern study only, no CB text reused):
//  E: mean of a short list/table, range, read a bar graph / frequency table, compare means when a value is added
//  M: mean from a frequency table, which list has the smallest SD, value unchanged when one value is corrected,
//     same shape shifted dot plots (mean differs, SD same), "could be the median" from grouped counts
//  H: combined mean of two groups (weighted), missing value given the new mean, removing the top score,
//     effect of an outlier on mean vs median (dot plot), compare means of two frequency tables
import { m, num } from "./lib.js";
import { nmcq, tmcq, table, dotplot, bars, mean, median, range, sum, rd } from "./Q.svg.js";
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
      return { stem: `Each value in the data set shown represents ${what}.<br>${m(a.join(",\\ "))}<br>What is the mean of these ${n} values?`,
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
      return { stem: `Data set A consists of the heights of ${n1} trees and has a mean of ${m1} feet. Data set B consists of the heights of ${n2} trees and has a mean of ${m2} feet. Data set C consists of the heights of all ${n1 + n2} trees from data sets A and B. What is the mean, in feet, of data set C?`,
        accepted: [String(c)], value: c, expl: `Total height ${m(`= ${n1}(${m1}) + ${n2}(${m2}) = ${n1 * m1 + n2 * m2}`)}. Mean ${m(`= ${n1 * m1 + n2 * m2} \\div ${n1 + n2} = ${c}`)}.`,
        steps: ["Find each group's total (count × mean)", "Add the totals", "Divide by the combined count (do not average the means)"] };
    }
    const n = r.int(6, 9), a = intMeanList(r, n, 30, 50), mu = mean(a), newMu = mu + r.int(1, 3), x = newMu * (n + 1) - sum(a);
    return { stem: `Data set A consists of ${n + 1} positive integers. The list shown gives ${n} of the integers from data set A.<br>${m(a.join(",\\ "))}<br>The mean of these ${n} integers is ${mu}. If the mean of data set A is ${newMu}, what is the value of the remaining integer in data set A?`,
      accepted: [String(x)], value: x, expl: `Sum of all ${n + 1} values ${m(`= ${n + 1}(${newMu}) = ${(n + 1) * newMu}`)}. Sum of the ${n} shown ${m(`= ${n}(${mu}) = ${sum(a)}`)}. Missing value ${m(`= ${(n + 1) * newMu} - ${sum(a)} = ${x}`)}.`,
      steps: ["New total = new count × new mean", "Old total = old count × old mean", "Subtract"] };
  },
},
{
  id: "Q.one.read", skill: "Q.one", fmt: "mcq", diffs: ["E", "M"], tags: ["range", "median", "bar-graph", "frequency-table"],
  gen(r, d) {
    if (d === "E") {
      if (r.next() < 0.5) {
        const labels = ["A", "B", "C", "D"], vals = labels.map(() => r.int(2, 19)), pick = r.int(0, 3);
        const tot = sum(vals), svg = bars(labels, vals, 20, 2, "Gift", "Number of volunteers");
        return { passage: svg, stem: `In June, there were ${tot} volunteers in a park cleanup. Each volunteer chose one small gift labeled A, B, C, or D. The bar graph shows the number of volunteers who chose each gift. How many volunteers chose gift ${labels[pick]}?`,
          ...nmcq(vals[pick], [...vals.filter((_, i) => i !== pick).map((v, i) => [v, "read the bar for a different gift"]), [tot - vals[pick], "found the volunteers who did NOT choose it"], [tot, "gave the total number of volunteers"], [vals[pick] % 2 ? null : vals[pick] / 2, "counted gridlines as 1 each instead of 2"], [vals[pick] * 2, "doubled the bar height"], [vals[pick] + 1, "misread the scale"]]),
          expl: `The bar for gift ${labels[pick]} reaches ${vals[pick]}.`, steps: [`Find bar ${labels[pick]}`, "Read its height on the vertical scale"], value: vals[pick] };
      }
      const n = r.int(8, 12), a = Array.from({ length: n }, () => r.int(15, 30)), rg = range(a);
      const tbl = table(["Hour", "Number of parts made"], a.map((v, i) => [String.fromCharCode(65 + i), v]));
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
      // add a large value: compare means
      const a = [r.int(3, 9)]; for (let i = 0; i < 3; i++) a.push(a[i] + r.int(0, 5));
      const big = Math.max(...a) + r.int(8, 20), b = [...a, big];
      return { stem: `Data set X: ${m(a.join(",\\ "))}<br>Data set Y: ${m(b.join(",\\ "))}<br>The lists give the values in data sets X and Y. Which statement correctly compares the mean of data set X and the mean of data set Y?`,
        ...tmcq("The mean of data set X is less than the mean of data set Y.", [["The mean of data set X is greater than the mean of data set Y.", "thought adding a value lowers the mean"], ["The mean of data set X is equal to the mean of data set Y.", "thought the shared values make the means equal"], ["There is not enough information to compare the means.", "did not compute or reason about the added value"],
          [`The mean of data set Y is exactly ${big} greater than the mean of data set X.`, "thought the added value raises the mean by its full amount"], [`The mean of data set Y is exactly ${rd(big / 5, 2)} greater than the mean of data set X.`, "divided the added value by 5 without accounting for the old mean"]]),
        expl: `Y adds ${big}, which is greater than every value in X, so it pulls the mean up: ${m(`${rd(mean(a), 2)} < ${rd(mean(b), 2)}`)}.`, steps: ["Compare the added value to the values in X", "A value above the mean raises the mean"] };
    }
    if (d === "M") {
      const kind = r.pick(["fix", "sd", "shift"]);
      if (kind === "fix") {
        const n = r.int(9, 25), [thing, unit] = r.pick([["horses in a stable", "pounds"], ["packages in a delivery", "ounces"], ["runners on a team", "seconds"]]), k = r.int(2, 12);
        const low = r.next() < 0.5;
        return { stem: `The ${low ? "weights" : "measurements"}, in ${unit}, of ${n} ${thing} were recorded, and the mean, median, range, and standard deviation were found. The ${low ? "least" : "greatest"} recorded value was found to be ${k} ${unit} ${low ? "less" : "greater"} than its actual value. Which of these values remains unchanged when the data are corrected?`,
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
        return { stem: "Which of the following lists represents a data set with the smallest standard deviation?",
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
    const lo = r.int(25, 60), counts = {}; let N = 0;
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
      expl: `${out} is far below every value, so it pulls the mean down a lot. The median moves only half a position: ${m(`${rd(median(data), 2)} \\to ${rd(median(nd), 2)}`)}.`,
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
      return { stem: `The mean score of ${n} players in a game was ${m1} points. If the highest score is removed, the mean score of the remaining ${n - 1} players is ${m2} points. What was the highest score?`,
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
    return { passage: table(["Number of employees", "Number of restaurants"], groups.map((g, i) => [`${g[0]} to ${g[1]}`, f[i]])),
      stem: `The table summarizes the number of employees at each of the ${N} restaurants in a town. Which of the following could be the median number of employees for the restaurants in this town?`,
      ...nmcq(right, [...r.shuffle(others).map((k) => [pickIn(k), why(k)]), [pos >= glo && pos <= ghi ? null : pos, "gave the median position, not a data value"], [N >= glo && N <= ghi ? null : N, "gave the number of restaurants"], [groups[4][1] + r.int(2, 6), "chose a value beyond every group"]]),
      expl: `With ${N} restaurants, the median is the ${pos}th value. Cumulative counts reach ${pos} in the ${glo} to ${ghi} group, so the median is between ${glo} and ${ghi}.`,
      steps: [`Median position: ${m(`\\frac{${N} + 1}{2} = ${pos}`)}`, "Add frequencies from the top until you pass that position"], value: right };
  },
},
...ONE,
...ONE2,
...ONE3,
];
