// Probability and conditional probability.
// Survey patterns (pattern study only, no CB text reused):
//  E: simple probability from counts / a frequency table / a two-way table total row; count from a probability
//  M: P(given row) from a two-way table; count in the remaining group from two probabilities; decimal/fraction SPR
//  H: conditional probability "given that" with distractors from the wrong denominator; missing cell from a
//     conditional probability; built-from-words two-way counts (rows of trees, etc.)
import { fr, ftex, m, num, gcd } from "./lib.js";
import { nmcq, tmcq, table, fracAccept, fracFits, rd } from "./Q.svg.js";
import { Q4_PROB } from "./gaps4-q.js";
import { PROB } from "./Q.gaps.js";   // coverage-gap templates
import { PROB2 } from "./gaps2-c.js";   // coverage gaps batch 2c (area model)

const F = (n, d) => m(ftex(fr(n, d)));
// MCQ with fraction choices; cands [n, d, why]
function fmcq(n, d, cands) {
  const key = (a, b) => { const f = fr(a, b); return `${f[0]}/${f[1]}`; };
  const seen = new Set([key(n, d)]), w = [];
  for (const [a, b, why] of cands) { if (!b || a < 0) continue; const k = key(a, b); if (seen.has(k)) continue; seen.add(k); w.push([F(a, b), why]); }   // all; factory picks 3
  if (w.length < 3) throw new Error("need 3 distractors");
  return { choices: [F(n, d), ...w.map((x) => x[0])], answer: 0, mistakes: Object.fromEntries(w.map((x, i) => [i + 1, x[1]])), value: n / d };
}
const TWO = [
  { rows: ["Small", "Medium", "Large"], cols: ["Tigers", "Badgers"], desc: "sweatshirts on a rack, classified by size and team", unit: "sweatshirt", rowW: (x) => `that is ${x.toLowerCase()}`, colW: (x) => `that is a ${x} sweatshirt` },
  { rows: ["Thin crust", "Thick crust"], cols: ["Cheese", "Pepperoni", "Veggie"], desc: "pizza orders by crust type and topping", unit: "order", rowW: (x) => `with ${x.toLowerCase()}`, colW: (x) => `with the ${x.toLowerCase()} topping` },
  { rows: ["Group A", "Group B", "Group C"], cols: ["Under 20 years", "20 years or older"], desc: "participants in a study by assigned group and age", unit: "participant", rowW: (x) => `from ${x.replace("Group", "group")}`, colW: (x) => `who is ${x.toLowerCase()}` },
  // rain frame: the row totals must be the real day counts of the stated period (k weeks = 5k weekdays + 2k weekend days)
  { rows: ["Weekday", "Weekend day"], cols: ["Rain", "No rain"], desc: "days in a 12-week period by type of day and weather", unit: "day", rowW: (x) => `that is a ${x.toLowerCase()}`, colW: (x) => (x === "Rain" ? "on which it rained" : "on which there was no rain"),
    fill: (r) => { const k = r.pick([8, 10, 12, 16]), wr = r.int(3, 5 * k - 3), er = r.int(2, 2 * k - 2);
      return { g: [[wr, 5 * k - wr], [er, 2 * k - er]], desc: `the days in ${k === 8 || k === 11 || k === 18 ? "an" : "a"} ${k}-week period, by type of day and by whether it rained` }; } },
  { rows: ["Site A", "Site B"], cols: ["Tulip", "Daffodil", "Iris"], desc: "the flowers growing at two sites, by site and by type", unit: "flower", rowW: (x) => `from ${x.replace("Site", "site")}`, colW: (x) => `that is ${x === "Iris" ? "an iris" : "a " + x.toLowerCase()}` },
];
// "the order is ___" phrasing of a column condition
const cp = (S, c) => S.colW(c).replace(/^(that is |who is )/, "").replace(/^with /, "one with ").replace(/^on which/, "one on which");
function twoWay(r, lo = 3, hi = 40) {
  const S0 = r.pick(TWO), F0 = S0.fill ? S0.fill(r) : null, S = F0 ? { ...S0, desc: F0.desc } : S0;
  const g = F0 ? F0.g : S.rows.map(() => S.cols.map(() => r.int(lo, hi)));
  const rt = g.map((row) => row.reduce((a, b) => a + b, 0)), ct = S.cols.map((_, j) => g.reduce((a, row) => a + row[j], 0)), T = rt.reduce((a, b) => a + b, 0);
  const html = table(["", ...S.cols, "Total"], [...S.rows.map((rn, i) => [rn, ...g[i], rt[i]]), ["Total", ...ct, T]]);
  return { S, g, rt, ct, T, html };
}

