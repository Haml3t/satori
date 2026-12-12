// Histogram and box-plot figures for the gap templates in gaps2-b.js. Not a skill file (index.js only loads
// js/gens/<skill id>.js). Same look as Q.svg.js: plain inline SVG, black lines, light grid, generic font.
const F = `font-family="sans-serif" font-size="11" fill="#000"`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const r1 = (v) => Math.round(v * 10) / 10;

// Histogram: adjacent bars. o = { counts, edges (n+1 numbers, labelled at bar boundaries) | labels (n, centred),
//   ymax, ystep=1 (grid), ylab=2 (label every), xlabel, ylabel, title }
export function histogram(o) {
  const n = o.counts.length, W = 360, T = o.title ? 28 : 12, H = (o.title ? 16 : 0) + 220, L = 50, R = 16, B = 44;
  const pw = W - L - R, ph = H - T - B, bw = pw / n, ys = o.ystep || 1, yl = o.ylab || 2 * ys;
  const Y = (y) => r1(T + ph - (y / o.ymax) * ph);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="histogram" style="max-width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">`;
  if (o.title) s += `<text x="${L + pw / 2}" y="16" text-anchor="middle" ${F} font-weight="bold">${esc(o.title)}</text>`;
  for (let y = 0; y <= o.ymax + 1e-9; y += ys) {
    s += `<line x1="${L}" y1="${Y(y)}" x2="${L + pw}" y2="${Y(y)}" stroke="#ccc" stroke-width="0.7"/>`;
    if (Math.abs(y / yl - Math.round(y / yl)) < 1e-9) s += `<text x="${L - 5}" y="${Y(y) + 4}" text-anchor="end" ${F}>${y}</text>`;
  }
  o.counts.forEach((c, i) => {
    if (c > 0) s += `<rect x="${r1(L + i * bw)}" y="${Y(c)}" width="${r1(bw)}" height="${r1(T + ph - Y(c))}" fill="#e3e3e3" stroke="#000" stroke-width="1.2"/>`;
  });
  if (o.edges) o.edges.forEach((e, i) => { s += `<line x1="${r1(L + i * bw)}" y1="${T + ph}" x2="${r1(L + i * bw)}" y2="${T + ph + 4}" stroke="#000"/><text x="${r1(L + i * bw)}" y="${T + ph + 16}" text-anchor="middle" ${F}>${esc(e)}</text>`; });
  else o.labels.forEach((lb, i) => { s += `<text x="${r1(L + i * bw + bw / 2)}" y="${T + ph + 15}" text-anchor="middle" ${F}>${esc(lb)}</text>`; });
  s += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/><line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" ${F}>${esc(o.xlabel)}</text>`;
  s += `<text x="12" y="${T + ph / 2}" text-anchor="middle" transform="rotate(-90 12 ${T + ph / 2})" ${F}>${esc(o.ylabel)}</text>`;
  return s + "</svg>";
}

// Box plots on one shared number line. o = { plots: [{ label, q: [min, Q1, median, Q3, max] }], lo, hi, step, lab=step, xlabel }
export function boxplot(o) {
  const n = o.plots.length, W = 380, L = o.plots.some((p) => p.label) ? 78 : 22, R = 22, rowH = 56, T = 10, B = 44;
  const H = T + rowH * n + B, pw = W - L - R, X = (v) => r1(L + ((v - o.lo) / (o.hi - o.lo)) * pw), axisY = T + rowH * n + 4;
  const lab = o.lab || o.step;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="box plot" style="max-width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">`;
  for (let v = o.lo; v <= o.hi + 1e-9; v += o.step) {
    s += `<line x1="${X(v)}" y1="${T}" x2="${X(v)}" y2="${axisY}" stroke="#ddd" stroke-width="0.7"/>`;
    s += `<line x1="${X(v)}" y1="${axisY}" x2="${X(v)}" y2="${axisY + 5}" stroke="#000"/>`;
    if (Math.abs(v / lab - Math.round(v / lab)) < 1e-9) s += `<text x="${X(v)}" y="${axisY + 17}" text-anchor="middle" ${F}>${v}</text>`;
  }
  s += `<line x1="${L - 6}" y1="${axisY}" x2="${L + pw + 6}" y2="${axisY}" stroke="#000" stroke-width="1.2"/>`;
  o.plots.forEach((p, i) => {
    const cy = T + rowH * i + rowH / 2, [mn, q1, md, q3, mx] = p.q.map(X), h = 26;
    s += `<line x1="${mn}" y1="${cy}" x2="${q1}" y2="${cy}" stroke="#000" stroke-width="1.4"/><line x1="${q3}" y1="${cy}" x2="${mx}" y2="${cy}" stroke="#000" stroke-width="1.4"/>`;
    s += `<line x1="${mn}" y1="${cy - 8}" x2="${mn}" y2="${cy + 8}" stroke="#000" stroke-width="1.4"/><line x1="${mx}" y1="${cy - 8}" x2="${mx}" y2="${cy + 8}" stroke="#000" stroke-width="1.4"/>`;
    s += `<rect x="${q1}" y="${cy - h / 2}" width="${r1(q3 - q1)}" height="${h}" fill="#fff" stroke="#000" stroke-width="1.4"/>`;
    s += `<line x1="${md}" y1="${cy - h / 2}" x2="${md}" y2="${cy + h / 2}" stroke="#000" stroke-width="2"/>`;
    if (p.label) s += `<text x="${L - 10}" y="${cy + 4}" text-anchor="end" ${F}>${esc(p.label)}</text>`;
  });
  s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" ${F}>${esc(o.xlabel)}</text>`;
  return s + "</svg>";
}
