// Figures for the gaps2-c templates (tangent lines, area-model probability, rational graph branches).
// Not a skill file (index.js only loads js/gens/<skill id>.js); imported by gaps2-c.js.
import { plane } from "./graph.js";
import { svg, NOTE, circ, seg, dot, text, ital, fit, centroid, rightMark, sideLabel, angleLabel, vLabel, lab } from "./geo.js";

const r1 = (v) => Math.round(v * 10) / 10;
const D2R = Math.PI / 180;

// Circle with center O, tangent segment TP (right angle at T) and segment OP.
// ratio = TP / OT as drawn (clamped; the figure carries "not drawn to scale"). L = { OT, TP, OP } side labels.
export function tangentFig({ ratio = 1.4, L = {}, angP = "", angO = "" } = {}) {
  ratio = Math.max(0.9, Math.min(2.1, ratio));
  const th = 105 * D2R, T = [Math.cos(th), Math.sin(th)], u = [Math.sin(th), -Math.cos(th)];
  const P = [T[0] + ratio * u[0], T[1] + ratio * u[1]];
  const [O, Tq, Pq] = fit([[0, 0], T, P, [-1, -1], [1, 1], [-1, 1], [1, -1]], 320, 240, 28);
  const R = Math.hypot(Tq[0] - O[0], Tq[1] - O[1]), C = centroid([O, Tq, Pq]);
  let b = circ(O, R) + seg(O, Tq) + seg(Tq, Pq) + seg(O, Pq) + dot(O) + dot(Tq) + dot(Pq) + rightMark(Tq, O, Pq);
  b += ital([O[0] - 4, O[1] + 15], "O") + vLabel(Tq, "T", O, 14) + ital([Pq[0] + 13, Pq[1]], "P");
  if (L.OT) b += sideLabel(O, Tq, lab(L.OT), C, 13);
  if (L.TP) b += sideLabel(Tq, Pq, lab(L.TP), C, 13);
  if (L.OP) b += sideLabel(O, Pq, lab(L.OP), C, 13);
  if (L.QP) {   // Q = where segment OP meets the circle; label the outside part QP
    const d = Math.hypot(Pq[0] - O[0], Pq[1] - O[1]), Q = [O[0] + (R * (Pq[0] - O[0])) / d, O[1] + (R * (Pq[1] - O[1])) / d];
    b += dot(Q) + ital([Q[0] - 2, Q[1] + 15], "Q") + sideLabel(Q, Pq, lab(L.QP), C, 13);
  }
  if (angP) b += angleLabel(Pq, O, Tq, lab(angP), 36);
  if (angO) b += angleLabel(O, Tq, Pq, lab(angO), 26);
  return svg(b) + NOTE;
}

// Two tangent segments PA and PB from an outside point P to a circle with center O (right angles at A and B).
// half = half of angle APB in degrees (clamped for drawing).
export function twoTangentFig({ half = 30, angP = "", angO = "" } = {}) {
  const ph = Math.max(18, Math.min(38, half)) * D2R, Dd = 1 / Math.sin(ph);
  const A = [Math.sin(ph), Math.cos(ph)], B = [Math.sin(ph), -Math.cos(ph)];
  const [O, Pq, Aq, Bq] = fit([[0, 0], [Dd, 0], A, B, [-1, -1], [-1, 1], [1, 1], [1, -1]], 320, 220, 26);
  const R = Math.hypot(Aq[0] - O[0], Aq[1] - O[1]);
  let b = circ(O, R) + seg(Pq, Aq) + seg(Pq, Bq) + seg(O, Aq) + seg(O, Bq) + dot(O) + dot(Pq) + dot(Aq) + dot(Bq);
  b += rightMark(Aq, O, Pq, 9) + rightMark(Bq, O, Pq, 9);
  b += vLabel(Aq, "A", O, 14) + vLabel(Bq, "B", O, 14) + ital([Pq[0] + 13, Pq[1]], "P") + ital([O[0] - 14, O[1]], "O");
  if (angP) b += angleLabel(Pq, Aq, Bq, lab(angP), 40);
  if (angO) b += angleLabel(O, Aq, Bq, lab(angO), 24);
  return svg(b, 320, 220) + NOTE;
}

