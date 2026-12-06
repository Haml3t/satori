// Evaluating statistical claims: observational studies and experiments.
// Survey patterns (pattern study only, no CB text reused):
//  E: biased sample (surveyed only a subgroup), inference limited to the group sampled
//  M: largest population the results generalize to; "which must be true" (sample result is not a guarantee)
//  H: random selection vs random assignment -> causal? generalize?; largest population when only a subset is
//     tabulated; self-selected (voluntary response) polls
// Scenarios are assembled from independent parts so many combinations are distinct.
import { m, num } from "./lib.js";
import { tmcq } from "./Q.svg.js";

// population frames: [narrow population (sampled), broader wrong populations..., sample unit]
const FRAMES = [
  { pop: "all ninth-grade students at Lincoln High School", sub: "ninth-grade students", tr: [0, 3], wider: ["all students at Lincoln High School", "all ninth-grade students in the state", "all high school students in the country"], unit: "students" },
  { pop: "all adult members of the Hamilton Public Library", sub: "library members", tr: [1, 3], wider: ["all adults in Hamilton", "all public library members in the state", "all adults who read books"], unit: "members" },
  { pop: "all 3-year-old oak trees in Pine Ridge Forest", sub: "3-year-old oak trees", tr: [2, 4], wider: ["all oak trees in Pine Ridge Forest", "all 3-year-old oak trees in the country", "all trees in Pine Ridge Forest"], unit: "trees" },
  { pop: "all employees at Riverside Hospital", sub: "hospital employees", tr: [1, 3], wider: ["all health care workers in the state", "all employees in the city", "all hospital employees in the country"], unit: "employees" },
  { pop: "all second-year piano students at Westbrook Music School", sub: "second-year piano students", tr: [5, 3], wider: ["all piano students at Westbrook Music School", "all second-year music students in the region", "all piano students in the country"], unit: "students" },
  { pop: "all registered members of the Valley Cycling Club", sub: "cycling club members", tr: [1, 6], wider: ["all cyclists in the region", "all adults in the region", "all members of cycling clubs nationwide"], unit: "members" },
];
const TREAT = [
  { t: "a new study app", alt: "their usual study method", y: "quiz scores", fx: "using the new study app increases quiz scores" },
  { t: "a 10-minute stretching routine before work", alt: "no stretching routine", y: "reported back pain", fx: "the stretching routine reduces back pain" },
  { t: "a new fertilizer", alt: "the standard fertilizer", y: "growth over one year", fx: "the new fertilizer increases growth" },
  { t: "a daily breathing exercise", alt: "no breathing exercise", y: "a measured stress level", fx: "the breathing exercise lowers stress levels" },
  { t: "a new watering schedule", alt: "the usual watering schedule", y: "growth in trunk diameter", fx: "the new watering schedule increases growth" },
  { t: "a slow-practice method", alt: "their usual practice method", y: "accuracy in a recital", fx: "the slow-practice method improves accuracy" },
  { t: "a new interval-training plan", alt: "their usual training plan", y: "times in a 10-mile ride", fx: "the interval-training plan improves ride times" },
];
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const treatFor = (r, F) => TREAT[r.pick(F.tr)];
const pickWrong = (r, F) => r.shuffle(F.wider);

