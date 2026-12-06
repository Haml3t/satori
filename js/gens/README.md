# Generator templates

One file per skill: `js/gens/<skill id>.js` (e.g. `H.lin1.js`), default-exporting an array of templates.
All code is deterministic: same seed -> same question. No AI anywhere.

```js
export default [{
  id: "H.lin1.solve-basic",      // unique, <skill>.<slug>
  skill: "H.lin1",
  fmt: "mcq",                    // "mcq" | "spr" (student-produced response)
  diffs: ["E", "M"],             // difficulties this template can produce
  tags: ["solve-for-x"],         // topic tags
  gen(r, diff) {                 // r = seeded rng (js/rng.js): r.int, r.pick, r.nonzero, r.shuffle
    return {
      stem: "If $3x + 5 = 20$, what is the value of $x$?",   // HTML; math in $...$ (KaTeX)
      passage: "",                                              // optional context/table HTML
      // mcq: 4 choices + index of right one. Build wrong choices from named mistakes:
      choices: ["5", "-5", "25/3", "15"], answer: 0,
      mistakes: { 1: "sign error", 2: "added instead of subtracted", 3: "stopped early" },
      // spr: accepted answers as strings; checker accepts equivalent fractions/decimals
      // accepted: ["5"],
      expl: "Subtract 5 from both sides: $3x = 15$. Divide by 3: $x = 5$.",
      steps: ["Subtract 5 from both sides", "Divide both sides by 3"],   // steps the tutor wants shown
      value: 5,                   // numeric answer, used by the test harness to double-check
    };
  },
}];
```

Rules checked by `node tools/test_gens.mjs` (1000 seeds per template x difficulty):
exactly 4 distinct choices, answer index valid, no NaN/Infinity/"undefined" in text,
`value` matches the marked choice (or an accepted SPR answer), KaTeX renders the stem.
Use `$...$` for inline math and `<table>` for tables. Fractions: `\frac{a}{b}`.
