// xy-plane figures for Algebra / Advanced Math graph items (H.*, P.*). Not a skill file (index.js only
// loads js/gens/<skill id>.js); imported by the templates that draw graphs.
// SAT style: light unit grid, bold axes through the origin, "O" at the origin, tick labels along the axes,
// italic x / y at the positive ends, curves in black, shaded half-planes in light gray.
const r1 = (v) => Math.round(v * 10) / 10;
const F = `font-family="sans-serif" font-size="11" fill="#000"`;

// o = { xmin, xmax, ymin, ymax, xstep=1, ystep=1 (grid), xlab=every Nth grid line labelled (in units), ylab,
//       curves: [{ f: x => y, dash, domain: [a, b] }], segs: [[x1,y1,x2,y2,dash]], shade: [{ f, side: "above"|"below" }],
//       pts: [[x, y, label?]], size = max px for the longer side }
export function plane(o) {
  const xs = o.xstep || 1, ys = o.ystep || 1;
  const xr = o.xmax - o.xmin, yr = o.ymax - o.ymin, size = o.size || 300, pad = 18;
  // independent x/y scales when the ranges differ a lot (exponential graphs); else square units
  const ux = (size - 2 * pad) / Math.max(xr / xs, yr / ys) / xs, uy = o.square === false ? (size - 2 * pad) / yr : ux * (o.yscale || 1);
  const W = Math.round(xr * ux + 2 * pad), H = Math.round(yr * uy + 2 * pad);
  const X = (x) => r1(pad + (x - o.xmin) * ux), Y = (y) => r1(pad + (o.ymax - y) * uy);
  const id = `c${Math.abs(hashStr(JSON.stringify([o.xmin, o.xmax, o.ymin, o.ymax, (o.curves || []).length, (o.pts || []).map(String).join()])))}`;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="graph in the xy-plane" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;display:block;margin:0 auto">`;
  s += `<defs><clipPath id="${id}"><rect x="${X(o.xmin)}" y="${Y(o.ymax)}" width="${r1(xr * ux)}" height="${r1(yr * uy)}"/></clipPath></defs>`;
  // shading first (under grid lines)
  for (const sh of o.shade || []) {
    const pts = [];
    for (let i = 0; i <= 120; i++) { const x = o.xmin + (xr * i) / 120; pts.push([X(x), Y(clampY(sh.f(x), o))]); }
    const edge = sh.side === "above" ? Y(o.ymax) : Y(o.ymin);
    s += `<polygon clip-path="url(#${id})" points="${X(o.xmin)},${edge} ${pts.map((p) => p.join(",")).join(" ")} ${X(o.xmax)},${edge}" fill="#bbb" fill-opacity="0.55" stroke="none"/>`;
  }
  for (let x = Math.ceil(o.xmin / xs) * xs; x <= o.xmax + 1e-9; x += xs) s += `<line x1="${X(x)}" y1="${Y(o.ymin)}" x2="${X(x)}" y2="${Y(o.ymax)}" stroke="#d4d4d4" stroke-width="0.7"/>`;
  for (let y = Math.ceil(o.ymin / ys) * ys; y <= o.ymax + 1e-9; y += ys) s += `<line x1="${X(o.xmin)}" y1="${Y(y)}" x2="${X(o.xmax)}" y2="${Y(y)}" stroke="#d4d4d4" stroke-width="0.7"/>`;
  // axes
  const ax = o.ymin <= 0 && o.ymax >= 0 ? Y(0) : Y(o.ymin), ay = o.xmin <= 0 && o.xmax >= 0 ? X(0) : X(o.xmin);
  s += `<line x1="${X(o.xmin)}" y1="${ax}" x2="${X(o.xmax)}" y2="${ax}" stroke="#000" stroke-width="1.3"/>`;
  s += `<line x1="${ay}" y1="${Y(o.ymin)}" x2="${ay}" y2="${Y(o.ymax)}" stroke="#000" stroke-width="1.3"/>`;
  s += `<text x="${X(o.xmax) - 2}" y="${ax - 5}" text-anchor="end" font-style="italic" ${F} font-size="13">x</text>`;
  s += `<text x="${ay + 6}" y="${Y(o.ymax) + 11}" font-style="italic" ${F} font-size="13">y</text>`;
  // "O" goes below-left of the origin unless the first negative x tick label would sit on it (then the axes speak for themselves)
  const xl0 = o.xlab || 2 * xs, oCrowd = o.xmin <= -xl0 && ay - X(-xl0) < 24;
  if (!oCrowd) s += `<text x="${ay - 4}" y="${ax + 12}" text-anchor="end" ${F}>O</text>`;
  const xl = o.xlab || 2 * xs, yl = o.ylab || 2 * ys;
  for (let x = Math.ceil(o.xmin / xl) * xl; x <= o.xmax + 1e-9; x += xl) {
    if (Math.abs(x) < 1e-9 || x >= o.xmax - 1e-9) continue;
    s += `<line x1="${X(x)}" y1="${ax - 3}" x2="${X(x)}" y2="${ax + 3}" stroke="#000"/><text x="${X(x)}" y="${ax + 14}" text-anchor="middle" ${F}>${fmtN(x)}</text>`;
  }
  for (let y = Math.ceil(o.ymin / yl) * yl; y <= o.ymax + 1e-9; y += yl) {
    if (Math.abs(y) < 1e-9 || y >= o.ymax - 1e-9) continue;
    if (y < 0 && Y(y) - ax < 18 && o.xmin < 0 && o.xmax >= 0 && o.ymax >= 0) continue;   // would collide with "O" / the first negative x label
    s += `<line x1="${ay - 3}" y1="${Y(y)}" x2="${ay + 3}" y2="${Y(y)}" stroke="#000"/><text x="${ay - 5}" y="${Y(y) + 4}" text-anchor="end" ${F}>${fmtN(y)}</text>`;
  }
  for (const c of o.curves || []) {
    const [a, b] = c.domain || [o.xmin, o.xmax], pts = [], n = c.n || 200;
    for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, y = c.f(x); if (Number.isFinite(y)) pts.push(`${X(x)},${Y(clampY(y, o, 2))}`); }
    s += `<polyline clip-path="url(#${id})" points="${pts.join(" ")}" fill="none" stroke="#000" stroke-width="1.8"${c.dash ? ` stroke-dasharray="6,4"` : ""}/>`;
  }
  for (const [x, y, lab] of o.pts || []) {
    s += `<circle cx="${X(x)}" cy="${Y(y)}" r="3.2" fill="#000"/>`;
    if (lab) s += `<text x="${X(x) + 6}" y="${Y(y) - 6}" ${F}>${lab}</text>`;
  }
  return s + "</svg>";
}
const clampY = (y, o, k = 1) => Math.max(o.ymin - k * (o.ymax - o.ymin), Math.min(o.ymax + k * (o.ymax - o.ymin), y));
const fmtN = (v) => (Number.isInteger(v) ? (v < 0 ? `\u2212${-v}` : String(v)) : String(Math.round(v * 100) / 100).replace("-", "\u2212"));
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

// Window that contains the given points with a margin, on whole grid units, always including the origin.
export function win(pts, { pad = 2, min = 10 } = {}) {
  const xs = [0, ...pts.map((p) => p[0])], ys = [0, ...pts.map((p) => p[1])];
  let x0 = Math.floor(Math.min(...xs)) - pad, x1 = Math.ceil(Math.max(...xs)) + pad, y0 = Math.floor(Math.min(...ys)) - pad, y1 = Math.ceil(Math.max(...ys)) + pad;
  while (x1 - x0 < min) { x0--; if (x1 - x0 < min) x1++; }
  while (y1 - y0 < min) { y0--; if (y1 - y0 < min) y1++; }
  return { xmin: x0, xmax: x1, ymin: y0, ymax: y1 };
}
