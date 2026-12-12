// Geometry helpers for S.* generators: inline SVG figures, radicals, pi answers.
// Figures use math coordinates through fit() (y up), black strokes, sans-serif labels.

const r1 = (v) => Math.round(v * 10) / 10;
const P = (p) => `${r1(p[0])},${r1(p[1])}`;
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };

// Wrap figure body in an <svg> (viewBox set, scales down on small screens).
export const svg = (body, w = 320, h = 240) =>
  `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" role="img" style="max-width:100%;height:auto;display:block;margin:0 auto" font-family="sans-serif" font-size="15" fill="black">${body}</svg>`;
export const NOTE = `<div style="text-align:center;font-size:0.85em">Note: Figure not drawn to scale.</div>`;
export const fig = (body, note = true, w, h) => svg(body, w, h) + (note ? NOTE : "");

const ST = `fill="none" stroke="black" stroke-width="1.6"`;
export const poly = (pts) => `<polygon points="${pts.map(P).join(" ")}" ${ST}/>`;
export const pline = (pts, extra = "") => `<polyline points="${pts.map(P).join(" ")}" ${ST} ${extra}/>`;
export const seg = (a, b, extra = "") => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="black" stroke-width="1.6" ${extra}/>`;
export const dashed = (a, b) => seg(a, b, `stroke-dasharray="5,4"`);
export const circ = (c, rad, extra = "") => `<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="${r1(rad)}" ${ST} ${extra}/>`;
export const dot = (p) => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="2.8" fill="black"/>`;
export const text = (p, t, anchor = "middle", extra = "") =>
  `<text x="${r1(p[0])}" y="${r1(p[1])}" text-anchor="${anchor}" dominant-baseline="central" ${extra}>${t}</text>`;
export const ital = (p, t, anchor) => text(p, t, anchor, `font-style="italic"`);

// Map math points (y up) into the viewBox with padding, preserving aspect ratio and centering.
export function fit(pts, W = 320, H = 240, pad = 34) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((W - 2 * pad) / (x1 - x0 || 1), (H - 2 * pad) / (y1 - y0 || 1));
  const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
  return pts.map((p) => [ox + (p[0] - x0) * s, H - oy - (p[1] - y0) * s]);
}
export const centroid = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];

// Small square marking the right angle at vertex V between rays to A and B.
export function rightMark(V, A, B, s = 11) {
  const u = unit(V, A), v = unit(V, B);
  return pline([[V[0] + s * u[0], V[1] + s * u[1]], [V[0] + s * (u[0] + v[0]), V[1] + s * (u[1] + v[1])], [V[0] + s * v[0], V[1] + s * v[1]]], `stroke-width="1.2"`);
}
// Label at the midpoint of AB, pushed away from point C (usually the figure's centroid).
export function sideLabel(A, B, t, C, off = 13) {
  const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  let n = [-(B[1] - A[1]), B[0] - A[0]]; const L = Math.hypot(...n) || 1; n = [n[0] / L, n[1] / L];
  if ((C[0] - M[0]) * n[0] + (C[1] - M[1]) * n[1] > 0) n = [-n[0], -n[1]];
  return text([M[0] + off * n[0], M[1] + off * n[1]], t);
}
// Label inside the angle AVB, along its bisector.
export function angleLabel(V, A, B, t, off = 24) {
  const u = unit(V, A), v = unit(V, B); let b = [u[0] + v[0], u[1] + v[1]]; const L = Math.hypot(...b);
  b = L < 1e-6 ? [-u[1], u[0]] : [b[0] / L, b[1] / L];
  return text([V[0] + off * b[0], V[1] + off * b[1]], t);
}
// Vertex name just outside the figure (away from C).
export function vLabel(V, t, C, off = 13) {
  const u = unit(C, V); return ital([V[0] + off * u[0], V[1] + off * u[1]], t);
}
// Arc of radius rad around V from ray VA to ray VB (short way).
export function angleArc(V, A, B, rad = 16) {
  const u = unit(V, A), v = unit(V, B);
  const p = [V[0] + rad * u[0], V[1] + rad * u[1]], q = [V[0] + rad * v[0], V[1] + rad * v[1]];
  const sweep = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
  return `<path d="M${P(p)} A${rad},${rad} 0 0 ${sweep} ${P(q)}" ${ST} stroke-width="1.1"/>`;
}

