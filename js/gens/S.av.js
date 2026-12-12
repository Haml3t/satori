// Area and volume.
// Survey patterns (pattern study only, no CB text reused):
//  E: rectangle/triangle area, missing width from area, prism volume from three edges
//  M: missing height from volume + base, open box surface area, cylinder/cone volume, composite regions
//  H: cube volume -> surface area, prism with a percent relationship, cylinder from circumference,
//     scaling radius/height, similar figures (area ratio -> length ratio), tilted rectangle in the plane
import { fr, ftex, m, distract, mcq, num } from "./lib.js";
import { fit, centroid, poly, dashed, rightMark, sideLabel, fig, text, piTex, polyLabels } from "./geo.js";
import { S4_AV } from "./gaps4-s.js";
import { AV } from "./S.gaps.js";   // coverage-gap templates
import { SAV } from "./gaps3-qs.js";   // composite-region MCQ variant

const N = (v) => m(Math.abs(v) >= 1000 ? num(v).replace(/,/g, "{,}") : v);   // choice text for a number: always TeX ({,} keeps KaTeX from spacing the comma)
const PI = (k) => m(piTex(k));                                       // choice text for k*pi

export default [
{
  id: "S.av.rect-tri", skill: "S.av", fmt: "mcq", diffs: ["E"], tags: ["rectangle", "triangle", "area"],
  gen(r) {
    const kind = r.pick(["width", "tri", "tri-fig"]);
    if (kind === "width") {
      const L = r.int(6, 25), W = r.int(3, 20), A = L * W, u = r.pick(["centimeters", "inches", "meters"]);
      const wrong = distract(W, [[A - L, "subtracted instead of dividing"], [A / 2 - L, "treated the area as a perimeter"],
        [Math.round(A / (2 * L)), "divided by twice the length"], [W + 2, "arithmetic slip"], [L + W, "added the dimensions"], [A * L, "multiplied instead of dividing"], [L, "assumed a square (width = length)"], [Math.round(Math.sqrt(A)), "took the square root of the area"]]);
      return { stem: `A rectangular rug covers ${N(A)} square ${u} of floor and is ${m(L)} ${u} long. How wide, in ${u}, is the rug?`,
        ...mcq(N(W), wrong.map(([v, w]) => [N(v), w])),
        expl: `Area ${m("= \\ell w")}, so ${m(`w = \\frac{${A}}{${L}} = ${W}`)}.`,
        steps: [`Write ${m(`${L}w = ${A}`)}`, `Divide by ${L}`], value: W };
    }
    const b = r.int(3, 14) * 2, h = r.int(3, 16), A = (b * h) / 2;
    const wrong = distract(A, [[b * h, "forgot the 1/2 in the triangle formula"], [b + h, "added base and height"],
      [A / 2, "halved twice"], [2 * (b + h), "found a perimeter of a rectangle"], [A + b, "arithmetic slip"], [(b + h) / 2, "averaged base and height"], [b * h * 2, "doubled instead of halving"], [Math.round((b * b) / 2), "used the base for both dimensions"], [(h * h) / 2 === A ? null : (h * h) / 2, "used the height for both dimensions"], [b * h / 3, "used 1/3 instead of 1/2"]].filter(([v]) => v != null && Number.isInteger(v)));
    const base = { stem: "", ...mcq(N(A), wrong.map(([v, w]) => [N(v), w])),
      expl: `${m(`A = \\frac{1}{2}bh = \\frac{1}{2}(${b})(${h}) = ${A}`)}.`,
      steps: ["Use the triangle area formula", `Multiply ${m(`\\frac{1}{2} \\cdot ${b} \\cdot ${h}`)}`], value: A };
    if (kind === "tri") {
      const u = r.pick(["inches", "centimeters", "feet"]);
      return { ...base, stem: `A triangular sail has a base of ${m(b)} ${u} and a height of ${m(h)} ${u}. How many square ${u} of cloth does the sail cover?` };
    }
    // figure: scalene triangle with dashed altitude
    const foot = r.pick([0.3, 0.4, 0.6, 0.7]), ratio = Math.max(0.45, Math.min(1.1, h / b));
    const pts = [[0, 0], [1, 0], [foot, ratio], [foot, 0]];
    const Q = fit(pts), C = centroid(Q.slice(0, 3));
    const body = poly(Q.slice(0, 3)) + dashed(Q[2], Q[3]) + rightMark(Q[3], Q[1], Q[2], 9) +
      sideLabel(Q[0], Q[1], String(b), C, 14) + text([Q[3][0] + 12, (Q[2][1] + Q[3][1]) / 2], String(h), "start");
    return { ...base, passage: fig(body), stem: "In the triangle shown, the dashed segment is perpendicular to the base. The lengths shown are in meters. What is the area, in square meters, of the triangle?" };
  },
},
{
  id: "S.av.prism", skill: "S.av", fmt: "spr", diffs: ["E", "M", "H"], tags: ["prism", "volume", "surface-area"],
  gen(r, d) {
    if (d === "E") {
      const l = r.int(3, 14), w = r.int(2, 10), h = r.int(2, 12), V = l * w * h, u = r.pick(["meters", "centimeters", "feet"]);
      return { stem: `A box shaped like a right rectangular prism measures ${m(l)} ${u} long, ${m(w)} ${u} wide, and ${m(h)} ${u} high. How many cubic ${u} of space does it enclose?`,
        accepted: [String(V)], value: V, expl: `${m(`V = \\ell wh = ${l} \\cdot ${w} \\cdot ${h} = ${V}`)}.`,
        steps: ["Use V = lwh", "Multiply the three edges"] };
    }
    if (d === "M") {
      if (r.next() < 0.5) {
        const e = r.int(3, 12), h = r.int(4, 60), V = e * e * h;
        return { stem: `A right prism with a square base holds ${N(V)} cubic units, and each side of its base is ${m(e)} units long. How tall, in units, is the prism?`,
          accepted: [String(h)], value: h, expl: `Base area ${m(`= ${e}^2 = ${e * e}`)}. ${m(`h = \\frac{V}{B} = \\frac{${V}}{${e * e}} = ${h}`)}.`,
          steps: [`Base area: ${m(`${e}^2 = ${e * e}`)}`, "Divide the volume by the base area"] };
      }
      if (r.next() < 0.5) {
        const l = r.int(5, 20), w = r.int(3, l - 1), h = r.int(2, 12), S = l * w + 2 * l * h + 2 * w * h;
        const [obj, u] = r.pick([["planter box", "inches"], ["storage bin", "inches"], ["fish tank", "inches"], ["sandbox", "feet"]]);
        return { stem: `An open-top ${obj} is shaped like a right rectangular prism that is ${m(l)} ${u} long, ${m(w)} ${u} wide, and ${m(h)} ${u} high. It has a bottom but no top. What is the total area, in square ${u}, of the outside of its bottom and four sides?`,
          accepted: [String(S)], value: S, expl: `Bottom: ${m(`${l} \\cdot ${w} = ${l * w}`)}. Front and back: ${m(`2(${l} \\cdot ${h}) = ${2 * l * h}`)}. Two ends: ${m(`2(${w} \\cdot ${h}) = ${2 * w * h}`)}. Total ${m(`= ${S}`)}.`,
          steps: ["Area of the bottom", "Areas of the four sides (pairs)", "Add (no top)"] };
      }
      const e = r.int(4, 40), S = 5 * e * e;
      const [obj, u] = r.pick([["box", "inches"], ["storage crate", "inches"], ["water tank", "feet"], ["planter", "inches"]]);
      return { stem: `A ${obj} is shaped like a cube with edges of length ${m(e)} ${u}. The ${obj} has no lid. What is the total exterior surface area, in square ${u}, of the ${obj}?`,
        accepted: [String(S)], value: S, expl: `A cube has 6 square faces; without the lid there are 5. ${m(`5(${e}^2) = ${S}`)}.`,
        steps: [`Area of one face: ${m(`${e}^2 = ${e * e}`)}`, "Count the faces (no lid: 5)", "Multiply"] };
    }
    if (r.next() < 0.5) {
      const s = r.int(6, 40), V = s ** 3, S = 6 * s * s;
      return { stem: `The space inside a cube is ${N(V)} cubic units. What is the total area, in square units, of the cube's six faces?`,
        accepted: [String(S)], value: S, expl: `Edge ${m(`s = \\sqrt[3]{${V}} = ${s}`)}. Surface area ${m(`= 6s^2 = 6(${s * s}) = ${S}`)}.`,
        steps: ["Take the cube root of the volume to get the edge", "Square the edge for one face", "Multiply by 6 faces"] };
    }
    // length = p/q of width  (w = qk, l = pk)
    const [p, q] = r.pick([[3, 4], [2, 3], [1, 2], [4, 5], [3, 5], [5, 6]]), k = r.int(2, 8), h = r.int(5, 30), w = q * k, l = p * k, V = l * w * h, P = 2 * (l + w);
    const fq = `\\frac{${p}}{${q}}`;
    return { stem: `A right rectangular prism is ${m(h)} units tall and has a volume of ${N(V)} cubic units. Its base is a rectangle whose length is ${m(fq)} of its width. Find the perimeter, in units, of the base.`,
      accepted: [String(P)], value: P,
      expl: `Base area ${m(`= \\frac{${V}}{${h}} = ${l * w}`)}. With ${m(`\\ell = ${fq}w`)}: ${m(`${fq}w^2 = ${l * w}`)}, so ${m(`w^2 = ${w * w}`)}, ${m(`w = ${w}`)} and ${m(`\\ell = ${l}`)}. Perimeter ${m(`= 2(${l} + ${w}) = ${P}`)}.`,
      steps: ["Divide the volume by the height to get the base area", `Write ${m(`${fq}w \\cdot w`)} = base area and solve for w`, "Find the length, then the perimeter"] };
  },
},
{
  id: "S.av.round", skill: "S.av", fmt: "mcq", diffs: ["M", "H"], tags: ["cylinder", "cone", "sphere", "volume"],
  gen(r, d) {
    const kind = d === "M" ? r.pick(["cyl", "cone"]) : r.pick(["circum", "sphere", "cone-d"]);
    if (kind === "cyl") {
      const rad = r.int(2, 9), h = r.int(2, 15), V = rad * rad * h, useD = r.next() < 0.5;
      const wrong = distract(V, [[(2 * rad) ** 2 * h, "used the diameter as the radius"], [2 * rad * h, "used 2r instead of r squared"],
        [rad * h, "forgot to square the radius"], [rad * rad * h * 2, "doubled the volume"], [V + rad, "arithmetic slip"], [2 * rad * h + 2 * rad * rad, "found the surface area"], [rad * h * h, "squared the height instead of the radius"], [(rad * rad * h) / 3, "used the cone formula"], [rad * rad, "found the base area only"], [(4 * rad * rad * rad) / 3, "used the sphere formula"]].filter(([v]) => Number.isInteger(v)));
      return { stem: `A right circular cylinder has a ${useD ? `diameter of ${m(2 * rad)}` : `radius of ${m(rad)}`} centimeters and a height of ${m(h)} centimeters. What is the volume, in cubic centimeters, of the cylinder?`,
        ...mcq(PI(V), wrong.map(([v, w]) => [PI(v), w])),
        expl: `${useD ? `The radius is half the diameter: ${m(rad)}. ` : ""}${m(`V = \\pi r^2 h = \\pi(${rad})^2(${h}) = ${piTex(V)}`)}.`,
        steps: [useD ? "Halve the diameter to get the radius" : "Use V = πr²h", "Square the radius", "Multiply by the height"], value: PI(V) };
    }
    if (kind === "cone" || kind === "cone-d") {
      const rad = r.int(2, 9), h = 3 * r.int(1, 8), V = (rad * rad * h) / 3, useD = kind === "cone-d";
      const ask = useD ? `The volume of the cone is ${m("n\\pi")} cubic feet. What is the value of ${m("n")}?` : "What is the volume, in cubic feet, of the cone?";
      const wrap = useD ? (v) => N(v) : PI;
      const wrong = distract(V, [[rad * rad * h, "forgot the 1/3 (used the cylinder formula)"], [useD ? (4 * rad * rad * h) / 3 : 2 * rad * h / 3, useD ? "used the diameter as the radius" : "used 2r instead of r squared"],
        [rad * h, "forgot to square the radius"], [(rad * rad * h) / 2, "used 1/2 instead of 1/3"], [V + 3, "arithmetic slip"], [rad * rad * h * 3, "multiplied by 3 instead of dividing"], [(rad * h * h) / 3, "squared the height instead of the radius"], [useD ? (2 * rad) ** 2 * h : (4 * rad * rad * h) / 3, useD ? "used the diameter without the 1/3" : "used the diameter as the radius"], [(rad * rad * rad) / 3 * 4, "used the sphere formula"], [rad * rad, "found the base area only"], [rad * rad * h / 6, "used 1/6 instead of 1/3"]].filter(([v]) => Number.isInteger(v)));
      return { stem: `A right circular cone has a height of ${m(h)} feet and a base with a ${useD ? `diameter of ${m(2 * rad)}` : `radius of ${m(rad)}`} feet. ${ask}`,
        ...mcq(wrap(V), wrong.map(([v, w]) => [wrap(v), w])),
        expl: `${useD ? `Radius ${m(`= ${2 * rad} \\div 2 = ${rad}`)}. ` : ""}${m(`V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi(${rad})^2(${h}) = ${piTex(V)}`)}.`,
        steps: [useD ? "Halve the diameter" : "Use V = (1/3)πr²h", "Square the radius and multiply by the height", "Divide by 3"], value: useD ? V : PI(V) };
    }
    if (kind === "circum") {
      const rad = r.int(2, 12), h = r.int(2, 12), V = rad * rad * h;
      const wrong = distract(V, [[(2 * rad) ** 2 * h, "used the circumference coefficient (the diameter) as the radius"], [2 * rad * h, "multiplied circumference by height (lateral area)"],
        [rad * h, "forgot to square the radius"], [(rad * rad * h) / 2, "halved the volume"], [V * 2, "doubled the volume"], [(rad * rad * h) / 3, "used the cone formula"], [2 * rad * h + 2 * rad * rad, "found the surface area"], [rad * rad, "found the base area only"], [rad * rad * h * 4, "used the diameter as the radius"], [rad * h * h, "squared the height instead of the radius"]].filter(([v, w]) => w && Number.isInteger(v)));
      return { stem: `A cylindrical tank stands ${m(h)} meters tall, and the distance around its circular base is ${m(piTex(2 * rad))} meters. How many cubic meters does the tank hold?`,
        ...mcq(PI(V), wrong.map(([v, w]) => [PI(v), w])),
        expl: `${m(`2\\pi r = ${piTex(2 * rad)}`)}, so ${m(`r = ${rad}`)}. ${m(`V = \\pi r^2 h = \\pi(${rad * rad})(${h}) = ${piTex(V)}`)}.`,
        steps: ["Use C = 2πr to find the radius", "Square the radius", "Multiply by π and the height"], value: PI(V) };
    }
    const rad = 3 * r.int(1, 6), V = (4 * rad ** 3) / 3, giveR = r.next() < 0.4, u = r.pick(["inches", "centimeters", "feet"]);
    const wrong = distract(V, [[4 * rad * rad, "used the surface area formula"], [rad ** 3, "left out the 4/3"],
      [giveR ? null : (4 * (2 * rad) ** 3) / 3, "used the diameter as the radius"], [(4 * rad * rad * rad) / 2, "used 4/2 instead of 4/3"], [3 * rad ** 3 / 4, "inverted the 4/3"], [(4 * rad * rad) / 3, "squared the radius instead of cubing it"], [(rad ** 3) / 3, "used 1/3 instead of 4/3"], [(4 * (2 * rad) ** 2) / 1, "used the surface area formula with the diameter"]].filter(([v]) => Number.isInteger(v)));
    return { stem: giveR ? `A ball shaped like a sphere has a radius of ${m(rad)} ${u}. What is the volume, in cubic ${u}, of the ball?` : `A sphere has a diameter of ${m(2 * rad)} ${u}. What is the volume, in cubic ${u}, of the sphere?`,
      ...mcq(PI(V), wrong.map(([v, w]) => [PI(v), w])),
      expl: `${giveR ? "" : `Radius ${m(`= ${2 * rad} \\div 2 = ${rad}`)}. `}${m(`V = \\frac{4}{3}\\pi r^3 = \\frac{4}{3}\\pi(${rad ** 3}) = ${piTex(V)}`)}.`,
      steps: [...(giveR ? [] : ["Halve the diameter"]), "Cube the radius", "Multiply by 4π/3"], value: PI(V) };
  },
},
{
  id: "S.av.scale", skill: "S.av", fmt: "mcq", diffs: ["M", "H"], tags: ["scale-factor", "similar-figures"],
  gen(r, d) {
    if (d === "M") {
      const k = r.pick([2, 3, 4, 5]), solid = r.next() < 0.5;
      const A = solid ? r.int(2, 15) : r.int(4, 40), f = solid ? k ** 3 : k * k, ans = A * f;
      const wrong = distract(ans, [[A * k, "scaled by the linear factor only"], [solid ? A * k * k : A * k ** 3, solid ? "used the area factor k squared" : "used the volume factor k cubed"],
        [A * 2 * k, "doubled the scale factor"], [A + k, "added the scale factor"], [A * (k + 1), "arithmetic slip"], [A * (solid ? 3 : 2) * k, solid ? "multiplied by 3 times the factor instead of cubing" : "multiplied by 2 times the factor instead of squaring"], [A + f, "added the scale factor's power"], [A, "thought the shape is similar so the measure is unchanged"]]);
      const stem = solid
        ? `A cube has a volume of ${m(A)} cubic centimeters. Each edge of the cube is multiplied by ${m(k)} to form a larger cube. What is the volume, in cubic centimeters, of the larger cube?`
        : `A rectangle has an area of ${m(A)} square inches. The length and the width of the rectangle are each multiplied by ${m(k)} to form a new rectangle. What is the area, in square inches, of the new rectangle?`;
      return { stem, ...mcq(N(ans), wrong.map(([v, w]) => [N(v), w])),
        expl: `Multiplying every length by ${k} multiplies ${solid ? "volume by " + m(`${k}^3 = ${f}`) : "area by " + m(`${k}^2 = ${f}`)}, so the answer is ${m(`${A} \\cdot ${f} = ${ans}`)}.`,
        steps: [`${solid ? "Volume" : "Area"} scales by the ${solid ? "cube" : "square"} of the length factor`, `Multiply ${A} by ${f}`], value: ans };
    }
    if (r.next() < 0.5) {
      // cylinder: radius times a, height times b
      const [a, b] = r.pick([[2, fr(1, 2)], [3, fr(1, 3)], [2, fr(3, 1)], [3, fr(1, 2)], [2, fr(1, 4)], [3, fr(2, 1)]]);
      const V = b[1] * r.int(3, 20), bv = b[0] / b[1], ans = V * a * a * bv;
      const wrong = distract(ans, [[V * a * bv, "scaled the volume by the radius factor without squaring"], [V * a * a, "ignored the change in height"],
        [V * a * a * bv * a, "cubed the radius factor"], [V * (a + bv), "added the radius and height factors instead of multiplying"], [V * bv * bv * a, "squared the height factor instead"], [V, "thought the changes cancel out"], [V * a * bv * 2, "doubled the product of the factors"], [V * a * a / bv, "divided by the height factor instead of multiplying"]].filter(([v]) => Number.isInteger(v)));
      const hb = b[1] === 1 ? `${["", "", "twice", "three times"][b[0]]} the height` : b[0] === 1 && b[1] === 2 ? "half the height" : `${ftex(b) === "\\frac{1}{3}" ? "one-third" : "one-fourth"} the height`;
      return { stem: `Cylinder A, a right circular cylinder, has a volume of ${N(V)} cubic centimeters. Cylinder B is a right circular cylinder whose radius is ${a === 2 ? "2 times" : "3 times"} that of cylinder A and whose height is ${hb.replace(/ the height$/, "").replace(/^half$/, "one-half")} that of cylinder A. What is the volume of cylinder B, in cubic centimeters?`,
        ...mcq(N(ans), wrong.map(([v, w]) => [N(v), w])),
        expl: a * a * bv === 1 ? `${m("V = \\pi r^2 h")}. The new volume is ${m(`\\pi(${a}r)^2(${ftex(b)}h) = \\pi r^2 h`)}: the two changes cancel, so cylinder B also has volume ${m(V)}.`
          : `${m("V = \\pi r^2 h")}. The new volume is ${m(`\\pi(${a}r)^2(${ftex(b)}h) = ${ftex(fr(a * a * b[0], b[1]))} \\pi r^2 h`)}, so ${m(`${ftex(fr(a * a * b[0], b[1]))} \\cdot ${V} = ${ans}`)}.`,
        steps: ["Write the volume with the new radius and height", "The radius factor is squared", `Multiply ${V} by the combined factor`], value: ans };
    }
    // similar rectangles: area ratio k^2 -> side ratio k
    const k = r.pick([2, 3, 4, 5]), Lsmall = r.int(4, 18), Lbig = Lsmall * k, Wsmall = r.int(2, Lsmall - 1);
    const Asmall = Lsmall * Wsmall, Abig = Asmall * k * k;
    const wrong = distract(Lsmall, [[Lbig / (k * k), "divided by the area ratio instead of its square root"], [Lbig * k, "multiplied instead of dividing"],
      [Lbig - k * k, "subtracted the ratio"], [Lbig / 2, "assumed a factor of 2"], [Lbig, "thought similar figures have equal sides"], [Wsmall, "found the shorter side"], [Math.round(Math.sqrt(Asmall)), "took the square root of the small area"], [Lbig - k, "subtracted the length ratio instead of dividing"], [Math.round(Abig / Lbig), "found the shorter side of ABCD"]].filter(([v]) => Number.isInteger(v) && v > 0));
    return { stem: `Two similar rectangles have areas of ${N(Abig)} square inches and ${N(Asmall)} square inches. The larger rectangle's longer side measures ${m(Lbig)} inches. How long, in inches, is the smaller rectangle's longer side?`,
      ...mcq(N(Lsmall), wrong.map(([v, w]) => [N(v), w])),
      expl: `Area ratio ${m(`\\frac{${Abig}}{${Asmall}} = ${k * k}`)}, so the length ratio is ${m(`\\sqrt{${k * k}} = ${k}`)}. ${m(`\\frac{${Lbig}}{${k}} = ${Lsmall}`)}.`,
      steps: ["Find the ratio of the areas", "Take the square root for the ratio of lengths", "Divide the longest side by that ratio"], value: Lsmall };
  },
},
{
  id: "S.av.composite", skill: "S.av", fmt: "spr", diffs: ["M", "H"], tags: ["composite-figure", "coordinate-plane"],
  gen(r, d) {
    if (d === "M") {
      const W = r.int(8, 20), H = r.int(7, 18), w = r.int(2, W - 3), h = r.int(2, H - 3), A = W * H - w * h;
      const pts = [[0, 0], [W, 0], [W, H - h], [W - w, H - h], [W - w, H], [0, H]];
      const Q = fit(pts), C = centroid(fit([[0, 0], [W, 0], [W, H], [0, H]]));
      let body = poly(Q);
      body += polyLabels(Q, [[0, W], [1, H - h], [3, h], [4, W - w], [5, H]]); void C;
      for (const i of [0, 1, 5]) body += rightMark(Q[i], Q[(i + 1) % 6], Q[(i + 5) % 6], 9);
      return { passage: fig(body), stem: "The figure shows the side lengths, in feet, of a region in which every pair of adjacent sides is perpendicular. What is the area, in square feet, of the region?",
        accepted: [String(A)], value: A,
        expl: `Missing piece: width ${m(`${W} - ${W - w} = ${w}`)}. Area ${m(`= ${W}(${H}) - ${w}(${h}) = ${W * H} - ${w * h} = ${A}`)}.`,
        steps: ["Complete the figure to a large rectangle", "Find the dimensions of the missing corner", "Subtract the corner's area"] };
    }
    // tilted rectangle in the xy-plane: area = t(a^2+b^2)
    let a = r.int(1, 5), b = r.int(1, 5); if (a === b) b = a === 5 ? 4 : a + 1;
    const t = r.pick([1, 2]), x0 = r.int(-6, 2), y0 = r.int(-6, 2);
    const A = [x0, y0], B = [x0 + a, y0 + b], C2 = [x0 + a - t * b, y0 + b + t * a], D = [x0 - t * b, y0 + t * a];
    const area = t * (a * a + b * b), pt = (p) => `(${p[0]}, ${p[1]})`;
    return { stem: `In the ${m("xy")}-plane, the points ${m(`A${pt(A)}`)}, ${m(`B${pt(B)}`)}, ${m(`C${pt(C2)}`)}, and ${m(`D${pt(D)}`)} are the vertices of rectangle ${m("ABCD")}. What is the area, in square units, of the rectangle?`,
      accepted: [String(area)], value: area,
      expl: `${m(`AB = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}}`)} and ${m(`AD = \\sqrt{${t * b}^2 + ${t * a}^2} = ${t === 1 ? "" : t}\\sqrt{${a * a + b * b}}`)}. Area ${m(`= ${t === 1 ? "" : t}(\\sqrt{${a * a + b * b}})^2 = ${area}`)}.`,
      steps: ["Find two adjacent side lengths with the distance formula", "Multiply them", "Simplify the radicals"] };
  },
},
...AV,
...SAV,
...S4_AV,
];
