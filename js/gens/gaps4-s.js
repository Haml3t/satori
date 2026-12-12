// Variant batch 4, Geometry & trigonometry (S.*): official variants with no template yet + SPR/figure forms
// (fidelity/variants-exact.md, private). Pattern study only: official items were read for their structure;
// no College Board wording, numbers or ids are reused.
// Imported by the skill files (one import + one spread each): S.av -> S4_AV, S.lat -> S4_LAT, S.trig -> S4_TRIG, S.circ -> S4_CIRC.
import { fr, ftex, fstr, lin, coef, m, num, gcd } from "./lib.js";
import { tmcq, nmcq } from "./Q.svg.js";
import { plane, win } from "./graph.js";
import { svg, fig, seg, text, ital, dot, triFig, rightTriPts, surd, surdTex, sqrtTex, piTex } from "./geo.js";
import { sprOf, sprAccept, retry } from "./gaps4-lib.js";

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37], [11, 60, 61]];
const F = (n, d) => m(ftex(fr(n, d)));

/* ======================================== S.A (S.av) ======================================== */
export const S4_AV = [
sprOf("S.av.rect-tri", "S.av.rect-tri-spr", { diffs: ["E"], tags: ["area", "rectangle"] }),
{
  id: "S.av.round-spr", skill: "S.av", fmt: "spr", diffs: ["M", "H"], tags: ["volume", "cylinder", "cone", "sphere"],
  gen(r, d) {
    const kind = d === "M" ? r.pick(["cyl", "cone"]) : r.pick(["cone", "sphere", "hemi", "cyl-d"]);
    let k, stem, expl;
    const u = r.pick(["inches", "centimeters", "feet", "meters"]);
    if (kind === "cyl" || kind === "cyl-d") {
      const rr = r.int(2, 12), h = r.int(2, 20); k = rr * rr * h;
      stem = kind === "cyl" ? `A right circular cylinder has a radius of ${rr} ${u} and a height of ${h} ${u}. The volume of the cylinder is ${m("k\\pi")} cubic ${u}. What is the value of ${m("k")}?` : `A right circular cylinder has a base diameter of ${2 * rr} ${u} and a height of ${h} ${u}. Its volume is ${m("k\\pi")} cubic ${u}. What is the value of ${m("k")}?`;
      expl = `${m(`V = \\pi r^{2}h = \\pi(${rr})^{2}(${h}) = ${k}\\pi`)}.`;
    } else if (kind === "cone") {
      const rr = r.int(2, 12), h = 3 * r.int(1, 8); k = (rr * rr * h) / 3;
      stem = `A right circular cone has a height of ${h} ${u} and a base with a diameter of ${2 * rr} ${u}. The volume of the cone is ${m("k\\pi")} cubic ${u}. What is the value of ${m("k")}?`;
      expl = `Radius ${rr}. ${m(`V = \\frac{1}{3}\\pi r^{2}h = \\frac{1}{3}\\pi(${rr})^{2}(${h}) = ${k}\\pi`)}.`;
    } else {
      const rr = 3 * r.int(1, 5); const full = (4 * rr ** 3) / 3; k = kind === "sphere" ? full : full / 2;
      stem = kind === "sphere" ? `A sphere has a radius of ${rr} ${u}. Its volume is ${m("k\\pi")} cubic ${u}. What is the value of ${m("k")}?` : `A solid hemisphere (half of a sphere) has a radius of ${rr} ${u}. Its volume is ${m("k\\pi")} cubic ${u}. What is the value of ${m("k")}?`;
      expl = `${m(`V = \\frac{4}{3}\\pi r^{3}`)}${kind === "hemi" ? ", halved" : ""}: ${m(`${k}\\pi`)}.`;
    }
    if (!sprAccept(k)) return this.gen(r, d);
    return { stem, accepted: sprAccept(k), value: k, expl, steps: ["Write the volume formula", "Substitute (radius, not diameter)", "Read off the coefficient of pi"] };
  },
},
{
  id: "S.av.grid-area", skill: "S.av", fmt: "spr", diffs: ["E", "H"], tags: ["area", "coordinate", "graph"],
  gen(r, d) {
    if (d === "E") {
      const w = r.int(2, 7), h = r.int(2, 8), x0 = r.next() < 0.5 ? r.int(2, 3) : -(w + r.int(2, 3)), y0 = r.next() < 0.5 ? r.int(2, 3) : -(h + r.int(2, 3));
      const P = [[x0, y0], [x0, y0 + h], [x0 + w, y0 + h], [x0 + w, y0]], lab = ["A", "B", "C", "D"];
      const figS = plane({ xmin: Math.min(-1, x0 - 2), xmax: Math.max(1, x0 + w + 2), ymin: Math.min(-1, y0 - 2), ymax: Math.max(1, y0 + h + 2), curves: [], segs: [], pts: P.map((p, i) => [p[0], p[1], lab[i]]) });
      const pathFig = figS.replace("</svg>", "") + "</svg>";
      const ask = r.pick(["area", "perimeter"]);
      if (ask === "perimeter") return { passage: pathFig, stem: `Rectangle ${m("ABCD")} is shown in the ${m("xy")}-plane. What is the perimeter, in units, of the rectangle?`, accepted: [String(2 * (w + h))], value: 2 * (w + h), expl: `Width ${w}, height ${h}: perimeter ${m(`2(${w}) + 2(${h}) = ${2 * (w + h)}`)}.`, steps: ["Count the side lengths on the grid", "Add all four sides"] };
      return { passage: pathFig, stem: r.pick([`Points ${m("A")}, ${m("B")}, ${m("C")}, and ${m("D")} shown in the ${m("xy")}-plane are the vertices of rectangle ${m("ABCD")}. What is the area, in square units, of the rectangle?`, `Rectangle ${m("ABCD")} is shown in the ${m("xy")}-plane. What is its area, in square units?`]),
        accepted: [String(w * h)], value: w * h, expl: `Width ${w}, height ${h} (count grid units): area ${w * h}.`, steps: ["Count the side lengths on the grid", "Multiply"] };
    }
    // tilted rectangle with sides along (a, b) and (-kb, ka)
    const a = r.int(1, 4), b = r.int(1, 4), k = r.int(1, 2), x0 = r.int(-7, 7), y0 = r.int(-8, 4);
    const P = [[x0, y0], [x0 + a, y0 + b], [x0 + a - k * b, y0 + b + k * a], [x0 - k * b, y0 + k * a]];
    const area = (a * a + b * b) * k;
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    if (xs.some((x) => Math.abs(x) <= 1) || ys.some((y) => Math.abs(y) <= 1) || Math.max(...xs.map(Math.abs), ...ys.map(Math.abs)) > 9) return this.gen(r, d);
    const figS = plane({ ...win(P, { pad: 1, min: 10 }), pts: P.map((p, i) => [p[0], p[1], ["P", "Q", "R", "S"][i]]), xstep: 1, ystep: 1 });
    return { passage: figS, stem: r.pick([`The four points shown in the ${m("xy")}-plane, which all have integer coordinates, are the vertices of rectangle ${m("PQRS")}. What is the area, in square units, of the rectangle?`, `Rectangle ${m("PQRS")} is formed by joining the four labeled points shown in the ${m("xy")}-plane. Each point has integer coordinates. What is the area of the rectangle, in square units?`]),
      accepted: [String(area)], value: area, expl: `Side lengths: ${m(`\\sqrt{${a}^{2} + ${b}^{2}} = \\sqrt{${a * a + b * b}}`)} and ${m(`\\sqrt{${k * b}^{2} + ${k * a}^{2}} = ${k === 1 ? "" : k}\\sqrt{${a * a + b * b}}`)}; area ${area}.`,
      steps: ["Find each side length with the distance formula", "Multiply the two side lengths"] };
  },
},
{
  id: "S.av.scale-linear", skill: "S.av", fmt: "mcq", diffs: ["E", "M"], tags: ["similar", "perimeter", "scale"],
  gen(r, d) {
    if (d === "E" || r.next() < 0.5) {
      const s = r.int(3, 30), k = r.pick([2, 3, 4]), shape = r.pick(["Square", "Regular hexagon", "Equilateral triangle"]), n = { Square: 4, "Regular hexagon": 6, "Equilateral triangle": 3 }[shape];
      const val = k * s;
      return { stem: `${shape} X has a side length of ${s} centimeters. The perimeter of ${shape.toLowerCase()} Y is ${k} times the perimeter of ${shape.toLowerCase()} X. What is the length, in centimeters, of one side of ${shape.toLowerCase()} Y?`,
        ...nmcq(val, [[s + k, "added the factor"], [s * k * k, "squared the factor (area rule)"], [n * k * s, "gave the perimeter of Y"], [s / k, "divided by the factor"], [n * s, "gave the perimeter of X"]].filter(([v]) => Number.isInteger(v))), value: val,
        expl: `Perimeters scale like side lengths, so each side of Y is ${k} times ${s}: ${val}.`, steps: ["Perimeter is proportional to side length"] };
    }
    const k = r.pick([2, 3, 4, 5]), P = r.int(6, 40);
    return { stem: `Triangles ${m("ABC")} and ${m("DEF")} are similar, with ${m("\\overline{AB}")} corresponding to ${m("\\overline{DE}")}. If ${m(`DE = ${k}AB`)} and the perimeter of triangle ${m("ABC")} is ${P}, what is the perimeter of triangle ${m("DEF")}?`,
      ...nmcq(k * P, [[P / k, "divided by the factor"], [k * k * P, "squared the factor (area rule)"], [P + k, "added the factor"], [3 * k * P, "multiplied by the number of sides"]].filter(([v]) => Number.isInteger(v)), (v) => num(v)), value: k * P,
      expl: `Every side scales by ${k}, so the perimeter does too: ${k * P}.`, steps: ["Perimeter scales by the same factor as the sides"] };
  },
},
sprOf("S.circ.measure", "S.av.circle-spr", { skill: "S.av", diffs: ["M"], tags: ["circle", "area"] }),
{
  id: "S.av.cube-sphere", skill: "S.av", fmt: "mcq", diffs: ["H"], tags: ["volume", "sphere", "composite"],
  gen(r) {
    const rr = r.int(5, 40), e = 2 * rr, cube = e ** 3, sph = (4 / 3) * Math.PI * rr ** 3, val = Math.round(cube - sph);
    const unit = r.pick(["inches", "centimeters", "millimeters"]);
    const f = (v) => num(Math.round(v));
    const w = [[cube - (4 / 3) * Math.PI * e ** 3 < 0 ? cube - sph / 2 : cube - (4 / 3) * Math.PI * e ** 3, "used the edge as the sphere's radius"], [cube - sph / 2, "removed only half the sphere"], [cube - Math.PI * rr ** 2 * e, "subtracted a cylinder"], [sph, "gave the sphere's volume"], [cube - (4 / 3) * Math.PI * rr ** 2, "squared instead of cubing the radius"]].filter(([v]) => v > 0);
    return { stem: `A cube has an edge length of ${e} ${unit}. A solid sphere with a radius of ${rr} ${unit} sits inside the cube, touching the center of each face. To the nearest cubic ${unit.replace(/es$/, "").replace(/s$/, "").replace("inch", "inch")}, what is the volume of the space inside the cube that is not taken up by the sphere?`.replace("cubic inche,", "cubic inch,"),
      ...nmcq(val, w, f), value: val, expl: `Cube ${m(`${e}^{3} = ${num(cube)}`)}; sphere ${m(`\\frac{4}{3}\\pi(${rr})^{3} \\approx ${f(sph)}`)}; difference ${m(`\\approx ${f(val)}`)}.`,
      steps: ["Volume of the cube", "Volume of the sphere", "Subtract and round"] };
  },
},
{
  id: "S.av.area-expr", skill: "S.av", fmt: "mcq", diffs: ["E", "M"], tags: ["area", "expression"],
  gen(r, d) {
    if (d === "E") {
      const L = r.int(3, 40), W2 = r.int(3, 60); if (L === W2) return this.gen(r, d);
      const right = `${L} \\cdot ${W2}`;
      return { stem: `A rectangle has a length of ${L} units and a width of ${W2} units. Which expression gives the area, in square units, of the rectangle?`,
        ...tmcq(m(right), [[m(`2(${L} + ${W2})`), "gave the perimeter"], [m(`${L} + ${W2}`), "added the sides"], [m(`2(${L} \\cdot ${W2})`), "doubled the area"], [m(`${L}^{2} \\cdot ${W2}`), "squared one side"]]), value: m(right),
        expl: `Area = length times width: ${m(right)}.`, steps: ["Area of a rectangle = length x width"] };
    }
    const s = r.int(5, 99), u = r.pick(["centimeters (cm)", "meters (m)", "inches (in)"]), ab = u.match(/\((\w+)\)/)[1];
    const right = `${s} \\cdot ${s}`;
    return { stem: `Each side of a square is ${s} ${u} long. Which expression gives the area, in square ${u.split(" ")[0]}, of the square?`,
      ...tmcq(m(right), [[m(`4 \\cdot ${s}`), "gave the perimeter"], [m(`2 \\cdot ${s}`), "doubled the side"], [m(`2 \\cdot ${s} \\cdot ${s}`), "doubled the area"], [m(`${s} \\cdot ${s} \\cdot ${s}`), "cubed the side (volume)"]]), value: m(right),
      expl: `Area of a square = side times side: ${m(right)} square ${ab}.`, steps: ["Area of a square = side x side"] };
  },
},
];

