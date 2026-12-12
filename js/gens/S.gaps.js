// Coverage-gap templates for S.av, S.circ and S.trig (imported and appended by those skill files).
// Survey patterns (pattern study only, no CB text reused):
//  S.av H: prism surface area as an expression in t; square pyramid height from total and lateral surface areas;
//          similar solids: surface-area ratio -> volume
//  S.circ M: possible x-coordinate of a point on a circle; E/M: unit-circle values of large radian angles;
//          H: circle in general form with a parameter
//  S.trig M: "x is between which two consecutive integers" (Pythagorean with decimals); H: sin p = cos t in radians
import { fr, ftex, m, distract, mcq, num, gcd } from "./lib.js";
import { triFig, rightTriPts, piTex } from "./geo.js";

const N = (v) => (Math.abs(v) >= 1000 ? num(v) : m(v));
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [6, 8, 10], [9, 12, 15], [12, 16, 20]];
const sgn = (c, first = false) => (c < 0 ? (first ? "-" : "- ") : first ? "" : "+ ");
// polynomial in t: [[coef, power]] -> TeX
function polyT(terms) {
  const out = [];
  for (const [c, p] of terms) {
    if (!c) continue;
    const a = Math.abs(c), body = p === 0 ? `${a}` : `${a === 1 ? "" : a}t${p === 2 ? "^2" : ""}`;
    out.push(`${sgn(c, !out.length)}${body}`);
  }
  return out.join(" ") || "0";
}

