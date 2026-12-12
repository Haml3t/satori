// Circles.
// Survey patterns (pattern study only, no CB text reused):
//  E: radius from diameter / standard-form equation, area or circumference, arc length as a fraction of C
//  M: point on the circle from the equation, equation from center + point, translated circle, degrees -> radians,
//     arc lengths with central angles, inscribed angle = half the central angle
//  H: completing the square for center/radius, radius-scaled circle equation, interior points, sector area
import { fr, ftex, fstr, m, num, distract, mcq } from "./lib.js";
import { svg, NOTE, circ, seg, dot, text, piTex } from "./geo.js";
import { S4_CIRC } from "./gaps4-s.js";
const sgn = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`);   // "13 - 8", never "13 - (8)"
import { CIRC } from "./S.gaps.js";   // coverage-gap templates
import { CIRC2 } from "./gaps2-c.js";   // coverage gaps batch 2c (tangents)

const PI = (k) => m(piTex(k));
const sq = (v, h) => (h === 0 ? `${v}^2` : `(${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)})^2`);   // (x - h)^2
const circEq = (h, k, rr) => `${sq("x", h)} + ${sq("y", k)} = ${rr}`;
const term = (c, v) => (c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`);

// circle with center O and two radii to points at angles a1, a2 (degrees), central angle labeled
function sectorFig(theta, lbl, rLbl) {
  theta = Math.max(theta, 50);   // draw thin sectors wider (figure is marked not to scale)
  const C = [160, 120], R = 88, a1 = 90 - theta / 2, a2 = a1 + theta;   // sector opens upward
  const P = (a) => [C[0] + R * Math.cos((a * Math.PI) / 180), C[1] - R * Math.sin((a * Math.PI) / 180)];
  const A = P(a1), B = P(a2), mid = ((a1 + a2) / 2) * (Math.PI / 180);
  const d = Math.min(66, Math.max(30, 17 / Math.sin(((theta / 2) * Math.PI) / 180)));   // room for a 3-char label
  let b = circ(C, R) + seg(C, A) + seg(C, B) + dot(C) + dot(A) + dot(B) + text([C[0] - 4 * Math.cos(mid) * 3, C[1] + 4 * Math.sin(mid) * 3 + 4], "O", "middle", `font-style="italic"`);
  b += text([C[0] + d * Math.cos(mid), C[1] - d * Math.sin(mid)], lbl);
  b += text([A[0] + 12 * Math.cos((a1 * Math.PI) / 180), A[1] - 12 * Math.sin((a1 * Math.PI) / 180)], "A", "middle", `font-style="italic"`);
  b += text([B[0] + 12 * Math.cos((a2 * Math.PI) / 180), B[1] - 12 * Math.sin((a2 * Math.PI) / 180)], "B", "middle", `font-style="italic"`);
  if (rLbl) { const M = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2], n = [-Math.sin((a1 * Math.PI) / 180), -Math.cos((a1 * Math.PI) / 180)]; b += text([M[0] - 11 * n[0], M[1] - 11 * n[1]], rLbl); }
  return svg(b) + NOTE;
}

