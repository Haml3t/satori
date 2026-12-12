// Linear inequalities. Survey patterns: budget/capacity "maximum number" (E/M, often SPR);
// translate "at least / no more than" into an inequality; "x is at most k less than c times y";
// point/table satisfies inequality (M); constant from solution set (H).
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, money, num } from "./lib.js";
import more from "./H.ineq.more.js";
import { H_INEQ } from "./gaps3-hp.js";

import { H4_INEQ } from "./gaps4-h.js";
export default [
{
  id: "H.ineq.budget", skill: "H.ineq", fmt: "spr", diffs: ["E", "M", "H"], tags: ["word-problem", "maximum"],
  gen(r, d) {
    if (d === "E") {
      const fee = r.int(1, 6) * 5, rate = r.pick([20, 25, 30, 40, 50, 60]), n = r.int(3, 8), budget = fee + rate * n + r.int(0, rate - 1);
      return { stem: `A boat rental costs ${money(rate)} per hour, plus a one-time safety course fee of ${money(fee)}. Keisha has a budget of ${money(budget)} for the rental. The boat is rented only in whole hours. What is the greatest number of hours Keisha can rent it without going over budget?`,
        accepted: [String(n)], value: n, expl: `${m(`${fee} + ${rate}h \\le ${budget}`)}, so ${m(`h \\le ${((budget - fee) / rate).toFixed(2)}`)}; the largest whole number is ${n}.`,
        steps: ["Write the inequality", "Solve for h", "Round down to a whole number"] };
    }
    if (d === "M") {
      const trailer = r.int(3, 9) * 100, box = r.pick([60, 75, 80, 120, 150]), n = r.int(12, 40), cap = trailer + box * n + r.int(0, box - 1);
      return { stem: `A pickup is rated to pull at most ${num(cap)} pounds, counting both its trailer and everything loaded on it. The empty trailer weighs ${trailer} pounds, and every box loaded on it weighs ${box} pounds. What is the greatest number of boxes that can be loaded without going over the rating?`,
        accepted: [String(n)], value: n, expl: `${m(`${trailer} + ${box}b \\le ${cap}`)} gives ${m(`b \\le ${((cap - trailer) / box).toFixed(2)}`)}, so at most ${n} boxes.`,
        steps: ["Write the inequality", "Solve for the number of boxes", "Round down"] };
    }
    const k = r.int(2, 6), c = r.int(2, 20), y = r.nonzero(-6, 8), x = k * y - c;
    return { stem: `The value of ${m("x")} can be no more than ${k} times ${m("y")}, minus ${c}. When ${m(`y = ${y}`)}, what is the largest value ${m("x")} can have?`,
      accepted: [String(x)], value: x, expl: `${m(`x \\le ${k}y - ${c}`)}. With ${m(`y = ${y}`)}: ${m(`x \\le ${x}`)}.`,
      steps: ["Translate the words into an inequality", "Substitute y", "Read off the greatest x"] };
  },
},
{
  id: "H.ineq.translate", skill: "H.ineq", fmt: "mcq", diffs: ["E", "M"], tags: ["translate", "word-problem"],
  gen(r, d) {
    if (d === "E") {
      const lo = r.int(15, 40), hi = lo + r.int(10, 40);
      const right = m(`${lo} \\le x \\le ${hi}`);
      return { stem: `On one stretch of highway, a delivery van must drive no slower than ${lo} miles per hour and no faster than ${hi} miles per hour. If ${m("x")} is the van's speed, in miles per hour, on that stretch, which inequality describes the allowed speeds?`,
        ...mcq(right, distract(right, [[m(`${lo} < x < ${hi}`), "used strict inequalities for 'at least'/'no more than'"], [m(`x \\le ${lo}`), "read 'at least' as 'at most'"], [m(`${lo} \\le x`), "used only the lower limit"],
          [m(`x \\ge ${hi}`), "read 'no more than' as 'at least'"], [m(`x \\le ${lo} \\text{ or } x \\ge ${hi}`), "described speeds outside the range"], [m(`${lo} \\le x < ${hi}`), "made 'no more than' strict"], [m(`x \\le ${hi - lo}`), "used the width of the range"]], (z) => z)),
        expl: `"At least ${lo}" is ${m(`x \\ge ${lo}`)}; "no more than ${hi}" is ${m(`x \\le ${hi}`)}.`, steps: ["Translate each phrase", "Combine"], value: right };
    }
    const fee = r.int(2, 8) * 5; let rate = r.int(5, 20); if (rate === fee) rate += 1; const max = fee + rate * r.int(4, 10);
    const right = m(`${fee} + ${rate}t \\le ${max}`);
    return { stem: `Renting a kayak costs ${money(rate)} for each hour plus a ${money(fee)} fee that is paid once. Jordan will rent a kayak for ${m("t")} hours and will not spend more than ${money(max)}. Which inequality describes this situation?`,
      ...mcq(right, distract(right, [[m(`${fee} + ${rate}t \\ge ${max}`), "reversed the inequality for 'maximum'"], [m(`${rate} + ${fee}t \\le ${max}`), "swapped the fee and the rate"], [m(`${fee + rate}t \\le ${max}`), "multiplied the fee by t"],
        [m(`${fee} + ${rate}t < ${max}`), "made 'maximum' strict"], [m(`${rate}t \\le ${max}`), "left out the service fee"], [m(`${fee} + ${rate}t \\le ${max - fee}`), "subtracted the fee from the budget and kept it on the left"], [m(`${rate}t - ${fee} \\le ${max}`), "subtracted the fee instead of adding it"]], (z) => z)),
      expl: `Cost ${m(`= ${fee} + ${rate}t`)}, and "maximum of ${max}" means ${m(`\\le ${max}`)}.`, steps: ["Write the cost expression", "Choose the inequality direction"], value: right };
  },
},
{
  id: "H.ineq.point", skill: "H.ineq", fmt: "mcq", diffs: ["M"], tags: ["xy-plane", "check-a-point"],
  gen(r) {
    const a = r.nonzero(-5, 5), b = r.nonzero(-8, 8), op = r.pick(["<", ">"]);
    const ok = (x, y) => (op === "<" ? y < a * x + b : y > a * x + b);
    // one solution point; wrong points built from named mistakes (all checked to be non-solutions)
    const good = []; let tries = 0;
    while (!good.length && tries++ < 400) { const p = [r.int(-6, 6), r.int(-12, 12)]; if (ok(...p) && a * p[0] + b !== p[1]) good.push(p); }
    const pts = [], seen = new Set([good[0].join()]);
    const used = new Set();
    const add = (x, y, why) => { if (ok(x, y) || seen.has(`${x},${y}`) || used.has(why)) return false; used.add(why); seen.add(`${x},${y}`); pts.push([x, y, 0, why]); return true; };
    const cmp = (y, v) => (op === "<" ? y < v : y > v);
    // a point that a student making mistake `bad` would accept, but that fails the real inequality
    const trap = (bad, why) => { const x0 = r.int(0, 12); for (let tx = 0; tx < 13; tx++) { const x = ((x0 + tx) % 13) - 6; for (let k = 1; k <= 12; k++) for (const y of [a * x + b + k, a * x + b - k]) if (bad(x, y) && !ok(x, y) && Math.abs(y) <= 40 && add(x, y, why)) return; } };
    for (let i = 0; i < 1; i++) {
      const x = r.int(-6, 6); add(x, a * x + b, "a point on the boundary line doesn't satisfy a strict inequality");
      trap((x, y) => cmp(y, a * x - b), "used the wrong sign on the intercept");
      trap((x, y) => cmp(y, -a * x + b), "used the wrong sign on the slope");
      trap((x, y) => !cmp(y, a * x + b) && y !== a * x + b, "reversed the inequality direction");
      trap((x, y) => cmp(x, a * y + b), "swapped x and y when substituting");
      trap((x, y) => cmp(y, a * -x + b), "dropped the negative sign of x when substituting");
      trap((x, y) => cmp(y, a * x), "ignored the constant term");
      trap((x, y) => cmp(y, a + x + b), "added the slope instead of multiplying");
    }
    const right = m(`(${good[0][0]}, ${good[0][1]})`);
    return { stem: `${m(`y ${op} ${lin(a, b)}`)}<br>Which of the following points ${m("(x, y)")} satisfies the inequality above?`,
      ...mcq(right, pts.map((p) => [m(`(${p[0]}, ${p[1]})`), p[3]])),
      expl: `Substitute each point. For ${right}: ${m(`${good[0][1]} ${op} ${a}(${good[0][0]}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${a * good[0][0] + b}`)} is true.`,
      steps: ["Substitute the point", "Check the inequality"], value: right };
  },
},
{
  id: "H.ineq.constant", skill: "H.ineq", fmt: "spr", diffs: ["H"], tags: ["constant", "solution-set"],
  gen(r) {
    // ax - c <= e has solutions x >= -s  (a negative). greatest a?  ax <= e + c  ; a<0: x >= (e+c)/a = -s -> a = -(e+c)/s
    const s = r.int(2, 12), q = r.int(2, 9), a = -q, ec = q * s, c = r.int(5, 40), e = ec - c;
    const stem = r.pick([
      `${m(`ax - ${c} \\le ${e}`)}<br>In the inequality above, ${m("a")} is a constant. The solution set of the inequality is ${m(`x \\ge ${-s}`)}. What is the value of ${m("a")}?`,
      `For a constant ${m("a")}, the values of ${m("x")} that satisfy ${m(`ax - ${c} \\le ${e}`)} are exactly the values with ${m(`x \\ge ${-s}`)}. What is ${m("a")}?`,
      `${m(`ax - ${c} \\le ${e}`)}<br>Every solution of the inequality above, where ${m("a")} is a constant, satisfies ${m(`x \\ge ${-s}`)}, and every value ${m(`x \\ge ${-s}`)} is a solution. What is the value of ${m("a")}?`,
    ]);
    return { stem,
      accepted: [String(a)], value: a,
      expl: `${m(`ax \\le ${ec}`)}. The direction flips to ${m("\\ge")}, so ${m("a")} is negative and ${m(`x \\ge \\frac{${ec}}{a} = ${-s}`)}, so ${m(`a = ${a}`)}.`,
      steps: ["Isolate the ax term", "Note the direction flip means a < 0", "Match the boundary value"] };
  },
},
...more,
...H_INEQ,
...H4_INEQ,
];
