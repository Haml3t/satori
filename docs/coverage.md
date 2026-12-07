# Coverage map: official digital SAT Math spec vs satori templates

Last built 2026-12-07 (private tooling; this page carries only counts and our own paraphrases).

## Sources

- College Board, *Assessment Framework for the Digital SAT Suite*, version 4 (September 2026), Appendix B, Tables A35-A38 (SAT column), printed pages 183-194: https://satsuite.collegeboard.org/media/pdf/assessment-framework-for-digital-sat-suite.pdf
- College Board, SAT Suite content domains (the 19 skill names): https://satsuite.collegeboard.org/practice/content-domains
- College Board SAT Suite Question Bank, Math section: all 2095 items, newest added 2026-11-23. Each item was assigned a question type within its skill by a deterministic rule set plus a manual pass (161 types). Only counts and shares appear here.

## How to read this

- Each skill lists the SAT-column testing points of the Framework (paraphrased, with table and page), the satori templates that generate that kind of question, and how many official Question Bank items test it.
- *Official share* = share of that skill's official items whose question type falls under the bullet (types can sit under more than one bullet, so shares within a skill can add to more than 100%).
- **GAP** = no template yet. *in progress* = templates being built now (some already in the working tree, not yet reviewed).
- A template is listed if it generates at least one variant of that question type; it need not cover every variant.

## Summary

- Official items whose question type has at least one template: **1881 of 2095 (89.8%)**.
- Including types now being built: 1931 of 2095 (92.2%).
- Spec bullets with no template and nothing in progress: 12 of 109.
- Templates with no official counterpart: 1.

| skill | ours | official items | items covered | in progress | templates |
|---|---|---|---|---|---|
| H.A. Linear equations in one variable | H.lin1 | 121 | 112 (92.6%) | 0 | 7 |
| H.B. Linear functions | H.linf | 190 | 153 (80.5%) | 0 | 10 |
| H.C. Linear equations in two variables | H.lin2 | 145 | 121 (83.4%) | 0 | 7 |
| H.D. Systems of two linear equations in two variables | H.sys | 137 | 134 (97.8%) | 0 | 7 |
| H.E. Linear inequalities in one or two variables | H.ineq | 86 | 84 (97.7%) | 0 | 8 |
| P.A. Equivalent expressions | P.eqx | 122 | 122 (100.0%) | 0 | 10 |
| P.B. Nonlinear equations in one variable and systems of equations in two variables | P.nle | 179 | 158 (88.3%) | 15 | 11 |
| P.C. Nonlinear functions | P.nlf | 284 | 208 (73.2%) | 18 | 17 |
| Q.A. Ratios, rates, proportional relationships, and units | Q.rat | 107 | 107 (100.0%) | 0 | 5 |
| Q.B. Percentages | Q.pct | 93 | 87 (93.5%) | 0 | 4 |
| Q.C. One-variable data: Distributions and measures of center and spread | Q.one | 92 | 84 (91.3%) | 8 | 10 |
| Q.D. Two-variable data: Models and scatterplots | Q.two | 79 | 59 (74.7%) | 5 | 12 |
| Q.E. Probability and conditional probability | Q.prob | 52 | 52 (100.0%) | 0 | 6 |
| Q.F. Inference from sample statistics and margin of error | Q.inf | 29 | 29 (100.0%) | 0 | 4 |
| Q.G. Evaluating statistical claims: Observational studies and experiments | Q.stat | 12 | 12 (100.0%) | 0 | 3 |
| S.A. Area and volume | S.av | 118 | 118 (100.0%) | 0 | 7 |
| S.B. Lines, angles, and triangles | S.lat | 109 | 109 (100.0%) | 0 | 7 |
| S.C. Right triangles and trigonometry | S.trig | 73 | 69 (94.5%) | 0 | 6 |
| S.D. Circles | S.circ | 67 | 63 (94.0%) | 4 | 10 |