// sqrt(n) = a*sqrt(b) with b squarefree
export function surd(n) {
  let a = 1, b = n;
  for (let k = 2; k * k <= b; k++) while (b % (k * k) === 0) { b /= k * k; a *= k; }
  return [a, b];
}
export const surdTex = ([a, b]) => (b === 1 ? `${a}` : `${a === 1 ? "" : a}\\sqrt{${b}}`);
export const sqrtTex = (n) => surdTex(surd(n));

// k*pi as TeX; k a number or reduced fraction [n, d]
export function piTex(k) {
  if (Array.isArray(k)) { if (k[1] === 1) k = k[0]; else return `${k[0] < 0 ? "-" : ""}\\frac{${Math.abs(k[0]) === 1 ? "" : Math.abs(k[0])}\\pi}{${k[1]}}`; }
  return k === 1 ? "\\pi" : k === -1 ? "-\\pi" : `${k}\\pi`;
}

// Italicize single-letter variables in plain SVG label text: "x°" -> <tspan italic>x</tspan>°
// SVG text is never typeset: turn a stray TeX radical (5\\sqrt{3}) into 5√3 before italicizing variables
export const lab = (s) => String(s).replace(/\\sqrt\{(\w+)\}/g, "\u221a$1").replace(/(^|[^a-zA-Z])([a-z])(?![a-zA-Z])/g, '$1<tspan font-style="italic">$2</tspan>');

// Triangle figure from math-coordinate points. sides[i] labels side i->i+1, verts[i] names vertex i,
// angles[i] labels the interior angle at vertex i, right = index of right-angle vertex (or -1).
export function triFig(pts, { sides = [], verts = [], angles = [], right = -1, note = true } = {}) {
  const Q = fit(pts), C = centroid(Q);
  let b = poly(Q);
  if (right >= 0) b += rightMark(Q[right], Q[(right + 1) % 3], Q[(right + 2) % 3]);
  sides.forEach((t, i) => { if (t != null && t !== "") b += sideLabel(Q[i], Q[(i + 1) % 3], lab(t), C, 14); });
  verts.forEach((t, i) => { if (t) b += vLabel(Q[i], t, C, 14); });
  angles.forEach((t, i) => {
    if (t == null || t === "") return;
    const A = Q[(i + 1) % 3], B = Q[(i + 2) % 3], V = Q[i];
    const u = unit(V, A), v = unit(V, B), ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    b += angleLabel(V, A, B, lab(t), Math.min(44, 11 / Math.sin(ang / 2) + 8));
  });
  return fig(b, note);
}
// Right triangle with legs drawn in proportion (clamped so the figure stays readable). Vertex 0 = right angle,
// vertex 1 at the end of the horizontal leg, vertex 2 at the top of the vertical leg.
export function rightTriPts(h, v) {
  let ratio = v / h; ratio = Math.max(0.35, Math.min(1.6, ratio));
  return [[0, 0], [1, 0], [0, ratio]];
}
// Label every listed side of a polygon (screen coords) on its outward side. labels: [[edgeIndex, text], ...]
export function polyLabels(Q, labels, off = 14) {
  let area = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1;
  return labels.map(([i, t]) => {
    const A = Q[i], B = Q[(i + 1) % Q.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    const n = [sg * (B[1] - A[1]) / L, -sg * (B[0] - A[0]) / L];
    return text([(A[0] + B[0]) / 2 + off * n[0], (A[1] + B[1]) / 2 + off * n[1]], lab(t));
  }).join("");
}