const SH = `fill="#c8c8c8" stroke="black" stroke-width="1.6"`;
// Rectangle W x H with a shaded rectangle w x h inside (centered), all four lengths labeled.
export function rectAreaFig(W, H, w, h) {
  const s = Math.min(230 / W, 160 / H), x0 = 160 - (W * s) / 2, y0 = 22, ix = x0 + ((W - w) * s) / 2, iy = y0 + ((H - h) * s) / 2;
  let b = `<rect x="${r1(x0)}" y="${y0}" width="${r1(W * s)}" height="${r1(H * s)}" fill="none" stroke="black" stroke-width="1.6"/>`;
  b += `<rect x="${r1(ix)}" y="${r1(iy)}" width="${r1(w * s)}" height="${r1(h * s)}" ${SH}/>`;
  b += text([x0 + (W * s) / 2, y0 + H * s + 14], W) + text([x0 - 14, y0 + (H * s) / 2], H);
  b += text([ix + (w * s) / 2, iy + 13], w) + text([ix - 5, iy + (h * s) / 2], h, "end");   // width inside the top edge, height just left of the shaded rectangle (never on top of each other)
  return svg(b, 320, Math.round(y0 + H * s + 32));
}
// Square of side s with a shaded circle of radius rho at its center; radius drawn and labeled.
export function circAreaFig(s, rho) {
  const S = 180, x0 = 70, y0 = 16, k = S / s, C = [x0 + S / 2, y0 + S / 2], R = rho * k;
  let b = `<rect x="${x0}" y="${y0}" width="${S}" height="${S}" fill="none" stroke="black" stroke-width="1.6"/>`;
  b += `<circle cx="${r1(C[0])}" cy="${r1(C[1])}" r="${r1(R)}" ${SH}/>` + seg(C, [C[0] + R, C[1]]) + dot(C);
  b += text([C[0] + R / 2, C[1] - 11], rho) + text([x0 + S / 2, y0 + S + 15], s) + text([x0 - 14, y0 + S / 2], s);
  return svg(b, 320, y0 + S + 32);
}
// Area model on a unit square: left column width p (name colA), right column 1 - p (colB); the shaded bottom part of
// each column has height q1 / q2. Widths are labeled under the square, heights beside it.
export function areaModelFig(p, q1, q2, colA, colB, fmt = (v) => String(v)) {
  const S = 190, x0 = 65, y0 = 30, xs = x0 + p * S, bot = y0 + S;
  let b = `<rect x="${r1(x0)}" y="${r1(bot - q1 * S)}" width="${r1(p * S)}" height="${r1(q1 * S)}" fill="#c8c8c8"/>`;
  b += `<rect x="${r1(xs)}" y="${r1(bot - q2 * S)}" width="${r1((1 - p) * S)}" height="${r1(q2 * S)}" fill="#c8c8c8"/>`;
  b += `<rect x="${x0}" y="${y0}" width="${S}" height="${S}" fill="none" stroke="black" stroke-width="1.6"/>`;
  b += seg([xs, y0], [xs, bot]) + seg([x0, bot - q1 * S], [xs, bot - q1 * S]) + seg([xs, bot - q2 * S], [x0 + S, bot - q2 * S]);
  b += text([x0 + (p * S) / 2, y0 - 12], colA, "middle", `font-size="13"`) + text([xs + ((1 - p) * S) / 2, y0 - 12], colB, "middle", `font-size="13"`);
  b += text([x0 + (p * S) / 2, bot + 14], fmt(p), "middle", `font-size="13"`) + text([xs + ((1 - p) * S) / 2, bot + 14], fmt(+(1 - p).toFixed(4)), "middle", `font-size="13"`);
  b += text([x0 - 6, bot - (q1 * S) / 2], fmt(q1), "end", `font-size="13"`) + text([x0 + S + 6, bot - (q2 * S) / 2], fmt(q2), "start", `font-size="13"`);
  return svg(b, 320, bot + 30);
}

// graph.js plane() plus dashed vertical/horizontal guide lines (asymptotes). Same transform as plane().
export function planeV(o, { vx = [], hy = [] } = {}) {
  const xs = o.xstep || 1, ys = o.ystep || 1, xr = o.xmax - o.xmin, yr = o.ymax - o.ymin, size = o.size || 300, pad = 18;
  const ux = (size - 2 * pad) / Math.max(xr / xs, yr / ys) / xs, uy = o.square === false ? (size - 2 * pad) / yr : ux * (o.yscale || 1);
  const X = (x) => r1(pad + (x - o.xmin) * ux), Y = (y) => r1(pad + (o.ymax - y) * uy);
  let extra = "";
  for (const x of vx) extra += `<line x1="${X(x)}" y1="${Y(o.ymin)}" x2="${X(x)}" y2="${Y(o.ymax)}" stroke="#000" stroke-width="1.2" stroke-dasharray="6,4"/>`;
  for (const y of hy) extra += `<line x1="${X(o.xmin)}" y1="${Y(y)}" x2="${X(o.xmax)}" y2="${Y(y)}" stroke="#000" stroke-width="1.2" stroke-dasharray="6,4"/>`;
  return plane(o).replace(/<\/svg>$/, `${extra}</svg>`);
}

// Two branches of a curve with a vertical asymptote at x = h, for graph.js plane({ curves }).
export const ratCurves = (f, h, xmin, xmax) => [
  { f, domain: [xmin, h - 0.03], n: 300 },
  { f, domain: [h + 0.03, xmax], n: 300 },
];