export default [
{
  id: "Q.stat.generalize", skill: "Q.stat", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["generalization", "sampling"],
  gen(r, d) {
    const F = r.pick(FRAMES), n = r.int(3, 12) * 10, w = pickWrong(r, F);
    if (d === "E") {
      // biased sample: surveyed only a subgroup with an obvious stake
      const S = r.pick([
        { goal: "all city residents about converting a vacant lot into a dog park", surveyed: "city residents who own dogs", fix: "dog owners are more likely to favor a dog park" },
        { goal: "all students at a school about extending the lunch period", surveyed: "students eating in the cafeteria during lunch", fix: "students in the cafeteria at lunch may value a longer lunch more" },
        { goal: "all town residents about adding bike lanes on Main Street", surveyed: "members of a local cycling club", fix: "cyclists are more likely to favor bike lanes" },
        { goal: "all residents of a town about a new public swimming pool", surveyed: "people at the town's current pool", fix: "people already at a pool are more likely to want a new one" },
      ]);
      return { stem: `A town council wanted to learn the opinions of ${S.goal}. The council surveyed ${n * 5} ${S.surveyed}. The majority of those surveyed were in favor. Which of the following is true about the council's survey?`,
        ...tmcq(`The sample is biased because it is not representative of the whole population.`, [[`It shows that the majority of the whole population is in favor.`, "generalized from a biased sample"],
          [`The sample should have been larger, but otherwise the conclusion is valid.`, "thought size fixes bias"], [`The sample is fine because everyone surveyed lives in the area.`, "confused location with representativeness"], [`The survey shows that the majority of the whole population is opposed.`, "assumed bias reverses the result"],
          [`The sample is biased only because it was too small.`, "blamed sample size instead of who was sampled"], [`The survey should have included only ${S.surveyed}.`, "made the bias worse by narrowing the sample"]]),
        expl: `Only ${S.surveyed} were surveyed, and ${S.fix}. The sample does not represent the whole population, so the result cannot be generalized.`,
        steps: ["Who was sampled vs. who the conclusion is about", "Is that group likely to answer differently?"] };
    }
    if (d === "M") {
      return { stem: `A researcher selected ${n} ${F.unit} at random from ${F.pop} and asked them how many hours they spend outdoors each week. What is the largest population to which the results of the survey can be generalized?`.replace(/ and asked them how many hours they spend outdoors each week/, F.unit === "trees" ? " and measured each tree's height" : " and asked them how many hours they spend outdoors each week"),
        ...tmcq(F.pop[0].toUpperCase() + F.pop.slice(1), [[w[0][0].toUpperCase() + w[0].slice(1), "generalized beyond the population sampled"], [w[1][0].toUpperCase() + w[1].slice(1), "generalized beyond the population sampled"], [`Only the ${n} ${F.unit} in the sample`, "did not realize random sampling allows generalizing to the population it was drawn from"], [w[2][0].toUpperCase() + w[2].slice(1), "generalized beyond the population sampled"], [`No population, because the sample is not large enough`, "thought a sample this size cannot be generalized"]]),
        expl: `The sample was drawn at random from ${F.pop}, so the results generalize to that population, and no further.`, steps: ["Find the population the random sample came from", "Results generalize to that population only"] };
    }
    // H: results tabulated for a subset of the random sample; or random assignment w/ random selection
    if (r.next() < 0.5) {
      const k = n - r.int(1, 3) * 5;
      return { stem: `A researcher selected ${n} ${F.unit} at random from ${F.pop} to study the relationship between two variables. The researcher's table shows the data only for the ${k} ${F.unit} in the sample who met a minimum participation requirement. What is the largest population to which the results of the study can be generalized?`.replace(" who met", F.unit === "trees" ? " that met" : " who met"),
        ...tmcq(F.pop[0].toUpperCase() + F.pop.slice(1), [[`The ${k} ${F.unit} shown in the table`, "thought the table limits the population"], [`The ${n} ${F.unit} in the sample`, "did not generalize from a random sample"], [w[0][0].toUpperCase() + w[0].slice(1), "generalized beyond the population sampled"], [w[1][0].toUpperCase() + w[1].slice(1), "generalized beyond the population sampled"], [`${F.pop[0].toUpperCase() + F.pop.slice(1)} that met the participation requirement`, "limited the population by the table's filter"]]),
        expl: `The random sample came from ${F.pop}. Showing only part of the sample in a table does not change the population the sample represents.`,
        steps: ["Identify where the random sample came from", "Ignore how the data are displayed: generalize to the sampled population"] };
    }
    const T = treatFor(r, F);
    return { stem: `A scientist selected ${n} ${F.unit} at random from ${F.pop} and randomly assigned half to receive ${T.t} and half to receive ${T.alt}. The scientist then compared ${T.y} for the two groups. Based on the design of the study, what is the largest group to which the results can be applied?`,
      ...tmcq(F.pop[0].toUpperCase() + F.pop.slice(1), [[`Only the ${n} ${F.unit} in the study`, "thought random assignment limits generalization to the sample"], [w[0][0].toUpperCase() + w[0].slice(1), "generalized beyond the population sampled"], [w[1][0].toUpperCase() + w[1].slice(1), "generalized beyond the population sampled"], [w[2][0].toUpperCase() + w[2].slice(1), "generalized beyond the population sampled"], [`Only the ${n / 2} ${F.unit} that received ${T.t}`, "thought only the treated group counts"]]),
      expl: `Random selection from ${F.pop} lets results apply to that population; random assignment supports a cause-and-effect conclusion within it.`, steps: ["Random selection: which population?", "Random assignment: causal claims"] };
  },
},
{
  id: "Q.stat.design", skill: "Q.stat", fmt: "mcq", diffs: ["M", "H"], tags: ["random-assignment", "causation", "random-sampling"],
  gen(r, d) {
    // 2x2: random selection? x random assignment?
    const F = r.pick(FRAMES), T = treatFor(r, F), n = r.int(4, 20) * 10;
    const sel = r.pick([true, false]), asg = d === "H" ? r.pick([true, false]) : r.pick([true, false]);
    const vol = F.unit === "trees" ? `chose ${n} trees that were easy to reach among ${F.pop}` : `recruited ${n} volunteers from ${F.pop}`;
    const selTxt = sel ? `selected ${n} ${F.unit} at random from ${F.pop}` : vol;
    const asgTxt = asg ? `Each was randomly assigned to receive either ${T.t} or ${T.alt}.` : F.unit === "trees" ? `The researcher gave ${T.t} to the trees closest to the road and ${T.alt} to the rest.` : `Each chose whether to use ${T.t} or ${T.alt}.`;
    const cls = { tt: 0, tf: 1, ft: 2, ff: 3 }[(sel ? "t" : "f") + (asg ? "t" : "f")];
    const subj = F.pop.replace(/^all /, "");
    // shorter, parallel choices (the official ones are compact); extra traps beyond the 2x2 grid
    const opts = [
      `${cap(T.fx)} for ${subj}.`,
      `There is an association, but not cause and effect, for ${subj}.`,
      `${cap(T.fx)}, but only for the ${n} participants.`,
      `No cause-and-effect conclusion can be made, and the results apply only to the participants.`,
    ];
    const extra = [[`${cap(T.fx)} for ${F.wider[0].replace(/^all /, "")}.`, "generalized beyond the population that was sampled"],
      [`There is no association between ${T.t.replace(/^an? /, "the ")} and ${T.y}.`, "ignored the observed difference between the groups"],
      [`${cap(T.fx)} for each individual among the ${subj}, without exception.`, "treated an average effect as a guarantee for each individual"]];
    const why = {
      0: "claimed both causation and generalization without both random sampling and random assignment",
      1: "ignored random assignment (it supports cause and effect)",
      2: "forgot that random sampling allows generalizing to the population",
      3: "ignored the random features of the design",
    };
    if (cls === 1) why[0] = "claimed cause and effect without random assignment";
    if (cls === 2) why[0] = "generalized to the population without random sampling";
    const reason = [`Random sampling lets the results generalize to ${subj}; random assignment supports cause and effect.`,
      `Random sampling lets the results generalize to ${subj}, but without random assignment only an association is supported (how groups were formed could explain the difference).`,
      `Random assignment supports cause and effect, but the participants were not a random sample, so the conclusion applies only to them.`,
      `There was no random sampling and no random assignment (groups were not formed by chance), so neither a causal claim nor generalization beyond the participants is supported.`][cls];
    const stemQ = `Which of the following conclusions is best supported by the study?`;
    const rightTxt = opts[cls];
    return { stem: `A researcher ${selTxt}. ${asgTxt} After 8 weeks, the researcher compared ${T.y} for the two groups and found that the group that received ${T.t.replace(/^an? /, "the ")} had better results on average. ${stemQ}`,
      ...tmcq(rightTxt, [...[0, 1, 2, 3].filter((k) => k !== cls).map((k) => [opts[k], why[k]]), ...extra]),
      expl: reason, steps: ["Was the sample randomly selected? (generalize)", "Were treatments randomly assigned? (cause and effect)"] };
  },
},
{
  id: "Q.stat.claims", skill: "Q.stat", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["sample-result", "voluntary-response", "must-be-true"],
  gen(r, d) {
    const p = r.int(55, 92), n = r.pick([200, 400, 500, 1000, 1200]);
    const Q = r.pick([
      ["residents of a town", "are satisfied with the town's parks", "residents of the town"], ["adults in a large city", "are satisfied with the city's air quality", "adults in the city"], ["students at a university", "are satisfied with the campus dining options", "students at the university"],
      ["employees of a company", "are satisfied with the new schedule", "employees of the company"],
    ]);
    if (d === "E") {
      const S = r.pick([
        { pre: "people who said they liked a certain novel", act: "were shown a movie based on the novel", res: "said they disliked the movie", right: "Most people who like this novel will dislike the movie based on it.", w: ["Most people who see movies based on novels dislike them.", "Most people who dislike the novel will like the movie.", "Most people will dislike every movie based on a novel.", "Most people who have not read the novel will dislike the movie.", "Every person who likes this novel will dislike the movie based on it."] },
        { pre: "customers who had bought a certain brand of running shoe", act: "were given the brand's new running shoe to try", res: "said they preferred the new shoe", right: "Most customers who bought this brand's earlier shoe will prefer the new shoe.", w: ["Most runners prefer new shoes to old ones.", "Most people who have never bought this brand will prefer the new shoe.", "Most customers of every shoe brand prefer new models.", "Most people who buy any running shoe will prefer this brand's new shoe.", "Every customer who bought this brand's earlier shoe will prefer the new shoe."] },
      ]);
      return { stem: `A researcher selected ${n / 2} people at random from a group of ${S.pre}. They ${S.act}, and ${p}% ${S.res}. Which of the following inferences can appropriately be drawn from this result?`,
        ...tmcq(S.right, [[S.w[0], "generalized to a population that was not sampled"], [S.w[1], "generalized to the opposite group"], [S.w[2], "over-generalized to everything"], ...S.w.slice(3).map((t) => [t, "generalized to a population that was not sampled"])]),
        expl: `The sample was drawn at random from ${S.pre}, so the result applies to that group only.`, steps: ["Identify the group sampled", "Restrict the conclusion to that group"] };
    }
    if (d === "M") {
      return { stem: `A polling agency surveyed ${num(n)} ${Q[0]} selected at random and asked whether they ${Q[1].replace(/^are /, "were ")}. All responded, and ${p}% said yes. Based on this information, which of the following statements must be true?<br>I. Of all ${Q[2]}, exactly ${p}% ${Q[1]}.<br>II. If another random sample of ${num(n)} ${Q[2]} were surveyed, exactly ${p}% would say yes.<br>III. Of the ${num(n)} ${Q[2]} surveyed, ${p}% said yes.`,
        ...tmcq("III only", [["None of them", "did not notice III just restates the sample result"], ["I only", "treated a sample percent as the exact population percent"], ["II only", "expected every sample to give the same result"],
          ["I and III", "treated the sample percent as the exact population percent"], ["II and III", "expected another random sample to match exactly"], ["I, II, and III", "ignored sampling variability"], ["I and II", "ignored sampling variability and missed the sample fact"]]),
        expl: `III only restates what happened in the sample, so it must be true. The sample gives an ESTIMATE: the true population percent may differ (I), and another random sample would likely give a somewhat different percent (II).`,
        steps: ["Sample results estimate, not guarantee", "Different random samples vary"] };
    }
    // H: voluntary response poll or convenience sample of families
    if (r.next() < 0.5) {
      const [host, aud] = r.pick([["a radio talk show", "listeners"], ["a TV news program", "viewers"], ["a popular podcast", "listeners"], ["a late-night TV show", "viewers"]]);
      return { stem: `Near the end of ${host}, the host invited ${aud} to answer an online poll asking, "Do you support the proposed state law discussed today?" Of those who answered, ${p}% said "No." Which of the following best explains why the results are unlikely to represent the opinions of all residents of the state?`,
        ...tmcq(`The people who responded chose to participate and were not selected at random.`, [[`The percents of "Yes" and "No" answers do not add up to 100%.`, "focused on a detail unrelated to sampling"], [`The poll did not get exactly 50% "Yes" answers.`, "thought a fair poll should be evenly split"], [`The poll was given near the end of the show.`, "focused on timing instead of how people were selected"], [`Too few people answered the poll.`, "blamed size instead of self-selection"], [`The question was asked online instead of by phone.`, "blamed the survey medium instead of self-selection"], [`More than half of the people who answered said "No."`, "thought a lopsided result proves bias"]]),
        expl: "This is a voluntary response sample: people with strong opinions are more likely to respond, and only the show's audience could take part. It is not a random sample of the state.",
        steps: ["How were respondents chosen?", "Self-selected samples are biased"] };
    }
    const place = r.pick(["a playground", "a soccer game", "a toy store", "an elementary school open house"]), mean = rd2(r.int(20, 32) / 10);
    return { stem: `To estimate the mean number of children per household in a town, a student surveyed ${r.int(15, 40)} families at ${place}. The mean number of children per household for the families surveyed was ${mean}. Which of the following statements must be true?`,
      ...tmcq("The sampling method is flawed and may produce a biased estimate.", [[`The mean number of children per household in the town is ${mean}.`, "trusted a convenience sample"], ["The sampling method is not flawed because every family was asked the same question.", "confused consistent questions with a random sample"], ["The estimate is accurate because more than 10 families were surveyed.", "thought size fixes a biased sample"], [`The mean number of children per household in the town is less than ${mean}.`, "knew the direction of the bias but stated it as certain"], ["The sampling method would be unbiased if more families at the same place were surveyed.", "thought a larger convenience sample removes bias"]]),
      expl: `Families at ${place} are more likely to have children, so this convenience sample likely overestimates the town's mean.`, steps: ["Was the sample random?", "Would the place surveyed favor certain households?"] };
  },
},
];
function rd2(x) { return Math.round(x * 10) / 10; }
