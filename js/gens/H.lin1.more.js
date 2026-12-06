// H.lin1 coverage-gap template (imported by H.lin1.js): word problem -> choose the equation (official Hard
// hides the structure: a regular polygon's perimeter from a side expression, a total after a fixed number kept back).
import { m, distract, mcq, money } from "./lib.js";

export default [
{
  id: "H.lin1.choose", skill: "H.lin1", fmt: "mcq", diffs: ["M", "H"], tags: ["modeling", "word-problem", "choose-equation"],
  gen(r, d) {
    if (d === "M") {
      // each of n items costs p, plus a one-time fee F, total T: which equation finds n?
      const p = r.int(12, 45), F = r.int(3, 12) * 5, n = r.int(3, 15), T = F + p * n;
      const right = `${p}n + ${F} = ${T}`;
      const wrong = distract(right, [[`${F}n + ${p} = ${T}`, "swapped the price and the fee"], [`${p + F}n = ${T}`, "charged the fee for every item"], [`${p}n - ${F} = ${T}`, "subtracted the fee"],
        [`${p}n = ${T} + ${F}`, "added the fee to the total"], [`\\frac{n}{${p}} + ${F} = ${T}`, "divided by the price"], [`${p}(n + ${F}) = ${T}`, "multiplied the fee by the price"]], (z) => z);
      return { stem: `A chef buys ${m("n")} frying pans that cost ${money(p)} each and pays a one-time delivery fee of ${money(F)}. The total cost is ${money(T)}. Which equation represents this situation?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Pans cost ${m(`${p}n`)}; add the fee once: ${m(right)}.`, steps: ["Price times count", "Add the one-time fee", "Set equal to the total"], value: m(right) };
    }
    // H: regular polygon with N sides, each side (x + c) units (or a x - c), perimeter P: which equation?
    const N = r.pick([5, 6, 8, 9, 10, 12, 15, 20, 30]), a = r.pick([1, 2, 3]), c = r.int(2, 9), x = r.int(c + 1, 20), side = a * x + c, P = N * side;
    const sideTex = `${a === 1 ? "" : a}x + ${c}`;
    const right = `${N}(${sideTex}) = ${P}`;
    const wrong = distract(right, [[`${N * a}x + ${c} = ${P}`, "multiplied only the x-term by the number of sides"], [`${sideTex} = ${N}(${P})`, "multiplied the perimeter instead of the side"],
      [`${N} + ${sideTex} = ${P}`, "added the number of sides"], [`\\frac{${sideTex}}{${N}} = ${P}`, "divided the side by the number of sides"], [`${N - 1}(${sideTex}) = ${P}`, "counted one fewer side"], [`${2 * N}(${sideTex}) = ${P}`, "doubled, as for a rectangle's perimeter"]], (z) => z);
    return { stem: `Each side of a regular polygon with ${N} sides has a length of ${m(sideTex)} centimeters. The perimeter of the polygon is ${P} centimeters. Which equation represents this situation?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `A regular polygon has ${N} equal sides, so the perimeter is ${N} times one side: ${m(right)}.`,
      steps: ["All sides of a regular polygon are equal", "Perimeter = number of sides × side length", "Set equal to the given perimeter"], value: m(right) };
  },
},
];
