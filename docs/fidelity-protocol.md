# SAT fidelity protocol

Goal: every question SATori uses in a test, and every difficulty label it shows, matches the current digital SAT
Math section as closely as we can measure. Nothing counts as "SAT-like" because it looks right to one reader. It
counts when it passes these checks, which are recorded and can be rerun.

The reference is the official College Board material only:
- **Blueprint**: the Assessment Framework for the Digital SAT Suite (Math section specifications) and CB's
  "The Math Section: Overview" page: 44 questions in two modules; Algebra 13-15, Advanced Math 13-15,
  Problem-Solving and Data Analysis 5-7, Geometry and Trigonometry 5-7; about 75% four-option multiple choice and
  25% student-produced response (SPR); about 30% of questions in context; each module ordered easiest to hardest.
- **Difficulty**: the official SAT Suite Question Bank (2,095 Math questions, each labeled Easy/Medium/Hard by
  College Board, with a score band 1-7). A stratified sample of 540 (up to 10 per skill and difficulty) is kept
  privately for comparison. Official question text is never published or shipped in the app.
- **Real students**: once enough answers come in, response data overrides everything above.

## Step 1. Blueprint test (automated, every change)
`node tools/test_blueprint.mjs [modules]` builds diagnostic modules and fails if any module breaks the blueprint,
scaled to our 22-question module: domains 6-8 / 6-8 / 2-4 / 2-4, SPR 4-7, ordered easy to hard, generated items
only. Context share is checked against the share the same detector finds on the official sample (aggregate,
tolerance 0.08), because the context detector is a heuristic.

## Step 2. Difficulty anchoring (every template x difficulty, every OpenSAT item used)
1. **Automated candidates**: `node tools/anchor.mjs` describes each item by the same features (word count, context,
   number sizes, fractions/decimals/negatives/radicals/pi/powers, number of variables, figure/table, SPR, solution
   steps), finds the 5 nearest official items of the same skill, records their question ids and CB labels, and
   predicts a label. It first tests itself on the official sample (leave-one-out). Output stays private:
   `satori-private/fidelity/anchors.json` and `anchor-report.md`.
2. **Manual anchor** (needed because the automated match is weak, see Status): for each template x difficulty,
   a reviewer compares 3 generated instances side by side with the official items of the same skill and label,
   on: number of steps, kind of numbers, context, figure/table use, what makes the trap answers tempting, and
   whether the key idea is the same one CB tests at that level. The verdict (keep / relabel to X / rewrite) and
   the official ids compared are recorded in `satori-private/fidelity/anchor-manual.tsv`, one row per cell.
3. A label counts as **verified** only with a manual row. Until then it is **unverified**.
4. OpenSAT items: same procedure. They stay out of tests until anchored; practice sets may use them.

## Step 3. Blind check
`node tools/blind_sheet.mjs [perCell] [seed]` mixes one generated and one official item per skill and difficulty
(114 items at perCell=1), unlabeled and shuffled, with a private answer key. A rater marks each item official or
generated, and E/M/H. Pass: the rater can't tell generated from official much better than chance (at most 65% right),
and labels on generated items agree with the rater as often as labels on official items do. Templates that get
spotted or mislabeled go back to step 2.

## Step 4. Calibration from real answers
Each item already starts with a rating from its label (E -1, M 0, H +1). Once a template x difficulty has about 30
answers from at least 2 students, fit its difficulty from the answers (with student ability) and relabel cells that
drift by more than half a level. Re-anchor official-item difficulty with students who also take Bluebook tests.

## Status (2026-12-06)
- Step 1: SPR share 0.250, domain shares 0.364/0.364/0.136/0.136 over 200 modules. 1 module of 200 had 8 SPR
  (limit 7). Context share 0.255 vs 0.370 on the official sample with the same detector: generated tests have
  too few word problems.
- Step 2, automated: on the official sample the features predict the CB label exactly 41% of the time (chance
  about 33%), within one level 92%, and they pull almost everything toward Medium. That is too weak to label items
  on its own; it is used to pick comparison items for the manual pass. For what it's worth, it puts 80 of 184
  template cells easier than labeled and 27 harder, and it puts most original OpenSAT "Hard" items at official
  Medium (106 of 126), not Easy. The earlier note "OpenSAT Hard is roughly official Easy" was a reading judgment
  and is withdrawn until the manual pass is done.
- Step 2, manual: not started. Step 3: sheet generated, not yet rated. Step 4: waiting for answers.
