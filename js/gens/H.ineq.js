// Linear inequalities. Survey patterns: budget/capacity "maximum number" (E/M, often SPR);
// translate "at least / no more than" into an inequality; "x is at most k less than c times y";
// point/table satisfies inequality (M); constant from solution set (H).
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, money, num } from "./lib.js";

export default [
{
  id: "H.ineq.budget", skill: "H.ineq", fmt: "spr", diffs: ["E", "M", "H"], tags: ["word-problem", "maximum"],
  gen(r, d) {
    if (d === "E") {
      const fee = r.int(1, 6) * 5, rate = r.pick([20, 25, 30, 40, 50, 60]), n = r.int(3, 8), budget = fee + rate * n + r.int(0, rate - 1);
      return { stem: `A boat rental costs ${money(rate)} per hour, plus a one-time safety course fee of ${money(fee)}. Maria wants to spend no more than ${money(budget)}. If the boat can be rented only for a whole number of hours, what is the maximum number of hours Maria can rent the boat?`,
        accepted: [String(n)], value: n, expl: `${m(`${fee} + ${rate}h \\le ${budget}`)}, so ${m(`h \\le ${((budget - fee) / rate).toFixed(2)}`)}; the largest whole number is ${n}.`,
        steps: ["Write the inequality", "Solve for h", "Round down to a whole number"] };
    }
    if (d === "M") {
      const trailer = r.int(3, 9) * 100, box = r.pick([60, 75, 80, 120, 150]), n = r.int(12, 40), cap = trailer + box * n + r.int(0, box - 1);
      return { stem: `A truck can tow a trailer if the combined weight of the trailer and the boxes it contains is no more than ${num(cap)} pounds. What is the maximum number of boxes the truck can tow in a trailer that weighs ${trailer} pounds if each box weighs ${box} pounds?`,
        accepted: [String(n)], value: n, expl: `${m(`${trailer} + ${box}b \\le ${cap}`)} gives ${m(`b \\le ${((cap - trailer) / box).toFixed(2)}`)}, so at most ${n} boxes.`,
        steps: ["Write the inequality", "Solve for the number of boxes", "Round down"] };
    }
    const k = r.int(2, 6), c = r.int(2, 20), y = r.nonzero(-6, 8), x = k * y - c;
    return { stem: `A number ${m("x")} is at most ${c} less than ${k} times the value of ${m("y")}. If the value of ${m("y")} is ${m(y)}, what is the greatest possible value of ${m("x")}?`,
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
      return { stem: `A tow truck travels at a speed of at least ${lo} miles per hour but no more than ${hi} miles per hour on a section of road. Which inequality represents this situation, where ${m("x")} is the speed of the truck, in miles per hour?`,
        ...mcq(right, [[m(`${lo} < x < ${hi}`), "used strict inequalities for 'at least'/'no more than'"], [m(`x \\le ${lo}`), "read 'at least' as 'at most'"], [m(`${hi} \\le x \\le ${hi + lo}`), "added the bounds"]]),
        expl: `"At least ${lo}" is ${m(`x \\ge ${lo}`)}; "no more than ${hi}" is ${m(`x \\le ${hi}`)}.`, steps: ["Translate each phrase", "Combine"], value: right };
    }
    const fee = r.int(2, 8) * 5; let rate = r.int(5, 20); if (rate === fee) rate += 1; const max = fee + rate * r.int(4, 10);
    const right = m(`${fee} + ${rate}t \\le ${max}`);
    return { stem: `The total cost to rent a surfboard is a ${money(fee)} service fee plus ${money(rate)} per hour. A person rents a surfboard for ${m("t")} hours and intends to spend a maximum of ${money(max)}. Which inequality represents this situation?`,
      ...mcq(right, [[m(`${fee} + ${rate}t \\ge ${max}`), "reversed the inequality for 'maximum'"], [m(`${rate} + ${fee}t \\le ${max}`), "swapped the fee and the rate"], [m(`${fee + rate}t \\le ${max}`), "multiplied the fee by t"]]),
      expl: `Cost ${m(`= ${fee} + ${rate}t`)}, and "maximum of ${max}" means ${m(`\\le ${max}`)}.`, steps: ["Write the cost expression", "Choose the inequality direction"], value: right };
  },
},
{
  id: "H.ineq.point", skill: "H.ineq", fmt: "mcq", diffs: ["M"], tags: ["xy-plane", "check-a-point"],
  gen(r) {
    const a = r.nonzero(-5, 5), b = r.nonzero(-8, 8), op = r.pick(["<", ">"]);
    const ok = (x, y) => (op === "<" ? y < a * x + b : y > a * x + b);
    const pts = []; let tries = 0; const good = [];
    while ((pts.length < 3 || !good.length) && tries++ < 400) {
      const p = [r.int(-6, 6), r.int(-12, 12)];
      if (a * p[0] + b === p[1]) continue;
      if (ok(...p)) { if (!good.length) good.push(p); } else if (pts.length < 3 && !pts.some((q) => q[0] === p[0] && q[1] === p[1])) pts.push(p);
    }
    const right = m(`(${good[0][0]}, ${good[0][1]})`);
    return { stem: `${m(`y ${op} ${lin(a, b)}`)}<br>Which point ${m("(x, y)")} is a solution to the given inequality in the ${m("xy")}-plane?`,
      ...mcq(right, pts.map((p) => [m(`(${p[0]}, ${p[1]})`), "didn't check the inequality direction / arithmetic"])),
      expl: `Substitute each point. For ${right}: ${m(`${good[0][1]} ${op} ${a}(${good[0][0]}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${a * good[0][0] + b}`)} is true.`,
      steps: ["Substitute the point", "Check the inequality"], value: right };
  },
},
{
  id: "H.ineq.constant", skill: "H.ineq", fmt: "spr", diffs: ["H"], tags: ["constant", "solution-set"],
  gen(r) {
    // ax - c <= e has solutions x >= -s  (a negative). greatest a?  ax <= e + c  ; a<0: x >= (e+c)/a = -s -> a = -(e+c)/s
    const s = r.int(2, 12), q = r.int(2, 9), a = -q, ec = q * s, c = r.int(5, 40), e = ec - c;
    return { stem: `If ${m(`x \\ge ${-s}`)} represents all solutions to the inequality ${m(`ax - ${c} \\le ${e}`)}, where ${m("a")} is a constant, what is the value of ${m("a")}?`,
      accepted: [String(a)], value: a,
      expl: `${m(`ax \\le ${ec}`)}. The direction flips to ${m("\\ge")}, so ${m("a")} is negative and ${m(`x \\ge \\frac{${ec}}{a} = ${-s}`)}, so ${m(`a = ${a}`)}.`,
      steps: ["Isolate the ax term", "Note the direction flip means a < 0", "Match the boundary value"] };
  },
},
];