## H.A. Linear equations in one variable (`H.lin1`), 121 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Build and use a one-variable linear equation to solve a problem in context | Framework v4 Table A35 p.183 | 16% (19) | `H.lin1.word` |
| Pick or write a one-variable linear equation that represents a situation | Framework v4 Table A35 p.183 | 12% (14) | `H.lin1.choose` |
| Interpret a number, variable, term or the solution of the equation in context | Framework v4 Table A35 p.183 | 3% (4) | **GAP** |
| Solve using the structure of the equation (e.g. treat a repeated group as one unit) | Framework v4 Table A35 p.183 | 32% (39) | `H.lin1.expr-value` |
| Decide when the equation has no, exactly one, or infinitely many solutions | Framework v4 Table A35 p.183 | 15% (18) | `H.lin1.const-solutions`, `H.lin1.num-solutions` |
| Solve a one-variable linear equation fluently | Framework v4 Table A35 p.183 | 22% (27) | `H.lin1.solve`, `H.lin1.solve-spr` |

Official question types in this skill with no template yet (share of skill): same-solution 4%; interpret 3%

## H.B. Linear functions (`H.linf`), 190 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Build and use a linear function to solve a problem in context | Framework v4 Table A35 p.184 | 27% (52) | `H.linf.change`, `H.linf.choose`, `H.linf.context`, `H.linf.extrapolate`, `H.linf.rental` |
| Pick or write the linear function that models a relationship | Framework v4 Table A35 p.184 | 14% (27) | `H.linf.choose`, `H.linf.rental` |
| Interpret an input/output pair, constant, factor or term of a linear model | Framework v4 Table A35 p.184 | 13% (25) | `H.linf.context` |
| Interpret the graph of a linear function in context | Framework v4 Table A35 p.184 | 6% (11) | **GAP** |
| Move between table, rule and graph of a linear function (no context) | Framework v4 Table A35 p.184 | 24% (45) | `H.linf.graph`, `H.linf.graph-spr` |
| Move between table, rule and graph of a linear function (in context) | Framework v4 Table A35 p.184 | 14% (26) | **GAP** |
| In context, find the output for an input (or the input for an output) | Framework v4 Table A35 p.184 | 13% (25) | `H.linf.change`, `H.linf.context`, `H.linf.extrapolate` |
| Write the rule from two input/output pairs, or one pair and the rate | Framework v4 Table A35 p.184 | 15% (29) | `H.linf.find-b`, `H.linf.two-points` |
| Evaluate a linear function, or find the input for a given output | Framework v4 Table A35 p.184 | 15% (28) | `H.linf.evaluate`, `H.linf.find-b` |

Official question types in this skill with no template yet (share of skill): table 8%; graph-context 6%; intercept-slope 4%; table-of-values 2%

## H.C. Linear equations in two variables (`H.lin2`), 145 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Build and use a two-variable linear equation to solve a problem in context | Framework v4 Table A35 p.185 | 21% (30) | `H.lin2.substitute` |
| Pick or write a two-variable linear equation for a constraint | Framework v4 Table A35 p.185 | 11% (16) | `H.lin2.choose` |
| Interpret a solution, constant, variable, factor or term in context | Framework v4 Table A35 p.185 | 13% (19) | `H.lin2.interpret` |
| Interpret the graph of Ax + By = C in context | Framework v4 Table A35 p.185 | 5% (7) | **GAP** |
| Connect the equation and the graph of a line (no context) | Framework v4 Table A35 p.185 | 17% (24) | `H.lin2.graph`, `H.lin2.slope-std` |
| Connect a table with the equation or graph of a line (no context) | Framework v4 Table A35 p.185 | 18% (26) | `H.lin2.point-on-line`, `H.lin2.table` |
| Connect table, equation and graph in context | Framework v4 Table A35 p.185 | 5% (7) | **GAP** |
| Given one quantity in the relationship, find the other | Framework v4 Table A35 p.185 | 17% (25) | `H.lin2.substitute` |
| Write a line from two points, a point and a slope, or a point and a parallel/perpendicular line | Framework v4 Table A35 p.185 | 25% (36) | `H.lin2.point-on-line`, `H.lin2.slope-std` |

Official question types in this skill with no template yet (share of skill): line-equation 8%; graph-context 5%; how-much-more 3%

