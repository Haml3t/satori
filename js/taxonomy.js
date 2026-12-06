// Official digital SAT math structure: 4 domains -> 19 skills (College Board).
// Skill ids are ours; names match College Board wording so tags line up with the Question Bank.
export const DOMAINS = {
  H: { name: "Algebra", weight: 0.35 },
  P: { name: "Advanced Math", weight: 0.35 },
  Q: { name: "Problem-Solving and Data Analysis", weight: 0.15 },
  S: { name: "Geometry and Trigonometry", weight: 0.15 },
};

export const SKILLS = {
  "H.lin1": { domain: "H", name: "Linear equations in one variable" },
  "H.linf": { domain: "H", name: "Linear functions" },
  "H.lin2": { domain: "H", name: "Linear equations in two variables" },
  "H.sys":  { domain: "H", name: "Systems of two linear equations in two variables" },
  "H.ineq": { domain: "H", name: "Linear inequalities in one or two variables" },
  "P.nlf":  { domain: "P", name: "Nonlinear functions" },
  "P.nle":  { domain: "P", name: "Nonlinear equations in one variable and systems of equations in two variables" },
  "P.eqx":  { domain: "P", name: "Equivalent expressions" },
  "Q.rat":  { domain: "Q", name: "Ratios, rates, proportional relationships, and units" },
  "Q.pct":  { domain: "Q", name: "Percentages" },
  "Q.one":  { domain: "Q", name: "One-variable data: distributions and measures of center and spread" },
  "Q.two":  { domain: "Q", name: "Two-variable data: models and scatterplots" },
  "Q.prob": { domain: "Q", name: "Probability and conditional probability" },
  "Q.inf":  { domain: "Q", name: "Inference from sample statistics and margin of error" },
  "Q.stat": { domain: "Q", name: "Evaluating statistical claims: observational studies and experiments" },
  "S.av":   { domain: "S", name: "Area and volume" },
  "S.lat":  { domain: "S", name: "Lines, angles, and triangles" },
  "S.trig": { domain: "S", name: "Right triangles and trigonometry" },
  "S.circ": { domain: "S", name: "Circles" },
};

export const DIFFS = ["E", "M", "H"];
export const DIFF_NAME = { E: "Easy", M: "Medium", H: "Hard" };
// Starting item rating by labelled difficulty (Elo scale, recalibrated from real answers later).
export const DIFF_RATING = { E: -1.0, M: 0.0, H: 1.0 };

export const skillsIn = (d) => Object.keys(SKILLS).filter((k) => SKILLS[k].domain === d);
export const SHORT = { "H.lin1": "1-var equations", "H.linf": "Linear functions", "H.lin2": "2-var equations", "H.sys": "Systems",
  "H.ineq": "Inequalities", "P.nlf": "Nonlinear functions", "P.nle": "Nonlinear equations", "P.eqx": "Equivalent expressions",
  "Q.rat": "Ratios & rates", "Q.pct": "Percentages", "Q.one": "1-var data", "Q.two": "Scatterplots & models", "Q.prob": "Probability",
  "Q.inf": "Sampling & margin of error", "Q.stat": "Statistical claims", "S.av": "Area & volume", "S.lat": "Lines, angles, triangles",
  "S.trig": "Right triangles & trig", "S.circ": "Circles" };
export const shortSkill = (k) => SHORT[k] ?? SKILLS[k]?.name ?? k;
