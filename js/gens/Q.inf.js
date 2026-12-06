// Inference from sample statistics and margin of error.
// Survey patterns (pattern study only, no CB text reused):
//  E: estimate a population count from a random-sample proportion; interpret "estimate ± margin" as plausible interval;
//     which conclusion about the population mean/proportion is appropriate
//  M: margin of error from an interval; plausible values for an actual count; larger sample -> smaller margin;
//     population estimate from a two-way sample table (SPR)
//  H: margin for a doubled sample is smaller; why sample A has a larger margin; "doubtful/plausible" statements;
//     expected winning margin in an election from a poll
import { m, num, money } from "./lib.js";
import { nmcq, tmcq, table, rd } from "./Q.svg.js";
import { INF } from "./Q.gaps.js";   // coverage-gap templates

// scenario parts (combine for variety)
const POP = [
  { who: "students at a large high school", the: "students at the school", unit: "students", q: "support a later school start time" },
  { who: "adults in a city", the: "adults in the city", unit: "adults", q: "are satisfied with public transit" },
  { who: "households in a county", the: "households in the county", unit: "households", rel: "that", q: "own at least one bicycle" },
  { who: "employees at a large company", the: "employees at the company", unit: "employees", q: "work from home at least one day a week" },
  { who: "registered voters in a town", the: "registered voters in the town", unit: "voters", q: "favor building a new library" },
  { who: "customers of an online store", the: "customers of the store", unit: "customers", q: "would recommend the store to a friend" },
];
const MEANS = [
  { what: "the mean weight of the bags of flour packed by a machine on one day", u: "ounces", lo: 30, hi: 50, me: [0.1, 0.2, 0.3, 0.5] },
  { what: "the mean commute time of workers in a city", u: "minutes", lo: 20, hi: 40, me: [1, 1.5, 2, 2.5] },
  { what: "the mean length of a species of fish in a lake", u: "centimeters", lo: 12, hi: 30, me: [0.4, 0.6, 0.8, 1.2] },
  { what: "the mean number of hours of sleep per night for students at a college", u: "hours", lo: 6, hi: 8, me: [0.2, 0.3, 0.4, 0.5] },
];