## H.D. Systems of two linear equations in two variables (`H.sys`), 137 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Build and use a system of two linear equations to solve a problem in context | Framework v4 Table A35 p.186 | 11% (15) | `H.sys.word` |
| Pick or write the system that models two constraints | Framework v4 Table A35 p.186 | 9% (13) | `H.sys.choose` |
| Solve a system using its structure | Framework v4 Table A35 p.186 | 42% (57) | `H.sys.solve` |
| Decide when a system has no, one, or infinitely many solutions | Framework v4 Table A35 p.186 | 26% (35) | `H.sys.param`, `H.sys.special`, `H.sys.structure` |
| Connect a system and its graph (no context) | Framework v4 Table A35 p.186 | 12% (17) | `H.sys.graph` |
| Connect a system and its graph (in context) | Framework v4 Table A35 p.186 | 7% (9) | `H.sys.graph` |
| Solve a system fluently | Framework v4 Table A35 p.186 | 30% (41) | `H.sys.solve` |

Official question types in this skill with no template yet (share of skill): num-solutions 2%

## H.E. Linear inequalities in one or two variables (`H.ineq`), 86 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Build and use linear inequalities to solve a problem in context | Framework v4 Table A35 p.186 | 23% (20) | `H.ineq.budget`, `H.ineq.optimize` |
| Pick or write inequalities that model constraints | Framework v4 Table A35 p.186 | 42% (36) | `H.ineq.choose`, `H.ineq.translate` |
| Interpret a constant, term or solution of an inequality | Framework v4 Table A35 p.186 | 2% (2) | **GAP** |
| Decide whether a point in the xy-plane is in the solution set | Framework v4 Table A35 p.186 | 29% (25) | `H.ineq.graph`, `H.ineq.point`, `H.ineq.system` |
| Move between table, algebra and graph of linear inequalities | Framework v4 Table A35 p.186 | 23% (20) | `H.ineq.constant`, `H.ineq.graph`, `H.ineq.system` |

Official question types in this skill with no template yet (share of skill): interpret 2%

## P.A. Equivalent expressions (`P.eqx`), 122 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Factor: common factor, difference of squares, trinomial as two binomials | Framework v4 Table A36 p.187 | 20% (25) | `P.eqx.factor`, `P.eqx.factor-which` |
| Rewrite simple rational expressions and rational exponents/radicals; other factoring | Framework v4 Table A36 p.187 | 41% (50) | `P.eqx.coef-spr`, `P.eqx.exponents`, `P.eqx.factor-which`, `P.eqx.multivar`, `P.eqx.rational`, `P.eqx.structure-spr` |
| Add, subtract and multiply polynomials fluently | Framework v4 Table A36 p.187 | 56% (68) | `P.eqx.coef-spr`, `P.eqx.combine`, `P.eqx.expand`, `P.eqx.multivar`, `P.eqx.structure-spr` |

## P.B. Nonlinear equations in one variable and systems of equations in two variables (`P.nle`), 179 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Solve quadratic equations given in many forms | Framework v4 Table A36 p.187 | 18% (33) | `P.nle.quad-solve` |
| Solve absolute value, simple rational and radical equations | Framework v4 Table A36 p.187 | 14% (25) | `P.nle.abs`, `P.nle.radical`; in progress: `P.nle.rational-extraneous`, `P.nle.rational-solve` |
| Solve polynomial equations written in factored form | Framework v4 Table A36 p.187 | 4% (7) | in progress: `P.nle.factored`, `P.nle.factored-sum` |
| Solve a system of one linear and one nonlinear equation | Framework v4 Table A36 p.187 | 18% (32) | `P.nle.system` |
| Decide when a quadratic has no, one or two real solutions | Framework v4 Table A36 p.187 | 15% (26) | `P.nle.discriminant`, `P.nle.param` |
| Relate the solutions of a linear-nonlinear system to its graphs | Framework v4 Table A36 p.187 | 12% (21) | `P.nle.graph`, `P.nle.param` |
| Solve a formula for one variable in terms of the others | Framework v4 Table A36 p.188 | 21% (37) | `P.eqx.literal` |
| Solve quadratics where the quadratic formula or completing the square is the efficient route | Framework v4 Table A36 p.188 | 3% (6) | **GAP** |

Official question types in this skill with no template yet (share of skill): rational-eq 4% (in progress); poly-factored 4% (in progress); quad-formula-form 3%