export const AV = [
{
  id: "S.av.solid-sa", skill: "S.av", fmt: "mcq", diffs: ["H"], tags: ["surface-area", "prism", "pyramid", "expressions"],
  gen(r) {
    const kind = r.pick(["prism-t", "pyramid", "prism-t", "pyramid"]);
    if (kind === "prism-t") {
      // length a t, width b t, height h -> SA = 2ab t^2 + 2(a + b)h t
      const a = r.int(1, 5); let b = r.int(1, 6); if (b === a) b++;
      const h = r.int(2, 12), A2 = 2 * a * b, A1 = 2 * (a + b) * h;
      const P = (c2, c1) => m(polyT([[c2, 2], [c1, 1]]));
      const wrong = distract(`${A2}|${A1}`, [
        [`${a * b}|${(a + b) * h}`, "forgot that each face appears twice"],
        [`${a * b * h}|0`, "found the volume (abh t^2), not the surface area"],
        [`0|${A1}`, "found only the four side faces (lateral area)"],
        [`${A2}|${(a + b) * h}`, "doubled the top and bottom but counted each side face once"],
        [`${a * b}|${A1}`, "counted the base only once"],
        [`${2 * a * b}|${a * h + b * h}`, "added only two of the side faces"],
        [`${A2}|${2 * a * b * h}`, "multiplied all three dimensions in the side-face term"],
        [`${A2 + A1}|0`, "treated every face as having area in t squared"],
      ].map(([s, w]) => [s, w]), (s) => s);
      const tex = (s) => { const [c2, c1] = s.split("|").map(Number); return P(c2, c1); };
      return { stem: `A right rectangular prism has a length of ${m(coefT(a))} centimeters, a width of ${m(coefT(b))} centimeters, and a height of ${m(h)} centimeters, where ${m("t")} is a positive constant. Which expression represents the surface area, in square centimeters, of the prism?`,
        ...mcq(P(A2, A1), wrong.map(([s, w]) => [tex(s), w])),
        expl: `Surface area ${m("= 2(\\ell w + \\ell h + wh)")} ${m(`= 2(${a * b === 1 ? "" : a * b}t^2 + ${a * h}t + ${b * h}t) = ${polyT([[A2, 2], [A1, 1]])}`)}.`,
        steps: ["Write the three different face areas: ℓw, ℓh, wh", "Each face appears twice", "Combine like terms in t"], value: P(A2, A1) };
    }
    // right square pyramid: half-base a, height hgt, slant c (Pythagorean triple), scaled
    const [x, y, z] = r.pick(TRIPLES), k = r.pick([1, 2, 3, 5, 10]), sw = r.next() < 0.5;
    const half = (sw ? y : x) * k, hgt = (sw ? x : y) * k, sl = z * k, s = 2 * half;
    const base = s * s, lat = 2 * s * sl, tot = base + lat;
    const wrong = distract(hgt, [[sl, "gave the slant height of a face, not the height"], [s, "gave the side length of the base"], [half, "gave half the base side"],
      [Math.round(Math.sqrt(lat)), "took the square root of the lateral area"], [Math.round(Math.sqrt(sl * sl + half * half)), "added the squares instead of subtracting"],
      [Math.round(Math.sqrt(Math.max(0, sl * sl - s * s))) || null, "subtracted the square of the whole base side"], [lat / s, "divided the lateral area by the base side (that is 2 times the slant height)"],
      [Math.round(lat / (4 * s)), "left out the ½ in a triangle's area and got half the slant height"], [Math.round(Math.sqrt(tot)), "took the square root of the total area"]]
      .filter(([v]) => v > 0 && Number.isInteger(v)));
    return { stem: `The five faces of a right square pyramid have a combined area of ${N(tot)} square inches, and the four triangular faces alone have a combined area of ${N(lat)} square inches. How tall, in inches, is the pyramid?`,
      ...mcq(N(hgt), wrong.map(([v, w]) => [N(v), w])),
      expl: `Base area ${m(`= ${tot} - ${lat} = ${base}`)}, so the base side is ${m(`\\sqrt{${base}} = ${s}`)}. Each face has area ${m(`\\frac{${lat}}{4} = ${lat / 4} = \\frac{1}{2}(${s})\\ell`)}, so the slant height is ${m(`\\ell = ${sl}`)}. The height, half the base side, and the slant height form a right triangle: ${m(`h = \\sqrt{${sl}^2 - ${half}^2} = ${hgt}`)}.`,
      steps: ["Base area = total − lateral; take the square root for the side", "One face = lateral ÷ 4 = ½ · side · slant height", "Height² = slant² − (half the side)²"], value: hgt };
  },
},
{
  id: "S.av.similar-solid", skill: "S.av", fmt: "spr", diffs: ["M", "H"], tags: ["similar-solids", "surface-area", "volume", "scale-factor"],
  gen(r, d) {
    // linear ratio p/q (q:p from X to Y)
    const [p, q] = d === "M" ? [r.pick([2, 3, 4]), 1] : r.pick([[3, 2], [2, 3], [4, 3], [5, 2], [3, 4], [5, 3]]);
    const solid = r.pick(["right rectangular prism", "right circular cylinder", "square pyramid"]);
    const SX = q * q * r.int(3, 30), SY = (SX * p * p) / (q * q), VX = q ** 3 * r.int(2, 25), VY = (VX * p ** 3) / q ** 3;
    if (d === "M" || r.next() < 0.6) {
      return { stem: `Solids X and Y are similar; each is a ${solid}. X has ${N(SX)} square centimeters of surface area and Y has ${N(SY)} square centimeters. If X has a volume of ${N(VX)} cubic centimeters, how many cubic centimeters is the volume of Y?`,
        accepted: [String(VY)], value: VY,
        expl: `Area ratio ${m(`\\frac{${SY}}{${SX}} = ${ftex(fr(p * p, q * q))}`)}, so the length ratio is ${m(ftex(fr(p, q)))} and the volume ratio is ${m(`\\left(${ftex(fr(p, q))}\\right)^3 = ${ftex(fr(p ** 3, q ** 3))}`)}. ${m(`V_Y = ${VX} \\cdot ${ftex(fr(p ** 3, q ** 3))} = ${VY}`)}.`,
        steps: ["Surface-area ratio = (length ratio)²: take the square root", "Volume ratio = (length ratio)³", "Multiply the volume of X by the volume ratio"] };
    }
    return { stem: `Solids X and Y are similar; each is a ${solid}. X has a volume of ${N(VX)} cubic meters and Y has a volume of ${N(VY)} cubic meters. If X has ${N(SX)} square meters of surface area, how many square meters of surface area does Y have?`,
      accepted: [String(SY)], value: SY,
      expl: `Volume ratio ${m(`\\frac{${VY}}{${VX}} = ${ftex(fr(p ** 3, q ** 3))}`)}, so the length ratio is ${m(ftex(fr(p, q)))} (cube root) and the area ratio is ${m(ftex(fr(p * p, q * q)))}. ${m(`S_Y = ${SX} \\cdot ${ftex(fr(p * p, q * q))} = ${SY}`)}.`,
      steps: ["Volume ratio = (length ratio)³: take the cube root", "Area ratio = (length ratio)²", "Multiply the surface area of X by the area ratio"] };
  },
},
];
function coefT(a) { return a === 1 ? "t" : `${a}t`; }

