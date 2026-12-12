// H.lin2 coverage-gap templates (imported by H.lin2.js): graphs of two-variable linear equations,
// word problem -> choose the equation (mixtures, two kinds of items).
import { fr, ftex, lin, lin2, m, distract, mcq, money, gcd, aN } from "./lib.js";
import { plane, win } from "./graph.js";

export default [
{
  id: "H.lin2.graph", skill: "H.lin2", fmt: "mcq", diffs: ["M", "H"], tags: ["graph", "intercepts", "standard-form"],
  gen(r, d) {
    // line through (X, 0) and (0, Y): equation Ax + By = C with A = Y/g, B = X/g ...
    let X = r.nonzero(-7, 7), Y = r.nonzero(-7, 7); while (Math.abs(X) === Math.abs(Y) || Math.abs(X) < 2 || Math.abs(Y) < 2) { X = r.nonzero(-7, 7); Y = r.nonzero(-7, 7); }
    // Yx + Xy = XY, reduce
    let A = Y, B = X, C = X * Y; const g = gcd(gcd(A, B), C); A /= g; B /= g; C /= g; if (A < 0) { A = -A; B = -B; C = -C; }
    const w = win([[X, 0], [0, Y]], { pad: 2, min: 10 });
    const fig = plane({ ...w, curves: [{ f: (x) => Y - (Y / X) * x }], pts: [[X, 0], [0, Y]] });
    if (d === "M") {
      const right = `${lin2(A, B)} = ${C}`;
      const eq = (a, b, c) => `${lin2(a, b)} = ${c}`;
      const cands = [[eq(B, A, C), "swapped the intercepts (x-intercept used for y)"], [eq(A, -B, C), "sign error on the y-term"], [eq(A, B, -C), "sign error on the constant"],
        [eq(-B, A, C), "swapped the intercepts and a sign"], [eq(A, B, A * B), "used the product of the coefficients as the constant"], [eq(Y, X, X + Y), "added the intercepts for the constant"],
        [eq(A, B, C + A), "the line is shifted one unit (miscounted an intercept)"]];
      const wrong = distract(right, cands.filter(([e]) => e !== right), (z) => z);
      return { passage: fig, stem: `Which equation represents the line shown in the ${m("xy")}-plane?`, ...mcq(m(right), wrong.map(([v, wh]) => [m(v), wh])),
        expl: `The line passes through ${m(`(${X}, 0)`)} and ${m(`(0, ${Y})`)}. Check ${m(right)}: ${m(`x = ${X}, y = 0`)} gives ${m(`${A * X} = ${C}`)}, and ${m(`x = 0, y = ${Y}`)} gives ${m(`${B * Y} = ${C}`)}.`,
        steps: ["Read both intercepts from the graph", "Substitute each intercept into the choices", "Keep the equation both points satisfy"], value: m(right) };
    }
    // H: line shown; asks for the slope of a line perpendicular through a point / or value of k in "the line passes through (k, t)"
    let t = r.nonzero(-6, 6); while (t === Y) t = r.nonzero(-6, 6); const kf = fr(X * (Y - t), Y); // x where y = t
    const sl = fr(-Y, X), perp = fr(X, Y);
    if (r.next() < 0.5) {
      const wrong = distract(perp, [[sl, "gave the slope of the line shown"], [fr(-X, Y), "flipped without changing sign"], [fr(Y, X), "changed the sign without flipping"], [fr(-perp[0] * 2, perp[1]), "doubled the rise"],
        [fr(Y), "used the y-intercept as the slope"], [fr(X), "used the x-intercept as the slope"], [fr(1, X), "took the reciprocal of the x-intercept"], [fr(-1, Y), "took the negative reciprocal of the y-intercept"], [fr(1, Y), "took the reciprocal of the y-intercept"], [fr(-1, X), "took the negative reciprocal of the x-intercept"]], (f) => ftex(f));
      return { passage: fig, stem: `The graph shows line ${m("k")}. Another line, ${m("j")}, crosses line ${m("k")} at a right angle. What is the slope of line ${m("j")}?`,
        ...mcq(m(ftex(perp)), wrong.map(([v, wh]) => [m(ftex(v)), wh])),
        expl: `Line ${m("k")} goes through ${m(`(${X}, 0)`)} and ${m(`(0, ${Y})`)}, so its slope is ${m(`\\frac{${Y} - 0}{0 - (${X})} = ${ftex(sl)}`)}. The perpendicular slope is the negative reciprocal, ${m(ftex(perp))}.`,
        steps: ["Read two points on the line", "Compute the slope", "Take the negative reciprocal"], value: perp[0] / perp[1] };
    }
    const wrong = distract(kf, [[fr(-kf[0], kf[1]), "sign error solving for x"], [fr(t), "gave the y-value"], [fr(X * t, Y), "solved from the wrong intercept"], [fr(Y * (X - t), X), "swapped the roles of x and y"],
      [fr(X - t), "subtracted instead of using the slope"], [fr(X + t * X, Y), "added the y-change instead of subtracting"], [fr(X * (Y + t), Y), "sign error on the y-value"], [fr(t * Y, X), "used the slope upside down"], [fr(Y - t), "used only the change in y"], [fr(X + t), "added the y-value to the x-intercept"]], (f) => ftex(f));
    return { passage: fig, stem: `The line shown in the ${m("xy")}-plane passes through the point ${m(`(c, ${t})`)}. What is the value of ${m("c")}?`,
      ...mcq(m(ftex(kf)), wrong.map(([v, wh]) => [m(ftex(v)), wh])),
      expl: `The intercepts give ${m(`\\frac{x}{${X}} + \\frac{y}{${Y}} = 1`)}. With ${m(`y = ${t}`)}: ${m(`\\frac{c}{${X}} = 1 - \\frac{${t}}{${Y}}`)}, so ${m(`c = ${ftex(kf)}`)}.`,
      steps: ["Read both intercepts", "Write the line's equation", `Substitute y = ${t} and solve for c`], value: kf[0] / kf[1] };
  },
},
{
  id: "H.lin2.choose", skill: "H.lin2", fmt: "mcq", diffs: ["M", "H"], tags: ["modeling", "word-problem", "choose-equation"],
  gen(r, d) {
    if (d === "M") {
      const a = r.int(3, 9), b = r.int(10, 16), T = r.int(6, 20) * 10;
      const S = r.pick([
        { x: "shirts", y: "jackets", txt: (A, B, T) => `A store sells shirts for ${money(A)} each and jackets for ${money(B)} each. One day the store's sales of shirts and jackets totaled ${money(T)}.` },
        { x: "small boxes", y: "large boxes", txt: (A, B, T) => `A delivery van carries small boxes that weigh ${A} pounds each and large boxes that weigh ${B} pounds each. The boxes in the van weigh a total of ${T} pounds.` },
        { x: "short songs", y: "long songs", txt: (A, B, T) => `A playlist has short songs that last ${A} minutes each and long songs that last ${B} minutes each. The playlist lasts ${T} minutes in total.` },
      ]);
      const x = S.x, y = S.y;
      const right = `${a}x + ${b}y = ${T}`;
      const wrong = distract(right, [[`${b}x + ${a}y = ${T}`, "matched each amount to the wrong item"], [`x + y = ${T}`, "used the total as a count"], [`${a}x - ${b}y = ${T}`, "subtracted the second amount"],
        [`${a + b}(x + y) = ${T}`, "combined both amounts as one rate"], [`\\frac{x}{${a}} + \\frac{y}{${b}} = ${T}`, "divided by the amount per item instead of multiplying"], [`${a}x + ${b}y + ${T} = 0`, "moved the total to the wrong side"]], (z) => z);
      return { stem: `${S.txt(a, b, T)} Which equation represents this situation, where ${m("x")} is the number of ${x} and ${m("y")} is the number of ${y}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Total from the ${x}: ${m(`${a}x`)}; from the ${y}: ${m(`${b}y`)}. Together: ${m(right)}.`,
        steps: ["Multiply each count by its amount per item", "Set the sum equal to the total"], value: m(right) };
    }
    // H: mixture with percents written as decimals
    const p1 = r.pick([2, 4, 5, 6, 8]), p2 = r.pick([10, 12, 15, 20, 25]), S = r.int(6, 30);
    const d1 = (p1 / 100).toFixed(2), d2 = (p2 / 100).toFixed(2);
    const right = `${d1}x + ${d2}y = ${S}`;
    const wrong = distract(right, [[`${p1}x + ${p2}y = ${S}`, "used the percents as whole numbers"], [`${d2}x + ${d1}y = ${S}`, "matched the percents to the wrong solutions"], [`${(1 - p1 / 100).toFixed(2)}x + ${(1 - p2 / 100).toFixed(2)}y = ${S}`, "used the water percent instead of the salt percent"],
      [`x + y = ${S}`, "treated the salt total as the total volume"], [`${((p1 + p2) / 100).toFixed(2)}(x + y) = ${S}`, "added the percents"], [`\\frac{x}{${d1}} + \\frac{y}{${d2}} = ${S}`, "divided by the concentration"], [`${(p1 / 10).toFixed(1)}x + ${(p2 / 10).toFixed(1)}y = ${S}`, "moved the decimal one place"]], (z) => z);
    return { stem: `A chemist mixes ${m("x")} liters of ${aN(p1)} ${p1}% salt solution with ${m("y")} liters of ${aN(p2)} ${p2}% salt solution. The mixture contains a total of ${S} liters of salt. Which equation represents this situation?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])), expl: `Salt from each: ${m(`${d1}x`)} and ${m(`${d2}y`)} liters. Total salt: ${m(right)}.`,
      steps: ["Convert each percent to a decimal", "Salt = concentration times volume", "Add and set equal to the salt total"], value: m(right) };
  },
},
];
void lin;