export default [
{
  id: "S.circ.measure", skill: "S.circ", fmt: "mcq", diffs: ["E", "M"], tags: ["area", "circumference", "arc-length"],
  gen(r, d) {
    // [subject, what its area is called, what its circumference is called, unit options]
    const [noun, aOf, cOf, us] = r.pick([["A circle", "the circle", "the circle", ["inches", "centimeters", "meters", "feet"]], ["A circle", "the circle", "the circle", ["units"]],
      ["A circular rug", "the rug", "the rug", ["feet"]], ["A circular garden", "the garden", "the garden", ["meters", "feet", "yards"]], ["A circular coin", "one face of the coin", "the coin", ["millimeters"]],
      ["The top of a circular table", "the tabletop", "the tabletop", ["inches", "centimeters"]]]);
    const u = r.pick(us), u2 = u === "units" ? "square units" : `square ${u}`;
    if (d === "E") {
      const rad = r.int(2, 19), kind = r.pick(["area", "circ", "area", "circ", "rad-from-circ"]);
      if (kind === "rad-from-circ") {
        // circumference given (in pi) -> radius
        const C = 2 * rad;
        const wrong = distract(rad, [[C, "gave the diameter"], [rad * rad, "squared the radius"], [C * 2, "doubled the circumference coefficient"], [Math.round(Math.sqrt(C)), "took a square root as if it were the area"], [rad + 1, "arithmetic slip"], [rad + 2, "arithmetic slip"], [Math.round(C / 3.14), "divided by 3.14 as well as using the π"], [rad * 4, "multiplied instead of dividing"], [Math.round(C / 6.28 * 10) / 10, "divided by 2π after the π was already removed"], [C - 2, "subtracted 2 instead of dividing"]].filter(([v]) => v > 0));
        return { stem: `${noun} has a circumference of ${PI(C)} ${u}. What is the radius, in ${u}, of ${cOf}?`,
          ...mcq(m(rad), wrong.map(([v, w]) => [m(v), w])),
          expl: `${m(`C = 2\\pi r`)}, so ${m(`2\\pi r = ${piTex(C)}`)} and ${m(`r = ${rad}`)}.`, steps: ["Use C = 2πr", "Divide the coefficient of π by 2"], value: rad };
      }
      const useD = r.next() < 0.5;
      const given = useD ? `diameter of ${m(2 * rad)}` : `radius of ${m(rad)}`;
      if (kind === "area") {
        const A = rad * rad;
        const wrong = distract(A, [[useD ? 4 * rad * rad : 2 * rad, useD ? "used the diameter as the radius" : "found 2r instead of r squared"], [2 * rad, "found the circumference"], [useD ? rad : 2 * rad * rad, useD ? "forgot to square the radius" : "squared the diameter then halved"], [rad, "forgot to square the radius"], [A * 2, "doubled the area"], [A + rad, "arithmetic slip"], [4 * rad, "found 2d (doubled the diameter)"], [A / 2, "halved the area"], [useD ? rad * rad * 2 : 4 * rad * rad, useD ? "used 2r² instead of r²" : "used the diameter as the radius"], [rad * rad * rad, "cubed the radius"], [useD ? 2 * rad : rad * 3, useD ? "gave the diameter" : "multiplied the radius by 3"]].filter(([v]) => Number.isInteger(v)));
        return { stem: `${noun} has a ${given} ${u}. What is the area, in ${u2}, of ${aOf}?`,
          ...mcq(PI(A), wrong.map(([v, w]) => [PI(v), w])),
          expl: `${useD ? `Radius ${m(`= ${rad}`)}. ` : ""}${m(`A = \\pi r^2 = \\pi(${rad})^2 = ${piTex(A)}`)}.`,
          steps: [useD ? "Halve the diameter to get the radius" : "Use A = πr²", "Square the radius"], value: PI(A) };
      }
      const C = 2 * rad;
      const wrong = distract(C, [[rad * rad, "found the area"], [rad, "used C = πr"], [4 * rad, "used the diameter as the radius"], [useD ? 4 * rad * rad : rad * rad * 2, "mixed up the formulas"], [C + 2, "arithmetic slip"], [C * 2, "doubled the circumference"], [C * C, "squared the diameter"], [rad / 2, "halved the radius"], [3 * rad, "multiplied the radius by 3"], [rad * rad * rad, "cubed the radius"], [C + rad, "added the radius to the diameter"]].filter(([v]) => Number.isInteger(v)));
      return { stem: `${noun} has a ${given} ${u}. What is the circumference, in ${u}, of ${cOf}?`,
        ...mcq(PI(C), wrong.map(([v, w]) => [PI(v), w])),
        expl: `${m(`C = 2\\pi r = \\pi d = ${piTex(C)}`)}.`, steps: ["Use C = 2πr = πd", "Substitute"], value: PI(C) };
    }
    // M: area <-> circumference, area -> diameter, or minor + major arc -> circumference / radius
    const rad = r.int(2, 18), kind = r.pick(["a2c", "c2a", "a2d", "arcs"]);
    const A = rad * rad, C = 2 * rad;
    if (kind === "arcs") {
      const n = r.pick([3, 4, 5, 6, 8, 9, 10, 12]), minor = r.int(3, 40), major = minor * (n - 1), tot = minor * n;
      const wrong = distract(tot, [[major, "gave the major arc"], [major - minor, "subtracted the arcs"], [minor * 2, "doubled the minor arc"], [Math.round(tot / 2), "halved the total"], [tot + minor, "counted the minor arc twice"], [minor, "gave the minor arc"], [major * 2, "doubled the major arc"]]);
      return { stem: `Points ${m("M")} and ${m("N")} split a circle into two arcs: the shorter arc is ${m(minor)} ${u} long and the longer arc is ${m(num(major))} ${u} long. Find the circumference of the circle, in ${u}.`,
        ...mcq(m(num(tot)), wrong.map(([v, w]) => [m(num(v)), w])),
        expl: `The minor arc and the major arc together make the whole circle: ${m(`${minor} + ${major} = ${tot}`)}.`, steps: ["Minor arc + major arc = whole circle", "Add"], value: tot };
    }
    if (kind === "a2d") {
      const wrong = distract(C, [[rad, "gave the radius"], [A, "used the area coefficient as the diameter"], [A / 2, "halved the area coefficient"], [4 * rad, "doubled the diameter"], [C + 2, "arithmetic slip"], [Math.round(A / 3.14), "divided by π a second time"], [2 * A, "doubled the area coefficient"]]);
      return { stem: `The area of a circle is ${PI(A)} ${u2}. What is the diameter, in ${u}, of the circle?`,
        ...mcq(m(C), wrong.map(([v, w]) => [m(v), w])),
        expl: `${m(`\\pi r^2 = ${piTex(A)}`)}, so ${m(`r = ${rad}`)} and the diameter is ${m(`2r = ${C}`)}.`, steps: ["Solve πr² = area for r", "Diameter = 2r"], value: C };
    }
    if (kind === "a2c") {
      const wrong = distract(C, [[rad, "found the radius and stopped"], [A / 2, "halved the area"], [4 * rad, "used the diameter in 2πr"], [2 * A, "doubled the area"], [C + 2, "arithmetic slip"], [A, "thought area and circumference coefficients are equal"], [rad * 4 * rad, "used the diameter as the radius in πr²"]]);
      return { stem: `The area of a circle is ${PI(A)} ${u2}. What is the circumference, in ${u}, of the circle?`,
        ...mcq(PI(C), wrong.map(([v, w]) => [PI(v), w])),
        expl: `${m(`\\pi r^2 = ${piTex(A)}`)}, so ${m(`r = ${rad}`)} and ${m(`C = 2\\pi(${rad}) = ${piTex(C)}`)}.`,
        steps: ["Solve πr² = area for r", "Use C = 2πr"], value: PI(C) };
    }
    const wrong = distract(A, [[C * C, "squared the circumference coefficient (used the diameter as the radius)"], [rad, "found the radius and stopped"], [2 * rad * rad, "used 2πr²"], [C / 2, "halved the circumference"], [A + rad, "arithmetic slip"], [C, "thought area and circumference coefficients are equal"], [A / 2, "used πr²/2"], [4 * C, "multiplied the circumference coefficient by 4"]]);
    return { stem: `The circumference of a circle is ${PI(C)} ${u}. What is the area, in ${u2}, of the circle?`,
      ...mcq(PI(A), wrong.map(([v, w]) => [PI(v), w])),
      expl: `${m(`2\\pi r = ${piTex(C)}`)}, so ${m(`r = ${rad}`)} and ${m(`A = \\pi(${rad})^2 = ${piTex(A)}`)}.`,
      steps: ["Solve 2πr = circumference for r", "Use A = πr²"], value: PI(A) };
  },
},
{
  id: "S.circ.arc", skill: "S.circ", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["arc-length", "sector-area", "central-angle", "inscribed-angle"],
  gen(r, d) {
    if (d === "E") {
      // circumference numeric, central angle, minor arc
      const theta = r.pick([30, 36, 40, 45, 60, 72, 90, 120]), n = 360 / theta, C = n * r.int(2, 12);
      const arc = C / n;
      const wrong = distract(arc, [[C - arc, "found the major arc"], [theta, "gave the angle measure"], [arc * 2, "used half the circle instead of the whole"], [C / theta, "divided by the angle"], [arc + 1, "arithmetic slip"], [arc + 2, "arithmetic slip"], [C / 2, "gave half the circumference"], [arc * 3, "used the wrong fraction of the circle"], [n, "gave the number of equal arcs that fit in the circle"], [C - theta > 0 ? C - theta : null, "subtracted the angle from the circumference"], [C + arc, "added the arc to the circumference"], [arc / 2, "halved the arc as if the angle were inscribed"], [C, "gave the whole circumference"]].filter(([v]) => Number.isInteger(v) && v > 0));
      return { passage: sectorFig(theta, `${theta}°`), stem: `The circle shown has center ${m("O")} and a circumference of ${m(C)}. What is the length of minor arc ${m("\\overset{\\frown}{AB}")}?`,
        ...mcq(m(arc), wrong.map(([v, w]) => [m(v), w])),
        expl: `The arc is ${m(`\\frac{${theta}}{360} = \\frac{1}{${n}}`)} of the circle: ${m(`\\frac{${C}}{${n}} = ${arc}`)}.`,
        steps: ["Arc fraction = central angle / 360", "Multiply by the circumference"], value: arc };
    }
    if (d === "M") {
      if (r.next() < 0.5) {
        // inscribed angle
        const c = 2 * r.int(15, 85);
        const ins = c / 2, wrong = distract(ins, [[c, "set the inscribed angle equal to the central angle"], [2 * c, "doubled instead of halved"], [180 - c, "used the supplement"], [360 - c, "used the major arc"], [90 - ins, "used the complement"], [ins + 10, "arithmetic slip"], [180 - ins, "used the supplement of the inscribed angle"], [(360 - c) / 2, "halved the major arc"]].filter(([v]) => v > 0));
        return { stem: `Points ${m("A")}, ${m("B")}, and ${m("C")} lie on a circle with center ${m("O")}. Point ${m("C")} is on the major arc ${m("\\overset{\\frown}{AB}")}, and the measure of central angle ${m("AOB")} is ${m(`${c}^\\circ`)}. What is the measure of inscribed angle ${m("ACB")}?`,
          ...mcq(m(`${ins}^\\circ`), wrong.map(([v, w]) => [m(`${v}^\\circ`), w])),
          expl: `An inscribed angle is half the central angle that intercepts the same arc: ${m(`\\frac{${c}}{2} = ${ins}`)}.`,
          steps: ["Both angles intercept arc AB", "Inscribed angle = half the central angle"], value: m(`${ins}^\\circ`) };
      }
      // arc length with radius, answer in pi
      const theta = r.pick([30, 40, 45, 60, 72, 80, 90, 120, 135, 150, 210, 240, 270]), rad = r.int(2, 18);
      const L = fr(theta * rad, 180);
      const wrong = distract(L, [[fr(theta * rad * rad, 360), "used the sector area formula"], [fr(theta * rad, 360), "used πr instead of 2πr"], [fr((360 - theta) * rad, 180), "found the other arc"], [fr(theta * rad * 2, 180), "used the diameter as the radius"], [fr(theta, 180), "forgot to multiply by the radius"], [fr(theta * rad + 180, 180), "arithmetic slip"], [fr(rad * 2), "gave the whole circumference"], [fr(theta * rad, 90), "used 90 instead of 180 (doubled)"]], 3, fstr);
      return { stem: `A circle has a radius of ${m(rad)} centimeters. What is the length, in centimeters, of an arc of this circle intercepted by a central angle measuring ${m(`${theta}^\\circ`)}?`,
        ...mcq(PI(L), wrong.map(([v, w]) => [PI(v), w])),
        expl: `${m(`\\frac{${theta}}{360} \\cdot 2\\pi(${rad}) = ${piTex(L)}`)}.`,
        steps: ["Arc length = (angle/360) · 2πr", "Simplify the fraction"], value: PI(L) };
    }
    // H: sector area, or angle in radians -> arc length
    if (r.next() < 0.5) {
      const theta = r.pick([30, 40, 45, 60, 72, 90, 120, 135, 150]), rad = r.int(2, 12);
      const S = fr(theta * rad * rad, 360);
      const wrong = distract(S, [[fr(theta * rad, 180), "found the arc length"], [fr((360 - theta) * rad * rad, 360), "found the larger sector"], [fr(theta * rad * rad, 180), "used 180 instead of 360"], [fr(rad * rad), "found the whole circle's area"], [fr(theta * rad * rad * 4, 360), "used the diameter as the radius"], [fr(theta * rad, 360), "used r instead of r squared"], [fr(theta * rad * rad, 720), "halved the sector area"]], 3, fstr);
      return { passage: sectorFig(theta, `${theta}°`, String(rad)), stem: `In the circle shown with center ${m("O")}, the radius is ${m(rad)} and the measure of ${m("\\angle AOB")} is ${m(`${theta}^\\circ`)}. What is the area of the smaller sector ${m("AOB")}?`,
        ...mcq(PI(S), wrong.map(([v, w]) => [PI(v), w])),
        expl: `${m(`\\frac{${theta}}{360} \\cdot \\pi(${rad})^2 = ${piTex(S)}`)}.`,
        steps: ["Sector fraction = angle/360", "Multiply by the circle's area πr²"], value: PI(S) };
    }
    // radians central angle, arc length s = r θ
    const k = r.pick([[1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6], [5, 4], [4, 3]]), rad = r.int(2, 15) * k[1] / (k[1] % 2 === 0 ? 2 : 1);
    const L = fr(k[0] * rad, k[1]);
    const ang = `\\frac{${k[0] === 1 ? "" : k[0]}\\pi}{${k[1]}}`;
    const wrong = distract(L, [[fr(k[0] * rad * rad, 2 * k[1]), "used the sector area formula"], [fr(k[0] * rad * 2, k[1]), "used the diameter"], [fr(k[0] * rad, 2 * k[1]), "halved the arc"], [fr(k[0] * rad * 180, k[1] * 360), "converted to degrees and back incorrectly"], [fr(2 * k[1] * rad - k[0] * rad, k[1]), "found the major arc"], [fr(k[0], k[1]), "forgot to multiply by the radius"], [fr(rad * 2), "gave the whole circumference"]], 3, fstr);
    return { stem: `A central angle in a circle of radius ${m(rad)} measures ${m(ang)} radians. What is the length of the arc intercepted by this angle?`,
      ...mcq(PI(L), wrong.map(([v, w]) => [PI(v), w])),
      expl: `Arc length ${m(`= r\\theta = ${rad} \\cdot ${ang} = ${piTex(L)}`)}.`,
      steps: ["With the angle in radians, s = rθ", "Multiply and simplify"], value: PI(L) };
  },
},
{
  id: "S.circ.equation", skill: "S.circ", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["equation-of-circle", "completing-the-square"],
  gen(r, d) {
    const h = r.nonzero(-12, 12), k = r.nonzero(-12, 12), rad = r.int(2, 13);
    if (d === "E") {
      const wrong = distract(rad, [[rad * rad, "gave r squared instead of r"], [rad * rad / 2, "halved r squared"], [2 * rad, "gave the diameter"], [Math.abs(h), "used a coordinate of the center"], [Math.abs(k), "used a coordinate of the center"], [rad + 1, "arithmetic slip"], [rad + 3, "arithmetic slip"], [rad + 5, "arithmetic slip"], [Math.abs(h) + Math.abs(k), "added the center coordinates"], [Math.round(Math.sqrt(rad)) === Math.sqrt(rad) ? Math.sqrt(rad) : null, "took the square root twice"], [Math.abs(h - k) || null, "subtracted the center coordinates"], [rad * rad * 2, "doubled r squared"], [4 * rad, "doubled the diameter"], [rad * rad - Math.abs(h), "subtracted a center coordinate from r squared"]].filter(([v]) => v == null || v > 0));
      return { stem: `${m(circEq(h, k, rad * rad))}<br>This equation's graph in the ${m("xy")}-plane is a circle. How long is its radius?`,
        ...mcq(m(rad), wrong.map(([v, w]) => [m(v), w])),
        expl: `In ${m("(x - h)^2 + (y - k)^2 = r^2")}, ${m(`r^2 = ${rad * rad}`)}, so ${m(`r = ${rad}`)}.`,
        steps: ["Match the equation to (x − h)² + (y − k)² = r²", "Take the square root of the right side"], value: rad };
    }
    if (d === "M") {
      const kind = r.pick(["center-point", "translate", "center"]);
      if (kind === "center-point") {
        const [a, b] = r.pick([[3, 4], [5, 12], [6, 8], [8, 6], [4, 3], [12, 5], [0, 7], [9, 12]]), sx = r.pick([1, -1]), sy = r.pick([1, -1]);
        const px = h + sx * a, py = k + sy * b, R2 = a * a + b * b;
        const right = m(circEq(h, k, R2));
        const wrong = distract(right, [[m(circEq(-h, -k, R2)), "used the signs of the center coordinates as written"], [m(circEq(h, k, Math.sqrt(R2))), "used r instead of r squared"],
          [m(circEq(px, py, R2)), "swapped the center and the point"], [m(circEq(-h, -k, Math.sqrt(R2))), "sign error and used r instead of r squared"], [m(circEq(h, k, a + b)), "added the coordinate differences instead of using the distance formula"], [m(circEq(h, k, (a + b) ** 2)), "squared the sum of the differences"], [m(circEq(px, py, Math.sqrt(R2))), "used the point as the center and r instead of r squared"]]);
        return { stem: `A circle in the ${m("xy")}-plane has its center at ${m(`(${h}, ${k})`)}, and the point ${m(`(${px}, ${py})`)} lies on the circle. Which equation represents this circle?`,
          ...mcq(right, wrong),
          expl: `${m(`r^2 = (${px}${h === 0 ? "" : " " + sgn(-h)})^2 + (${py}${k === 0 ? "" : " " + sgn(-k)})^2 = ${a * a} + ${b * b} = ${R2}`)}. So ${right}.`,
          steps: ["Find r² with the distance formula", "Write (x − h)² + (y − k)² = r²"], value: right };
      }
      if (kind === "translate") {
        const t = r.int(2, 9), dir = r.pick(["right", "left", "up", "down"]);
        const nh = h + (dir === "right" ? t : dir === "left" ? -t : 0), nk = k + (dir === "up" ? t : dir === "down" ? -t : 0);
        const bh = h - (dir === "right" ? t : dir === "left" ? -t : 0), bk = k - (dir === "up" ? t : dir === "down" ? -t : 0);
        const right = m(circEq(nh, nk, rad * rad));
        const wrong = distract(right, [[m(circEq(bh, bk, rad * rad)), "shifted in the opposite direction"], [m(circEq(-nh, -nk, rad * rad)), "moved the center correctly but flipped the signs in the equation"], [m(circEq(nh, nk, (rad - t) > 0 ? (rad - t) ** 2 : rad)), "changed the radius by the shift"],
          [m(circEq(h, k, rad * rad + t)), "added the shift to r squared instead of moving the center"],
          [m(circEq(dir === "up" || dir === "down" ? h + (nk - k) : h, dir === "right" || dir === "left" ? k + (nh - h) : k, rad * rad)), "shifted along the wrong axis"],
          [m(circEq(nh, nk, (rad + t) ** 2)), "changed the radius too"]]);
        if (nh === 0 || nk === 0 || bh === 0 || bk === 0) return this.gen(r, d);
        return { stem: `Circle A has equation ${m(circEq(h, k, rad * rad))}. In the ${m("xy")}-plane, circle B is obtained by translating circle A ${dir} ${m(t)} units. Which equation represents circle B?`,
          ...mcq(right, wrong),
          expl: `The center moves from ${m(`(${h}, ${k})`)} to ${m(`(${nh}, ${nk})`)}; the radius is unchanged.`,
          steps: ["Read the center of circle A", `Move the center ${dir} ${t}`, "Keep the same radius"], value: right };
      }
      const right = m(`(${h}, ${k})`);
      const wrong = distract(right, [[m(`(${-h}, ${-k})`), "took the signs as written in the equation"], [m(`(${k}, ${h})`), "swapped x and y"], [m(`(${h}, ${-k})`), "sign error on y"], [m(`(${-h}, ${k})`), "sign error on x"], [m(`(${-k}, ${-h})`), "swapped x and y and took the signs as written"], [m(`(${h}, ${rad})`), "read the radius as a coordinate"], [m(`(${rad}, ${rad})`), "gave the radius for both coordinates"]]);
      return { stem: `${m(circEq(h, k, rad * rad))}<br>When graphed in the ${m("xy")}-plane, this equation gives a circle. Where is the circle's center?`,
        ...mcq(right, wrong), expl: `${m("(x - h)^2 + (y - k)^2 = r^2")} has center ${m("(h, k)")}: here ${right}.`,
        steps: ["Rewrite each square as (x − h)² and (y − k)²", "Read h and k with the correct signs"], value: right };
    }
    // H: general form -> radius (complete the square), radius scaled by a constant / factor, or "NOT in the interior"
    const hk = r.next();
    if (hk < 0.3) {
      if (r.next() < 0.5) {
        // center (h, k), radius c*k with k a positive constant: r^2 = c^2 k^2
        const c = r.int(2, 12), C2 = c * c, base = `${sq("x", h)} + ${sq("y", k)} = `;
        const right = m(`${base}${C2}k^2`);
        const wrong = distract(right, [[m(`${base}${C2}k`), "squared the coefficient but not k"], [m(`${base}${c}k^2`), "squared k but not the coefficient"], [m(`${base}${c}k`), "used r instead of r squared"], [m(`${sq("x", -h)} + ${sq("y", -k)} = ${C2}k^2`), "used the signs of the center coordinates as written"]]);
        return { stem: `A circle in the ${m("xy")}-plane has its center at ${m(`(${h}, ${k})`)} and has a radius of ${m(`${c}k`)}, where ${m("k")} is a positive constant. Which equation represents this circle?`,
          ...mcq(right, wrong), expl: `${m(`r^2 = (${c}k)^2 = ${C2}k^2`)}, so the equation is ${right}.`,
          steps: ["Write (x − h)² + (y − k)² = r²", "Square the whole radius, coefficient and constant"], value: right };
      }
      // same center, radius multiplied by f
      const f = r.pick([2, 3]), R1 = r.int(2, 7), R2 = (f * R1) ** 2;
      const right = m(circEq(h, k, R2));
      const wrong = distract(right, [[m(circEq(h, k, f * R1 * R1)), "multiplied r squared by the factor instead of its square"], [m(circEq(f * h, f * k, R1 * R1)), "multiplied the center coordinates by the factor"],
        [m(circEq(f * h, f * k, f * R1 * R1)), "scaled the center and multiplied r squared by the factor"], [m(circEq(h, k, R1 * R1 + f)), "added the factor to r squared"]]);
      return { stem: `Circle M in the ${m("xy")}-plane has equation ${m(circEq(h, k, R1 * R1))}. Circle P shares its center with circle M and has a radius ${f === 2 ? "2 times" : "3 times"} as long. Which equation describes circle P?`,
        ...mcq(right, wrong), expl: `Circle M has radius ${m(R1)}, so circle P has radius ${m(f * R1)} and ${m(`r^2 = ${R2}`)}; the center stays ${m(`(${h}, ${k})`)}.`,
        steps: ["Read the center and radius of circle M", `Multiply the radius (not r²) by ${f}`, "Square the new radius"], value: right };
    }
    if (hk < 0.72) {
      const D = -2 * h, E = -2 * k, F = h * h + k * k - rad * rad;
      const stem = `${m(`x^2 + y^2${term(D, "x")}${term(E, "y")}${F === 0 ? "" : ` ${F < 0 ? "-" : "+"} ${Math.abs(F)}`} = 0`)}<br>This equation's graph in the ${m("xy")}-plane is a circle. Find the circle's radius.`;
      const wrong = distract(rad, [[rad * rad, "gave r squared"], [Math.sqrt(Math.abs(F)), "used the constant term as r squared"], [Math.sqrt(h * h + k * k + F), "added the constant instead of subtracting it"],
        [Math.abs(F), "used the constant term"], [Math.sqrt(D * D + E * E - F), "added the coefficients' squares without halving"], [2 * rad, "gave the diameter"], [Math.abs(h), "gave a coordinate of the center"], [Math.abs(k), "gave a coordinate of the center"], [Math.abs(D), "used the x-coefficient without halving"], [h * h + k * k, "added the completed squares and stopped"], [Math.abs(h) + Math.abs(k), "added the center coordinates"], [Math.abs(D) + Math.abs(E), "added the x- and y-coefficients"], [2 * rad * rad, "doubled r squared"], [rad * rad - Math.abs(F), "subtracted the constant from r squared"], [h * h + k * k + F, "added the constant and forgot the square root"], [Math.abs(h * k), "multiplied the center coordinates"], [4 * rad, "doubled the diameter"], [rad * rad + h * h + k * k, "added r squared to the completed squares"], [rad + 1, "arithmetic slip completing the square"], [rad + 2, "arithmetic slip"], [rad + 3, "arithmetic slip"]].filter(([v]) => Number.isInteger(v) && v > 0));
      return { stem, ...mcq(m(rad), wrong.map(([v, w]) => [m(v), w])),
        expl: `Complete the square: ${m(`${circEq(h, k, `${rad * rad}`)}`)} (add ${m(h * h)} and ${m(k * k)} to both sides). So ${m(`r = \\sqrt{${rad * rad}} = ${rad}`)}.`,
        steps: ["Group x-terms and y-terms", "Complete the square for each (add (half the coefficient)²)", "Move the constant; take the square root"], value: rad };
    }
    // interior: which point is NOT inside
    const R = r.int(4, 9), pts = [], outside = r.pick([[R, 1], [R - 1, R - 1 > 2 ? 3 : 2], [R, 0]]);
    // inside points: distance^2 < R^2
    const cand = [[0, 0], [1, 1], [R - 2, 0], [0, R - 2], [-(R - 2), 1], [2, -(R - 3)], [1, -1], [-1, R - 2], [-(R - 3), -2], [R - 1, 0]];
    for (const c of r.shuffle(cand)) { if (pts.length < 6 && !pts.some((p) => p[0] === c[0] && p[1] === c[1]) && c[0] * c[0] + c[1] * c[1] < R * R) pts.push(c); }
    const o = [outside[0], outside[1]];
    if (o[0] * o[0] + o[1] * o[1] < R * R) { o[0] = R; o[1] = 1; }
    const P = (p) => m(`(${h + p[0]}, ${k + p[1]})`);
    const right = P(o);
    const wrongs = pts.map((p) => [P(p), `this point is inside: its squared distance from the center is ${p[0] * p[0] + p[1] * p[1]}, less than ${R * R}`]);
    return { stem: `The equation ${m(circEq(h, k, R * R))} describes a circle in the ${m("xy")}-plane. Which of these points is NOT inside the circle?`,
      ...mcq(right, distract(right, wrongs)),
      expl: `A point is inside when ${m(`(x - h)^2 + (y - k)^2 < ${R * R}`)}. For ${right}: ${m(`${o[0]}^2 + ${o[1]}^2 = ${o[0] * o[0] + o[1] * o[1]}`)} ${m("\\ge")} ${m(R * R)}, so it is not inside.`,
      steps: ["Find each point's squared distance from the center", `Compare with ${m(`r^2 = ${R * R}`)}`], value: right };
  },
},
{
  id: "S.circ.spr", skill: "S.circ", fmt: "spr", diffs: ["E", "M", "H"], tags: ["radius", "equation-of-circle", "radians"],
  gen(r, d) {
    if (d === "E") {
      const dia = r.pick([r.int(4, 40), r.int(40, 250) / 10]), rad = dia / 2;
      return { stem: `A circle has a diameter of ${m(dia)} centimeters. What is the radius, in centimeters, of the circle?`,
        accepted: [String(rad)], value: rad, expl: `The radius is half the diameter: ${m(`\\frac{${dia}}{2} = ${rad}`)}.`,
        steps: ["Radius = diameter ÷ 2"] };
    }
    if (d === "M") {
      if (r.next() < 0.5) {
        // point (h + a, c) on circle, c > k
        const h = r.int(-9, 9), k = r.int(-9, 9), [a, b] = r.pick([[3, 4], [4, 3], [5, 12], [12, 5], [6, 8], [8, 6], [9, 12], [12, 9], [8, 15], [15, 8]]);   // a = 0 put the point straight above the center (trivial)
        const sx = r.pick([1, -1]), c = k + b, R2 = a * a + b * b, x0 = h + sx * a;
        return { stem: `In the ${m("xy")}-plane, the graph of ${m(circEq(h, k, R2))} is a circle. The point ${m(`(${x0}, c)`)}, where ${m("c")} is a constant, lies on the circle. If ${m(`c > ${k}`)}, what is the value of ${m("c")}?`,
          accepted: [String(c)], value: c,
          expl: `${m(`(${x0}${h === 0 ? "" : " " + sgn(-h)})^2 = ${a * a}`)}, so ${m(sq("c", k) + ` = ${R2} - ${a * a} = ${b * b}`)} and ${m(`c = ${k} \\pm ${b}`)}. Since ${m(`c > ${k}`)}, ${m(`c = ${c}`)}.`,
          steps: ["Substitute the x-coordinate", "Solve for (c − k)²", "Take the root that satisfies the condition"] };
      }
      const t = r.pick([20, 30, 40, 45, 60, 72, 75, 105, 120, 135, 150, 160, 210, 225, 240, 270, 300, 315, 330]), f = fr(t, 180);   // no 180 (k = 1) or 90: one-glance answers
      return { stem: `The measure of angle ${m("Z")} is ${m(`${t}^\\circ`)}. The measure of angle ${m("Z")} is ${m("k\\pi")} radians. What is the value of ${m("k")}?`,
        accepted: [fstr(f)], value: f[0] / f[1], expl: `${m(`${t} \\cdot \\frac{\\pi}{180} = ${f[0] === 1 && f[1] === 1 ? "" : ftex(f)}\\pi`)}, so ${m(`k = ${ftex(f)}`)}.`,
        steps: ["Multiply degrees by π/180", "Reduce"] };
    }
    if (r.next() < 0.5) {
      // general form x^2 + y^2 + ax + by + c = 0 from center & radius; ask a + b + c
      const h = r.nonzero(-9, 9), k = r.nonzero(-9, 9), rad = r.int(2, 12);
      const a = -2 * h, b = -2 * k, c = h * h + k * k - rad * rad, s = a + b + c;
      return { stem: `A circle in the ${m("xy")}-plane has its center at ${m(`(${h}, ${k})`)} and has a radius of ${m(rad)}. An equation of this circle is ${m("x^2 + y^2 + ax + by + c = 0")}, where ${m("a")}, ${m("b")}, and ${m("c")} are constants. What is the value of ${m("a + b + c")}?`,
        accepted: [String(s)], value: s,
        expl: `Expand ${m(circEq(h, k, rad * rad))}: ${m(`a = ${a}`)}, ${m(`b = ${b}`)}, ${m(`c = ${h * h} + ${k * k} - ${rad * rad} = ${c}`)}. Sum ${m(`= ${s}`)}.`,
        steps: ["Write the standard form", "Expand both squares", "Move r² to the left and read a, b, c"] };
    }
    // complete the square, radius may be sqrt -> ask r^2... keep integer: ask radius
    const h = r.nonzero(-10, 10), k = r.nonzero(-10, 10), rad = r.int(2, 15), D = -2 * h, E = -2 * k, F = h * h + k * k - rad * rad;
    const scale = r.pick([1, 1, 2, 3]);
    const co = (c) => c * scale;
    const lhs = `${scale === 1 ? "" : scale}x^2 + ${scale === 1 ? "" : scale}y^2${term(co(D), "x")}${term(co(E), "y")}${F === 0 ? "" : ` ${co(F) < 0 ? "-" : "+"} ${Math.abs(co(F))}`}`;
    return { stem: `${m(`${lhs} = 0`)}<br>This equation's graph in the ${m("xy")}-plane is a circle. Find the circle's radius.`,
      accepted: [String(rad)], value: rad,
      expl: `${scale === 1 ? "" : `Divide by ${scale}. `}Complete the square: ${m(circEq(h, k, rad * rad))}, so ${m(`r = ${rad}`)}.`,
      steps: [scale === 1 ? "Group x- and y-terms" : `Divide every term by ${scale}`, "Complete the square in x and in y", "Read r² and take the square root"] };
  },
},
...CIRC,
...CIRC2,
...S4_CIRC,
];