// ---------- circles ----------
const sq = (v, h) => (h === 0 ? `${v}^2` : `(${v} ${h > 0 ? "-" : "+"} ${Math.abs(h)})^2`);
// unit circle exact values: angle index k in units of pi/12 (k mod 24) -> [cos, sin] as TeX
const EX = { "0": "0", "1": "1", "-1": "-1", "h": "\\frac{1}{2}", "-h": "-\\frac{1}{2}", "r2": "\\frac{\\sqrt{2}}{2}", "-r2": "-\\frac{\\sqrt{2}}{2}", "r3": "\\frac{\\sqrt{3}}{2}", "-r3": "-\\frac{\\sqrt{3}}{2}" };
function cosSin(k12) {
  // reference table for multiples of pi/12 that are special (multiples of pi/6 or pi/4)
  const t = ((k12 % 24) + 24) % 24;
  const T = { 0: ["1", "0"], 2: ["r3", "h"], 3: ["r2", "r2"], 4: ["h", "r3"], 6: ["0", "1"] };
  const q = Math.floor(t / 6), ref = t % 6;
  let c, s;
  if (ref === 0) [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q].map(String);
  else {
    const [rc, rs] = T[ref];
    // rotate by q quarter turns: (c, s) -> (-s, c)
    let cc = rc, ss = rs; const neg = (x) => (x.startsWith("-") ? x.slice(1) : x === "0" ? "0" : "-" + x);
    for (let i = 0; i < q; i++) [cc, ss] = [neg(ss), cc];
    c = cc; s = ss;
  }
  return [c, s];
}
const neg = (x) => (x.startsWith("-") ? x.slice(1) : x === "0" ? "0" : "-" + x);
const VAL = { "0": 0, "1": 1, "-1": -1, h: 0.5, "-h": -0.5, r2: Math.SQRT1_2, "-r2": -Math.SQRT1_2, r3: Math.sqrt(3) / 2, "-r3": -Math.sqrt(3) / 2 };

