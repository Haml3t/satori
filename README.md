# satori

Free, open-source SAT math practice. Static web app (no build step, no server): open `index.html` via any web server.

- **Question generators** (`js/gens/`): deterministic templates per official SAT skill. Same seed, same question. Wrong choices come from named mistakes, so a wrong pick says which mistake was made.
- **Diagnostic / full section**: two adaptive 22-question modules (35 min each), Bluebook-style screen: timer, mark for review, answer eliminator, Desmos calculator, reference sheet, question navigator.
- **Scratch pad**: stylus/mouse ink (pressure, palm rejection) or typed lines; counts written steps vs. the steps each template expects.
- **Confidence marks**: Sure / Educated guess / Weak guess. Confident errors (Sure + wrong) cost the most.
- **Student model** (`js/model.js`): per-skill Elo ratings, rolling step accuracy with a skip-steps unlock, guess calibration, focus-set priorities. No AI.
- Progress stays in the browser (export/import as JSON).

Tests: `node tools/test_gens.mjs 1000` (generator QA), `node tools/e2e.cjs` (headless browser run).
Bank: `bank/opensat.json` is imported from the OpenSAT database (commercial use allowed by its license); items are unreviewed.
