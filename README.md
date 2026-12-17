# SATori

Free, open-source SAT math practice. Static web app (no build step, no server): open `index.html` via any web server.

Built by David Sugarman, SAT tutor: https://davidsugarman.nyc/tutoring/?src=github

- **Question generators** (`js/gens/`): deterministic templates per official SAT skill. Same seed, same question. Wrong choices come from named mistakes, so a wrong pick says which mistake was made.
- **Diagnostic / full section**: two adaptive 22-question modules (35 min each), Bluebook-style screen: timer, mark for review, answer eliminator, Desmos calculator, reference sheet, question navigator.
- **Scratch pad**: stylus/mouse ink (pressure, palm rejection) or typed lines; counts written steps vs. the steps each template expects.
- **Confidence marks**: Sure / Educated guess / Weak guess. Confident errors (Sure + wrong) cost the most.
- **Student model** (`js/model.js`): per-skill Elo ratings, rolling step accuracy with a skip-steps unlock, guess calibration, focus-set priorities. No AI.
- **Results review**: every question with your answer, confidence, steps and a step-by-step solution. **+ More of this later** on a question flags its problem type: new versions of it come back in your Recommended sets and Mixed reviews (about 3 of 10 questions) until you get 3 in a row right and marked Sure; the dashboard's *Flagged for more practice* list has Undo and *Practice these*. A linked tutor can flag types too (`docs/parent-mode.md`).
- Progress stays in the browser (export/import as JSON).

Tests: `node tools/test_gens.mjs 1000` (generator QA), `node tools/e2e.cjs` (headless browser run).
Bank: `bank/opensat.json` is imported from the OpenSAT database (commercial use allowed by its license); items are unreviewed.

## License
- Code: MIT (see `LICENSE`).
- Generated questions and original question templates (`js/gens/`): CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
- `bank/opensat.json`: from the OpenSAT database, under OpenSAT's own terms (database use, including commercial, allowed). Not covered by the licenses above.
- Bundled libraries keep their own licenses: KaTeX (MIT), math.js (Apache-2.0).
