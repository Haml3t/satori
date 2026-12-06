// Right triangles and trigonometry.
// Survey patterns (pattern study only, no CB text reused):
//  E: Pythagorean relationship (which equation), hypotenuse from legs, sin/cos/tan from a labeled triangle,
//     similar right triangles share trig values
//  M: missing leg, sin of the complementary angle, side from cos and a side, 45-45-90 / 30-60-90 angle or side
//  H: sin(x) = cos(90 - x) with algebraic angles, tan of the other acute angle, special right triangle side
//     as a radical expression, square inscribed in a circle, radians <-> degrees
import { fr, sfr, ftex, fstr, m, distract, mcq } from "./lib.js";
import { triFig, rightTriPts, sqrtTex, surd } from "./geo.js";

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37], [11, 60, 61]];
const F = (n, d) => m(ftex(fr(n, d)));
const pickTriple = (r, maxK = 3) => { const [a, b, c] = r.pick(TRIPLES), k = r.int(1, maxK), sw = r.next() < 0.5; return sw ? [b * k, a * k, c * k] : [a * k, b * k, c * k]; };

export default [
{
  id: "S.trig.pyth", skill: "S.trig", fmt: "mcq", diffs: ["E", "M"], tags: ["pythagorean-theorem"],
  gen(r, d) {
    if (d === "E" && r.next() < 0.5) {
      // which equation relates the sides
      const a = r.int(3, 15), c = r.int(a + 2, 25);
      const right = m(`${a}^2 + b^2 = ${c}^2`);
      const wrong = distract(right, [[m(`${a} + b = ${c}`), "added the sides without squaring"], [m(`${a}^2 + ${c}^2 = b^2`), "treated an unknown leg as the hypotenuse"],
        [m(`${a}^2 - b^2 = ${c}^2`), "subtracted instead of adding the legs' squares"], [m(`(${a} + b)^2 = ${c}^2`), "squared the sum of the legs"]]);
      return { passage: triFig(rightTriPts(a, Math.sqrt(c * c - a * a)), { sides: [String(a), String(c), "b"], right: 0 }),
        stem: "Which equation shows the relationship between the side lengths of the right triangle shown?",
        ...mcq(right, wrong), expl: `The legs are ${m(a)} and ${m("b")}; the hypotenuse (opposite the right angle) is ${m(c)}. So ${m(`${a}^2 + b^2 = ${c}^2`)}.`,
        steps: ["Identify the hypotenuse (opposite the right angle)", "Sum of the squares of the legs equals the hypotenuse squared"], value: right };
    }
    if (d === "E") {
      const [a, b, c] = pickTriple(r, 2);
      const wrong = distract(c, [[a + b, "added the legs"], [a * a + b * b, "forgot to take the square root"], [Math.abs(b - a), "subtracted the legs"], [c + 1, "arithmetic slip"], [c - 1, "arithmetic slip"]]);
      return { passage: triFig(rightTriPts(a, b), { sides: [String(a), "c", String(b)], right: 0 }),
        stem: `The lengths of the legs of the right triangle shown are ${m(a)} and ${m(b)}. What is the value of ${m("c")}?`,
        ...mcq(m(c), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}`)}.`,
        steps: ["Square both legs and add", "Take the square root"], value: c };
    }
    // M: missing leg, possibly non-integer -> radical
    if (r.next() < 0.5) {
      const [a, b, c] = pickTriple(r, 3);
      const wrong = distract(b, [[Math.round(Math.sqrt(a * a + c * c)), "added the squares instead of subtracting"], [c - a, "subtracted the sides without squaring"], [c * c - a * a, "forgot to take the square root"], [b + 1, "arithmetic slip"]]);
      return { stem: `One leg of a right triangle has length ${m(a)} centimeters, and the hypotenuse has length ${m(c)} centimeters. What is the length, in centimeters, of the other leg?`,
        ...mcq(m(b), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}`)}.`,
        steps: ["Subtract the square of the known leg from the square of the hypotenuse", "Take the square root"], value: b };
    }
    let a = r.int(2, 9), b = r.int(2, 9); while (Number.isInteger(Math.sqrt(a * a + b * b)) || a === b) b = r.int(2, 9);
    const s = a * a + b * b, right = m(`\\sqrt{${s}}`);
    const w = [[m(`${a + b}`), "added the legs"], [m(`\\sqrt{${Math.abs(b * b - a * a)}}`), "subtracted the squares"], [m(`${s}`), "forgot the square root"], [m(`\\sqrt{${a + b}}`), "added the legs before taking the root"]];
    const simple = sqrtTex(s);
    return { passage: triFig(rightTriPts(a, b), { sides: [String(a), "", String(b)], right: 0 }),
      stem: `The lengths of the legs of the right triangle shown are ${m(a)} and ${m(b)}. What is the length of the hypotenuse?`,
      ...mcq(right, distract(right, w)),
      expl: `${m(`\\sqrt{${a}^2 + ${b}^2} = \\sqrt{${s}}`)}${simple !== `\\sqrt{${s}}` ? ` (which equals ${m(simple)})` : ""}.`,
      steps: ["Square both legs and add", "Take the square root (it is not a whole number)"], value: right };
  },
},
{
  id: "S.trig.ratio", skill: "S.trig", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["sohcahtoa", "trig-ratios", "complementary-angles"],
  gen(r, d) {
    const [a, b, c] = pickTriple(r, 1);   // a opposite A, b opposite B, c hypotenuse; right angle at C
    const fn = r.pick(["sin", "cos", "tan"]);
    const val = { sin: [a, c], cos: [b, c], tan: [a, b] }[fn];
    if (d === "E") {
      // triangle labeled ABC; ask trig of angle A
      const wrongs = { sin: [[[b, c], "used the adjacent side (that is cos A)"], [[c, a], "flipped the ratio"], [[a, b], "used opposite over adjacent (tan A)"]],
        cos: [[[a, c], "used the opposite side (that is sin A)"], [[c, b], "flipped the ratio"], [[b, a], "used adjacent over opposite"]],
        tan: [[[b, a], "flipped the ratio (adjacent over opposite)"], [[a, c], "used the hypotenuse (that is sin A)"], [[b, c], "used cos A"]] }[fn];
      // vertices: C right (0), B on horizontal leg end (1), A at top (2): side CB = a (opposite A), CA = b, AB = c
      const pts = rightTriPts(a, b);
      return { passage: triFig(pts, { sides: [String(a), String(c), String(b)], verts: ["C", "B", "A"], right: 0 }),
        stem: `In right triangle ${m("ABC")} shown, what is the value of ${m(`\\${fn} A`)}?`,
        ...mcq(F(...val), wrongs.map(([[p, q], w]) => [F(p, q), w])),
        expl: `For angle ${m("A")}: opposite ${m(`= ${a}`)}, adjacent ${m(`= ${b}`)}, hypotenuse ${m(`= ${c}`)}. ${m(`\\${fn} A = ${ftex(fr(...val))}`)}.`,
        steps: ["Label opposite, adjacent and hypotenuse relative to angle A", `Apply ${fn === "sin" ? "SOH" : fn === "cos" ? "CAH" : "TOA"}`], value: F(...val) };
    }
    if (d === "M") {
      if (r.next() < 0.5) {
        // sin R given, angle R + S = 90 -> cos S = sin R  (ask cos S)
        const right = F(a, c);
        const wrong = distract(right, [[F(b, c), "used sin S = cos R instead"], [F(c, a), "took the reciprocal"], [F(a, b), "used the tangent"], [F(b, a), "used the cotangent"]]);
        return { stem: `In right triangle ${m("RST")}, the sum of the measures of ${m("\\angle R")} and ${m("\\angle S")} is ${m("90^\\circ")}. The value of ${m("\\sin R")} is ${F(a, c)}. What is the value of ${m("\\cos S")}?`,
          ...mcq(right, wrong), expl: `${m("R")} and ${m("S")} are complementary, so ${m("\\cos S = \\sin R")} ${m(`= ${ftex(fr(a, c))}`)}.`,
          steps: ["R and S are complementary acute angles", "sin of an angle equals cos of its complement"], value: right };
      }
      // cos A = b/c and side BC (= a k) given -> find AB? use similar scale
      const k = r.int(2, 9), BC = a * k, AB = b * k, AC = c * k;
      const wrong = distract(AB, [[AC, "found the hypotenuse instead"], [Math.round((BC * b) / c), "used the ratio as actual lengths in the wrong place"], [BC, "assumed the legs are equal"], [AB + k, "arithmetic slip"], [b * c, "multiplied the ratio terms"]].filter(([v]) => v > 0 && Number.isInteger(v)));
      return { stem: `In triangle ${m("ABC")}, ${m("\\angle B")} is a right angle and the length of ${m("\\overline{BC}")} is ${m(BC)} millimeters. If ${m(`\\cos A = ${ftex(fr(b, c))}`)}, what is the length, in millimeters, of ${m("\\overline{AB}")}?`,
        ...mcq(m(AB), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`\\cos A = \\frac{AB}{AC} = \\frac{${b}}{${c}}`)}, so the sides are in the ratio ${m(`AB : BC : AC = ${b} : ${a} : ${c}`)}. Since ${m(`BC = ${BC} = ${a} \\cdot ${k}`)}, ${m(`AB = ${b} \\cdot ${k} = ${AB}`)}.`,
        steps: ["cos A = adjacent/hypotenuse gives AB : AC", "Use the Pythagorean triple to get the third ratio term (BC)", "Scale by BC's factor"], value: AB };
    }
    // H: tan of the other acute angle, or sin(x+..)=cos(..)
    if (r.next() < 0.5) {
      const right = F(b, a);
      const wrong = distract(right, [[F(a, b), "assumed both acute angles have the same tangent"], [F(-a, b), "took the negative"], [F(b, c), "used the cosine"], [F(c, a), "used the hypotenuse"]]);
      return { stem: `In a right triangle, the tangent of one of the two acute angles is ${F(a, b)}. What is the tangent of the other acute angle?`,
        ...mcq(right, wrong), expl: `The opposite and adjacent legs switch roles for the other acute angle, so its tangent is the reciprocal: ${m(ftex(fr(b, a)))}.`,
        steps: ["Draw the triangle with legs in the given ratio", "For the other angle, opposite and adjacent swap", "Take the reciprocal"], value: right };
    }
    // cos(Q) = sin(R), Q = (p x + s), R = (q x + t), both acute -> p x + s + q x + t = 90
    const p = r.int(1, 5), q = r.int(2, 6), x = r.int(3, 12), s = r.int(-10, 40), Qv = p * x + s, t = 90 - Qv - q * x;
    if (Qv <= 5 || Qv >= 85 || 90 - Qv <= 5 || t === 0 || s === 0) return this.gen(r, d);
    const plus = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`), cx = (k) => (k === 1 ? "x" : `${k}x`);
    const sumAlt = sfr(t - s, p - q), wrongV = [[fr(90 - s - t, p + q + 1), "arithmetic slip combining terms"],
      [sumAlt, "set the angles equal instead of complementary"], [fr(180 - s - t, p + q), "used 180 instead of 90"], [fr(90 + s + t, p + q), "sign error moving constants"], [fr(x + 1), "arithmetic slip"]];
    const wrong = distract(fr(x), wrongV, 3, fstr);
    return { stem: `For two acute angles, ${m("\\angle Q")} and ${m("\\angle R")}, ${m("\\cos(Q) = \\sin(R)")}. The measures, in degrees, of ${m("\\angle Q")} and ${m("\\angle R")} are ${m(`${cx(p)} ${plus(s)}`)} and ${m(`${cx(q)} ${plus(t)}`)}, respectively. What is the value of ${m("x")}?`,
      ...mcq(m(x), wrong.map(([v, w]) => [m(ftex(v)), w])),
      expl: `${m("\\cos Q = \\sin R")} for acute angles means ${m("Q + R = 90")}: ${m(`${cx(p + q)} ${plus(s + t)} = 90`)}, so ${m(`x = ${x}`)}.`,
      steps: ["cos Q = sin R means Q and R are complementary", "Add the two angle expressions and set the sum to 90", "Solve for x"], value: x };
  },
},
{
  id: "S.trig.special", skill: "S.trig", fmt: "mcq", diffs: ["M", "H"], tags: ["special-right-triangles", "radicals"],
  gen(r, d) {
    if (d === "M") {
      // 30-60-90 with sides x, x√3, 2x: which angle?
      if (r.next() < 0.5) {
        const xv = r.int(3, 25), ang = r.pick([30, 60]);
        const wrong = distract(ang, [[ang === 30 ? 60 : 30, "matched the angle to the wrong side"], [45, "assumed an isosceles right triangle"], [90, "chose the right angle"], [120, "used a supplement"]]);
        return { passage: triFig(rightTriPts(Math.sqrt(3), 1), { sides: ["x\u221A3", "2x", "x"], right: 0, verts: ["C", "A", "B"] }),
          stem: `In the triangle shown, ${m(`x = ${xv}`)}. What is the measure of ${m(ang === 30 ? "\\angle A" : "\\angle B")}?`,
          ...mcq(m(`${ang}^\\circ`), wrong.map(([v, w]) => [m(`${v}^\\circ`), w])),
          expl: `Sides ${m("x, x\\sqrt{3}, 2x")} form a 30°-60°-90° triangle. The shortest side ${m("x")} (${m("\\overline{BC}")}) is opposite the 30° angle, at ${m("A")}; so ${m("\\angle A = 30^\\circ")} and ${m("\\angle B = 60^\\circ")}.`,
          steps: ["Recognize the 1 : √3 : 2 pattern", "The shortest side is opposite 30°, the longer leg opposite 60°"], value: m(`${ang}^\\circ`) };
      }
      // isosceles right: legs equal -> x = 45 (spr-like but mcq) or hypotenuse
      const L = r.int(3, 20), right = m(`${L}\\sqrt{2}`);
      const wrong = distract(right, [[m(`${2 * L}`), "doubled the leg"], [m(`${L}\\sqrt{3}`), "used the 30-60-90 ratio"], [m(`\\frac{${L}\\sqrt{2}}{2}`), "divided by √2 instead of multiplying"], [m(`${L * L * 2}`), "forgot the square root"]]);
      return { passage: triFig(rightTriPts(1, 1), { sides: [String(L), "", String(L)], right: 0 }),
        stem: "What is the length of the hypotenuse of the right triangle shown?", ...mcq(right, wrong),
        expl: `Both legs are ${m(L)}, so it is a 45°-45°-90° triangle: hypotenuse ${m(`= ${L}\\sqrt{2}`)} (check: ${m(`\\sqrt{${L}^2 + ${L}^2} = \\sqrt{${2 * L * L}}`)}).`,
        steps: ["Equal legs: 45-45-90 triangle", "Hypotenuse = leg × √2"], value: right };
    }
    const kind = r.pick(["square-circle", "30-60", "45-hyp"]);
    if (kind === "square-circle") {
      const s = r.int(4, 30), right = m(`${s}`);
      const rad = `\\frac{${s}\\sqrt{2}}{2}`;
      const wrong = distract(right, [[m(`${s}\\sqrt{2}`), "used the diameter as the side"], [m(rad), "used the radius as the side"], [m(`\\frac{${s}}{2}`), "divided the radius by √2 instead of doubling"], [m(`${2 * s}`), "doubled the side"]]);
      return { stem: `A square is inscribed in a circle. The radius of the circle is ${m(rad)} inches. What is the side length, in inches, of the square?`,
        ...mcq(right, wrong), expl: `The diagonal of the square is a diameter: ${m(`${s}\\sqrt{2}`)}. A square's diagonal is side ${m("\\times \\sqrt{2}")}, so the side is ${m(s)}.`,
        steps: ["The square's diagonal equals the circle's diameter", "Diagonal = side · √2", "Divide the diameter by √2"], value: right };
    }
    if (kind === "30-60") {
      const x = r.int(2, 15), given = r.pick(["hyp", "long"]);
      // ask for the short leg given hyp, or the hypotenuse given the long leg
      if (given === "hyp") {
        const right = m(`${x}\\sqrt{3}`);
        const wrong = distract(right, [[m(`${x}`), "found the shorter leg"], [m(`${x}\\sqrt{2}`), "used the 45-45-90 ratio"], [m(`${2 * x}\\sqrt{3}`), "multiplied the hypotenuse by √3"], [m(`\\frac{${x}\\sqrt{3}}{3}`), "divided by √3"]]);
        return { stem: `In right triangle ${m("XYZ")}, the measure of ${m("\\angle Y")} is ${m("90^\\circ")} and the measure of ${m("\\angle X")} is ${m("30^\\circ")}. If ${m(`XZ = ${2 * x}`)}, what is the length of ${m("\\overline{XY}")}?`,
          ...mcq(right, wrong),
          expl: `${m("XZ")} is the hypotenuse, ${m(2 * x)}. The short leg (opposite 30°) is ${m("YZ")} ${m(`= ${x}`)}, and ${m("XY")} is opposite 60°: ${m(`${x}\\sqrt{3}`)}.`,
          steps: ["The hypotenuse is opposite the right angle", "Short leg = half the hypotenuse", "Long leg = short leg × √3"], value: right };
      }
      const right = m(`${2 * x}`);
      const wrong = distract(right, [[m(`${x}\\sqrt{3}`), "used the long leg as the short leg"], [m(`${x}\\sqrt{2}`), "used the 45-45-90 ratio"], [m(`${2 * x}\\sqrt{3}`), "multiplied by √3 instead of dividing"], [m(`${x}`), "found the shorter leg"]]);
      return { stem: `In a right triangle, one acute angle measures ${m("60^\\circ")}, and the leg opposite that angle has length ${m(`${x}\\sqrt{3}`)} centimeters. What is the length, in centimeters, of the hypotenuse?`,
        ...mcq(right, wrong), expl: `Long leg ${m(`= x\\sqrt{3}`)} with ${m(`x = ${x}`)}; the hypotenuse is ${m(`2x = ${2 * x}`)}.`,
        steps: ["Long leg = short leg × √3, so short leg = " + x, "Hypotenuse = 2 × short leg"], value: right };
    }
    const h = 2 * r.int(2, 15), right = m(`${h / 2}\\sqrt{2}`);
    const wrong = distract(right, [[m(`${h}\\sqrt{2}`), "multiplied by √2 instead of dividing"], [m(`${h / 2}`), "halved the hypotenuse"], [m(`${h / 2}\\sqrt{3}`), "used the 30-60-90 ratio"], [m(`\\frac{${h}}{4}`), "divided twice"]]);
    return { stem: `The hypotenuse of an isosceles right triangle has length ${m(h)} units. What is the length, in units, of each leg?`,
      ...mcq(right, wrong), expl: `Leg ${m(`= \\frac{${h}}{\\sqrt{2}} = \\frac{${h}\\sqrt{2}}{2} = ${h / 2}\\sqrt{2}`)}.`,
      steps: ["Isosceles right triangle: hypotenuse = leg × √2", "Divide by √2 and rationalize"], value: right };
  },
},
{
  id: "S.trig.spr", skill: "S.trig", fmt: "spr", diffs: ["E", "M", "H"], tags: ["trig-ratios", "radians", "special-right-triangles"],
  gen(r, d) {
    if (d === "E") {
      const [a, b, c] = pickTriple(r, 1), k = r.int(1, 3);
      const vv = fr(b, c);
      return { stem: `Triangle ${m("ABC")} is similar to triangle ${m("DEF")}, where ${m("A")} corresponds to ${m("D")} and ${m("C")} and ${m("F")} are right angles. The lengths of the sides of triangle ${m("ABC")} are ${m(`BC = ${a * k}`)}, ${m(`AC = ${b * k}`)}, and ${m(`AB = ${c * k}`)}. What is the value of ${m("\\cos D")}?`,
        accepted: [fstr(vv)], value: b / c,
        expl: `Corresponding angles are congruent, so ${m("\\cos D = \\cos A = \\frac{AC}{AB}")} ${m(`= \\frac{${b * k}}{${c * k}} = ${ftex(vv)}`)}.`,
        steps: ["Similar triangles have equal corresponding angles", "cos A = adjacent / hypotenuse", "Reduce the fraction"] };
    }
    if (d === "M") {
      if (r.next() < 0.5) {
        const L = r.int(4, 30);
        return { passage: triFig(rightTriPts(1, 1), { sides: [String(L), "", String(L)], angles: ["", "x°", ""], right: 0 }),
          stem: `In the triangle shown, what is the value of ${m("x")}?`, accepted: ["45"], value: 45,
          expl: `The legs are equal, so the acute angles are equal: ${m("2x = 90")}, ${m("x = 45")}.`,
          steps: ["Equal legs mean equal opposite angles", "The acute angles sum to 90°"] };
      }
      const deg = r.pick([20, 30, 36, 40, 45, 60, 72, 90, 120, 135, 150, 210, 240, 270, 300, 315]), f = fr(deg, 180);
      return { stem: `An angle measures ${m(`${deg}^\\circ`)}. Its measure in radians is ${m("k\\pi")}. What is the value of ${m("k")}?`,
        accepted: [fstr(f)], value: f[0] / f[1],
        expl: `Multiply by ${m("\\frac{\\pi}{180}")}: ${m(`${deg} \\cdot \\frac{\\pi}{180} = ${ftex(f)}\\pi`)}, so ${m(`k = ${ftex(f)}`)}.`,
        steps: ["Radians = degrees × π/180", "Reduce the fraction"] };
    }
    if (r.next() < 0.5) {
      const f = r.pick([[1, 6], [1, 4], [1, 3], [5, 12], [2, 3], [3, 4], [5, 6], [7, 6], [5, 4], [4, 3], [3, 2], [5, 3], [7, 4], [11, 6]]), deg = (180 * f[0]) / f[1];
      return { stem: `What is the measure, in degrees, of an angle of ${m(`\\frac{${f[0] === 1 ? "" : f[0]}\\pi}{${f[1]}}`)} radians?`,
        accepted: [String(deg)], value: deg, expl: `Multiply by ${m("\\frac{180}{\\pi}")}: ${m(`\\frac{${f[0]} \\cdot 180}{${f[1]}} = ${deg}`)}.`,
        steps: ["Degrees = radians × 180/π", "Simplify"] };
    }
    // tan from the hypotenuse and one leg (needs the Pythagorean theorem first)
    const [a, b, c] = pickTriple(r, 1), k = r.int(2, 6);
    const vv = fr(a, b);
    return { stem: `In right triangle ${m("PQR")}, ${m("\\angle Q")} is a right angle, ${m(`PR = ${c * k}`)}, and ${m(`QR = ${a * k}`)}. What is the value of ${m("\\tan P")}?`,
      accepted: [fstr(vv)], value: a / b,
      expl: `${m(`PQ = \\sqrt{${c * k}^2 - ${a * k}^2} = ${b * k}`)}. ${m(`\\tan P = \\frac{QR}{PQ} = \\frac{${a * k}}{${b * k}} = ${ftex(vv)}`)}.`,
      steps: ["Find the missing leg with the Pythagorean theorem", "tan P = opposite / adjacent", "Reduce"] };
  },
},
];
void surd;