## P.C. Nonlinear functions (`P.nlf`), 284 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Build and use quadratic or exponential functions in context | Framework v4 Table A36 p.188 | 14% (39) | **GAP** |
| Pick or write the quadratic or exponential model for a relationship | Framework v4 Table A36 p.188 | 21% (61) | `P.nlf.exp-words` |
| Interpret an input/output pair, intercept or initial value of the model | Framework v4 Table A36 p.188 | 14% (40) | `P.nlf.exp-model`, `P.nlf.interpret` |
| Interpret a constant, factor or term of the model | Framework v4 Table A36 p.188 | 19% (54) | `P.nlf.exp-model`, `P.nlf.exp-words`, `P.nlf.interpret` |
| Interpret a point on the graph in context | Framework v4 Table A36 p.188 | 19% (53) | `P.nlf.exp-model`, `P.nlf.interpret` |
| Interpret other parts of the graph in context (intervals, maximum) | Framework v4 Table A36 p.188 | 5% (13) | **GAP** |
| Connect table/rule/graph of an untransformed quadratic or exponential (no context) | Framework v4 Table A36 p.188 | 13% (36) | `P.nlf.graph-exp`, `P.nlf.graph-parabola` |
| Connect table/rule/graph of a polynomial, simple rational, or transformed quadratic/exponential (no context) | Framework v4 Table A36 p.188 | 9% (26) | `P.nlf.graph-parabola`, `P.nlf.shift`; in progress: `P.nlf.graph-transform`, `P.nlf.poly-graph`, `P.nlf.rational-graph` |
| Same connections in context (untransformed, transformed, polynomial or rational) | Framework v4 Table A36 p.189 | 5% (13) | **GAP** |
| Choose the form of a quadratic that shows a key feature | Framework v4 Table A36 p.189 | 4% (10) | in progress: `P.nlf.form-exp`, `P.nlf.form-quad` |
| Choose the form of an exponential that shows a key feature | Framework v4 Table A36 p.189 | 8% (24) | `P.nlf.exp-words`; in progress: `P.nlf.form-exp`, `P.nlf.form-quad` |
| Zeros are x-intercepts and f(0) is the y-intercept; read features from the rule | Framework v4 Table A36 p.189 | 17% (48) | `P.nlf.intercepts`, `P.nlf.sqrt-sign`, `P.nlf.structure`, `P.nlf.vertex`; in progress: `P.nlf.graph-transform`, `P.nlf.poly-graph`, `P.nlf.rational-graph` |
| Evaluate a nonlinear function; for a quadratic, find the input for an output | Framework v4 Table A36 p.189 | 13% (36) | `P.nlf.evaluate`, `P.nlf.exp-spr` |
| For exponential, polynomial, radical and rational functions, find the input for an output | Framework v4 Table A36 p.189 | 2% (6) | **GAP** |

Official question types in this skill with no template yet (share of skill): quad-model-context 11%; graph-context 5%; form-feature 4% (in progress); exp-context-value 3%; poly-zeros-factors 3% (in progress); input-for-output 2%

## Q.A. Ratios, rates, proportional relationships, and units (`Q.rat`), 107 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Use proportional relationships, ratios and rates in context (incl. scale drawings) | Framework v4 Table A37 p.190 | 48% (51) | `Q.rat.proportion`, `Q.rat.rate`, `Q.rat.ratio-mcq` |
| Work with derived units (products such as kWh, quotients such as density) | Framework v4 Table A37 p.190 | 15% (16) | `Q.rat.proportion`, `Q.rat.ratio-mcq` |
| One-step unit conversion | Framework v4 Table A37 p.190 | 17% (18) | `Q.rat.convert`, `Q.rat.convert-spr` |
| Multistep or squared/cubed unit conversion | Framework v4 Table A37 p.190 | 21% (22) | `Q.rat.convert`, `Q.rat.convert-spr` |
| Scale one quantity of a proportion and the other scales by the same factor | Framework v4 Table A37 p.190 | 30% (32) | `Q.rat.proportion`, `Q.rat.rate`, `Q.rat.ratio-mcq` |

## Q.B. Percentages (`Q.pct`), 93 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Percent problems: discounts, interest, taxes, tips | Framework v4 Table A37 p.190 | 54% (50) | `Q.pct.change`, `Q.pct.of`, `Q.pct.reverse` |
| Percent increase and decrease, including chains of changes | Framework v4 Table A37 p.190 | 32% (30) | `Q.pct.change`, `Q.pct.of`, `Q.pct.reverse`, `Q.pct.weighted` |
| Percent change <-> growth factor (5% <-> 1.05), including 100% and more | Framework v4 Table A37 p.190 | 27% (25) | `Q.pct.of`, `Q.pct.reverse` |