export const CIRC = [
{
  id: "S.circ.point-on", skill: "S.circ", fmt: "mcq", diffs: ["M"], tags: ["equation-of-circle", "possible-values"],
  gen(r) {
    const h = r.nonzero(-20, 20), k = r.nonzero(-20, 20), rad = r.int(3, 17), lo = h - rad, hi = h + rad;
    const [p, q] = r.pick([["a", "b"], ["q", "s"], ["c", "d"]]);
    const eq = m(`${sq("x", h)} + ${sq("y", k)} = ${rad * rad}`);
    const inside = (v) => v >= lo && v <= hi;
    if (r.next() < 0.6) {
      // which is a possible value of the x-coordinate
      const right = r.int(lo, hi);
      const wrong = distract(right, [[-h + rad + r.int(1, 3), "used the wrong sign for the center's x-coordinate"], [hi + r.int(1, 3), "went more than one radius from the center"],
        [h + rad * rad, "added r² (not r) to the center"], [k + rad, "used the y-coordinate of the center"], [lo - r.int(1, 4), "went more than one radius left of the center"],
        [-h - rad - r.int(1, 2), "used the wrong sign for the center and subtracted the radius"], [rad * rad, "used r² as a coordinate"], [h - rad * rad, "subtracted r² from the center"]]
        .filter(([v]) => !inside(v)));
      return { stem: `The graph of the equation ${eq} in the ${m("xy")}-plane is a circle. The point ${m(`(${p}, ${q})`)} lies on the circle. Which of the following is a possible value of ${m(p)}?`,
        ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
        expl: `Center ${m(`(${h}, ${k})`)}, radius ${m(`\\sqrt{${rad * rad}} = ${rad}`)}. Points on the circle have x-coordinates from ${m(`${h} - ${rad} = ${lo}`)} to ${m(`${h} + ${rad} = ${hi}`)}. Only ${m(right)} is in that interval.`,
        steps: ["Read the center (signs flip) and the radius (square root)", "x-coordinates on the circle run from h − r to h + r", "Pick the choice inside that interval"], value: right };
    }
    // which is NOT a possible value
    const right = r.pick([hi + r.int(1, 4), lo - r.int(1, 4)]);
    const cands = [[lo, "thought the endpoints h − r cannot be reached"], [hi, "thought the endpoint h + r cannot be reached"], [h, "thought the center's x-coordinate is not on the circle"],
      [h + r.int(1, rad - 1), "confused NOT possible with possible"], [h - r.int(1, rad - 1), "confused NOT possible with possible"], [inside(k) ? k : null, "rejected a value because it is the center's y-coordinate"],
      [inside(-h) ? -h : null, "rejected the value as if the center were at the opposite sign"], [inside(0) ? 0 : null, "thought 0 is never a possible coordinate"]];
    const wrong = distract(right, cands.filter(([v]) => v != null && inside(v)));
    return { stem: `The graph of the equation ${eq} in the ${m("xy")}-plane is a circle, and ${m(`(${p}, ${q})`)} is a point on it. Which of these values can ${m(p)} NOT equal?`,
      ...mcq(m(right), wrong.map(([v, w]) => [m(v), w])),
      expl: `Center ${m(`(${h}, ${k})`)}, radius ${m(rad)}. Every point on the circle has x-coordinate between ${m(lo)} and ${m(hi)}, inclusive. ${m(right)} is outside that interval.`,
      steps: ["Read the center and radius", "x-coordinates on the circle run from h − r to h + r", "Pick the value outside that interval"], value: right };
  },
},
{
  id: "S.circ.unit-trig", skill: "S.circ", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["unit-circle", "radians", "trig-values"],
  gen(r, d) {
    const fn = r.pick(["sin", "cos"]);
    let k12;   // angle in units of pi/12
    if (d === "E") k12 = 6 * r.int(3, 60);                          // multiple of pi/2: sin(42pi), cos(37pi/2)
    else k12 = (d === "M" ? 2 : r.pick([2, 3])) * r.int(7, 120);    // multiples of pi/6 (M) or pi/6, pi/4 (H)
    if (d !== "E" && k12 % 6 === 0) k12 += 2;
    if (d !== "E" && k12 < 24) k12 += 24;   // at least one full turn: the item is about removing turns
    const a = fr(k12, 12), [c, s] = cosSin(k12), val = fn === "sin" ? s : c, other = fn === "sin" ? c : s;
    // always in lowest terms: official stems print 565π/6 or 92π/3, never a reducible 88π/6
    const ang = a[1] === 1 ? piTex(a[0]) : `\\frac{${a[0]}\\pi}{${a[1]}}`;
    // reference-angle magnitudes
    const absV = val.replace("-", ""), absO = other.replace("-", "");
    const cands = [[neg(val), "right reference value, wrong sign (check the quadrant)"], [other, `found ${fn === "sin" ? "cos" : "sin"} instead of ${fn}`], [neg(other), `found ${fn === "sin" ? "cos" : "sin"} with the wrong sign`],
      [absV === "0" ? "1" : absV === "1" ? "0" : absV === "h" ? "r3" : absV === "r3" ? "h" : "1", "used the wrong special-angle value"],
      [absV === "0" ? "-1" : absV === "1" ? "h" : absV === "h" ? "-r3" : absV === "r3" ? "-h" : "0", "used the wrong special-angle value and sign"],
      [absV === "r2" ? "h" : "r2", absV === "r2" ? "used the π/6 or π/3 value instead of the π/4 value" : "treated the reference angle as π/4"], [absV === "r2" ? "-h" : "-r2", absV === "r2" ? "used the π/6 or π/3 value with the wrong sign" : "treated the reference angle as π/4 with the wrong sign"],
      [absO === absV ? null : absV === "0" ? "h" : "0", "thought any multiple of π gives 0"]];
    const wrong = distract(val, cands.filter(([v]) => v != null && EX[v] !== undefined), (v) => EX[v]);
    const turns = Math.floor(k12 / 24), red = k12 % 24, redTex = red === 0 ? "0" : piTex(fr(red, 12));
    return { stem: `What is the value of ${m(`\\${fn}\\left(${ang}\\right)`)}?`,
      ...mcq(m(EX[val]), wrong.map(([v, w]) => [m(EX[v]), w])),
      expl: `Remove full turns of ${m("2\\pi")}: ${m(`${ang} = ${redTex} + ${turns}(2\\pi)`)}. The angle ${m(redTex)} ends ${red % 6 === 0 ? "on an axis" : `in quadrant ${Math.floor(red / 6) + 1}`}, so ${m(`\\${fn}\\left(${ang}\\right) = \\${fn}\\left(${redTex}\\right) = ${EX[val]}`)}.`,
      steps: ["Subtract multiples of 2π (full turns) to get an angle between 0 and 2π", "Find the reference angle and the quadrant", `Read ${fn} from the unit circle with the quadrant's sign`], value: m(EX[val]) };
  },
},
{
  id: "S.circ.param", skill: "S.circ", fmt: "spr", diffs: ["H"], tags: ["equation-of-circle", "completing-the-square", "parameter"],
  gen(r) {
    const h = r.nonzero(-9, 9), k = r.nonzero(-9, 9), rad = r.int(2, 12), D = -2 * h, E = -2 * k;
    const lin = (c, v) => (c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${Math.abs(c)}${v}`);
    const kind = r.pick(["const", "coef", "rad"]);
    if (kind === "const") {
      // x^2 + Dx + y^2 + Ey = c, radius given -> c = r^2 - h^2 - k^2
      const c = rad * rad - h * h - k * k;
      return { stem: `The equation ${m(`x^2${lin(D, "x")} + y^2${lin(E, "y")} = c`)}, is the equation of a circle in the ${m("xy")}-plane for a certain constant ${m("c")}. If the circle's radius is ${m(rad)}, what is ${m("c")}?`,
        accepted: [String(c)], value: c,
        expl: `Complete the square: ${m(`${sq("x", h)} + ${sq("y", k)} = c + ${h * h} + ${k * k}`)}. So ${m(`c + ${h * h + k * k} = ${rad}^2 = ${rad * rad}`)} and ${m(`c = ${c}`)}.`,
        steps: ["Complete the square in x and in y", "Add the same constants to the right side", "Set the right side equal to r² and solve for c"] };
    }
    if (kind === "coef") {
      // x^2 + t x + y^2 + Ey = C, center x-coordinate h given -> t = -2h
      const C = rad * rad - h * h - k * k;
      return { stem: `The equation ${m(`x^2 + tx + y^2${lin(E, "y")} = ${C}`)}, is the equation of a circle in the ${m("xy")}-plane for a certain constant ${m("t")}. If the circle is centered at ${m(`(${h}, ${k})`)}, what is ${m("t")}?`,
        accepted: [String(D)], value: D,
        expl: `A circle with center ${m(`(${h}, ${k})`)} has ${m(sq("x", h))} in its equation, which expands to ${m(`x^2${lin(D, "x")} + ${h * h}`)}. Matching the ${m("x")}-terms gives ${m(`t = ${D}`)}.`,
        steps: ["Write (x − h)² for the given center", "Expand: the x-coefficient is −2h", "Match it with t"] };
    }
    // x^2 + Dx + y^2 + Ey + C = 0 -> radius
    const C = h * h + k * k - rad * rad;
    return { stem: `The equation ${m(`x^2${lin(D, "x")} + y^2${lin(E, "y")}${C === 0 ? "" : ` ${C < 0 ? "-" : "+"} ${Math.abs(C)}`} = 0`)} defines a circle in the ${m("xy")}-plane. What is the length of the circle's radius?`,
      accepted: [String(rad)], value: rad,
      expl: `Complete the square: ${m(`${sq("x", h)} + ${sq("y", k)} = ${h * h} + ${k * k}${C === 0 ? "" : ` ${C < 0 ? "+" : "-"} ${Math.abs(C)}`} = ${rad * rad}`)}. The radius is ${m(`\\sqrt{${rad * rad}} = ${rad}`)}.`,
      steps: ["Move the constant to the right side", "Complete the square in x and in y (add (D/2)² and (E/2)²)", "Radius = square root of the right side"] };
  },
},
];

