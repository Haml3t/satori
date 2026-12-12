// Extra S.lat templates (coverage gaps): congruence/similarity sufficiency (I/II/III), dilation preserves angles,
// intersecting segments with parallel sides (bow-tie similar triangles). Imported and appended by S.lat.js.
// Survey patterns (pattern study only, no CB text reused):
//  E/M: angle of the image under a dilation / corresponding angle of similar or congruent triangles (SPR)
//  M: bow-tie: AB parallel to DE, AD and BE cross at C -> proportional sides
//  H: which additional information is sufficient to prove similar / congruent (I, II, III);
//     bow-tie with the whole segment given (split a segment in the ratio of the parallel sides)
import { m, distract, mcq } from "./lib.js";
import { fit, seg, text, fig, sideLabel, centroid, lab } from "./geo.js";
import { romanMcq, romanList } from "./roman.js";

const D = (v) => m(`${v}^\\circ`);

export default [
{
  id: "S.lat.sufficient", skill: "S.lat", fmt: "mcq", diffs: ["H"], tags: ["similar-triangles", "congruent-triangles", "triangle-proofs"],
  gen(r) {
    const th = r.int(35, 80);
    if (r.next() < 0.5) {
      // similarity: triangles ABC and FGH share angle B = angle G, AB : FG = 1 : k (sides around the angle)
      const [P, Q, R2] = ["A", "B", "C"], [X, Y, Z] = r.pick([["F", "G", "H"], ["D", "E", "F"], ["J", "K", "L"]]);
      const k = r.pick([2, 3, 4, 5]), ab = r.int(3, 12);
      const pool = [
        { s: `The measure of ${m(`\\angle ${P}`)} is equal to the measure of ${m(`\\angle ${X}`)}.`, t: true, why: ["", "missed angle-angle (AA) similarity with the given pair of angles"] },
        { s: `The measure of ${m(`\\angle ${R2}`)} is equal to the measure of ${m(`\\angle ${Z}`)}.`, t: true, why: ["", "missed angle-angle (AA) similarity using the third angles"] },
        { s: `The length of ${m(`\\overline{${Y}${Z}}`)} is ${k} times the length of ${m(`\\overline{${Q}${R2}}`)}.`, t: true, why: ["", `missed SAS similarity: both sides around the ${th}° angle are scaled by ${k}`] },
        { s: `The length of ${m(`\\overline{${X}${Z}}`)} is ${k} times the length of ${m(`\\overline{${P}${R2}}`)}.`, t: false, why: [`treated side-side-angle as enough: ${m(`\\overline{${P}${R2}}`)} is opposite the known angle, not next to it`, ""] },
        { s: `The length of ${m(`\\overline{${Y}${Z}}`)} is equal to the length of ${m(`\\overline{${Q}${R2}}`)}.`, t: false, why: ["thought one pair of equal sides helps; similar sides must be in the same ratio as the others", ""] },
        { s: `The sum of the measures of ${m(`\\angle ${P}`)} and ${m(`\\angle ${R2}`)} is ${D(180 - th)}.`, t: false, why: ["counted a fact that is true for every triangle with that angle as new information", ""] },
        { s: `The length of ${m(`\\overline{${X}${Z}}`)} is greater than the length of ${m(`\\overline{${P}${R2}}`)}.`, t: false, why: ["thought knowing which side is longer fixes the shape", ""] },
      ];
      const st = r.sample(pool, 3);
      return { stem: `For triangles ${m(`${P}${Q}${R2}`)} and ${m(`${X}${Y}${Z}`)}, the measures of ${m(`\\angle ${Q}`)} and ${m(`\\angle ${Y}`)} are each ${D(th)}, ${m(`${P}${Q} = ${ab}`)}, and ${m(`${X}${Y} = ${ab * k}`)}. Which of the facts below, if added, would be enough on its own to show that triangle ${m(`${P}${Q}${R2}`)} is similar to triangle ${m(`${X}${Y}${Z}`)}?${romanList(st.map((x) => x.s))}`,
        ...romanMcq(st.map((x) => x.t), st.map((x) => x.why)),
        expl: `Already known: one pair of equal angles (${m(`\\angle ${Q}`)} and ${m(`\\angle ${Y}`)}) and the sides next to it in ratio ${m(`1 : ${k}`)}. A second pair of equal angles gives AA; the other side next to the angle in the same ratio gives SAS. A side opposite the angle (SSA), equal sides, or facts true for every such triangle do not prove similarity.`,
        steps: ["List what is already known (one angle, the sides next to it)", "For each statement, check AA, SAS (same ratio, included angle) or SSS", "Reject side-side-angle and facts that hold for every triangle"] };
    }
    // congruence: triangles ABC and DEF with AB = DE = s and angle A = angle D
    const s = r.int(4, 15), unit = r.pick(["inches", "centimeters", "units"]);
    const pool = [
      { s: `The lengths of ${m("\\overline{AC}")} and ${m("\\overline{DF}")} are equal.`, t: true, why: ["", "missed side-angle-side (SAS): the angle sits between the two equal sides"] },
      { s: `The measures of ${m("\\angle B")} and ${m("\\angle E")} are equal.`, t: true, why: ["", "missed angle-side-angle (ASA)"] },
      { s: `The measures of ${m("\\angle C")} and ${m("\\angle F")} are equal.`, t: true, why: ["", "missed angle-angle-side (AAS): the third angles are then equal too"] },
      { s: `The lengths of ${m("\\overline{BC}")} and ${m("\\overline{EF}")} are equal.`, t: false, why: ["treated side-side-angle as a congruence rule", ""] },
      { s: `The measures of ${m("\\angle B")} and ${m("\\angle C")} are equal.`, t: false, why: ["used a fact about triangle ABC alone; it says nothing about triangle DEF", ""] },
      { s: `The measure of ${m("\\angle E")} is ${D(180 - th)} minus the measure of ${m("\\angle F")}.`, t: false, why: ["counted the triangle angle sum (always true) as new information", ""] },
      { s: `Both triangles are acute triangles.`, t: false, why: ["thought the type of triangle fixes its size and shape", ""] },
    ];
    const st = r.sample(pool, 3);
    return { stem: `In triangle ${m("ABC")} and triangle ${m("DEF")}, ${m("AB")} and ${m("DE")} each have length ${m(s)} ${unit}, and ${m("\\angle A")} and ${m("\\angle D")} each measure ${D(th)}. Which of the facts below, if added, would be enough on its own to show that triangle ${m("ABC")} is congruent to triangle ${m("DEF")}?${romanList(st.map((x) => x.s))}`,
      ...romanMcq(st.map((x) => x.t), st.map((x) => x.why)),
      expl: "Known: one side and one angle at an end of it. Adding the other side next to the angle gives SAS; adding the angle at the other end gives ASA; adding the third angle gives AAS. The side opposite the angle gives only SSA, which does not prove congruence; facts about one triangle or always-true facts add nothing.",
      steps: ["List what is already known (side AB = DE, angle A = angle D)", "Test each statement against SSS, SAS, ASA, AAS", "Side-side-angle is not a congruence rule"] };
  },
},
{
  id: "S.lat.dilate-angle", skill: "S.lat", fmt: "spr", diffs: ["E", "M"], tags: ["dilation", "similar-triangles", "angle-measure"],
  gen(r, d) {
    const a = r.int(25, 85), b = r.int(25, 150 - a), c = 180 - a - b;
    if (d === "E") {
      const k = r.pick([2, 3, 4, 5, "\\frac{1}{2}", "\\frac{1}{3}", "\\frac{5}{2}"]), sides = [r.int(3, 12), r.int(3, 12)];
      const [P, Q, R] = r.pick([["P", "Q", "R"], ["A", "B", "C"], ["D", "E", "F"], ["L", "M", "N"], ["X", "Y", "Z"]]);
      const at = r.int(0, 2), V = [P, Q, R][at], ang = r.int(25, 130);
      const near = [[`${P}${Q}`, `${P}${R}`], [`${P}${Q}`, `${Q}${R}`], [`${P}${R}`, `${Q}${R}`]][at];   // the two sides that meet at V
      const intro = r.pick([
        `Triangle ${m(`${P}${Q}${R}`)} is dilated by a scale factor of ${m(k)} to form triangle ${m(`${P}'${Q}'${R}'`)}, where each primed vertex is the image of the vertex with the same letter.`,
        `A dilation with scale factor ${m(k)} maps triangle ${m(`${P}${Q}${R}`)} onto triangle ${m(`${P}'${Q}'${R}'`)}, and ${m(`${P}'`)}, ${m(`${Q}'`)}, and ${m(`${R}'`)} are the images of ${m(P)}, ${m(Q)}, and ${m(R)}.`,
        `Triangle ${m(`${P}'${Q}'${R}'`)} is the image of triangle ${m(`${P}${Q}${R}`)} after a dilation by a factor of ${m(k)}, with ${m(`${P}'`)}, ${m(`${Q}'`)}, and ${m(`${R}'`)} corresponding to ${m(P)}, ${m(Q)}, and ${m(R)}.`,
      ]);
      return { stem: `${intro} In triangle ${m(`${P}${Q}${R}`)}, ${m(`${near[0]} = ${sides[0]}`)}, ${m(`${near[1]} = ${sides[1]}`)}, and the measure of ${m(`\\angle ${V}`)} is ${D(ang)}. What is the measure, in degrees, of ${m(`\\angle ${V}'`)}?`,
        accepted: [String(ang)], value: ang,
        expl: `A dilation multiplies lengths by the scale factor but keeps every angle measure. ${m(`\\angle ${V}'`)} corresponds to ${m(`\\angle ${V}`)}, so it measures ${D(ang)}.`,
        steps: ["Dilations preserve angle measure", `Match ${V}' with ${V}`, "Lengths scale; angles do not"] };
    }
    if (r.next() < 0.5) {
      // similar triangles with a right angle: complementary angle at a non-matching vertex
      const [A, B, C] = ["A", "B", "C"], [X, Y, Z] = r.pick([["D", "E", "F"], ["R", "S", "T"], ["U", "V", "W"]]), x = r.int(12, 78);
      const sim = r.next() < 0.5 ? "similar" : "congruent";
      return { stem: `Triangles ${m(`${A}${B}${C}`)} and ${m(`${X}${Y}${Z}`)} are ${sim}, where ${m(A)} corresponds to ${m(X)}, and ${m(`\\angle ${B}`)} and ${m(`\\angle ${Y}`)} are right angles. The measure of ${m(`\\angle ${A}`)} is ${D(x)}. What is the measure, in degrees, of ${m(`\\angle ${Z}`)}?`,
        accepted: [String(90 - x)], value: 90 - x,
        expl: `${m(`\\angle ${X} = \\angle ${A} = ${x}^\\circ`)} and ${m(`\\angle ${Y} = 90^\\circ`)}. So ${m(`\\angle ${Z} = 180 - 90 - ${x} = ${90 - x}`)}.`,
        steps: ["Corresponding angles of similar/congruent triangles are equal", `The right angles are at ${B} and ${Y}`, "Use the angle sum: 180 − 90 − the known angle"] };
    }
    const k = r.pick([2, 3, "\\frac{1}{2}", "\\frac{3}{2}", "\\frac{2}{3}"]);
    return { stem: `Triangle ${m("JKL")} is dilated by a scale factor of ${m(k)} with center ${m("J")} to form triangle ${m("J'K'L'")}, where ${m("J'")}, ${m("K'")}, and ${m("L'")} correspond to ${m("J")}, ${m("K")}, and ${m("L")}, respectively. The measure of ${m("\\angle J")} is ${D(a)} and the measure of ${m("\\angle K")} is ${D(b)}. What is the measure, in degrees, of ${m("\\angle L'")}?`,
      accepted: [String(c)], value: c,
      expl: `In triangle ${m("JKL")}, ${m(`\\angle L = 180 - ${a} - ${b} = ${c}^\\circ`)}. A dilation keeps angle measures, so ${m(`\\angle L' = ${c}^\\circ`)}.`,
      steps: ["Find angle L from the triangle angle sum", "Dilations preserve angle measure", "Angle L' equals angle L"] };
  },
},
{
  id: "S.lat.bowtie", skill: "S.lat", fmt: "mcq", diffs: ["M", "H"], tags: ["similar-triangles", "parallel-lines", "vertical-angles"],
  gen(r, d) {
    // AB parallel to DE, AD and BE intersect at C: triangle ABC ~ triangle DEC
    const u = r.int(2, 6); let v = r.int(2, 7); if (v === u) v = u + 1;
    const unit = r.pick(["", " centimeters", " inches", " units"]);
    const k = v / u, kd = Math.max(0.6, Math.min(1.7, k));
    const A = [0, 1.15], B = [0, 0], C = [1, 0.5], Dp = [1 + kd, 0.5 - 0.5 * kd * 1], E = [1 + kd, 0.5 + 0.65 * kd];
    // E and D: C + kd*(C - B) and C + kd*(C - A)
    const Dq = [C[0] + kd * (C[0] - A[0]), C[1] + kd * (C[1] - A[1])], Eq = [C[0] + kd * (C[0] - B[0]), C[1] + kd * (C[1] - B[1])];
    void Dp; void E;
    const Q = fit([A, B, C, Dq, Eq]), [qa, qb, qc, qd, qe] = Q, gL = centroid([qa, qb, qc]), gR = centroid([qc, qd, qe]);
    const draw = (lbls) => {
      let b = seg(qa, qb) + seg(qe, qd) + seg(qa, qd) + seg(qb, qe);
      b += text([qa[0] - 13, qa[1]], "A", "middle", `font-style="italic"`) + text([qb[0] - 13, qb[1]], "B", "middle", `font-style="italic"`);
      b += text([qd[0] + 13, qd[1]], "D", "middle", `font-style="italic"`) + text([qe[0] + 13, qe[1]], "E", "middle", `font-style="italic"`);
      b += text([qc[0], qc[1] - 15], "C", "middle", `font-style="italic"`);
      if (lbls.AB) b += sideLabel(qa, qb, lab(lbls.AB), gL, 16);
      if (lbls.DE) b += sideLabel(qe, qd, lab(lbls.DE), gR, 16);
      if (lbls.AC) b += sideLabel(qa, qc, lab(lbls.AC), gL, 12);
      if (lbls.CD) b += sideLabel(qc, qd, lab(lbls.CD), gR, 12);
      return fig(b);
    };
    if (d === "M") {
      const s = r.int(1, 4), t = r.int(1, 3), AB = u * s, DE = v * s, AC = u * t, CD = v * t;
      if (s === t) return this.gen(r, d);   // s = t makes AB = AC, so the key DE would equal the given CD
      const wrong = distract(DE, [[(AB * u) / v, "set up the ratio upside down"], [AB + CD - AC, "added the difference of the segments instead of scaling"], [AB * CD, "multiplied without dividing by AC"],
        [AC + CD, "added AC and CD (that is AD)"], [CD, "matched DE with CD"], [AB, "assumed the parallel sides are equal"], [(AB * AC) / CD, "matched AB with CD instead of AC"], [(AC * CD) / AB, "used AB in the denominator"], [AB + CD, "added AB and CD"],
        [Math.abs(AB - CD + AC) || null, "subtracted the difference of the segments instead of scaling"], [AC * CD, "multiplied the two segments"], [2 * AB, "assumed a scale factor of 2"],
        [Math.round((AB * CD) / (AC + CD)), "divided by AD instead of AC"], [AB + AC + CD, "added all the given lengths"], [AB + AC, "added AB and AC"]]
        .filter(([v2]) => Number.isInteger(v2) && v2 > 0));
      if (wrong.filter(([, w]) => !/slip/.test(w)).length < 5) return this.gen(r, d);   // tiny values collide: re-roll
      return { passage: draw({ AB: `${AB}`, AC: `${AC}`, CD: `${CD}`, DE: "x" }),
        stem: `In the figure, ${m("\\overline{AD}")} and ${m("\\overline{BE}")} intersect at point ${m("C")}, and ${m("\\overline{AB}")} is parallel to ${m("\\overline{DE}")}. If ${m(`AB = ${AB}`)}, ${m(`AC = ${AC}`)}, and ${m(`CD = ${CD}`)}${unit ? `, all in${unit},` : ","} what is the length of ${m("\\overline{DE}")}${unit ? `, in${unit}` : ""}?`,
        ...mcq(m(DE), wrong.map(([v2, w]) => [m(v2), w])),
        expl: `Vertical angles at ${m("C")} are equal and alternate interior angles at ${m("A")} and ${m("D")} are equal, so ${m("\\triangle ABC \\sim \\triangle DEC")}. ${m(`\\frac{DE}{AB} = \\frac{CD}{AC}`)}: ${m(`DE = ${AB} \\cdot \\frac{${CD}}{${AC}} = ${DE}`)}.`,
        steps: ["Vertical angles + alternate interior angles: the two triangles are similar", "Match sides: AB ↔ DE, AC ↔ DC", "Set up the proportion and solve"], value: DE };
    }
    // H: AB, DE and the whole segment AD given; find CD
    const s = r.int(1, 4), t = r.int(1, 4), AB = u * s, DE = v * s, AD = (u + v) * t, CD = v * t, AC = u * t;
    if (s === t) return this.gen(r, d);   // s = t makes the key CD equal the given DE
    const wrong = distract(CD, [[AC, "gave AC instead of CD"], [AD / 2, "assumed C is the midpoint of AD"], [(AD * DE) / AB, "used AD itself in the proportion as if it were AC"], [AD - DE, "subtracted DE from AD"],
      [(AD * AB) / DE, "used the ratio upside down with AD"], [AD - AB, "subtracted AB from AD"], [DE, "assumed CD equals DE"], [Math.abs(DE - AB), "subtracted the parallel sides"], [AD, "gave the whole segment AD"], [AB + DE, "added the parallel sides"],
      [Math.round((AD * u) / v), "split AD in the ratio DE : AB (upside down)"], [AD + DE, "added DE to AD"], [Math.round((AD * DE) / (AB + DE + AD)), "divided by the sum of all three lengths"],
      [AD * 2, "doubled AD"], [CD + t, "arithmetic slip"], [CD + 1, "arithmetic slip"]]
      .filter(([v2]) => Number.isInteger(v2) && v2 > 0 && v2 !== CD));
    return { passage: draw({ AB: `${AB}`, DE: `${DE}` }),
      stem: `In the figure, ${m("\\overline{AD}")} and ${m("\\overline{BE}")} intersect at point ${m("C")}, and ${m("\\overline{AB}")} is parallel to ${m("\\overline{DE}")}. If ${m(`AB = ${AB}`)}, ${m(`DE = ${DE}`)}, and ${m(`AD = ${AD}`)}, what is the length of ${m("\\overline{CD}")}?`,
      ...mcq(m(CD), wrong.map(([v2, w]) => [m(v2), w])),
      expl: `${m("\\triangle ABC \\sim \\triangle DEC")}, so ${m(`\\frac{AC}{CD} = \\frac{AB}{DE} = \\frac{${AB}}{${DE}}`)}. ${m("AD")} splits in the ratio ${m(`${u} : ${v}`)}: ${m(`CD = ${AD} \\cdot \\frac{${v}}{${u + v}} = ${CD}`)}.`,
      steps: ["The triangles are similar (vertical angles, alternate interior angles)", `AC : CD = AB : DE = ${u} : ${v}`, `Split AD = ${AD} in that ratio`], value: CD };
  },
},
];
