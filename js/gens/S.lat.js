// Lines, angles, and triangles.
// Survey patterns (pattern study only, no CB text reused):
//  E: triangle angle sum, isosceles base angles, right triangle missing acute angle, parallel lines + transversal
//  M: exterior angle, similar triangles (shadows, proportional sides), angle at a vertex shared by two triangles
//  H: transversal with algebraic angle measures and sums, polygon interior angles, similar triangles inside a triangle
import { fr, ftex, fstr, m, distract, mcq } from "./lib.js";
import { fit, seg, text, fig, triFig, lab, dot, angleLabel } from "./geo.js";
import { S4_LAT } from "./gaps4-s.js";
import LAT2 from "./S.lat2.js";   // coverage-gap templates: sufficiency I/II/III, dilation angles, bow-tie

const D = (v) => m(`${v}^\\circ`);

// Two horizontal parallel lines cut by a transversal at acute angle t (degrees, measured from horizontal).
// labels: {pos: text} where pos is one of 8 angle slots "U-TL","U-TR","U-BL","U-BR","L-TL",... (U = upper line).
function parallelFig(t, labels, names = ["ℓ", "m"]) {
  const W = 320, H = 240, y1 = 80, y2 = 165, rad = (t * Math.PI) / 180;
  const dx = (y2 - y1) / Math.tan(rad), xU = 160 + dx / 2 - 10, xL = xU - dx;
  const ext = 70, ux = Math.cos(rad), uy = -Math.sin(rad);
  let b = seg([20, y1], [300, y1]) + seg([20, y2], [300, y2]);
  b += seg([xL - ext * ux, y2 - ext * uy], [xU + ext * ux, y1 + ext * uy]);
  b += text([306, y1], lab(names[0]), "start", `font-style="italic"`) + text([306, y2], lab(names[1]), "start", `font-style="italic"`);
  for (const [pos, t2] of Object.entries(labels)) {
    const [line, slot] = pos.split("-"), X = line === "U" ? xU : xL, Y = line === "U" ? y1 : y2;
    // label on the bisector of the region; regions TR, TL, BL, BR have bisectors at t/2 + 0/90/180/270 degrees
    const k = { TR: 0, TL: 1, BL: 2, BR: 3 }[slot], ang = ((t / 2 + 90 * k) * Math.PI) / 180;
    const open = slot === "TR" || slot === "BL" ? t : 180 - t, dist = Math.min(46, 11 / Math.sin((open * Math.PI) / 360) + 9);
    b += text([X + dist * Math.cos(ang), Y - dist * Math.sin(ang)], lab(t2));
  }
  return fig(b, true, W, H);
}
// angle slot -> measure, given acute angle a at the upper-right of each intersection
// With the transversal rising to the right: TR and BL are acute (a), TL and BR obtuse.
const slotVal = (slot, a) => (slot === "TR" || slot === "BL" ? a : 180 - a);