export default [
{
  id: "Q.prob.simple", skill: "Q.prob", fmt: "mcq", diffs: ["E", "M"], tags: ["probability", "frequency-table"],
  gen(r, d) {
    if (d === "E") {
      const kind = r.pick(["bag", "table", "count"]);
      if (kind === "count") {
        const T = r.pick([40, 50, 60, 80, 100, 120, 200]), p = r.pick([0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.6]), k = rd(T * p, 2);
        if (!Number.isInteger(k)) return this.gen(r, d);
        return { stem: `A jar holds ${T} beads, some of them blue. When one bead is drawn at random, the chance that it is blue is ${p}. How many blue beads are in the jar?`,
          ...nmcq(k, [[T - k, "found the marbles that are not blue"], [rd(p * 100, 0), "read the probability as a count"], [rd(T / (p * 100), 2), "divided instead of multiplying"], [rd(T / p, 0), "divided the total by the probability"], [rd(p * T / 10, 1), "moved the decimal one place too far"], [rd(T * (1 - p) / 2, 0), "split the non-blue marbles in half"], [k + 4, "arithmetic slip"]]),
          expl: `Blue marbles ${m(`= ${p} \\times ${T} = ${k}`)}.`, steps: ["P(blue) = blue ÷ total", "blue = P × total"], value: k };
      }
      const colors = r.shuffle(["red", "blue", "green", "yellow", "white", "orange"]).slice(0, 3), n = colors.map(() => r.int(2, 25)), T = n[0] + n[1] + n[2], k = r.int(0, 2);
      const intro = kind === "bag" ? `There are ${T} buttons in a jar: ${n[0]} ${colors[0]}, ${n[1]} ${colors[1]}, and ${n[2]} ${colors[2]}.` : `The table shows the number of buttons of each color in a jar.`;
      const passage = kind === "table" ? table(["Color", "Number"], [...colors.map((c, i) => [c[0].toUpperCase() + c.slice(1), n[i]]), ["Total", T]]) : "";
      return { passage, stem: `${intro} If one button is selected at random, what is the probability of selecting ${/^[aeiou]/i.test(colors[k]) ? "an" : "a"} ${colors[k]} button?`,
        ...fmcq(n[k], T, [[n[k], T - n[k], "divided by the other buttons instead of the total"], [T - n[k], T, "found the probability of NOT that color"], [1, n[k], "inverted the count"], [n[(k + 1) % 3], T, "used the wrong color"], [n[k], T + n[k], "added the count to the total"], [1, 3, "assumed each color is equally likely"], [n[k], 100, "read the count as a percent"], [n[k] + 1, T, "miscounted"]]),
        expl: `${m(`P = \\frac{${n[k]}}{${T}}`)}${fr(n[k], T)[1] !== T ? ` ${m(`= ${ftex(fr(n[k], T))}`)}` : ""}.`, steps: ["Count the favorable outcomes", "Divide by the total number of outcomes"] };
    }
    // M: conditional from a two-way table (given a row)
    const W = twoWay(r), i = r.int(0, W.S.rows.length - 1), j = r.int(0, W.S.cols.length - 1), a = W.g[i][j];
    return { passage: W.html, stem: `The table summarizes ${W.S.desc}. If ${/^[aeiou]/.test(W.S.unit) ? "an" : "a"} ${W.S.unit} ${W.S.rowW(W.S.rows[i])} is selected at random, what is the probability that the ${W.S.unit} is ${cp(W.S, W.S.cols[j])}?`,
      ...fmcq(a, W.rt[i], [[a, W.ct[j], "divided by the column total instead of the row total"], [a, W.T, "divided by the grand total"], [W.rt[i], W.T, "found the probability of the row"], [W.rt[i] - a, W.rt[i], "found the complement within the row"], [a, W.rt[i] - a, "divided by the rest of the row instead of the row total"], [W.ct[j], W.T, "found the probability of the column"], [W.ct[j], W.rt[i], "used the column total as the numerator"], [a + 1, W.rt[i], "misread the cell"]]),
      expl: `Only the ${W.S.rows[i]} row counts: ${m(`\\frac{${a}}{${W.rt[i]}}`)}.`, steps: [`Restrict to the "${W.S.rows[i]}" row (total ${W.rt[i]})`, `Count the "${W.S.cols[j]}" cell (${a})`, "Divide"] };
  },
},
{
  id: "Q.prob.given", skill: "Q.prob", fmt: "spr", diffs: ["M", "H"], tags: ["conditional-probability", "two-way-table"],
  gen(r, d) {
    // pick cells so the answer fits the grid as a fraction
    let W, i, j, a, den, acc, tries = 0;
    do { W = twoWay(r, 2, 30); i = r.int(0, W.S.rows.length - 1); j = r.int(0, W.S.cols.length - 1); a = W.g[i][j]; den = W.ct[j]; acc = fracAccept(a, den); tries++; }
    while (!(fracFits(a, den) && fracFits(W.rt[i], W.T)) && tries < 500);
    if (d === "M") {
      // a row OR a column share of the whole table (the rain frame's weekday share is always 5/7, so it asks a column)
      const byCol = W.S.fill ? true : r.next() < 0.5;
      const T = W.T, n = byCol ? W.ct[j] : W.rt[i];
      if (!fracFits(n, T)) return this.gen(r, d);
      const what = byCol ? W.S.colW(W.S.cols[j]) : W.S.rowW(W.S.rows[i]);
      return { passage: W.html, stem: `The table summarizes ${W.S.desc}. If one ${W.S.unit} is selected at random, what is the probability of selecting ${/^[aeiou]/.test(W.S.unit) ? "an" : "a"} ${W.S.unit} ${what}? (Express your answer as a decimal or fraction, not as a percent.)`,
        accepted: fracAccept(n, T), value: n / T, expl: `${m(`P = \\frac{${n}}{${T}}`)}${fr(n, T)[1] !== T ? ` ${m(`= ${ftex(fr(n, T))}`)}` : ""}.`, steps: [byCol ? "Use the column total" : "Use the row total", "Divide by the grand total"] };
    }
    return { passage: W.html, stem: `The table summarizes ${W.S.desc}. One ${W.S.unit} is chosen at random, and it is ${cp(W.S, W.S.cols[j])}. What is the probability that it is also one ${W.S.rowW(W.S.rows[i])}? (Express your answer as a decimal or fraction, not as a percent.)`,
      accepted: acc, value: a / den, expl: `"Given" restricts to the ${W.S.cols[j]} column (total ${den}): ${m(`\\frac{${a}}{${den}}`)}${fr(a, den)[1] !== den ? ` ${m(`= ${ftex(fr(a, den))}`)}` : ""}.`,
      steps: [`"Given ${W.S.cols[j]}": denominator is that column's total, ${den}`, `Numerator: the ${W.S.rows[i]} / ${W.S.cols[j]} cell, ${a}`, "Simplify the fraction"] };
  },
},
{
  id: "Q.prob.groups", skill: "Q.prob", fmt: "spr", diffs: ["E", "M", "H"], tags: ["probability", "counts"],
  gen(r, d) {
    if (d === "E" && r.next() < 0.75) {
      // official E: select from a small listed data set by a property
      const n = r.int(7, 12), vals = []; while (vals.length < n) { const v = r.int(-12, 20); if (!vals.includes(v)) vals.push(v); }
      const props = [["negative", (v) => v < 0, "negative"], ["even", (v) => v % 2 === 0, "even"], ["a multiple of 3", (v) => v % 3 === 0, "multiples of 3"], ["greater than 10", (v) => v > 10, "greater than 10"], ["positive", (v) => v > 0, "positive"]];
      const [pname, pf, pl] = r.pick(props), fav = vals.filter(pf).length;
      if (fav === 0 || fav === n || !fracFits(fav, n)) return this.gen(r, d);
      const ctx = r.pick([`The numbers ${vals.join(", ")} are written on ${n} cards, one number per card.`, `A data set consists of the ${n} values ${vals.join(", ")}.`, `A teacher wrote the ${n} numbers ${vals.join(", ")} on slips of paper and put them in a bag.`]);
      return { stem: `${ctx} If one of these numbers is chosen at random, what is the probability that it is ${pname}? (Express your answer as a decimal or fraction, not as a percent.)`,
        accepted: fracAccept(fav, n), value: fav / n,
        expl: `${fav} of the ${n} numbers ${fav === 1 ? "is" : "are"} ${fav === 1 ? pname : pl} (${vals.filter(pf).join(", ")}), so the probability is ${m(`\\frac{${fav}}{${n}}`)}.`,
        steps: [`Count the numbers that are ${pname}`, `Divide by the ${n} numbers in all`] };
    }
    if (d === "E") {
      const n = r.int(6, 26), L = String.fromCharCode(65 + r.int(0, Math.min(n, 26) - 1));
      return { stem: `Each of ${n} cards is labeled with a different one of the first ${n} letters of the alphabet. If one card is selected at random, what is the probability that it is labeled ${L}? (Express your answer as a decimal or fraction, not as a percent.)`,
        accepted: fracAccept(1, n), value: 1 / n, expl: `One favorable card out of ${n}: ${m(`\\frac{1}{${n}}`)}.`, steps: ["One card has that letter", `Divide by ${n} cards`] };
    }
    if (d === "M") {
      const T = r.pick([150, 200, 250, 275, 300, 350, 400, 500]), pa = r.int(20, 50), pb = r.int(10, 40);
      const C = T * (100 - pa - pb) / 100;
      if (!Number.isInteger(C) || C <= 0) return this.gen(r, d);
      const place = r.pick([["attendees at a conference", "group"], ["customers at a movie theater", "theater"], ["runners in a race", "division"]]);
      return { stem: `There are ${T} ${place[0]}. Each is in exactly one ${place[1]}: A, B, or C. If one is selected at random, the probability of selecting someone in ${place[1]} A is ${rd(pa / 100, 2)} and the probability of selecting someone in ${place[1]} B is ${rd(pb / 100, 2)}. How many are in ${place[1]} C?`,
        accepted: [String(C)], value: C, expl: `${m(`P(C) = 1 - ${rd(pa / 100, 2)} - ${rd(pb / 100, 2)} = ${rd(1 - (pa + pb) / 100, 2)}`)}; ${m(`${rd(1 - (pa + pb) / 100, 2)} \\times ${T} = ${C}`)}.`,
        steps: ["Probabilities of all groups add to 1", "P(C) × total = count in C"] };
    }
    // H: built-from-words: rows of trees, conditional
    const r1 = r.int(3, 9), r2 = r.int(3, 9), t1 = r.int(4, 12), s1 = r.int(3, 10), t2 = r.int(4, 12), s2 = r.int(3, 10);
    const tallB = r1 * t1, tallM = r2 * t2, den = tallB + tallM, acc = fracAccept(tallM, den);
    if (!fracFits(tallM, den) || tallB === tallM) return this.gen(r, d);
    return { stem: `A nursery lot has ${r1} rows of pear trees and ${r2} rows of plum trees. In every pear row, ${t1} trees are at least 15 feet tall and ${s1} are shorter. In every plum row, ${t2} trees are at least 15 feet tall and ${s2} are shorter. One tree from these rows is picked at random, and it turns out to be at least 15 feet tall. What is the probability that it is a plum tree? (Express your answer as a decimal or fraction, not as a percent.)`,
      accepted: acc, value: tallM / den, expl: `Tall pear: ${m(`${r1} \\times ${t1} = ${tallB}`)}; tall plum: ${m(`${r2} \\times ${t2} = ${tallM}`)}. ${m(`P = \\frac{${tallM}}{${den}}`)}.`,
      steps: ["Count tall trees of each type (rows × per row)", "Given 'tall': denominator = all tall trees", "Numerator = tall plum trees"] };
  },
},
{
  id: "Q.prob.cond-mcq", skill: "Q.prob", fmt: "mcq", diffs: ["H"], tags: ["conditional-probability", "two-way-table"],
  gen(r) {
    const W = twoWay(r, 3, 35), i = r.int(0, W.S.rows.length - 1), j = r.int(0, W.S.cols.length - 1), a = W.g[i][j];
    const colPhrase = cp(W.S, W.S.cols[j]);
    return { passage: W.html, stem: `The table summarizes ${W.S.desc}. Suppose ${/^[aeiou]/i.test(W.S.unit) ? "an" : "a"} ${W.S.unit} chosen at random turns out to be ${colPhrase}. What is the probability that it is one ${W.S.rowW(W.S.rows[i])}?`,
      ...fmcq(a, W.ct[j], [[a, W.rt[i], "used the row total (reversed the condition)"], [a, W.T, "used the grand total (found 'and', not 'given')"], [W.ct[j], W.T, "found the probability of the condition"], [W.ct[j] - a, W.ct[j], "found the complement within the column"], [a, W.ct[j] - a, "divided by the rest of the column instead of its total"], [W.rt[i], W.T, "found the probability of the row"], [W.rt[i] - a, W.T - W.ct[j], "used the other column (reversed the condition)"], [a + 1, W.ct[j], "misread the cell"]]),
      expl: `Given ${W.S.cols[j]}: only that column counts (total ${W.ct[j]}). ${m(`P = \\frac{${a}}{${W.ct[j]}}`)}.`,
      steps: [`Denominator: the ${W.S.cols[j]} column total, ${W.ct[j]}`, `Numerator: the ${W.S.rows[i]} cell in that column, ${a}`] };
  },
},
...PROB,
...PROB2,
...Q4_PROB,
];