Official question types in this skill with no template yet (share of skill): table-graph 6%

## Q.C. One-variable data: Distributions and measures of center and spread (`Q.one`), 92 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Read frequency tables, histograms, dot plots and box plots | Framework v4 Table A37 p.191 | 40% (37) | `Q.one.read`; in progress: `Q.one.boxplot`, `Q.one.boxplot-compare`, `Q.one.boxplot-match`, `Q.one.hist-compare`, `Q.one.histogram` |
| Compute, compare and interpret mean, median and range | Framework v4 Table A37 p.191 | 43% (40) | `Q.one.compare`, `Q.one.mean-spr`, `Q.one.read` |
| Compare distributions with different means and the same standard deviation | Framework v4 Table A37 p.191 | 14% (13) | `Q.one.compare2`, `Q.one.effect` |
| Compare distributions with different standard deviations | Framework v4 Table A37 p.191 | 4% (4) | `Q.one.effect` |
| Effect of outliers on mean and median | Framework v4 Table A37 p.191 | 10% (9) | `Q.one.compare2`, `Q.one.effect` |

Official question types in this skill with no template yet (share of skill): histogram-boxplot 9% (in progress)

## Q.D. Two-variable data: Models and scatterplots (`Q.two`), 79 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Analyze a scatterplot without predicting | Framework v4 Table A37 p.191 | 25% (20) | `Q.two.above-line`, `Q.two.interpret` |
| Use a scatterplot to make predictions | Framework v4 Table A37 p.191 | 15% (12) | `Q.two.fit-eq`, `Q.two.predict` |
| Fit linear models to scatterplot data | Framework v4 Table A37 p.191 | 34% (27) | `Q.two.fit-eq`, `Q.two.modified`, `Q.two.slope-est` |
| Fit quadratic and exponential models to scatterplot data | Framework v4 Table A37 p.191 | 6% (5) | in progress: `Q.two.curve-predict`, `Q.two.exp-fit`, `Q.two.model-type`, `Q.two.quad-fit` |
| Read and interpret graphs that model a relationship | Framework v4 Table A37 p.191 | 24% (19) | `Q.two.avg-rate` |
| Compare linear and exponential growth | Framework v4 Table A37 p.191 | 14% (11) | `Q.two.growth` |

Official question types in this skill with no template yet (share of skill): read-graph 19%; nonlinear-fit 6% (in progress)

## Q.E. Probability and conditional probability (`Q.prob`), 52 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Probability and conditional probability from a frequency display, two-way table, area model or description | Framework v4 Table A37 p.191 | 88% (46) | `Q.prob.cond-mcq`, `Q.prob.given`, `Q.prob.groups`, `Q.prob.integer-set`, `Q.prob.simple`; in progress: `Q.prob.area-model` |
| Infrequently: given a probability, find an unknown count | Framework v4 Table A37 p.191 | 12% (6) | `Q.prob.groups`, `Q.prob.simple` |

## Q.F. Inference from sample statistics and margin of error (`Q.inf`), 29 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Use a sample mean or proportion to estimate the population value | Framework v4 Table A37 p.192 | 34% (10) | `Q.inf.estimate`, `Q.inf.parcels`, `Q.inf.table-spr` |
| Interpret margin of error; larger samples generally give smaller margins | Framework v4 Table A37 p.192 | 66% (19) | `Q.inf.moe` |

## Q.G. Evaluating statistical claims: Observational studies and experiments (`Q.stat`), 12 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Which population a random-sample result extends to; whether a study supports a causal claim | Framework v4 Table A37 p.192 | 50% (6) | `Q.stat.generalize` |
| Why random assignment supports causal conclusions | Framework v4 Table A37 p.192 | 0% (0) | **GAP** |
| Sampling methods, and why results extend only to the population sampled | Framework v4 Table A37 p.192 | 100% (12) | `Q.stat.claims`, `Q.stat.generalize` |