export default [
{
  id: "S.lat.tri-sum", skill: "S.lat", fmt: "mcq", diffs: ["E", "M"], tags: ["triangle-angle-sum", "isosceles", "exterior-angle"],
  gen(r, d) {
    const kind = d === "E" ? r.pick(["sum", "iso", "right"]) : r.pick(["ext", "iso-vertex"]);
    if (kind === "sum") {
      const X = r.int(15, 100), Y = r.int(15, 160 - X), Z = 180 - X - Y;
      const [p, q, s] = r.pick([["X", "Y", "Z"], ["A", "B", "C"], ["J", "K", "L"]]);
      const wrong = distract(Z, [[X + Y, "added the given angles and stopped"], [360 - X - Y, "used 360 instead of 180"], [Math.abs(X - Y), "subtracted the two given angles"], [(X + Y) / 2, "averaged the given angles"], [Math.round((180 - X - Y) / 2), "halved the missing angle"],
        [90 - X - Y, "used 90 instead of 180"], [Z - 10, "arithmetic slip"], [180 - X, "subtracted only one angle"], [180 - Y, "subtracted only one angle"], [Z + 10, "arithmetic slip"]].filter(([v]) => v > 0));
      return { stem: `In ${m(`\\triangle ${p}${q}${s}`)}, the measure of ${m(`\\angle ${p}`)} is ${D(X)} and the measure of ${m(`\\angle ${q}`)} is ${D(Y)}. What is the measure of ${m(`\\angle ${s}`)}?`,
        ...mcq(D(Z), wrong.map(([v, w]) => [D(v), w])),
        expl: `The angles of a triangle sum to ${D(180)}: ${m(`180 - ${X} - ${Y} = ${Z}`)}.`,
        steps: ["Angles in a triangle sum to 180°", `Subtract ${X} and ${Y} from 180`], value: Z };
    }
    if (kind === "right") {
      const a = r.int(8, 81), b = 90 - a;
      const wrong = distract(b, [[180 - a, "forgot the right angle"], [90 + a, "added instead of subtracting"], [270 - a, "used 360 for the angle sum"], [a, "assumed the acute angles are equal"], [b + 10, "arithmetic slip"], [a / 2, "halved the given angle"], [Math.abs(a - 45) || null, "subtracted from 45"], [180 - 90 - b === a ? 180 - 2 * a : null, "subtracted the given angle twice from 180"], [360 - 90 - a, "used 360 for the angle sum"], [a + 45, "added 45"]].filter(([v]) => v > 0 && v < 360 && Number.isInteger(v)));
      // draw with the angle clamped to 25-65 degrees (figure not to scale): at 8 degrees the triangle was a sliver and
      // the x label sat on the right-angle vertex
      const da = Math.min(Math.max(a, 25), 65), pts = [[0, 0], [1, 0], [0, Math.tan((da * Math.PI) / 180)]];
      return { passage: triFig(pts, { angles: ["", `${a}°`, "x°"], right: 0 }),
        stem: `In the right triangle shown, what is the value of ${m("x")}?`,
        ...mcq(m(b), wrong.map(([v, w]) => [m(v), w])),
        expl: `The two acute angles of a right triangle sum to ${D(90)}: ${m(`x = 90 - ${a} = ${b}`)}.`,
        steps: ["The right angle is 90°, so the other two sum to 90°", `Subtract ${a} from 90`], value: b };
    }
    if (kind === "iso") {
      const L = 2 * r.int(10, 75), J = (180 - L) / 2;
      const wrong = distract(J, [[180 - L, "forgot to split between the two equal angles"], [L / 2, "halved the given angle"], [(360 - L) / 2, "used 360 instead of 180"], [L, "assumed all angles equal the given one"], [J + 10, "arithmetic slip"], [J - 5, "arithmetic slip"], [(180 - L) / 3, "divided by 3 instead of 2"], [90 + L / 2, "added half the given angle to 90"], [(180 + L) / 2, "added the given angle before halving"], [180 - 2 * L > 0 ? 180 - 2 * L : null, "treated the given angle as one of the equal pair"]].filter(([v, w]) => w && Number.isInteger(v)));
      return { stem: `In ${m("\\triangle JKL")}, the measures of ${m("\\angle J")} and ${m("\\angle K")} are equal, and the measure of ${m("\\angle L")} is ${D(L)}. What is the measure of ${m("\\angle J")}?`,
        ...mcq(D(J), wrong.map(([v, w]) => [D(v), w])),
        expl: `${m(`2x + ${L} = 180`)}, so ${m(`x = ${J}`)}.`,
        steps: [`Write ${m(`2x + ${L} = 180`)}`, "Solve for x"], value: J };
    }
    if (kind === "iso-vertex") {
      const B = r.int(20, 80), V = 180 - 2 * B;
      const wrong = distract(V, [[180 - B, "subtracted only one base angle"], [B, "assumed the vertex angle equals a base angle"], [90 - B, "used 90 as the angle sum"], [360 - 2 * B, "used 360 instead of 180"], [V + 10, "arithmetic slip"], [2 * B, "doubled the base angle"], [(180 - B) / 2, "split the rest as if Q were the vertex angle"], [180 - 3 * B > 0 ? 180 - 3 * B : null, "subtracted three base angles"], [90 + B, "added 90 to the base angle"], [180 - 2 * V > 0 ? 180 - 2 * V : null, "treated the vertex angle as a base angle"]].filter(([v]) => v > 0));
      return { stem: `In isosceles triangle ${m("PQR")}, ${m("PQ = PR")} and the measure of ${m("\\angle Q")} is ${D(B)}. What is the measure of ${m("\\angle P")}?`,
        ...mcq(D(V), wrong.map(([v, w]) => [D(v), w])),
        expl: `Equal sides are opposite equal angles, so ${m(`\\angle R = \\angle Q = ${B}^\\circ`)}. ${m(`\\angle P = 180 - 2(${B}) = ${V}`)}.`,
        steps: ["Angles opposite the equal sides are equal", `Subtract both base angles from 180`], value: V };
    }
    // exterior angle: two sides extended
    const a = r.int(25, 80), b = r.int(25, 150 - a), x = a + b;
    const wrong = distract(x, [[180 - a - b, "found the third interior angle, not the exterior angle"], [180 - a, "used only one remote angle"], [Math.abs(a - b), "subtracted the remote angles"], [360 - a - b, "used 360"], [x + 10, "arithmetic slip"], [180 - b, "used only one remote angle"], [(a + b) / 2, "averaged the remote angles"]].filter(([v]) => v > 0 && Number.isInteger(v)));
    const A2 = (a * Math.PI) / 180, B2 = (b * Math.PI) / 180;
    // triangle with base angles a (left) and b (right)? Put remote angles a at left, b at top; exterior at right.
    const C = 180 - a - b, Cr = (C * Math.PI) / 180;
    const top = [Math.sin(Cr) / Math.sin(A2 + Cr) * Math.cos(A2), Math.sin(Cr) / Math.sin(A2 + Cr) * Math.sin(A2)];
    const pts = [[0, 0], [1, 0], top, [1.45, 0]];
    void B2;
    const Q = fit(pts);
    const body = seg(Q[0], Q[3]) + seg(Q[0], Q[2]) + seg(Q[1], Q[2]) +
      angleLabel(Q[0], Q[1], Q[2], `${a}°`, 11 / Math.sin(A2 / 2) + 8) + angleLabel(Q[2], Q[0], Q[1], `${b}°`, 11 / Math.sin(B2 / 2) + 8) +
      angleLabel(Q[1], Q[3], Q[2], lab("x°"), Math.min(40, 11 / Math.sin((x * Math.PI) / 360) + 8));
    return { passage: fig(body), stem: `In the figure shown, one side of the triangle is extended. What is the value of ${m("x")}?`,
      ...mcq(m(x), wrong.map(([v, w]) => [m(v), w])),
      expl: `An exterior angle equals the sum of the two remote interior angles: ${m(`x = ${a} + ${b} = ${x}`)}.`,
      steps: ["Identify the two interior angles not adjacent to x", "Add them (exterior angle theorem)"], value: x };
  },
},
{
  id: "S.lat.parallel", skill: "S.lat", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["parallel-lines", "transversal"],
  gen(r, d) {
    const slots = ["TL", "TR", "BL", "BR"];
    if (d !== "H") {
      const a = r.int(30, 80), given = `${r.pick(["U", "L"])}-${r.pick(slots)}`;
      let ask = `${r.pick(["U", "L"])}-${r.pick(slots)}`; while (ask === given) ask = `${r.pick(["U", "L"])}-${r.pick(slots)}`;
      if (d === "M" && slotVal(ask.split("-")[1], a) === slotVal(given.split("-")[1], a)) ask = `${ask[0]}-${ask[2] === "T" ? (ask[3] === "L" ? "TR" : "TL") : ask[3] === "L" ? "BR" : "BL"}`;
      const gv = slotVal(given.split("-")[1], a), xv = slotVal(ask.split("-")[1], a);
      const wrong = distract(xv, [[180 - xv, xv === gv ? "assumed the angles are supplementary" : "assumed the angles are congruent"], [90 - (gv % 90), "assumed the angles are complementary"],
        [360 - gv, "subtracted from 360"], [gv / 2, "halved the given angle"], [xv + 10, "arithmetic slip"], [xv === gv ? 360 - 2 * gv : 2 * gv, xv === gv ? "subtracted twice the angle from 360" : "doubled the given angle"], [90 + (gv % 90), "added 90 to the angle"], [180 - gv / 2, "halved before subtracting from 180"], [Math.abs(90 - gv), "subtracted the angle from 90"], [gv + 90 === xv ? null : gv + 90, "added 90 (assumed a right angle)"], [360 - xv, "found the reflex angle"], [xv === gv ? 180 + gv : gv, xv === gv ? "added 180" : "assumed the angles are congruent"]].filter(([v]) => v != null && v > 0 && v < 360 && Number.isInteger(v)));
      const names = r.pick([["ℓ", "m"], ["j", "k"], ["p", "q"]]);
      return { passage: parallelFig(a, { [given]: `${gv}°`, [ask]: "x°" }, names),
        stem: `In the figure, line ${m(names[0] === "ℓ" ? "\\ell" : names[0])} and line ${m(names[1])} are parallel. Find the value of ${m("x")}.`,
        ...mcq(m(xv), wrong.map(([v, w]) => [m(v), w])),
        expl: xv === gv ? `The angles are congruent (vertical / corresponding / alternate angles), so ${m(`x = ${gv}`)}.`
          : `The angles are supplementary (they form a linear pair, or match one that does), so ${m(`x = 180 - ${gv} = ${xv}`)}.`,
        steps: ["Decide whether the angles are both acute/both obtuse (congruent) or one of each (supplementary)", xv === gv ? "Set them equal" : "Subtract from 180"], value: xv };
    }
    // H: one angle is (px + q)° with x UNKNOWN; the sum of four angles of one kind is an expression in x
    const isObt = r.next() < 0.5, askObt = r.next() < 0.5, p = r.pick([2, 3, 4, 5, 6, 7]), q = r.nonzero(-40, 40);
    const ex = (a, b) => `${a === 1 ? "" : a === -1 ? "-" : a}x ${b < 0 ? "-" : "+"} ${Math.abs(b)}`;   // ax + b
    const same = askObt === isObt;
    // same kind: 4(px + q) = 4px + 4q ; other kind: 4(180 - px - q) = -4px + 720 - 4q
    const right = same ? ex(4 * p, 4 * q) : ex(-4 * p, 720 - 4 * q);
    const wrong = distract(right, [
      [same ? ex(-4 * p, 720 - 4 * q) : ex(4 * p, 4 * q), "mixed up which angles are congruent to the given one"],
      [same ? ex(p, q) : ex(-p, 180 - q), "found one angle, not the sum of four"],
      [same ? ex(8 * p, 8 * q) : ex(-8 * p, 1440 - 8 * q), "counted all eight angles"],
      [same ? ex(4 * p, q) : ex(-4 * p, 720 - q), "multiplied only the x-term by 4"],
      [same ? ex(4 * p, -4 * q) : ex(-4 * p, 720 + 4 * q), "sign error on the constant"],
      [same ? ex(-4 * p, 360 - 4 * q) : ex(-4 * p, 360 - 4 * q), "used 90° instead of 180° for the supplement"],
      [same ? ex(2 * p, 2 * q) : ex(-2 * p, 360 - 2 * q), "counted only two of the four angles"],
    ], (z) => z);
    const kindW = (o) => (o ? "obtuse" : "acute");
    return { stem: `Two parallel lines are cut by a transversal that is not perpendicular to them, so four of the eight angles formed are acute and four are obtuse. One of the ${kindW(isObt)} angles measures ${m(`(${ex(p, q)})^\\circ`)}. Which expression represents the sum, in degrees, of the measures of the four ${kindW(askObt)} angles?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
      expl: same ? `All four ${kindW(askObt)} angles are congruent to the given one, so the sum is ${m(`4(${ex(p, q)}) = ${right}`)}.`
        : `Each ${kindW(askObt)} angle is supplementary to the given ${kindW(isObt)} angle: ${m(`180 - (${ex(p, q)}) = ${ex(-p, 180 - q)}`)}. All four are congruent, so the sum is ${m(`4(${ex(-p, 180 - q)}) = ${right}`)}.`,
      steps: ["Acute and obtuse angles here are supplementary", "All four angles of one kind are congruent", "Multiply the expression for one angle by 4"], value: m(right) };
  },
},
{
  id: "S.lat.similar", skill: "S.lat", fmt: "mcq", diffs: ["M", "H"], tags: ["similar-triangles", "proportions"],
  gen(r, d) {
    if (d === "M") {
      if (r.next() < 0.5) {
        // shadows
        const s1 = r.int(2, 9), k = r.pick([2, 3, 4, 5]) , h1 = s1 * k, s2 = r.int(2, 12); const h2 = s2 * k;
        if (s2 === s1) return this.gen(r, d);
        const wrong = distract(h2, [[fr(s1 * s2, h1)[1] === 1 ? (s1 * s2) / h1 : null, "set up the ratio upside down"], [h1 + s2 - s1, "added the difference instead of scaling"], [h1 * s2, "multiplied without dividing"], [h2 + k, "arithmetic slip"], [h2 - 1, "arithmetic slip"], [h1 + s2, "added the new shadow to the first height"], [s2 + k, "added the ratio to the shadow"], [Number.isInteger((h1 * s1) / s2) ? (h1 * s1) / s2 : null, "matched the height with the wrong shadow"], [h1, "assumed equal heights"], [s2 * s1, "multiplied the two shadows"], [Math.round((h1 + s2) / 2), "averaged the height and shadow"]].filter(([v]) => v != null && v > 0));
        return { stem: `Two poles stand perpendicular to flat ground. One pole is ${m(h1)} feet tall and casts a shadow ${m(s1)} feet long. At the same time, the other pole casts a shadow ${m(s2)} feet long. How tall, in feet, is the other pole?`,
          ...mcq(m(h2), wrong.map(([v, w]) => [m(v), w])),
          expl: `The triangles are similar: ${m(`\\frac{${h1}}{${s1}} = \\frac{h}{${s2}}`)}, so ${m(`h = ${h2}`)}.`,
          steps: ["Heights and shadows form similar right triangles", "Set up the proportion height/shadow", "Cross-multiply and solve"], value: h2 };
      }
      // DE parallel to BC inside triangle ABC
      const AD = r.int(2, 9), DB = r.int(2, 9), DE = r.int(2, 10) * (AD), BC = DE * (AD + DB) / AD;
      const wrong = distract(BC, [[DE * (AD + DB) / DB, "used DB instead of AB in the ratio"], [DE * DB / AD, "compared DB to AD instead of AB to AD"], [DE + DB, "added instead of scaling"], [DE * AD / (AD + DB), "set up the ratio upside down"], [DE * 2, "assumed D is a midpoint"], [DE + AD + DB, "added the segment lengths"], [DE * (AD + DB), "multiplied by AB without dividing by AD"], [DE, "assumed parallel segments are equal"]].filter(([v]) => Number.isInteger(v) && v > 0));
      const legacy = wrong.length < 3 ? distract(BC, [...wrong, [BC + AD, "arithmetic slip"], [BC - 1, "arithmetic slip"], [BC + 2, "arithmetic slip"]]) : wrong;
      const tA = [0.35, 1], tB = [0, 0], tC = [1, 0], f = AD / (AD + DB);
      const Dp = [tA[0] + (tB[0] - tA[0]) * f, tA[1] + (tB[1] - tA[1]) * f], Ep = [tA[0] + (tC[0] - tA[0]) * f, tA[1] + (tC[1] - tA[1]) * f];
      const Q = fit([tA, tB, tC, Dp, Ep]);
      const body = seg(Q[0], Q[1]) + seg(Q[1], Q[2]) + seg(Q[2], Q[0]) + seg(Q[3], Q[4]) +
        text([Q[0][0], Q[0][1] - 12], "A", "middle", `font-style="italic"`) + text([Q[1][0] - 12, Q[1][1] + 6], "B", "middle", `font-style="italic"`) + text([Q[2][0] + 12, Q[2][1] + 6], "C", "middle", `font-style="italic"`) +
        text([Q[3][0] - 12, Q[3][1]], "D", "middle", `font-style="italic"`) + text([Q[4][0] + 12, Q[4][1]], "E", "middle", `font-style="italic"`);
      return { passage: fig(body), stem: `In the figure, ${m("\\overline{DE}")} is parallel to ${m("\\overline{BC}")}, ${m(`AD = ${AD}`)}, ${m(`DB = ${DB}`)}, and ${m(`DE = ${DE}`)}. What is the length of ${m("\\overline{BC}")}?`,
        ...mcq(m(BC), legacy.map(([v, w]) => [m(v), w])),
        expl: `${m("\\triangle ADE \\sim \\triangle ABC")}, with ${m(`AB = ${AD} + ${DB} = ${AD + DB}`)}. ${m(`\\frac{BC}{${DE}} = \\frac{${AD + DB}}{${AD}}`)}, so ${m(`BC = ${BC}`)}.`,
        steps: ["Parallel lines make the small and large triangles similar", `Find ${m("AB = AD + DB")}`, "Set up the proportion and solve"], value: BC };
    }
    // H: similar triangles with a scale factor; find a side via a ratio of other sides
    const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]]);
    const k = r.pick([fr(1, 2), fr(3, 2), fr(2, 1), fr(3, 1), fr(5, 2), fr(1, 3)]);
    if ((a * k[0]) % k[1] || (b * k[0]) % k[1] || (c * k[0]) % k[1]) return this.gen(r, d);
    const A2 = (a * k[0]) / k[1], C2 = (c * k[0]) / k[1], B2 = (b * k[0]) / k[1];
    const wrong = distract(B2, [[(b * k[1]) / k[0], "applied the scale factor upside down"], [b + A2 - a, "added the difference instead of multiplying"], [Math.round((C2 * a) / b), "matched non-corresponding sides"], [C2 - A2, "subtracted sides"], [B2 + 1, "arithmetic slip"], [A2, "matched VW with RS"], [b, "did not scale the side"], [Math.round(b * C2 / a), "used RS instead of TR for the scale factor"], [C2, "gave the corresponding side WU"]].filter(([v, w]) => w && Number.isInteger(v) && v > 0));
    return { stem: `Triangle ${m("RST")} is similar to triangle ${m("UVW")}, where ${m("R")}, ${m("S")}, and ${m("T")} correspond to ${m("U")}, ${m("V")}, and ${m("W")}, respectively. In triangle ${m("RST")}, ${m(`RS = ${a}`)}, ${m(`ST = ${b}`)}, and ${m(`TR = ${c}`)}. If ${m(`WU = ${C2}`)}, what is the length of ${m("\\overline{VW}")}?`,
      ...mcq(m(B2), wrong.map(([v, w]) => [m(v), w])),
      expl: `${m("WU")} corresponds to ${m("TR")}: scale factor ${m(`\\frac{${C2}}{${c}} = ${ftex(k)}`)}. ${m("VW")} corresponds to ${m("ST")}: ${m(`${b} \\cdot ${ftex(k)} = ${B2}`)}.`,
      steps: ["Match corresponding sides using the vertex order", "Compute the scale factor from WU and TR", "Multiply ST by the scale factor"], value: B2 };
  },
},
{
  id: "S.lat.angle-spr", skill: "S.lat", fmt: "spr", diffs: ["M", "H"], tags: ["polygon-angles", "vertical-angles", "triangle-angle-sum"],
  gen(r, d) {
    if (d === "M" && r.next() < 0.35) {
      // polygon angle sums (one step beyond the triangle sum)
      const n = r.pick([5, 6, 8, 9, 10, 12]), names = { 5: "pentagon", 6: "hexagon", 8: "octagon", 9: "nonagon", 10: "decagon", 12: "dodecagon" }, S = (n - 2) * 180;
      if (r.next() < 0.5) return { stem: `What is the measure, in degrees, of each interior angle of a regular ${names[n]}?`,
        accepted: [String(S / n)], value: S / n, expl: `Sum ${m(`= (n - 2) \\cdot 180 = ${S}`)}; divided among ${n} equal angles: ${m(`\\frac{${S}}{${n}} = ${S / n}`)}.`,
        steps: ["Find the interior angle sum (n − 2)·180", "Divide by the number of angles"] };
      const others = []; let rest = 540;
      for (let i = 0; i < 4; i++) { const v = r.int(80, 135); others.push(v); rest -= v; }
      if (rest <= 20 || rest >= 175) return this.gen(r, d);
      return { stem: `Four of the interior angles of a pentagon measure ${others.map((v) => D(v)).join(", ").replace(/, ([^,]*)$/, ", and $1")}. What is the measure, in degrees, of the fifth interior angle?`,
        accepted: [String(rest)], value: rest,
        expl: `A pentagon's angles sum to ${m("3 \\cdot 180 = 540")}. ${m(`540 - ${others.reduce((a, v) => a + v, 0)} = ${rest}`)}.`,
        steps: ["Interior sum of a pentagon is 540°", "Subtract the four known angles"] };
    }
    if (d === "M") {
      // two triangles sharing a vertex Q with vertical angles at Q (bowtie)
      const a = r.int(30, 80), b = r.int(30, 130 - a), qv = 180 - a - b, c = r.int(30, 140 - qv), x = 180 - qv - c;
      // drawn from the actual angles (law of sines) so AB and CD look parallel only when they are: a fixed symmetric
      // drawing made AB || CD look true, and a student who trusted it used alternate angles and got x = a
      const rad = Math.PI / 180, dir = (deg, L) => [L * Math.cos(deg * rad), L * Math.sin(deg * rad)], sc = 0.75 + 0.5 * r.next();
      const Q = fit([dir(180 - qv / 2, Math.sin(b * rad)), dir(180 + qv / 2, Math.sin(a * rad)), [0, 0], dir(qv / 2, sc * Math.sin(x * rad)), dir(-qv / 2, sc * Math.sin(c * rad))]);
      const body = seg(Q[0], Q[1]) + seg(Q[0], Q[4]) + seg(Q[1], Q[3]) + seg(Q[3], Q[4]) +
        angleLabel(Q[0], Q[1], Q[2], `${a}°`, 30) + angleLabel(Q[1], Q[0], Q[2], `${b}°`, 30) +
        angleLabel(Q[3], Q[4], Q[2], `${c}°`, 30) + angleLabel(Q[4], Q[3], Q[2], lab("x°"), 30) +
        text([Q[0][0] - 12, Q[0][1]], "A", "middle", `font-style="italic"`) + text([Q[1][0] - 12, Q[1][1]], "B", "middle", `font-style="italic"`) +
        text([Q[2][0], Q[2][1] - 16], "Q", "middle", `font-style="italic"`) + text([Q[3][0] + 12, Q[3][1]], "C", "middle", `font-style="italic"`) + text([Q[4][0] + 12, Q[4][1]], "D", "middle", `font-style="italic"`);
      return { passage: fig(body), stem: `In the figure, ${m("\\overline{AD}")} and ${m("\\overline{BC}")} intersect at point ${m("Q")}. What is the value of ${m("x")}?`,
        accepted: [String(x)], value: x,
        expl: `In ${m("\\triangle ABQ")}, ${m(`\\angle AQB = 180 - ${a} - ${b} = ${qv}^\\circ`)}. Vertical angles: ${m(`\\angle CQD = ${qv}^\\circ`)}. Then ${m(`x = 180 - ${qv} - ${c} = ${x}`)}.`,
        steps: ["Find the angle at Q in the left triangle", "Vertical angles at Q are equal", "Use the angle sum in the right triangle"] };
    }
    // H: multi-step angle reasoning with algebra or an isosceles/exterior-angle chain
    const kind = r.pick(["parallel-alg", "iso-ext", "tri-alg", "iso-chain"]);
    if (kind === "parallel-alg") {
      // same-side interior (supplementary) or alternate interior (equal) angles with y = a x + b
      const supp = r.next() < 0.6, a = r.int(2, 4), x = r.int(15, 45);
      let b, y;
      if (supp) { y = 180 - x; b = y - a * x; } else { b = r.int(-60, 60); y = a * x + b; }
      // equal case: x = a x + b -> need b = x - a x
      if (!supp) { b = x - a * x; y = x; }
      if (b === 0 || y <= 0 || y >= 180) return this.gen(r, d);
      const bt = b > 0 ? `+ ${b}` : `- ${-b}`;
      return { stem: `Two parallel lines are intersected by a transversal. ${supp ? "Two same-side interior angles" : "Two alternate interior angles"} formed by these lines have measures ${m("x^\\circ")} and ${m("y^\\circ")}, where ${m(`y = ${a}x ${bt}`)}. What is the value of ${m("x")}?`,
        accepted: [String(x)], value: x,
        expl: supp ? `Same-side interior angles are supplementary: ${m(`x + ${a}x ${bt} = 180`)}, so ${m(`${a + 1}x = ${180 - b}`)} and ${m(`x = ${x}`)}.` : `Alternate interior angles are equal: ${m(`x = ${a}x ${bt}`)}, so ${a - 1 === 1 ? m(`x = ${-b}`) + "." : `${m(`${a - 1}x = ${-b}`)} and ${m(`x = ${x}`)}.`}`,
        steps: [supp ? "Same-side interior angles add to 180°" : "Alternate interior angles are congruent", "Substitute y = " + `${a}x ${bt}`, "Solve for x"] };
    }
    if (kind === "iso-ext") {
      // PQ = PR; exterior angle at Q (extend RQ past Q) is k; angle P = 2k - 180
      const k = r.int(96, 160), P = 2 * k - 180;
      return { stem: `In triangle ${m("PQR")}, ${m("PQ = PR")}. Side ${m("\\overline{RQ}")} is extended past ${m("Q")} to point ${m("S")}, and the measure of ${m("\\angle PQS")} is ${D(k)}. What is the measure, in degrees, of ${m("\\angle QPR")}?`,
        accepted: [String(P)], value: P,
        expl: `${m(`\\angle PQR = 180 - ${k} = ${180 - k}^\\circ`)}. Since ${m("PQ = PR")}, ${m(`\\angle PRQ = \\angle PQR = ${180 - k}^\\circ`)}. So ${m(`\\angle QPR = 180 - 2(${180 - k}) = ${P}`)}.`,
        steps: ["Linear pair: interior angle at Q = 180° − exterior angle", "Equal sides PQ = PR give equal base angles at Q and R", "Triangle sum for the angle at P"] };
    }
    if (kind === "tri-alg") {
      // angles x, (a x + b), (c x - e); answer the largest angle
      const x = r.int(15, 40), a = r.int(2, 3), c = r.int(1, 2), b = r.int(-15, 25), A2 = a * x + b, A3 = 180 - x - A2, e = c * x - A3;
      if (A2 < 15 || A3 < 15 || e <= 0 || b === 0 || A2 === A3 || A2 === x || A3 === x) return this.gen(r, d);   // no 4-degree slivers
      const big = Math.max(x, A2, A3), bt = b > 0 ? `+ ${b}` : `- ${-b}`, cx = c === 1 ? "x" : `${c}x`;
      return { stem: `The measures of the interior angles of a triangle are ${m("x^\\circ")}, ${m(`(${a}x ${bt})^\\circ`)}, and ${m(`(${cx} - ${e})^\\circ`)}. What is the measure, in degrees, of the largest angle of the triangle?`,
        accepted: [String(big)], value: big,
        expl: `${m(`x + ${a}x ${bt} + ${cx} - ${e} = 180`)}, so ${m(`${1 + a + c}x ${b - e >= 0 ? "+" : "-"} ${Math.abs(b - e)} = 180`)} and ${m(`x = ${x}`)}. The angles are ${m(x)}, ${m(A2)}, and ${m(A3)}; the largest is ${m(big)}.`,
        steps: ["Set the sum of the three expressions equal to 180", "Solve for x", "Substitute and pick the largest angle"] };
    }
    // iso-chain: triangle ACD with AC = CD and apex angle ACD = t; line through A and D... B on ray DA beyond A
    // angle EBC = e at B with E on line... simplified: B lies on line AD beyond A; angle CBA = b; find angle BCA
    const t = 2 * r.int(15, 60), base = (180 - t) / 2, b = r.int(15, base - 8), x = base - b;
    return { stem: `In triangle ${m("ACD")}, ${m("AC = CD")} and the measure of ${m("\\angle ACD")} is ${D(t)}. Point ${m("B")} lies on the extension of ${m("\\overline{DA}")} past ${m("A")}, and the measure of ${m("\\angle CBA")} is ${D(b)}. What is the measure, in degrees, of ${m("\\angle BCA")}?`,
      accepted: [String(x)], value: x,
      expl: `Base angles of isosceles triangle ${m("ACD")}: ${m(`\\angle CAD = \\frac{180 - ${t}}{2} = ${base}^\\circ`)}. ${m("\\angle CAD")} is an exterior angle of triangle ${m("ABC")}, so ${m(`${base} = ${b} + \\angle BCA`)} and ${m(`\\angle BCA = ${x}`)}.`,
      steps: ["Base angles of the isosceles triangle are equal: (180 − apex)/2", "Angle CAD is exterior to triangle ABC", "Exterior angle = sum of the two remote interior angles"] };
  },
},
...LAT2,
...S4_LAT,
];
void fstr; void dot;