export default [
{
  id: "Q.inf.estimate", skill: "Q.inf", fmt: "mcq", diffs: ["E", "M"], tags: ["sample-to-population", "estimate"],
  gen(r, d) {
    const P = r.pick(POP), n = r.pick([20, 25, 40, 50, 80, 100, 200]), k = r.int(2, n / 2), N = n * r.int(10, 60);
    const est = (k / n) * N;
    if (d === "E")
      return { stem: `A researcher selected ${n} ${P.unit} at random from all ${num(N)} ${P.who}. Of those selected, ${k} said they ${P.q}. Based on this sample, which of the following is the best estimate of the number of ${P.the} ${P.rel || "who"} ${P.q}?`,
        ...nmcq(est, [[k, "used the sample count as the population count"], [N - est, "estimated those who do NOT"], [rd(k * n, 0), "multiplied the sample count by the sample size"], [N / k, "divided the population by the sample count"], [est / 10, "place-value slip"], [est + n, "added the sample size"], [rd(N * k / 100, 0), "read the sample count as a percent"], [N - k, "subtracted the sample count from the population"], [rd(n * N / k, 0), "inverted the sample proportion"]], (v) => num(Math.round(v))),
        expl: `Sample proportion ${m(`\\frac{${k}}{${n}}`)}. Apply to the population: ${m(`\\frac{${k}}{${n}} \\times ${N} = ${num(est)}`)}.`.replace(num(est), num(Math.round(est))),
        steps: ["Find the sample proportion", "Multiply by the population size"], value: Math.round(est) };
    // M: "most appropriate conclusion": exactly vs best estimate
    const right = `The best estimate for the number of ${P.the} ${P.rel || "who"} ${P.q} is about ${num(Math.round(est))}.`;
    return { stem: `A random sample of ${n} ${P.unit} was selected from all ${num(N)} ${P.who}. Of those selected, ${k} said they ${P.q}. Which of the following is the most appropriate conclusion?`,
      ...tmcq(right, [[`Exactly ${num(Math.round(est))} of the ${P.the} ${P.q}.`, "treated a sample estimate as exact"], [`Exactly ${k} of the ${P.the} ${P.q}.`, "used the sample count as an exact population count"],
        [`The best estimate for the number of ${P.the} ${P.rel || "who"} ${P.q} is about ${k}.`, "did not scale the sample up to the population"], [`The best estimate for the number of ${P.the} ${P.rel || "who"} ${P.q} is about ${num(Math.round(N - est))}.`, "estimated those who do NOT"], [`The best estimate for the number of ${P.the} ${P.rel || "who"} ${P.q} is about ${num(Math.round(est / 10))}.`, "moved the decimal one place too far"], [`Exactly ${num(Math.round(N - est))} of the ${P.the} do not ${P.q.replace(/^are /, "be ").replace(/^would /, "")}.`, "treated an estimate as an exact count of those who do not"], [`No conclusion can be made because only ${n} of the ${num(N)} ${P.unit} were surveyed.`, "thought a random sample must include most of the population"]]),
      expl: `A random sample gives an estimate, not an exact count: ${m(`\\frac{${k}}{${n}} \\times ${N} \\approx ${num(Math.round(est))}`)}.`, steps: ["Sample proportion × population", "An estimate, not a guarantee"] };
  },
},
{
  id: "Q.inf.moe", skill: "Q.inf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["margin-of-error", "interpretation"],
  gen(r, d) {
    if (d === "E") {
      if (r.next() < 0.5) {
        const M = r.pick(MEANS), mu = rd(r.int(M.lo * 10, M.hi * 10) / 10, 1), e = r.pick(M.me);
        const lo = rd(mu - e, 2), hi = rd(mu + e, 2);
        return { stem: `Based on a random sample, a researcher estimated ${M.what} to be ${mu} ${M.u}, with an associated margin of error of ${e} ${M.u}. Which of the following is the most appropriate conclusion about the actual mean?`,
          ...tmcq(`It is plausible that the actual mean is between ${lo} and ${hi} ${M.u}.`, [[`The actual mean is exactly ${mu} ${M.u}.`, "treated the estimate as exact"], [`It is plausible that the actual mean is less than ${lo} ${M.u} or greater than ${hi} ${M.u}.`, "reversed the interval"],
            [`All values in the population are between ${lo} and ${hi} ${M.u}.`, "applied the interval to individual values instead of the mean"], [`It is plausible that the actual mean is between ${rd(mu - 2 * e, 2)} and ${rd(mu + 2 * e, 2)} ${M.u}.`, "doubled the margin of error"],
            [`It is plausible that the actual mean is between ${mu} and ${hi} ${M.u}.`, "only added the margin of error"], [`Most values in the population are within ${e} ${M.u} of ${mu} ${M.u}.`, "applied the margin of error to individual values"]]),
          expl: `Plausible values: ${m(`${mu} \\pm ${e}`)}, from ${lo} to ${hi}. The interval is about the MEAN, not individual values.`, steps: ["Estimate − margin and estimate + margin", "The interval describes plausible values of the population mean"] };
      }
      const P = r.pick(POP), p = r.int(20, 75), e = r.pick([2, 3, 3.5, 4, 5, 5.5, 6]), n = r.pick([300, 400, 500, 600, 900, 1200]);
      return { stem: `A survey of ${n} ${P.unit} selected at random from all ${P.who} estimated that ${p}% of them ${P.q}, with a margin of error of ${e}%. Which of the following is the best interpretation of the survey results?`,
        ...tmcq(`Plausible values of the percent of all ${P.the} ${P.rel || "who"} ${P.q} are between ${rd(p - e, 1)}% and ${rd(p + e, 1)}%.`, [[`Exactly ${p}% of all ${P.the} ${P.q}.`, "ignored the margin of error"],
          [`Plausible values of the number of ${P.the} ${P.rel || "who"} ${P.q} are between ${rd(p - e, 1)} and ${rd(p + e, 1)}.`, "confused a percent with a count"], [`The percent of all ${P.the} ${P.rel || "who"} ${P.q} is certainly greater than ${p}%.`, "thought the margin only adds"], [`Plausible values of the percent of all ${P.the} ${P.rel || "who"} ${P.q} are between ${rd(p - 2 * e, 1)}% and ${rd(p + 2 * e, 1)}%.`, "doubled the margin of error"],
          [`Exactly ${p}% of the ${n} ${P.unit} in the sample were chosen correctly, give or take ${e}%.`, "read the margin of error as a sampling mistake rate"], [`Between ${rd(p - e, 1)}% and ${rd(p + e, 1)}% of the ${n} ${P.unit} surveyed ${P.q}.`, "applied the interval to the sample instead of the population"]]),
        expl: `${m(`${p} \\pm ${e}`)}: from ${rd(p - e, 1)}% to ${rd(p + e, 1)}%. This is a range of plausible values, not a guarantee.`, steps: ["Compute estimate ± margin", "Interpret as plausible values for the population percent"] };
    }
    if (d === "M") {
      const kind = r.pick(["find-moe", "count", "larger"]);
      if (kind === "find-moe") {
        const M = r.pick(MEANS), mu = rd(r.int(M.lo * 100, M.hi * 100) / 100, 2), e = rd(r.pick(M.me) + r.int(1, 9) / 100, 2), lo = rd(mu - e, 2), hi = rd(mu + e, 2);
        return { stem: `Researchers studied a random sample to estimate ${M.what}. The sample mean was ${mu} ${M.u}. Based on the sample mean and margin of error, they estimated that the actual mean is between ${lo} and ${hi} ${M.u}. What is the margin of error, in ${M.u}?`,
          ...nmcq(e, [[rd(hi - lo, 2), "gave the full width of the interval"], [hi, "gave the upper bound"], [lo, "gave the lower bound"], [rd(e / 2, 3), "halved the margin twice"], [mu, "gave the sample mean"], [rd(hi + lo, 2), "added the bounds"], [rd((hi - lo) / 4, 3), "divided the width by 4"]]),
          expl: `Margin = half the interval width: ${m(`\\frac{${hi} - ${lo}}{2} = ${e}`)} (or ${m(`${hi} - ${mu}`)}).`, steps: ["Interval = estimate ± margin", "Margin = upper bound − estimate"], value: e };
      }
      if (kind === "count") {
        const N = r.pick([5000, 8000, 10000, 12000, 20000]), p = r.int(10, 40), e = r.pick([2, 3, 4, 5]), [lo, hi] = [N * (p - e) / 100, N * (p + e) / 100];
        const what = r.pick([["A bag", "beads", "red"], ["A shipment", "light bulbs", "defective"], ["A bin", "seeds", "able to sprout"]]);
        return { stem: `${what[0]} contains ${num(N)} ${what[1]}. To estimate the percent of the ${what[1]} that are ${what[2]}, a random sample of the ${what[1]} was examined. The percent was estimated to be ${p}%, with a margin of error of ${e}%. If ${m("t")} is the actual number of ${what[1]} in the ${what[0].slice(2).toLowerCase()} that are ${what[2]}, which of the following is most plausible?`,
          ...tmcq(m(`${num(lo).replace(",", "{,}")} \\le t \\le ${num(hi).replace(",", "{,}")}`), [[m(`t \\le ${num(lo).replace(",", "{,}")}`), "took only values below the interval"], [m(`t \\ge ${num(hi).replace(",", "{,}")}`), "took only values above the interval"],
            [m(`${p - e} \\le t \\le ${p + e}`), "used the percents as counts"], [m(`t = ${num(N * p / 100).replace(",", "{,}")}`), "ignored the margin of error"], [m(`${num(N * (p - 2 * e) / 100).replace(",", "{,}")} \\le t \\le ${num(N * (p + 2 * e) / 100).replace(",", "{,}")}`), "doubled the margin of error"],
            [m(`${num(N * (p - e) / 100 - e * 10).replace(",", "{,}")} \\le t \\le ${num(N * (p - e) / 100 + e * 10).replace(",", "{,}")}`), "applied the margin as a count to the wrong end"], [m(`${num(N * e / 100).replace(",", "{,}")} \\le t \\le ${num(N * p / 100).replace(",", "{,}")}`), "used the margin and estimate as the two bounds"]]),
          expl: `${p - e}% to ${p + e}% of ${num(N)}: from ${num(lo)} to ${num(hi)}.`, steps: ["Percent interval: estimate ± margin", "Multiply both ends by the total"] };
      }
      const n1 = r.pick([100, 115, 150, 200, 250]), n2 = n1 * r.pick([2, 3, 4]), M = r.pick(MEANS);
      return { stem: `A researcher will estimate ${M.what} using a random sample, and will report the estimate with an associated margin of error. The researcher is considering a random sample of either ${n1} or ${n2}. Which of the following is the most likely effect of using the larger sample?`,
        ...tmcq("The margin of error would be smaller.", [["The margin of error would be larger.", "thought more data means more error"], ["The estimated mean would be larger.", "thought sample size shifts the estimate up"], ["The estimated mean would be smaller.", "thought sample size shifts the estimate down"], ["The margin of error would be the same.", "thought only the method affects the margin"], [`The margin of error would be ${n2 / n1} times as large.`, "scaled the margin with the sample size"], [`The margin of error would be exactly ${n1 / n2 === 0.5 ? "half" : `${n1}/${n2}`} as large.`, "thought the margin shrinks in exact proportion to the sample size"]]),
        expl: "Larger random samples give more precise estimates, so the margin of error shrinks. Sample size does not push the estimate in a particular direction.", steps: ["More data = more precision", "Precision = smaller margin of error"] };
    }
    // H
    const kind = r.pick(["double", "why", "doubt"]);
    if (kind === "double") {
      const P = r.pick(POP), n = r.pick([400, 520, 800, 1020, 1500]), p = r.int(30, 88), e = rd(r.int(150, 450) / 100, 2);
      return { stem: `A researcher surveyed a random sample of ${num(n)} ${P.unit} to estimate the percent of all ${P.who} ${P.rel || "who"} ${P.q}. The estimate was ${p}%, with a margin of error of ${e}%. The researcher repeated the survey with a new random sample twice as large. Assuming the margins of error were calculated the same way, which of the following is true about the margin of error for the larger sample?`,
        ...tmcq(`It is less than ${e}%.`, [[`It is between ${e}% and ${rd(e + 1, 2)}%.`, "thought a larger sample increases the margin slightly"], [`It is exactly ${rd(e * 2, 2)}%.`, "doubled the margin with the sample"], [`It is greater than ${rd(e * 2, 2)}%.`, "thought a larger sample increases the margin"], [`It is exactly ${e}%.`, "thought sample size does not affect the margin"], [`It is exactly ${rd(e / 2, 2)}%.`, "thought doubling the sample halves the margin exactly"], [`It is between ${rd(e * 2, 2)}% and ${rd(e * 2 + 1, 2)}%.`, "scaled the margin up with the sample"]]),
        expl: `Doubling the sample size makes the estimate more precise, so the margin of error is smaller than ${e}% (it does not halve exactly either).`, steps: ["Larger sample → more precise", "More precise → smaller margin"] };
    }
    if (kind === "why") {
      const pa = r.int(40, 60), pb = r.int(40, 60), ea = rd(r.int(35, 60) / 10, 1), eb = rd(r.int(12, 28) / 10, 1);
      return { passage: table(["Sample", "Percent in favor", "Margin of error"], [["A", `${pa}%`, `${ea}%`], ["B", `${pb}%`, `${eb}%`]]),
        stem: "The table shows the results of two random samples of votes for a proposal. Both samples were selected from the same population, and the margins of error were calculated the same way. Which of the following is the most appropriate reason that the margin of error for sample A is greater than the margin of error for sample B?",
        ...tmcq("Sample A had a smaller sample size.", [["Sample A had a larger sample size.", "reversed the size–margin relationship"], [pa > pb ? "Sample A had a higher percent in favor." : "Sample A had a lower percent in favor.", "linked the margin to the estimate's value"], ["Sample A was more representative of the population.", "thought representativeness raises the margin"], [pa > pb ? "Sample A had a lower percent in favor." : "Sample A had a higher percent in favor.", "linked the margin to the estimate's value"], ["Sample A was selected at random and sample B was not.", "ignored that both samples were random"], ["Sample A had fewer votes against the proposal.", "linked the margin to the number of opposing votes"]]),
        expl: "With the same method and population, a larger margin of error comes from a smaller sample.", steps: ["Same population and method", "Margin depends on sample size: smaller sample → larger margin"] };
    }
    const P = r.pick(POP), n = r.pick([600, 800, 900, 1200]), p = r.int(35, 60), e = rd(r.int(25, 45) / 10, 1), far = rd(p + e + r.int(3, 8), 1), inside = rd(p - e + r.int(1, Math.floor(2 * e) - 1), 1);
    const right = `It is doubtful that the percent of all ${P.the} ${P.rel || "who"} ${P.q} is ${far}%.`;
    return { stem: `A random sample of ${n} ${P.unit} was surveyed. Based on the results, it is estimated that ${p}% of all ${P.who} ${P.q}, with an associated margin of error of ${e}%. Which of the following conclusions is best supported?`,
      ...tmcq(right, [[`It is not possible that the percent of all ${P.the} ${P.rel || "who"} ${P.q} is ${inside}%.`, "ruled out a value inside the interval"], [`Exactly ${p}% of all ${P.the} ${P.q}.`, "treated the estimate as exact"],
        [`About ${e}% of the ${P.the.replace(/ (in|at|of) .*/, "")} surveyed answered the survey incorrectly.`, "thought the margin of error counts wrong answers"], [`It is doubtful that the percent of all ${P.the} ${P.rel || "who"} ${P.q} is ${inside}%.`, "doubted a value inside the interval"],
        [`It is not possible that the percent of all ${P.the} ${P.rel || "who"} ${P.q} is ${far}%.`, "treated outside the interval as impossible instead of doubtful"], [`The percent of the ${n} ${P.unit} surveyed who ${P.q} is between ${rd(p - e, 1)}% and ${rd(p + e, 1)}%.`, "applied the interval to the sample rather than the population"]]),
      expl: `Plausible range: ${rd(p - e, 1)}% to ${rd(p + e, 1)}%. ${far}% is outside it, so it is doubtful (not impossible). ${inside}% is inside, so it is plausible.`,
      steps: ["Build the interval estimate ± margin", "Inside: plausible; outside: doubtful (never 'impossible' or 'exact')"] };
  },
},
{
  id: "Q.inf.table-spr", skill: "Q.inf", fmt: "spr", diffs: ["M", "H"], tags: ["sample-to-population", "two-way-table"],
  gen(r, d) {
    const n = r.pick([200, 250, 400, 500]), a1 = r.int(20, n / 2 - 20), a2 = r.int(10, n / 2 - 20), b1 = r.int(10, n / 2 - 20), b2 = n - a1 - a2 - b1;
    if (b2 < 5) return this.gen(r, d);
    const N = n * r.pick([10, 12, 15, 20, 25]);
    const tbl = table(["", "Plan to vote for Candidate A", "Plan to vote for Candidate B"], [["Ages 18–40", a1, b1], ["Over 40", a2, b2]]);
    if (d === "M") {
      const est = ((a1 + a2) / n) * N;
      if (!Number.isInteger(est)) return this.gen(r, d);
      return { passage: tbl, stem: `A random sample of ${n} voters in a town were asked which candidate they plan to vote for. The results are shown in the table. The town has a total of ${num(N)} voters. Based on the table, what is the best estimate of the number of voters in the town who plan to vote for Candidate A?`,
        accepted: [String(est)], value: est, expl: `${m(`\\frac{${a1} + ${a2}}{${n}} \\times ${N} = \\frac{${a1 + a2}}{${n}} \\times ${N} = ${est}`)}.`,
        steps: ["Add the Candidate A column", "Divide by the sample size", "Multiply by the number of voters"] };
    }
    const diff = ((a1 + a2 - b1 - b2) / n) * N;
    if (!Number.isInteger(diff) || diff <= 0) return this.gen(r, d);
    return { passage: tbl, stem: `A random sample of ${n} voters in a town were asked which candidate they plan to vote for. The results are shown in the table. If ${num(N)} people vote in the election, by how many votes would Candidate A be expected to win, based on the sample?`,
      accepted: [String(diff)], value: diff, expl: `A: ${a1 + a2}, B: ${b1 + b2}. Lead in the sample ${a1 + a2 - b1 - b2} of ${n}. ${m(`\\frac{${a1 + a2 - b1 - b2}}{${n}} \\times ${N} = ${diff}`)}.`,
      steps: ["Total each candidate's column", "Lead as a fraction of the sample", "Scale to the number of voters"] };
  },
},
...INF,
];