## S.A. Area and volume (`S.av`), 118 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Area or perimeter of a figure or an object modeled by one | Framework v4 Table A38 p.193 | 45% (53) | `S.av.composite`, `S.av.rect-tri`, `S.circ.measure` |
| Surface area or volume of a solid from given measurements | Framework v4 Table A38 p.193 | 34% (40) | `S.av.prism`, `S.av.round`, `S.av.solid-sa` |
| Scale factor k: lengths x k, areas x k^2, volumes x k^3 | Framework v4 Table A38 p.193 | 21% (25) | `S.av.scale`, `S.av.similar-solid` |
| Choose the right area formula and compute | Framework v4 Table A38 p.193 | 27% (32) | `S.av.rect-tri`, `S.circ.measure` |
| Choose the right surface-area or volume formula and compute | Framework v4 Table A38 p.193 | 34% (40) | `S.av.prism`, `S.av.round`, `S.av.solid-sa` |

## S.B. Lines, angles, and triangles (`S.lat`), 109 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Use congruent and similar triangles to solve problems | Framework v4 Table A38 p.193 | 34% (37) | `S.lat.bowtie`, `S.lat.dilate-angle`, `S.lat.similar` |
| Decide which statements are needed to prove a relationship | Framework v4 Table A38 p.193 | 11% (12) | `S.lat.sufficient` |
| Scaling by k multiplies lengths by k and keeps angles | Framework v4 Table A38 p.193 | 14% (15) | `S.lat.dilate-angle` |
| Triangle angle sum | Framework v4 Table A38 p.193 | 23% (25) | `S.lat.angle-spr`, `S.lat.tri-sum` |
| Vertical angles; angles where a transversal crosses parallel lines | Framework v4 Table A38 p.193 | 32% (35) | `S.lat.angle-spr`, `S.lat.parallel` |

## S.C. Right triangles and trigonometry (`S.trig`), 73 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Pythagorean theorem in context | Framework v4 Table A38 p.194 | 32% (23) | `S.trig.between`, `S.trig.pyth` |
| Special right triangles | Framework v4 Table A38 p.194 | 19% (14) | `S.trig.special` |
| Right-triangle trigonometry | Framework v4 Table A38 p.194 | 29% (21) | `S.trig.ratio`, `S.trig.spr` |
| Similar triangles give equal sine, cosine and tangent | Framework v4 Table A38 p.194 | 10% (7) | `S.trig.ratio`, `S.trig.spr` |
| Sine and cosine of complementary angles | Framework v4 Table A38 p.194 | 11% (8) | `S.trig.cofunction-rad`, `S.trig.ratio`, `S.trig.spr` |

Official question types in this skill with no template yet (share of skill): multi-figure 5%

## S.D. Circles (`S.circ`), 67 official items

| Framework v4 testing point (our paraphrase) | source | official share | satori templates |
|---|---|---|---|
| Circle facts: radii, diameters, tangents, angles, arc length, sector area | Framework v4 Table A38 p.194 | 25% (17) | `S.circ.arc`, `S.circ.spr`; in progress: `S.circ.tangent-angle`, `S.circ.tangent-length`, `S.circ.tangent-line` |
| Radian measure and unit-circle trigonometry | Framework v4 Table A38 p.194 | 19% (13) | `S.circ.spr`, `S.circ.unit-trig`, `S.trig.spr` |
| Write the equation of a circle in the xy-plane | Framework v4 Table A38 p.194 | 25% (17) | `S.circ.equation`, `S.circ.spr` |
| How a change to the equation moves/resizes the circle, and the reverse | Framework v4 Table A38 p.194 | 37% (25) | `S.circ.equation`, `S.circ.spr` |
| Points satisfying (x-h)^2 + (y-k)^2 = r^2 form the circle | Framework v4 Table A38 p.194 | 19% (13) | `S.circ.equation`, `S.circ.point-on`, `S.circ.spr` |
| Convert between degrees and radians | Framework v4 Table A38 p.194 | 12% (8) | `S.circ.spr`, `S.trig.spr` |
| Complete the square in a circle equation; distance formula | Framework v4 Table A38 p.194 | 18% (12) | `S.circ.equation`, `S.circ.param`, `S.circ.point-on`, `S.circ.spr` |

Official question types in this skill with no template yet (share of skill): tangent 6% (in progress)

## Templates with no official counterpart

`Q.stat.design`

Filed under a different official skill than the bank uses: `P.eqx.literal`; `S.circ.measure`; `S.trig.spr` (see the private gap report for details).

## Off-test check

No template generates complex numbers, logarithms, matrices, sequences beyond the exponential-model context, or the laws of sines/cosines; none of these appear in Tables A35-A38.
