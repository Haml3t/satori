// Shared helper for "I / II / III" (Roman-numeral statement) MCQs. Not a skill file (index.js only loads
// js/gens/<skill id>.js), imported by Q.* and S.* templates.
// truth[i] = whether statement i is correct (2 or 3 statements).
// why[i] = [label if a student wrongly INCLUDES statement i (it is false), label if a student wrongly LEAVES IT OUT (it is true)].
// Every other subset of statements becomes a named trap; the factory shows 3 per item.
const NUM = ["I", "II", "III"];
export function romanName(sel) {
  const r = NUM.filter((_, i) => sel[i]);
  if (sel.length === 2) return !r.length ? "Neither I nor II" : r.length === 2 ? "I and II" : `${r[0]} only`;
  if (!r.length) return "None of them";
  if (r.length === 3) return "I, II, and III";
  return r.length === 1 ? `${r[0]} only` : `${r[0]} and ${r[1]} only`;
}
export function romanMcq(truth, why) {
  const n = truth.length, right = romanName(truth), wrong = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    const sel = truth.map((_, i) => !!((mask >> i) & 1));
    if (sel.every((v, i) => v === truth[i])) continue;
    const labs = sel.map((v, i) => (v === truth[i] ? null : v ? `${NUM[i]}: ${why[i][0]}` : `${NUM[i]}: ${why[i][1]}`)).filter(Boolean);
    wrong.push([romanName(sel), labs.join("; ")]);
  }
  return { choices: [right, ...wrong.map((w) => w[0])], answer: 0, mistakes: Object.fromEntries(wrong.map((w, i) => [i + 1, w[1]])), value: right };
}
// Statement list as HTML lines under the stem
export const romanList = (stmts) => stmts.map((s, i) => `<br>${NUM[i]}. ${s}`).join("");