// ---------- right triangles / trig ----------
export const TRIG = [
{
  id: "S.trig.between", skill: "S.trig", fmt: "mcq", diffs: ["M"], tags: ["pythagorean-theorem", "estimation", "decimals"],
  gen(r) {
    const legs = r.next() < 0.6;
    let a = r.int(11, 79) / 10, b = r.int(11, 99) / 10;
    if (Math.abs(a - b) < 1) b = Math.min(9.9, Math.round((a + r.int(10, 40) / 10) * 10) / 10);   // round: 8.1 + 1.5 printed as 9.600000000000001
    const sqr = (v) => Math.round(v * v * 100) / 100;
    let x, given, find, wrongs;
    const nm = (n) => `${m(n)} and ${m(n + 1)}`;
    const F = Math.floor;
    if (legs) {
      x = Math.sqrt(a * a + b * b);
      if (Math.abs(x - Math.round(x)) < 0.05) return this.gen(r);
      given = `the lengths of the legs are ${m(a)} and ${m(b)}`; find = "hypotenuse";
      wrongs = [[F(a + b), "added the legs"], [F(a * a + b * b), "forgot to take the square root"], [F(Math.sqrt(Math.abs(b * b - a * a))), "subtracted the squares (treated x as a leg)"],
        [F(Math.max(a, b)), "thought the hypotenuse is between the leg values"], [F(Math.sqrt(a + b)), "took the square root of the sum of the legs"], [F((a + b) / 2), "averaged the legs"], [F(a * b), "multiplied the legs"]];
    } else {
      const lo = Math.min(a, b), hy = Math.max(a, b) + r.int(5, 30) / 10;
      a = lo; b = Math.round(hy * 10) / 10;
      x = Math.sqrt(b * b - a * a);
      if (Math.abs(x - Math.round(x)) < 0.05) return this.gen(r);
      given = `one leg has length ${m(a)} and the hypotenuse has length ${m(b)}`; find = "other leg";
      wrongs = [[F(Math.sqrt(a * a + b * b)), "added the squares (treated x as the hypotenuse)"], [F(b * b - a * a), "forgot to take the square root"], [F(b - a), "subtracted the lengths"],
        [F(a + b), "added the lengths"], [F(Math.sqrt(b - a)), "took the square root of the difference of the lengths"], [F(b), "gave the hypotenuse's range"], [F(a * b), "multiplied the lengths"]];
    }
    const right = F(x);
    // near-miss neighbours (rounded x up, or off by one square) keep the pool at 5+ when the named values collide
    wrongs.push([right + 1, "rounded x up to the next integer before choosing"], [right - 1, "compared x² with the wrong perfect square"], [right + 2, "took the square root of an overestimate of x²"], [F(Math.max(a, b)) + F(Math.min(a, b)) + 1, "added the rounded-up lengths"], [F(x * x / 2), "halved x² instead of taking its square root"]);
    const wrong = distract(right, wrongs.filter(([v]) => v >= 0));
    if (wrong.length < 5) return this.gen(r);   // small lengths make named traps collide: re-roll
    const pts = legs ? rightTriPts(b, a) : rightTriPts(x, a);
    const sides = legs ? [`${b}`, "x", `${a}`] : ["x", `${b}`, `${a}`];
    return { passage: triFig(pts, { sides, right: 0 }),
      stem: `In the right triangle shown, ${given}. The length of the ${find} is ${m("x")}. Which two consecutive whole numbers is ${m("x")} between?`,
      ...mcq(nm(right), wrong.map(([v, w]) => [nm(v), w])),
      expl: legs ? `${m(`x^2 = ${a}^2 + ${b}^2 = ${sqr(a)} + ${sqr(b)} = ${Math.round((a * a + b * b) * 100) / 100}`)}. Since ${m(`${right}^2 = ${right * right}`)} and ${m(`${right + 1}^2 = ${(right + 1) ** 2}`)}, ${m("x")} is between ${m(right)} and ${m(right + 1)}.`
        : `${m(`x^2 = ${b}^2 - ${a}^2 = ${sqr(b)} - ${sqr(a)} = ${Math.round((b * b - a * a) * 100) / 100}`)}. Since ${m(`${right}^2 = ${right * right}`)} and ${m(`${right + 1}^2 = ${(right + 1) ** 2}`)}, ${m("x")} is between ${m(right)} and ${m(right + 1)}.`,
      steps: [legs ? "Pythagorean theorem: x² = a² + b²" : "Pythagorean theorem: x² = c² − a²", "Compute x²", "Find the perfect squares on either side of x²"], value: nm(right) };
  },
},
{
  id: "S.trig.cofunction-rad", skill: "S.trig", fmt: "mcq", diffs: ["H"], tags: ["complementary-angles", "radians", "sin-cos"],
  gen(r) {
    // acute p, t (radians) with sin p = cos t -> p + t = pi/2; value of c(p + t) + e
    const [P, T] = r.pick([["p", "t"], ["a", "b"], ["u", "w"]]), c = r.pick([2, 3, 4, 6, 8, 10]), e = r.int(0, 9);
    const half = fr(c, 2), rt = `${piTex(half)}${e ? ` + ${e}` : ""}`;
    const asT = (k) => `${piTex(fr(k[0], k[1]))}${e ? ` + ${e}` : ""}`;
    // trap values are simplified numbers (no "900 + 8"), and their labels use this item's letters
    const pt = `${P} + ${T}`;
    const cands = [[`${c * 90 + e}`, "used 90 degrees instead of π/2 radians"], [asT([c, 1]), `used ${pt} = π (supplementary) instead of π/2`],
      [asT([c, 4]), `used ${pt} = π/4`], [e ? `${e}` : "0", `thought ${pt} = 0`], [`${piTex(fr(c, 2))}`, e ? "dropped the constant term" : null],
      [asT([1, 2]), "did not multiply π/2 by the coefficient"], [`${c + e}`, `thought ${pt} = 1`], [asT([2 * c, 1]), `used ${pt} = 2π`]];
    const wrong = distract(rt, cands.filter(([, w]) => w), (s) => s);
    const fn = r.next() < 0.5;
    const expr = `${c}${P} + ${c}${T}${e ? ` + ${e}` : ""}`;
    return { stem: fn
        ? `Two acute angles measure ${m(P)} radians and ${m(T)} radians. The function ${m("g")} is defined by ${m(`g(x) = ${c}${P}x + ${c}${T}${e ? ` + ${e}` : ""}`)}. If ${m(`\\sin ${P} = \\cos ${T}`)}, what is the value of ${m("g(1)")}?`
        : `Two acute angles measure ${m(P)} radians and ${m(T)} radians. If ${m(`\\sin ${P} = \\cos ${T}`)}, what is the value of ${m(expr)}?`,
      ...mcq(m(rt), wrong.map(([s, w]) => [m(s), w])),
      expl: `For acute angles, ${m(`\\sin ${P} = \\cos ${T}`)} means the angles are complementary: ${m(`${P} + ${T} = \\frac{\\pi}{2}`)}. ${m(`${fn ? "g(1)" : expr} = ${fn ? `${c}${P} + ${c}${T}${e ? ` + ${e}` : ""} = ` : ""}${c}(${P} + ${T})${e ? ` + ${e}` : ""} = ${rt}`)}.`,
      steps: ["sin of an angle = cos of its complement", "So the two angles add to π/2 radians (90°)", `Factor ${c} out and substitute`], value: m(rt) };
  },
},
];
void sgn;
