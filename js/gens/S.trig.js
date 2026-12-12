// Right triangles and trigonometry.
// Survey patterns (pattern study only, no CB text reused):
//  E: Pythagorean relationship (which equation), hypotenuse from legs, sin/cos/tan from a labeled triangle,
//     similar right triangles share trig values
//  M: missing leg, sin of the complementary angle, side from cos and a side, 45-45-90 / 30-60-90 angle or side
//  H: sin(x) = cos(90 - x) with algebraic angles, tan of the other acute angle, special right triangle side
//     as a radical expression, square inscribed in a circle, radians <-> degrees
import { fr, sfr, ftex, fstr, m, distract, mcq } from "./lib.js";
import { triFig, rightTriPts, sqrtTex, surd } from "./geo.js";
import { S4_TRIG } from "./gaps4-s.js";
// n√2 / 2 in lowest terms (an unsimplified "8√2/2" choice is a giveaway)
const halfRt2 = (n) => (n % 2 ? `\\frac{${n}\\sqrt{2}}{2}` : `${n / 2 === 1 ? "" : n / 2}\\sqrt{2}`);
import { TRIG } from "./S.gaps.js";   // coverage-gap templates
import { SC } from "./gaps3-qs.js";   // multistep-figure + special-triangle SPR gap templates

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
        [m(`${a}^2 - b^2 = ${c}^2`), "subtracted instead of adding the legs' squares"], [m(`(${a} + b)^2 = ${c}^2`), "squared the sum of the legs"], [m(`${a}b = ${c}`), "multiplied the legs"], [m(`${a}^2 \\cdot b^2 = ${c}^2`), "multiplied the squares"], [m(`${c}^2 + b^2 = ${a}^2`), "swapped the hypotenuse and a leg"]]);
      return { passage: triFig(rightTriPts(a, Math.sqrt(c * c - a * a)), { sides: [String(a), String(c), "b"], right: 0 }),
        stem: "Which equation shows the relationship between the side lengths of the right triangle shown?",
        ...mcq(right, wrong), expl: `The legs are ${m(a)} and ${m("b")}; the hypotenuse (opposite the right angle) is ${m(c)}. So ${m(`${a}^2 + b^2 = ${c}^2`)}.`,
        steps: ["Identify the hypotenuse (opposite the right angle)", "Sum of the squares of the legs equals the hypotenuse squared"], value: right };
    }
    if (d === "E" && r.next() < 0.4) {
      if (r.next() < 0.5) {
        // hypotenuse not a whole number: which is closest
        let a = r.int(2, 12), b = r.int(2, 12); while (Number.isInteger(Math.sqrt(a * a + b * b)) || a === b) b = r.int(2, 12);
        const c = Math.sqrt(a * a + b * b), R = (v) => Math.round(v * 10) / 10;
        const wrong = distract(R(c), [[a + b, "added the legs"], [R(Math.sqrt(Math.abs(b * b - a * a))), "subtracted the squares"], [a * a + b * b, "forgot the square root"], [R((a + b) / 2), "averaged the legs"], [Math.max(a, b) + 0.5, "guessed slightly more than the longer leg"]].filter(([v]) => v > 0));
        return { passage: triFig(rightTriPts(a, b), { sides: [String(a), "", String(b)], right: 0 }),
          stem: "The lengths of the legs of the right triangle shown are given. Which of the following is closest to the length of the triangle's hypotenuse?",
          ...mcq(m(R(c)), wrong.map(([v, w]) => [m(v), w])), expl: `${m(`\\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} \\approx ${R(c)}`)}.`,
          steps: ["Square both legs and add", "Take the square root and estimate"], value: R(c) };
      }
      const a = r.int(2, 15); let b = r.int(2, 15); if (b === a) b = a + 1;
      const right = m(`${a}^2 + ${b}^2`);
      const wrong = distract(right, [[m(`${b}^2 - ${a}^2`), "subtracted the squares"], [m(`(${a} + ${b})^2`), "squared the sum of the legs"], [m(`${a}^2 \\cdot ${b}^2`), "multiplied the squares"], [m(`${a} + ${b}`), "added the legs without squaring"]]);
      return { stem: `A right triangle has legs ${m(a)} and ${m(b)} units long and a hypotenuse ${m("c")} units long. Which expression is equal to ${m("c^2")}?`,
        ...mcq(right, wrong), expl: `Pythagorean theorem: ${m(`c^2 = ${a}^2 + ${b}^2`)}.`, steps: ["Legs squared and added give the hypotenuse squared"], value: right };
    }
    if (d === "E") {
      const [a, b, c] = pickTriple(r, 2);
      const wrong = distract(c, [[a + b, "added the legs"], [a * a + b * b, "forgot to take the square root"], [Math.abs(b - a), "subtracted the legs"], [c + 1, "arithmetic slip"], [c - 1, "arithmetic slip"], [Math.round(Math.sqrt(Math.abs(b * b - a * a)) * 10) / 10, "subtracted the squares"], [a * b, "multiplied the legs"], [2 * Math.max(a, b), "doubled the longer leg"]]);
      return { passage: triFig(rightTriPts(a, b), { sides: [String(a), "c", String(b)], right: 0 }),
        stem: `The lengths of the legs of the right triangle shown are ${m(a)} and ${m(b)}. What is the value of ${m("c")}?`,
        ...mcq(m(c), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}`)}.`,
        steps: ["Square both legs and add", "Take the square root"], value: c };
    }
    // M: missing leg (whole or decimal lengths), possibly non-integer -> radical
    if (r.next() < 0.6) {
      let [a, b, c] = pickTriple(r, 3);
      const dec = r.next() < 0.4 ? r.pick([0.4, 1.2, 1.5, 2.4, 3.6, 4.8]) : 1;   // SAT-style decimal lengths that still work out
      const S = (v) => Math.round(v * dec * 10) / 10; [a, b, c] = [S(a), S(b), S(c)];
      const unit = r.pick(["centimeters", "millimeters", "inches", "meters"]);
      const wrong = distract(b, [[Math.round(Math.sqrt(a * a + c * c) * 10) / 10, "added the squares instead of subtracting"], [Math.round((c - a) * 10) / 10, "subtracted the sides without squaring"], [Math.round((c * c - a * a) * 100) / 100, "forgot to take the square root"], [Math.round((b + dec) * 10) / 10, "arithmetic slip"], [Math.round((c + a) * 10) / 10, "added the leg and hypotenuse"], [Math.round(Math.sqrt(c * c - a * a) * Math.sqrt(2) * 10) / 10, "multiplied by √2 at the end"], [Math.round(((c * c - a * a) / 2) * 10) / 10, "halved instead of taking the square root"], [Math.round(Math.sqrt(c - a) * 10) / 10, "subtracted before squaring"]].filter(([v]) => v > 0));
      return { stem: `A right triangle has a hypotenuse ${m(c)} ${unit} long, and one of its legs is ${m(a)} ${unit} long. How long, in ${unit}, is its other leg?`,
        ...mcq(m(b), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${Math.round((c * c - a * a) * 100) / 100}} = ${b}`)}.`,
        steps: ["Subtract the square of the known leg from the square of the hypotenuse", "Take the square root"], value: b };
    }
    if (false) {
      const [a, b, c] = pickTriple(r, 3);
      const wrong = distract(b, [[Math.round(Math.sqrt(a * a + c * c)), "added the squares instead of subtracting"], [c - a, "subtracted the sides without squaring"], [c * c - a * a, "forgot to take the square root"], [b + 1, "arithmetic slip"]]);
      return { stem: `One leg of a right triangle has length ${m(a)} centimeters, and the hypotenuse has length ${m(c)} centimeters. What is the length, in centimeters, of the other leg?`,
        ...mcq(m(b), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}`)}.`,
        steps: ["Subtract the square of the known leg from the square of the hypotenuse", "Take the square root"], value: b };
    }
    let a = r.int(2, 14), b = r.int(2, 14); while (Number.isInteger(Math.sqrt(a * a + b * b)) || a === b) b = r.int(2, 14);
    const s = a * a + b * b, right = m(`\\sqrt{${s}}`);
    const w = [[m(`${a + b}`), "added the legs"], [m(`\\sqrt{${Math.abs(b * b - a * a)}}`), "subtracted the squares"], [m(`${s}`), "forgot the square root"], [m(`\\sqrt{${a + b}}`), "added the legs before taking the root"], [m(`\\sqrt{${2 * (a + b)}}`), "doubled the legs instead of squaring"], [m(`\\sqrt{${a * b}}`), "multiplied the legs"], [m(`${Math.max(a, b)}\\sqrt{2}`), "used the 45-45-90 ratio"]];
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
      // every other ratio of the three sides is a named mistake (6 candidates, the right one excluded)
      const nm = { [`${a}/${c}`]: "used sin A", [`${b}/${c}`]: "used cos A", [`${a}/${b}`]: "used tan A (opposite over adjacent)", [`${c}/${a}`]: "used hypotenuse over opposite (flipped sin A)", [`${c}/${b}`]: "used hypotenuse over adjacent (flipped cos A)", [`${b}/${a}`]: "used adjacent over opposite (flipped tan A; that is tan B)" };
      const wrongs = Object.entries(nm).filter(([k]) => k !== `${val[0]}/${val[1]}`).map(([k, w]) => [k.split("/").map(Number), w]);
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
        const wrong = distract(right, [[F(b, c), "used sin S = cos R instead"], [F(c, a), "took the reciprocal"], [F(a, b), "used the tangent"], [F(b, a), "used the cotangent"], [F(c, b), "took the reciprocal of cos R"], [F(c - a, c), "subtracted sin R from 1"]]);
        return { stem: `Triangle ${m("RST")} has a right angle at ${m("T")}, so angles ${m("R")} and ${m("S")} are complementary. If ${m("\\sin R")} equals ${F(a, c)}, what is ${m("\\cos S")}?`,
          ...mcq(right, wrong), expl: `${m("R")} and ${m("S")} are complementary, so ${m("\\cos S = \\sin R")} ${m(`= ${ftex(fr(a, c))}`)}.`,
          steps: ["R and S are complementary acute angles", "sin of an angle equals cos of its complement"], value: right };
      }
      // cos A = b/c and side BC (= a k) given -> find AB? use similar scale
      const k = r.int(2, 9), BC = a * k, AB = b * k, AC = c * k;
      const wrong = distract(AB, [[AC, "found the hypotenuse instead"], [Math.round((BC * b) / c), "used the ratio as actual lengths in the wrong place"], [BC, "assumed the legs are equal"], [AB + k, "arithmetic slip"], [b * c, "multiplied the ratio terms"], [Math.round(BC * c / b), "used BC as the adjacent side"], [BC * b, "multiplied BC by the numerator without dividing"], [b, "gave the ratio term without scaling"]].filter(([v]) => v > 0 && Number.isInteger(v)));
      return { stem: `In triangle ${m("ABC")}, ${m("\\angle B")} is a right angle and the length of ${m("\\overline{BC}")} is ${m(BC)} millimeters. If ${m(`\\cos A = ${ftex(fr(b, c))}`)}, what is the length, in millimeters, of ${m("\\overline{AB}")}?`,
        ...mcq(m(AB), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`\\cos A = \\frac{AB}{AC} = \\frac{${b}}{${c}}`)}, so the sides are in the ratio ${m(`AB : BC : AC = ${b} : ${a} : ${c}`)}. Since ${m(`BC = ${BC} = ${a} \\cdot ${k}`)}, ${m(`AB = ${b} \\cdot ${k} = ${AB}`)}.`,
        steps: ["cos A = adjacent/hypotenuse gives AB : AC", "Use the Pythagorean triple to get the third ratio term (BC)", "Scale by BC's factor"], value: AB };
    }
    // H: tan of the other acute angle, altitude-to-hypotenuse tangent, similar-triangle side from tan, or sin/cos of complementary algebraic angles
    const hv = r.next();
    if (hv < 0.25) {
      // right angle at X, altitude XW to YZ; WY and WX given -> tan Z = WX / WZ = WY / WX
      const [p, q] = r.pick([[3, 4], [4, 3], [5, 12], [12, 5], [8, 15], [15, 8], [7, 24], [24, 7], [20, 21]]), k = r.int(3, 40) * 1;
      const WY = p * p * k, WX = p * q * k;   // tan Y = WX/WY = q/p, tan Z = WY/WX = p/q
      if (WY > 2000 || WX > 2000) return this.gen(r, d);
      const right = F(p, q);
      const wrong = distract(right, [[F(q, p), "found tan Y instead of tan Z"], [F(p, Math.round(Math.sqrt(p * p + q * q))), "used the hypotenuse of triangle XWY (that is a sine)"], [F(q, Math.round(Math.sqrt(p * p + q * q))), "gave a cosine instead of a tangent"], [F(p + 1, q), "arithmetic slip"], [F(WY, WX + WY), "added the two given lengths for the denominator"], [F(WX, WY + WX), "used WX over the sum of the lengths"], [F(p * p, q * q), "squared the ratio"]]);
      return { stem: `In triangle ${m("XYZ")}, the measure of angle ${m("X")} is ${m("90^\\circ")}. Point ${m("W")} lies on ${m("\\overline{YZ}")}, and ${m("\\overline{WX}")} is perpendicular to ${m("\\overline{YZ}")}. The length of ${m("\\overline{WY}")} is ${m(WY)}, and the length of ${m("\\overline{WX}")} is ${m(WX)}. What is the value of ${m("\\tan Z")}?`,
        ...mcq(right, wrong), expl: `In right triangle ${m("XWY")}, ${m(`\\tan Y = \\frac{WX}{WY} = ${ftex(fr(WX, WY))}`)}. Angles ${m("Y")} and ${m("Z")} are complementary, so ${m("\\tan Z")} is the reciprocal: ${m(ftex(fr(p, q)))}. (Or: ${m("\\angle WXY = \\angle Z")}, so ${m(`\\tan Z = \\frac{WY}{WX}`)}.)`,
        steps: ["Sketch: the altitude splits XYZ into two triangles similar to it", "Angle WXY equals angle Z", "tan Z = WY / WX, reduce"], value: right };
    }
    if (hv < 0.45) {
      // similar right triangles: tan A = q/p (as a single number or fraction), DF given -> DE (hypotenuse)
      const [p, q, h] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]]), k = r.int(2, 15), DF = p * k, DE = h * k;
      const wrong = distract(DE, [[q * k, "found the other leg EF"], [Math.round((DF * p) / q), "used tan as adjacent over opposite"], [DF + q * k, "added the legs"], [h, "used the ratio's hypotenuse without scaling"], [DE + k, "arithmetic slip"], [DF * q, "multiplied DF by the numerator of tan A"], [Math.round(DF * h / q), "used the wrong leg to scale the hypotenuse"], [DF + q * k + DE, "found the perimeter"]].filter(([v]) => v != null && v > 0));
      return { stem: `Triangle ${m("ABC")} is similar to triangle ${m("DEF")}, where ${m("A")} corresponds to ${m("D")} and ${m("C")} corresponds to ${m("F")}. Angles ${m("C")} and ${m("F")} are right angles. If ${m(`\\tan A = ${ftex(fr(q, p))}`)} and ${m(`DF = ${DF}`)}, what is the length of ${m("\\overline{DE}")}?`,
        ...mcq(m(DE), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m("\\tan D = \\tan A")} ${m(`= \\frac{EF}{DF} = ${ftex(fr(q, p))}`)}, so ${m(`EF = ${q * k}`)}. The hypotenuse ${m(`DE = \\sqrt{${DF}^2 + ${q * k}^2} = ${DE}`)}.`,
        steps: ["Corresponding angles: tan D = tan A", "tan D = EF / DF gives EF", "Pythagorean theorem for the hypotenuse DE"], value: DE };
    }
    if (hv < 0.72) {
      const right = F(b, a);
      const wrong = distract(right, [[F(a, b), "assumed both acute angles have the same tangent"], [F(b, c), "gave the sine of the other angle (used the hypotenuse)"], [F(a, c), "gave the cosine of the other angle"], [F(c - a, b), "subtracted instead of swapping the legs"], [F(-a, b), "took the negative"]]);
      return { stem: `A right triangle has two acute angles. If the tangent of one of them equals ${F(a, b)}, what does the tangent of the other one equal?`,
        ...mcq(right, wrong), expl: `The opposite and adjacent legs switch roles for the other acute angle, so its tangent is the reciprocal: ${m(ftex(fr(b, a)))}.`,
        steps: ["Draw the triangle with legs in the given ratio", "For the other angle, opposite and adjacent swap", "Take the reciprocal"], value: right };
    }
    // cos(Q) = sin(R), Q = (p x + s), R = (q x + t), both acute -> p x + s + q x + t = 90
    const p = r.int(1, 5), q = r.int(2, 6), x = r.int(3, 12), s = r.int(-10, 40), Qv = p * x + s, t = 90 - Qv - q * x;
    if (Qv <= 5 || Qv >= 85 || 90 - Qv <= 5 || t === 0 || s === 0) return this.gen(r, d);
    const plus = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`), cx = (k) => (k === 1 ? "x" : `${k}x`);
    const sumAlt = sfr(t - s, p - q), wrongV = [[fr(90 - s - t, p + q + 1), "arithmetic slip combining terms"],
      [sumAlt, "set the angles equal instead of complementary"], [fr(180 - s - t, p + q), "used 180 instead of 90"], [fr(90 + s + t, p + q), "sign error moving constants"], [fr(x + 1), "arithmetic slip"], [fr(Qv), "gave the measure of angle Q instead of x"], [fr(90 - Qv), "gave the measure of angle R instead of x"], [fr(90 - s - t, p), "divided by only one coefficient"], [fr(90 - s - t), "forgot to divide by the coefficient of x"]];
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
        const wrong = distract(ang, [[ang === 30 ? 60 : 30, "matched the angle to the wrong side"], [45, "assumed an isosceles right triangle"], [90, "chose the right angle"], [120, "used a supplement"], [150, "used the supplement of 30°"], [xv, "gave the side length x as the angle"], [180 - 2 * ang > 0 && 180 - 2 * ang !== 90 ? 180 - 2 * ang : 15, "assumed the triangle is isosceles"]]);
        return { passage: triFig(rightTriPts(Math.sqrt(3), 1), { sides: ["x\u221A3", "2x", "x"], right: 0, verts: ["C", "A", "B"] }),
          stem: `In the triangle shown, ${m(`x = ${xv}`)}. What is the measure of ${m(ang === 30 ? "\\angle A" : "\\angle B")}?`,
          ...mcq(m(`${ang}^\\circ`), wrong.map(([v, w]) => [m(`${v}^\\circ`), w])),
          expl: `Sides ${m("x, x\\sqrt{3}, 2x")} form a 30°-60°-90° triangle. The shortest side ${m("x")} (${m("\\overline{BC}")}) is opposite the 30° angle, at ${m("A")}; so ${m("\\angle A = 30^\\circ")} and ${m("\\angle B = 60^\\circ")}.`,
          steps: ["Recognize the 1 : √3 : 2 pattern", "The shortest side is opposite 30°, the longer leg opposite 60°"], value: m(`${ang}^\\circ`) };
      }
      if (r.next() < 0.45) {
        // 30-60-90 with one labeled side -> another side (figure)
        const x = r.int(2, 16), which = r.pick(["short->hyp", "hyp->long", "short->long", "hyp->short"]);
        const sides = { short: String(x), long: `${x}√3`, hyp: String(2 * x) };
        const [g, a] = which.split("->"), ansT = { short: `${x}`, long: `${x}\\sqrt{3}`, hyp: `${2 * x}` }[a];
        if (g === "hyp") sides.hyp = String(2 * x);
        const lab = { short: "", long: "", hyp: "" }; lab[g] = sides[g]; lab[a] = "y";
        const right = m(ansT);
        const pool = [`${x}`, `${x}\\sqrt{3}`, `${2 * x}`, `${x}\\sqrt{2}`, `${2 * x}\\sqrt{3}`, `\\frac{${x}\\sqrt{3}}{3}`, `${4 * x}`].filter((t) => t !== ansT);
        const why = (t) => t === `${x}\\sqrt{2}` ? "used the 45-45-90 ratio" : t === `${x}` ? "gave the shorter leg" : t === `${2 * x}` ? "gave the hypotenuse" : t === `${x}\\sqrt{3}` ? "gave the longer leg" : t === `${4 * x}` ? "doubled twice" : "multiplied or divided by √3 at the wrong step";
        const wrong = distract(right, r.shuffle(pool).map((t) => [m(t), why(t)]));
        // vertices: C right angle, A has 30 deg (long leg CA horizontal), B has 60 deg
        return { passage: triFig(rightTriPts(Math.sqrt(3), 1), { sides: [lab.long, lab.hyp, lab.short], right: 0, angles: ["", "30°", "60°"] }),
          stem: `In the right triangle shown, what is the value of ${m("y")}?`, ...mcq(right, wrong),
          expl: `A 30°-60°-90° triangle has sides ${m("x : x\\sqrt{3} : 2x")} (short leg opposite 30°, long leg opposite 60°, hypotenuse). Here the short leg is ${m(x)}, so ${m(`y = ${ansT}`)}.`,
          steps: ["Identify which side is opposite 30°, 60° and 90°", "Find the short leg first", "Apply x : x√3 : 2x"], value: right };
      }
      // isosceles right: legs equal -> hypotenuse, or hypotenuse -> leg, or square diagonal
      if (r.next() < 0.4) {
        const sd = r.int(3, 25), right = m(`${sd}\\sqrt{2}`), obj = r.pick(["square", "square tile", "square courtyard"]);
        const wrong = distract(right, [[m(`${2 * sd}`), "doubled the side"], [m(`${sd}\\sqrt{3}`), "used the 30-60-90 ratio"], [m(halfRt2(sd)), "divided by √2 instead of multiplying"], [m(`${sd * sd}`), "gave the area"], [m(`${4 * sd}`), "gave the perimeter"], [m(`${sd}`), "assumed the diagonal equals a side"], [m(`\\sqrt{${2 * sd}}`), "added the sides before taking the root"]]);
        return { stem: `A ${obj} has a side length of ${m(sd)} units. What is the length, in units, of a diagonal of the ${obj}?`, ...mcq(right, wrong),
          expl: `A diagonal splits the square into two 45°-45°-90° triangles, so diagonal ${m(`= ${sd}\\sqrt{2}`)}.`, steps: ["The diagonal is the hypotenuse of an isosceles right triangle", "Multiply the side by √2"], value: right };
      }
      const L = r.int(3, 24), right = m(`${L}\\sqrt{2}`);
      const wrong = distract(right, [[m(`${2 * L}`), "doubled the leg"], [m(`${L}\\sqrt{3}`), "used the 30-60-90 ratio"], [m(halfRt2(L)), "divided by √2 instead of multiplying"], [m(`${L * L * 2}`), "forgot the square root"], [m(`\\sqrt{${2 * L}}`), "added the legs before taking the root"], [m(`${L}`), "assumed the hypotenuse equals a leg"], [m(`${L}\\sqrt{2}\\cdot 2`), "doubled after multiplying by √2"]]);
      return { passage: triFig(rightTriPts(1, 1), { sides: [String(L), "", String(L)], right: 0 }),
        stem: "What is the length of the hypotenuse of the right triangle shown?", ...mcq(right, wrong),
        expl: `Both legs are ${m(L)}, so it is a 45°-45°-90° triangle: hypotenuse ${m(`= ${L}\\sqrt{2}`)} (check: ${m(`\\sqrt{${L}^2 + ${L}^2} = \\sqrt{${2 * L * L}}`)}).`,
        steps: ["Equal legs: 45-45-90 triangle", "Hypotenuse = leg × √2"], value: right };
    }
    const kind = r.pick(["square-circle", "30-60", "45-hyp"]);
    if (kind === "square-circle") {
      const s = r.int(4, 40), right = m(`${s}`);
      const rad = s % 2 === 0 ? `${s / 2}\\sqrt{2}` : `\\frac{${s}\\sqrt{2}}{2}`;
      const wrong = distract(right, [[m(`${s}\\sqrt{2}`), "used the diameter as the side"], [m(rad), "used the radius as the side"], [m(s % 2 ? `\\frac{${s}}{2}` : `${s / 2}`), "divided the radius by √2 instead of doubling"], [m(`${2 * s}`), "doubled the side"], [m(`${s}\\sqrt{3}`), "used the 30-60-90 ratio"], [m(`${2 * s}\\sqrt{2}`), "doubled the diameter"], [m(`\\frac{${s}\\sqrt{2}}{4}`), "halved the radius"]]);
      return { stem: r.pick([`All four vertices of a square lie on a circle whose radius is ${m(rad)} inches. How long, in inches, is each side of the square?`, `A circle with a radius of ${m(rad)} inches passes through all four corners of a square. What is the length, in inches, of one side of the square?`]),
        ...mcq(right, wrong), expl: `The diagonal of the square is a diameter: ${m(`${s}\\sqrt{2}`)}. A square's diagonal is side ${m("\\times \\sqrt{2}")}, so the side is ${m(s)}.`,
        steps: ["The square's diagonal equals the circle's diameter", "Diagonal = side · √2", "Divide the diameter by √2"], value: right };
    }
    if (kind === "30-60") {
      const x = r.int(2, 24), given = r.pick(["hyp", "long"]);
      // ask for the short leg given hyp, or the hypotenuse given the long leg
      if (given === "hyp") {
        const right = m(`${x}\\sqrt{3}`);
        const wrong = distract(right, [[m(`${x}`), "found the shorter leg"], [m(`${x}\\sqrt{2}`), "used the 45-45-90 ratio"], [m(`${2 * x}\\sqrt{3}`), "multiplied the hypotenuse by √3"], [m(`\\frac{${x}\\sqrt{3}}{3}`), "divided by √3"], [m(`${2 * x}`), "gave the hypotenuse"], [m(`${4 * x}`), "doubled the hypotenuse"]]);
        return { stem: `In right triangle ${m("XYZ")}, the measure of ${m("\\angle Y")} is ${m("90^\\circ")} and the measure of ${m("\\angle X")} is ${m("30^\\circ")}. If ${m(`XZ = ${2 * x}`)}, what is the length of ${m("\\overline{XY}")}?`,
          ...mcq(right, wrong),
          expl: `${m("XZ")} is the hypotenuse, ${m(2 * x)}. The short leg (opposite 30°) is ${m("YZ")} ${m(`= ${x}`)}, and ${m("XY")} is opposite 60°: ${m(`${x}\\sqrt{3}`)}.`,
          steps: ["The hypotenuse is opposite the right angle", "Short leg = half the hypotenuse", "Long leg = short leg × √3"], value: right };
      }
      const right = m(`${2 * x}`);
      const wrong = distract(right, [[m(`${x}\\sqrt{3}`), "used the long leg as the short leg"], [m(`${x}\\sqrt{2}`), "used the 45-45-90 ratio"], [m(`${2 * x}\\sqrt{3}`), "multiplied by √3 instead of dividing"], [m(`${x}`), "found the shorter leg"], [m(`${3 * x}`), "multiplied the short leg by 3"], [m(`${x}\\sqrt{6}`), "multiplied the long leg by √2"], [m(`${4 * x}`), "doubled the hypotenuse"]]);
      return { stem: `In a right triangle, one acute angle measures ${m("60^\\circ")}, and the leg opposite that angle has length ${m(`${x}\\sqrt{3}`)} centimeters. What is the length, in centimeters, of the hypotenuse?`,
        ...mcq(right, wrong), expl: `Long leg ${m(`= x\\sqrt{3}`)} with ${m(`x = ${x}`)}; the hypotenuse is ${m(`2x = ${2 * x}`)}.`,
        steps: ["Long leg = short leg × √3, so short leg = " + x, "Hypotenuse = 2 × short leg"], value: right };
    }
    const h = 2 * r.int(2, 15), right = m(`${h / 2}\\sqrt{2}`), R2 = Math.SQRT2;
    // traps carry their numeric value: two choices with equal values (sqrt 4 and 4/2, sqrt 16 and 16/4) would both be correct-looking
    const q4 = fr(h, 4);
    const cands = [[`${h}\\sqrt{2}`, h * R2, "multiplied by √2 instead of dividing"], [`${h / 2}`, h / 2, "halved the hypotenuse"], [`${h / 2}\\sqrt{3}`, (h / 2) * Math.sqrt(3), "used the 30-60-90 ratio"],
      [q4[1] === 1 ? `${q4[0]}` : `\\frac{${q4[0]}}{${q4[1]}}`, h / 4, "divided by 2 twice"], [halfRt2(h / 2), (h / 4) * R2, "divided by 2 after rationalizing"],
      [`${h}`, h, "assumed the legs equal the hypotenuse"], [Number.isInteger(Math.sqrt(h)) ? null : `\\sqrt{${h}}`, Math.sqrt(h), "took the square root of the hypotenuse"]];
    const seenV = [(h / 2) * R2], wrong = [];
    for (const [t, v, w] of cands) { if (!t || seenV.some((u) => Math.abs(u - v) < 1e-9)) continue; seenV.push(v); wrong.push([m(t), w]); }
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
        expl: `Corresponding angles are congruent, so ${m("\\cos D = \\cos A = \\frac{AC}{AB}")} ${m(`= \\frac{${b * k}}{${c * k}}` + (ftex(vv) === `\\frac{${b * k}}{${c * k}}` ? "" : ` = ${ftex(vv)}`))}.`,
        steps: ["Similar triangles have equal corresponding angles", "cos A = adjacent / hypotenuse", "Reduce the fraction"] };
    }
    if (d === "M") {
      if (r.next() < 0.25) {
        // sin x = cos k for acute angles -> x = 90 - k
        const k = r.int(8, 82), fn = r.next() < 0.5;
        return { stem: `In a right triangle, the measures of the two acute angles are ${m("x^\\circ")} and ${m(`${k}^\\circ`)}. If ${m(fn ? `\\sin(x^\\circ) = \\cos(${k}^\\circ)` : `\\cos(x^\\circ) = \\sin(${k}^\\circ)`)}, what is the value of ${m("x")}?`,
          accepted: [String(90 - k)], value: 90 - k,
          expl: `The acute angles of a right triangle are complementary: ${m(`x = 90 - ${k} = ${90 - k}`)}. (The sine of an angle equals the cosine of its complement.)`,
          steps: ["Acute angles of a right triangle add to 90°", "sin of an angle = cos of its complement", "Subtract"] };
      }
      if (r.next() < 0.33) {
        // 45-45-90 with a labeled leg: the hypotenuse is k√2 (the old "find x = 45" item was a one-glance read)
        const L = r.int(3, 30);
        return { passage: triFig(rightTriPts(1, 1), { sides: [String(L), "", String(L)], angles: ["", "45°", ""], right: 0 }),
          stem: `In the right triangle shown, each leg has length ${m(L)}. The length of the hypotenuse is ${m("k\\sqrt{2}")}. What is the value of ${m("k")}?`, accepted: [String(L)], value: L,
          expl: `In a 45°-45°-90° triangle the hypotenuse is ${m("\\sqrt{2}")} times a leg: ${m(`${L}\\sqrt{2}`)}, so ${m(`k = ${L}`)}.`,
          steps: ["Equal legs: a 45°-45°-90° triangle", "Hypotenuse = leg × √2"] };
      }
      const deg = r.pick([10, 15, 18, 20, 24, 30, 36, 40, 50, 72, 80, 100, 108, 120, 135, 150, 160, 165, 200, 210, 240, 270, 300, 315, 330]), f = fr(deg, 180);
      return { stem: `An angle measures ${m(`${deg}^\\circ`)}. Its measure in radians is ${m("k\\pi")}. What is the value of ${m("k")}?`,
        accepted: [fstr(f)], value: f[0] / f[1],
        expl: `Multiply by ${m("\\frac{\\pi}{180}")}: ${m(`${deg} \\cdot \\frac{\\pi}{180} = ${f[0] === 1 && f[1] === 1 ? "" : ftex(f)}\\pi`)}, so ${m(`k = ${ftex(f)}`)}.`,
        steps: ["Radians = degrees × π/180", "Reduce the fraction"] };
    }
    if (r.next() < 0.5) {
      // H: a conversion inside a second step (a bare radians-to-degrees conversion is an Easy item)
      const f = r.pick([[2, 3], [3, 4], [5, 6], [7, 6], [5, 4], [4, 3], [3, 2], [5, 3], [7, 4], [11, 6], [7, 12], [11, 12]]), tot = (180 * f[0]) / f[1];
      const one = r.int(1, Math.floor(tot / 5) - 1) * 5, ans = tot - one;
      const ftx = `\\frac{${f[0] === 1 ? "" : f[0]}\\pi}{${f[1]}}`;
      return { stem: r.next() < 0.5
          ? `The sum of the measures of angle ${m("A")} and angle ${m("B")} is ${m(ftx)} radians. The measure of angle ${m("A")} is ${m(`${one}^\\circ`)}. What is the measure, in degrees, of angle ${m("B")}?`
          : `Two angles together measure ${m(ftx)} radians. One of them measures ${m(`${one}^\\circ`)}. What is the measure of the other angle, in degrees?`,
        accepted: [String(ans)], value: ans,
        expl: `Convert the sum: ${m(`${ftx} \\cdot \\frac{180}{\\pi} = ${tot}^\\circ`)}. Then the other angle is ${m(`${tot} - ${one} = ${ans}`)} degrees.`,
        steps: ["Convert the radian measure to degrees (× 180/π)", "Subtract the known angle"] };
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
...TRIG,
...SC,
...S4_TRIG,
];
void surd;