/* ======================================== S.B (S.lat) ======================================== */
// two lines crossing at the center; angle labels in opposite/adjacent sectors
function crossFig(theta, labs) {
  const C = [160, 120], L = 105, t = (theta * Math.PI) / 180;
  const A = [C[0] - L, C[1]], B = [C[0] + L, C[1]], P = [C[0] - L * Math.cos(t) * 0.95, C[1] + L * Math.sin(t) * 0.95], Q = [C[0] + L * Math.cos(t) * 0.95, C[1] - L * Math.sin(t) * 0.95];
  let b = seg(A, B) + seg(P, Q) + dot(C);
  // sectors: 0 = between ray right and ray Q (angle theta), 1 = between Q and left (180 - theta), 2 = between left and P (theta), 3 = between P and right (180 - theta)
  const mids = [theta / 2, theta + (180 - theta) / 2, 180 + theta / 2, 180 + theta + (180 - theta) / 2];
  labs.forEach((s, i) => { if (s) { const a = (mids[i] * Math.PI) / 180, rr = i % 2 ? 34 : 40; b += text([C[0] + rr * Math.cos(a), C[1] - rr * Math.sin(a)], s); } });
  return fig(b, true, 320, 240);
}
export const S4_LAT = [
sprOf("S.lat.parallel", "S.lat.parallel-spr", { diffs: ["E", "M"], tags: ["parallel-lines", "angles"] }),
sprOf("S.lat.tri-sum", "S.lat.tri-sum-spr", { diffs: ["E", "M"], tags: ["triangle-angles"] }),
sprOf("S.lat.similar", "S.lat.similar-spr", { diffs: ["M"], tags: ["similar-triangles"] }),
sprOf("S.lat.bowtie", "S.lat.bowtie-spr", { diffs: ["M", "H"], tags: ["similar-triangles"] }),
{
  id: "S.lat.vert-easy", skill: "S.lat", fmt: "mcq", diffs: ["E"], tags: ["vertical-angles", "supplementary", "figure"],
  gen(r) {
    const th = r.int(25, 155); if (Math.abs(th - 90) < 8) return this.gen(r);
    const given = r.int(0, 3), ask = r.pick([0, 1, 2, 3].filter((i) => i !== given)), v = r.pick(["x", "y", "w"]);
    const val = (i) => (i % 2 ? 180 - th : th);
    const labs = ["", "", "", ""]; labs[given] = `${val(given)}°`; labs[ask] = `${v}°`;
    const figS = crossFig(th, labs);
    const ans = val(ask), opp = (given + 2) % 4 === ask;
    return { passage: figS, stem: `In the figure, two lines intersect at a point. What is the value of ${m(v)}?`,
      ...nmcq(ans, [[180 - ans, opp ? "treated vertical angles as supplementary" : "treated adjacent angles as equal"], [90 - (ans % 90) || 45, "assumed complementary angles"], [360 - ans, "subtracted from 360"], [ans / 2, "halved the angle"]].filter(([x]) => x > 0 && x < 360 && x !== ans)), value: ans,
      expl: opp ? `Vertical angles are equal: ${m(`${v} = ${ans}`)}.` : `Adjacent angles on a line add to 180: ${m(`${v} = 180 - ${val(given)} = ${ans}`)}.`, steps: ["Are the angles vertical (equal) or a linear pair (sum 180)?"] };
  },
},
{
  id: "S.lat.sim-angle-fig", skill: "S.lat", fmt: "mcq", diffs: ["M", "H"], tags: ["similar-triangles", "dilation", "angles", "figure"],
  gen(r, d) {
    const A = r.int(20, 70), s = r.int(20, 90) * 2, k = r.pick([[1, 2], [1, 3], [2, 1], [3, 1], [3, 2]]);
    const pts = rightTriPts(1, Math.tan((A * Math.PI) / 180));
    const figS = triFig(pts, { verts: ["U", "V", "T"], angles: ["", `${A}°`, ""], sides: [`${s}`, "", ""], right: 0 });
    const scale = k[0] / k[1];
    if (d === "M") {
      const ask = r.pick(["V'", "T'"]), ans = ask === "V'" ? A : 90 - A;
      return { passage: figS, stem: `Triangle ${m("TUV")} is dilated by a scale factor of ${m(ftex(fr(k[0], k[1])))} to obtain triangle ${m("T'U'V'")}, where ${m("T")}, ${m("U")}, and ${m("V")} correspond to ${m("T'")}, ${m("U'")}, and ${m("V'")}. What is the measure, in degrees, of angle ${m(ask)}?`,
        ...nmcq(ans, [[ans * scale, "scaled the angle"], [180 - ans, "used the supplement"], [ask === "V'" ? 90 - A : A, "used the other acute angle"], [s * scale, "gave the scaled side length"], [s, "gave the side length"]].filter(([v]) => Number.isInteger(v) && v !== ans)), value: ans,
        expl: `Dilation keeps angle measures. Angle ${m(ask)} matches angle ${m(ask[0])}, which is ${ans}° (the angles of the right triangle are 90°, ${A}°, and ${90 - A}°).`, steps: ["Dilations preserve angles", "Use the triangle sum if needed"] };
    }
    const B = r.int(25, 65), C = 180 - 90 - B;
    const [n1, n2] = r.pick([["PQR", "XYZ"], ["ABC", "DEF"], ["JKL", "RST"]]);
    return { stem: `Triangle ${m(n1)} is similar to triangle ${m(n2)}, where ${m(n1[0])}, ${m(n1[1])}, and ${m(n1[2])} correspond to ${m(n2[0])}, ${m(n2[1])}, and ${m(n2[2])}, respectively. Angle ${m(n2[1])} is a right angle, and the measure of angle ${m(n2[2])} is ${B}°. What is the measure, in degrees, of angle ${m(n1[0])}?`,
      ...nmcq(C, [[B, "gave the corresponding angle of Z"], [90, "gave the right angle"], [180 - B, "used the supplement"], [90 + B, "added instead of subtracting"]].filter(([v]) => v !== C)), value: C,
      expl: `Corresponding angles are equal: angle ${m(n1[1])} is 90° and angle ${m(n1[2])} is ${B}°. Then angle ${m(n1[0])} is ${m(`180 - 90 - ${B} = ${C}`)} degrees.`, steps: ["Match corresponding angles", "Use the triangle sum"] };
  },
},
{
  id: "S.lat.angle-algebra", skill: "S.lat", fmt: "mcq", diffs: ["H"], tags: ["vertical-angles", "linear-pair", "algebra"],
  gen(r) {
    const a = r.int(2, 12), b = r.int(20, 160), v = r.pick(["x", "t", "k"]);
    const th = `${a}${v} - ${b}`;
    const e = (p, q) => `(${lin(p, q, v)})^\\circ`;
    const right = e(-2 * a, 2 * b);
    const w = [[e(-2 * a, 360 + 2 * b), "2(180 - angle): the two angles of the other kind, which is possible"], [e(2 * a, -2 * b), "twice the given angle (it and its vertical angle), which is possible"], ["180^\\circ", "a linear pair always sums to 180, which is possible"]];
    return { stem: `Two lines intersect at exactly one point, forming two acute angles and two obtuse angles. The measure of one of these angles is ${m(`(${th})^\\circ`)}. Which of the following could NOT be the sum of the measures of two of these four angles?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
      expl: `The four angles are ${m(`(${th})^\\circ`)} twice and ${m(`(180 - (${th}))^\\circ`)} twice. Possible sums: ${m(e(2 * a, -2 * b))}, ${m(e(-2 * a, 360 + 2 * b))}, or 180°. ${m(right)} is not one of them.`,
      steps: ["List the four angles in terms of the variable", "List every possible sum of two of them", "Find the choice that is not on the list"] };
  },
},
{
  id: "S.lat.tri-could-be", skill: "S.lat", fmt: "mcq", diffs: ["E", "M"], tags: ["triangle-angles"],
  gen(r, d) {
    const A = d === "E" ? r.int(30, 110) : r.int(150, 175), rest = 180 - A, n = r.pick(["RST", "DEF", "PQR", "JKL"]);
    const ok = r.int(1, rest - 1);
    const w = [[rest, "left nothing for the third angle"], [rest + r.int(1, 9), "larger than the room left"], [Math.min(179, rest + r.int(10, 60)), "larger than the room left"], [180, "used the full angle sum"], [180 - ok, "subtracted the wrong angle"]].filter(([v]) => v >= rest && v !== ok && v <= 180);
    return { stem: `In ${m(`\\triangle ${n}`)}, the measure of ${m(`\\angle ${n[0]}`)} is ${m(`${A}^\\circ`)}. Which of the following could be the measure, in degrees, of ${m(`\\angle ${n[1]}`)}?`,
      ...nmcq(ok, w), value: ok, expl: `The other two angles add to ${m(`180 - ${A} = ${rest}`)}, and each is positive, so ${m(`\\angle ${n[1]}`)} is less than ${rest}. Only ${ok} works.`,
      steps: ["The angle sum is 180", "Each remaining angle is positive and less than 180 - A"] };
  },
},
];

/* ======================================== S.C (S.trig) ======================================== */
export const S4_TRIG = [
sprOf("S.trig.pyth", "S.trig.pyth-spr", { diffs: ["M"], tags: ["pythagorean"] }),
{
  id: "S.trig.pyth-h", skill: "S.trig", fmt: "spr", diffs: ["H"], tags: ["pythagorean", "radical"],
  gen(r) {
    const mode = r.int(0, 2);
    if (mode === 0) {   // hypotenuse c*sqrt(n), leg c -> other leg = c*sqrt(n - 1) ... use triple scaled by sqrt
      const [a, b, c] = r.pick(TRIPLES), s = r.pick([2, 3, 5, 6, 7, 10, 11, 13]);   // legs a*sqrt(s), b*sqrt(s): hypotenuse c*sqrt(s)
      return { stem: `In triangle ${m("ABC")}, angle ${m("B")} is a right angle. The length of side ${m("AB")} is ${m(`${a}\\sqrt{${s}}`)} and the length of side ${m("BC")} is ${m(`${b}\\sqrt{${s}}`)}. If the length of side ${m("AC")} is ${m(`k\\sqrt{${s}}`)}, what is the value of ${m("k")}?`,
        accepted: [String(c)], value: c, expl: `${m(`AC^{2} = ${a * a * s} + ${b * b * s} = ${c * c * s}`)}, so ${m(`AC = ${c}\\sqrt{${s}}`)}.`, steps: ["Square each leg", "Add and take the square root"] };
    }
    if (mode === 1) {   // diagonal k*sqrt(n), short side k -> long side k*sqrt(n - 1)
      const k = r.int(2, 6), q = r.pick([4, 9, 16, 25, 36, 49, 64]), n = q + 1, long = k * Math.sqrt(q);
      return { stem: `The diagonal of a rectangle has length ${m(`${k}\\sqrt{${n}}`)}, and the shorter side of the rectangle has length ${k}. What is the length of the longer side?`,
        accepted: [String(long)], value: long, expl: `${m(`(${k}\\sqrt{${n}})^{2} - ${k}^{2} = ${k * k * n} - ${k * k} = ${long * long}`)}, so the longer side is ${long}.`, steps: ["Diagonal^2 = side^2 + side^2", "Solve for the unknown side"] };
    }
    let a = r.int(6, 30), b = r.int(6, 30), h2 = a * a + b * b;
    const [p, q] = surd(h2);
    if (q === 1 || p === 1 || !sprAccept(q)) return this.gen(r);
    return { stem: `A right triangle has legs of length ${a} centimeters and ${b} centimeters. The length of its hypotenuse, in centimeters, can be written as ${m(`${p}\\sqrt{d}`)}, where ${m("d")} is an integer. What is the value of ${m("d")}?`,
      accepted: [String(q)], value: q, expl: `${m(`c^{2} = ${a * a} + ${b * b} = ${h2} = ${p * p}(${q})`)}, so ${m(`c = ${p}\\sqrt{${q}}`)} and ${m(`d = ${q}`)}.`, steps: ["Find c^2", "Factor out the largest square"] };
  },
},
{
  id: "S.trig.ratio-h", skill: "S.trig", fmt: "mcq", diffs: ["H"], tags: ["trig-ratio", "figure"],
  gen(r) {
    const [a, b, c] = r.pick(TRIPLES), k = r.int(1, 3);
    const leg = a * a * k * k, hyp = c * k;   // legs: one given as sqrt(leg), other unlabeled
    const fn = r.pick(["sin", "cos", "tan"]);
    // triangle R S T, right angle at S; RS = sqrt(a^2 k^2)?? make RS a radical not a perfect square: use scaled sqrt
    const s = r.pick([2, 3, 5, 6, 7]);   // RS = a k sqrt(s) shown as sqrt(a^2 k^2 s), RT = c k sqrt(s)
    const RS = `\\sqrt{${a * a * k * k * s}}`, RT = `${c * k}\\sqrt{${s}}`, ST = `${b * k}\\sqrt{${s}}`;
    const pts = rightTriPts(a, b);   // vertex0 right angle (S), 1 horizontal end, 2 top
    // label: S at 0, R at 2 (vertical leg = RS), T at 1 (horizontal leg = ST)
    const figS = triFig(pts, { verts: ["S", "T", "R"], sides: ["", `${c * k}√${s}`, `√${a * a * k * k * s}`], right: 0 });
    const val = fn === "sin" ? fr(b, c) : fn === "cos" ? fr(a, c) : fr(b, a);   // angle R: opposite ST (b), adjacent RS (a)
    const right = ftex(val);
    const w = [[ftex(fn === "sin" ? fr(a, c) : fn === "cos" ? fr(b, c) : fr(a, b)), "used the other acute angle"], [ftex(fr(c, b)), "inverted a ratio"], [ftex(fr(c, a)), "inverted a ratio"], [ftex(fn === "tan" ? fr(b, c) : fr(b, a)), "mixed up the ratio definitions"], [ftex(fn === "tan" ? fr(a, c) : fr(a, b)), "mixed up the ratio definitions"]].filter(([t]) => t !== right);
    return { passage: figS, stem: `In the right triangle shown, ${m(`RS = ${RS}`)} and ${m(`RT = ${RT}`)}. What is the value of ${m(`\\${fn} R`)}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
      expl: `${m(`${RS} = ${a * k}\\sqrt{${s}}`)}. Then ${m(`ST = \\sqrt{RT^{2} - RS^{2}} = ${ST}`)}. For angle ${m("R")}: opposite ${m("ST")}, adjacent ${m("RS")}, hypotenuse ${m("RT")}, so ${m(`\\${fn} R = ${right}`)}.`,
      steps: ["Simplify the radical side", "Find the missing side", "Apply the ratio for angle R"] };
  },
},
{
  id: "S.trig.altitude", skill: "S.trig", fmt: "mcq", diffs: ["H"], tags: ["trig-ratio", "similar-triangles", "altitude"],
  gen(r) {
    const [a, b] = r.pick(TRIPLES.slice(0, 5)), k = r.int(10, 60);   // WY = a k, WX = b k  -> tan Z = tan(angle YXW) = WY/WX ... angle Z = angle YXW
    const WY = a * k, WX = b * k, val = fr(WY, WX);
    const right = ftex(val);
    const w = [[ftex(fr(WX, WY)), "used the reciprocal (angle Y instead of Z)"], [ftex(fr(a, Math.round(Math.hypot(a, b)))), "found a sine instead of a tangent"], [ftex(fr(b, Math.round(Math.hypot(a, b)))), "found a cosine of the wrong angle"], [ftex(fr(WY + WX, WX)), "added the segments"]].filter(([t]) => t !== right);
    return { stem: `In triangle ${m("XYZ")}, angle ${m("X")} is a right angle. Point ${m("W")} lies on ${m("\\overline{YZ}")} so that ${m("\\overline{XW}")} is perpendicular to ${m("\\overline{YZ}")}. If ${m(`WY = ${WY}`)} and ${m(`WX = ${WX}`)}, what is the value of ${m("\\tan Z")}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
      expl: `Angle ${m("Z")} equals angle ${m("YXW")} (both complement angle ${m("Y")}). In right triangle ${m("XWY")}, ${m(`\\tan(\\angle YXW) = \\frac{WY}{WX} = ${right}`)}.`, steps: ["The altitude makes similar triangles", "Angle Z equals angle YXW", "tan = opposite / adjacent in triangle XWY"] };
  },
},
{
  id: "S.trig.cofunction", skill: "S.trig", fmt: "mcq", diffs: ["M"], tags: ["trig-ratio", "complementary"],
  gen(r) {
    const [a, b] = r.pick(TRIPLES), fn = r.pick(["sin", "cos"]), other = fn === "sin" ? "cos" : "sin";
    const [X, Y, Z] = r.pick([["X", "Y", "Z"], ["A", "B", "C"], ["P", "Q", "R"], ["J", "K", "L"]]);
    const figS = triFig(rightTriPts(a, b), { verts: [Z, Y, X], sides: [`${b}`, "", `${a}`], right: 0 });
    const right = `\\${other} ${Y}`;
    const w = [[`\\${other} ${X}`, "used the same angle"], [`\\tan ${X}`, "picked tangent"], [`\\tan ${Y}`, "picked tangent of the other angle"], [`\\${fn} ${Y}`, "same function of the other angle"]];
    return { passage: figS, stem: `Triangle ${m(X + Y + Z)} shown is a right triangle${r.next() < 0.5 ? "" : ` with a right angle at ${m(Z)}`}. Which of the following has the same value as ${m(`\\${fn} ${X}`)}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${m(X)} and ${m(Y)} are complementary, so ${m(`\\${fn} ${X} = \\${other} ${Y}`)}.`, steps: ["The acute angles of a right triangle are complementary", "sin of one = cos of the other"] };
  },
},
sprOf("S.trig.altitude", "S.trig.altitude-spr", { diffs: ["H"], tags: ["trig-ratio", "altitude"] }),
];

/* ======================================== S.D (S.circ) ======================================== */
export const S4_CIRC = [
{
  id: "S.circ.radius-spr", skill: "S.circ", fmt: "spr", diffs: ["E", "M", "H"], tags: ["circle-equation", "radius"],
  gen(r, d) {
    const h = r.nonzero(-9, 9), k = r.nonzero(-9, 9), rr = r.int(2, d === "E" ? 9 : 20);
    if (d !== "H") {
      const ask = d === "E" ? "radius" : r.pick(["radius", "diameter"]);
      return { stem: `What is the ${ask} of the circle in the ${m("xy")}-plane defined by ${m(`(${lin(1, -h)})^{2} + (${lin(1, -k, "y")})^{2} = ${rr * rr}`)}?`,
        accepted: [String(ask === "radius" ? rr : 2 * rr)], value: ask === "radius" ? rr : 2 * rr, expl: `${m(`r^{2} = ${rr * rr}`)}, so ${m(`r = ${rr}`)}${ask === "diameter" ? ` and the diameter is ${2 * rr}` : ""}.`, steps: ["The right side is r squared", "Take the square root"] };
    }
    const C = rr * rr - h * h - k * k;   // x^2 + y^2 - 2h x - 2k y = C
    return { stem: `The equation ${m(`x^{2} + y^{2} ${(-2 * h) < 0 ? "-" : "+"} ${Math.abs(2 * h)}x ${(-2 * k) < 0 ? "-" : "+"} ${Math.abs(2 * k)}y = ${C}`)} defines a circle in the ${m("xy")}-plane. What is the radius of the circle?`,
      accepted: [String(rr)], value: rr, expl: `Complete the squares: ${m(`(${lin(1, -h)})^{2} + (${lin(1, -k, "y")})^{2} = ${C} + ${h * h} + ${k * k} = ${rr * rr}`)}, so the radius is ${rr}.`, steps: ["Complete the square in x and in y", "Add the same amounts to the right side", "Radius = square root of the right side"] };
  },
},
{
  id: "S.circ.center-form", skill: "S.circ", fmt: "mcq", diffs: ["M"], tags: ["circle-equation", "center"],
  gen(r) {
    const h = r.nonzero(-12, 12), k = r.nonzero(-12, 12), rr = r.int(2, 12);
    const eq = (a, b, R) => `(${lin(1, -a)})^{2} + (${lin(1, -b, "y")})^{2} = ${R}`;
    const right = eq(h, k, rr * rr);
    const w = [[eq(-h, -k, rr * rr), "used the opposite signs of the center"], [eq(h, k, rr), "did not square the radius"], [eq(-h, -k, rr), "both mistakes"], [eq(k, h, rr * rr), "swapped the coordinates"], [eq(h, k, 2 * rr), "doubled the radius instead of squaring"]];
    return { stem: `A circle in the ${m("xy")}-plane has its center at ${m(`(${h}, ${k})`)} and a radius of ${rr}. Which equation represents this circle?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
      expl: `${m("(x - h)^{2} + (y - k)^{2} = r^{2}")} with ${m(`h = ${h}`)}, ${m(`k = ${k}`)}, ${m(`r^{2} = ${rr * rr}`)}.`, steps: ["Use (x - h)^2 + (y - k)^2 = r^2", "Square the radius"] };
  },
},
{
  id: "S.circ.arc-spr", skill: "S.circ", fmt: "spr", diffs: ["M", "H"], tags: ["arc", "sector", "radians"],
  gen(r, d) {
    const pc = (f) => (f[0] === 1 && f[1] === 1 ? "" : ftex(f));   // "\\pi", never "1\\pi"
    const R = r.int(2, 30), deg = r.pick([20, 24, 30, 36, 40, 45, 60, 72, 80, 90, 100, 108, 120, 135, 144, 150, 160, 210, 225, 240, 270, 300]);
    const U = r.pick(["units", "centimeters", "inches", "meters", "feet"]);
    if (d === "M") {
      const arc = fr(2 * R * deg, 360);   // arc = (deg/360) 2 pi R = arc*pi
      if (!sprAccept(arc[0] / arc[1])) return this.gen(r, d);
      const mode = r.int(0, 2);
      if (mode === 1) return { stem: `An arc of a circle has a central angle of ${deg}° and a length of ${m(`${pc(arc)}\\pi`)} ${U}. What is the radius, in ${U}, of the circle?`,
        accepted: [String(R)], value: R, expl: `${m(`\\frac{${deg}}{360} \\cdot 2\\pi r = ${pc(arc)}\\pi`)}, so ${m(`r = ${R}`)}.`, steps: ["Arc = (angle/360) times 2 pi r", "Solve for r"] };
      if (mode === 2) return { stem: `A circle has a radius of ${R} ${U}. An arc of the circle has a length of ${m(`${pc(arc)}\\pi`)} ${U}. What is the measure, in degrees, of the arc's central angle?`,
        accepted: [String(deg)], value: deg, expl: `The circumference is ${m(`${2 * R}\\pi`)}; the arc is ${m(`\\frac{${pc(arc)}\\pi}{${2 * R}\\pi}`)} of it, so the angle is ${deg}°.`, steps: ["Arc / circumference = angle / 360", "Solve for the angle"] };
      return { stem: `A circle has a radius of ${R} ${U}. An arc of the circle has a central angle of ${deg}°. The length of the arc is ${m("k\\pi")} ${U}. What is the value of ${m("k")}?`,
        accepted: sprAccept(arc[0] / arc[1]), value: arc[0] / arc[1], expl: `Arc = ${m(`\\frac{${deg}}{360} \\cdot 2\\pi(${R}) = ${pc(arc)}\\pi`)}.`, steps: ["Fraction of the circle = angle / 360", "Times the circumference"] };
    }
    const area = fr(R * R * deg, 360);
    if (!sprAccept(area[0] / area[1])) return this.gen(r, d);
    const rad = fr(deg, 180);
    if (r.next() < 0.35) return { stem: `A sector of a circle has a central angle of ${m(`${piTex(rad)}`)} radians and an area of ${m(`${pc(area)}\\pi`)} square ${U}. What is the radius, in ${U}, of the circle?`,
      accepted: [String(R)], value: R, expl: `${m(`${piTex(rad)}`)} radians is ${deg}°, so ${m(`\\frac{${deg}}{360}\\pi r^{2} = ${pc(area)}\\pi`)} and ${m(`r = ${R}`)}.`, steps: ["Convert radians to a fraction of the circle", "Solve for r"] };
    return { stem: `A sector of a circle with radius ${R} ${U} has a central angle of ${m(`${piTex(rad)}`)} radians. The area of the sector is ${m("A\\pi")} square ${U}. What is the value of ${m("A")}?`,
      accepted: sprAccept(area[0] / area[1]), value: area[0] / area[1], expl: `${m(`${piTex(rad)}`)} radians is ${deg}°. Area ${m(`= \\frac{${deg}}{360}\\pi(${R})^{2} = ${pc(area)}\\pi`)}.`, steps: ["Convert radians to a fraction of the circle", "Times pi r^2"] };
  },
},
{
  id: "S.circ.tangent-text", skill: "S.circ", fmt: "spr", diffs: ["H"], tags: ["tangent", "pythagorean"],
  gen(r) {
    const [a, b, c] = r.pick(TRIPLES), k = r.int(1, c > 30 ? 2 : 8), sw = r.next() < 0.5, R = (sw ? b : a) * k, T = (sw ? a : b) * k, D = c * k;
    const mode = r.int(0, 2);
    if (mode === 2) { const [O, A, B] = r.pick([["C", "T", "P"], ["O", "A", "B"], ["Q", "R", "S"], ["M", "N", "K"]]);
      return { stem: `A circle with center ${m(O)} has a radius of ${R}. Point ${m(B)} lies outside the circle, and ${m(`\\overline{${B}${A}}`)} is tangent to the circle at point ${m(A)}. If ${m(`${B}${A} = ${T}`)}, what is the length of ${m(`\\overline{${O}${B}}`)}?`,
        accepted: [String(D)], value: D, expl: `The radius ${m(`${O}${A}`)} is perpendicular to the tangent, so ${m(`${O}${B} = \\sqrt{${R}^{2} + ${T}^{2}} = ${D}`)}.`, steps: ["Radius is perpendicular to the tangent", "Pythagorean theorem"] }; }
    if (mode === 0) return { stem: `Point ${m("O")} is the center of a circle with radius ${R}. Line ${m("\\ell")} is tangent to the circle at point ${m("P")}, and point ${m("Q")} on line ${m("\\ell")} is ${D} units from ${m("O")}. What is the length of ${m("\\overline{PQ}")}?`,
      accepted: [String(T)], value: T, expl: `A tangent is perpendicular to the radius at the point of tangency, so triangle ${m("OPQ")} has a right angle at ${m("P")}: ${m(`PQ = \\sqrt{${D}^{2} - ${R}^{2}} = ${T}`)}.`, steps: ["Radius to the point of tangency is perpendicular to the tangent", "Use the Pythagorean theorem"] };
    return { stem: `A circle has center ${m("O")}. Segment ${m("\\overline{QA}")} is tangent to the circle at ${m("A")}, ${m(`QA = ${T}`)}, and ${m(`QO = ${D}`)}. What is the diameter of the circle?`,
      accepted: [String(2 * R)], value: 2 * R, expl: `${m(`OA = \\sqrt{${D}^{2} - ${T}^{2}} = ${R}`)} (right angle at ${m("A")}), so the diameter is ${2 * R}.`, steps: ["Right angle at the point of tangency", "Find the radius, then double it"] };
  },
},
{
  id: "S.circ.shift-graph", skill: "S.circ", fmt: "mcq", diffs: ["H"], tags: ["circle-equation", "graph", "transformation"],
  gen(r) {
    const h = r.int(-4, 4), k = r.int(-3, 3), rr = r.int(2, 4), dir = r.pick(["up", "down", "left", "right"]), dd = r.int(2, 8), kk = r.pick([2, 3]);
    const fig = plane({ xmin: Math.min(-1, h - rr - 2), xmax: Math.max(1, h + rr + 2), ymin: Math.min(-1, k - rr - 2), ymax: Math.max(1, k + rr + 2),
      curves: [{ f: (x) => k + Math.sqrt(Math.max(0, rr * rr - (x - h) ** 2)), domain: [h - rr, h + rr], n: 240 }, { f: (x) => k - Math.sqrt(Math.max(0, rr * rr - (x - h) ** 2)), domain: [h - rr, h + rr], n: 240 }], pts: [[h, k]] });
    const sq = (v, c) => (c === 0 ? `${v}^{2}` : `(${lin(1, -c, v)})^{2}`);
    const A = `${sq("x", h)} + ${sq("y", k)} = ${rr * rr}`;
    const [h2, k2] = dir === "up" ? [h, k + dd] : dir === "down" ? [h, k - dd] : dir === "left" ? [h - dd, k] : [h + dd, k];
    const [hw, kw] = dir === "up" ? [h, k - dd] : dir === "down" ? [h, k + dd] : dir === "left" ? [h + dd, k] : [h - dd, k];
    const eq = (a, b, R) => `${sq("x", a)} + ${sq("y", b)} = ${R}`;
    const right = eq(h2, k2, `(${kk * kk})(${rr * rr})`);
    const w = [[eq(hw, kw, `(${kk * kk})(${rr * rr})`), "shifted the center the wrong way"], [eq(h2, k2, `(${kk})(${rr * rr})`), "multiplied r squared by k instead of k squared"], [eq(hw, kw, `(${kk})(${rr * rr})`), "both mistakes"], [`${kk}${sq("x", h2)} + ${kk}${sq("y", k2)} = ${rr * rr}`, "scaled the squared terms instead of the radius"]];
    return { passage: fig, stem: `Circle A (shown) is defined by the equation ${m(A)}. Circle B (not shown) is the result of shifting circle A ${dir} ${dd} units and making its radius ${kk} times the radius of circle A. Which equation defines circle B?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Circle A has center ${m(`(${h}, ${k})`)} and radius ${rr}. Circle B has center ${m(`(${h2}, ${k2})`)} and radius ${kk * rr}, so ${m(`r^{2} = ${kk * kk}(${rr * rr})`)}.`,
      steps: ["Read the center and radius of A", "Move the center", "Square the new radius"] };
  },
},
];

for (const A of [S4_AV, S4_LAT, S4_TRIG, S4_CIRC]) A.forEach((t, i) => { A[i] = retry(t); });
