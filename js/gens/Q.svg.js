// Shared figure/table helpers for the Problem-Solving & Data Analysis templates (Q.*).
// Not a skill file (index.js only loads js/gens/<skill id>.js), just imported by Q.*.js.
// All figures: plain inline SVG, black lines, light grid, labeled axes, viewBox set, generic font.
import { m, num } from "./lib.js";

const F = `font-family="sans-serif" font-size="11" fill="#000"`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const r1 = (v) => Math.round(v * 10) / 10;

// Scatterplot with optional line (or curve fn) of best fit.
// o = { pts: [[x,y]], xmax, ymax, xstep, ystep, xlabel, ylabel, line: [slope, intercept] | fn: x=>y, xmin=0, ymin=0 }
export function scatter(o) {
  const W = 360, H = 250, L = 50, R = 24, T = 12, B = 44;
  const xmin = o.xmin ?? 0, ymin = o.ymin ?? 0;
  const pw = W - L - R, ph = H - T - B;
  const X = (x) => r1(L + ((x - xmin) / (o.xmax - xmin)) * pw), Y = (y) => r1(T + ph - ((y - ymin) / (o.ymax - ymin)) * ph);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="scatterplot" style="max-width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">`;
  for (let x = xmin; x <= o.xmax + 1e-9; x += o.xstep) {
    s += `<line x1="${X(x)}" y1="${T}" x2="${X(x)}" y2="${T + ph}" stroke="#ccc" stroke-width="0.7"/>`;
    if (!(x === 0 && ymin === 0 && xmin === 0)) s += `<text x="${X(x)}" y="${T + ph + 14}" text-anchor="middle" ${F}>${num(x)}</text>`;
  }
  // label every k-th horizontal gridline so labels stay >= 14 units apart (k from 1, 2, 5)
  const ky = [1, 2, 5, 10].find((k) => (ph * o.ystep * k) / (o.ymax - ymin) >= 14) || 10;
  for (let y = ymin, i = 0; y <= o.ymax + 1e-9; y += o.ystep, i++) {
    s += `<line x1="${L}" y1="${Y(y)}" x2="${L + pw}" y2="${Y(y)}" stroke="#ccc" stroke-width="0.7"/>`;
    if (i % ky === 0) s += `<text x="${L - 5}" y="${Y(y) + 4}" text-anchor="end" ${F}>${num(y)}</text>`;
  }
  s += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" ${F}>${esc(o.xlabel)}</text>`;
  s += `<text x="12" y="${T + ph / 2}" text-anchor="middle" transform="rotate(-90 12 ${T + ph / 2})" ${F}>${esc(o.ylabel)}</text>`;
  if (o.line || o.fn) {
    const f = o.fn || ((x) => o.line[0] * x + o.line[1]);
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const x = xmin + ((o.xmax - xmin) * i) / 60, y = f(x);
      if (y >= ymin - 1e-9 && y <= o.ymax + 1e-9) pts.push(`${X(x)},${Y(y)}`);
    }
    if (pts.length > 1) s += `<polyline points="${pts.join(" ")}" fill="none" stroke="#000" stroke-width="1.5"/>`;
  }
  for (const [x, y] of o.pts) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="3.6" fill="#000"/>`;
  return s + "</svg>";
}

// Dot plot. counts = {value: n}; values lo..hi on the axis.
export function dotplot(counts, lo, hi, label) {
  const n = hi - lo, maxc = Math.max(...Object.values(counts), 1);
  const W = 360, L = 24, R = 24, step = (W - L - R) / n, H = 56 + maxc * 13;
  const axisY = H - 36;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="dot plot" style="max-width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">`;
  s += `<line x1="${L - 10}" y1="${axisY}" x2="${W - R + 10}" y2="${axisY}" stroke="#000" stroke-width="1.2"/>`;
  for (let v = lo; v <= hi; v++) {
    const x = r1(L + (v - lo) * step);
    s += `<line x1="${x}" y1="${axisY}" x2="${x}" y2="${axisY + 5}" stroke="#000"/><text x="${x}" y="${axisY + 17}" text-anchor="middle" ${F}>${v}</text>`;
    for (let k = 0; k < (counts[v] || 0); k++) s += `<circle cx="${x}" cy="${axisY - 8 - k * 13}" r="5" fill="#000"/>`;
  }
  s += `<text x="${W / 2}" y="${H - 4}" text-anchor="middle" ${F}>${esc(label)}</text>`;
  return s + "</svg>";
}

// Bar graph (frequency). labels[i] under each bar, vals[i] heights.
export function bars(labels, vals, ymax, ystep, xlabel, ylabel) {
  const W = 360, H = 240, L = 50, R = 14, T = 12, B = 44, pw = W - L - R, ph = H - T - B;
  const Y = (y) => r1(T + ph - (y / ymax) * ph), bw = pw / labels.length;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="bar graph" style="max-width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">`;
  for (let y = 0; y <= ymax + 1e-9; y += ystep) s += `<line x1="${L}" y1="${Y(y)}" x2="${L + pw}" y2="${Y(y)}" stroke="#ccc" stroke-width="0.7"/><text x="${L - 5}" y="${Y(y) + 4}" text-anchor="end" ${F}>${y}</text>`;
  labels.forEach((lb, i) => {
    const x = r1(L + i * bw + bw * 0.2);
    s += `<rect x="${x}" y="${Y(vals[i])}" width="${r1(bw * 0.6)}" height="${r1(ph - (Y(vals[i]) - T))}" fill="#fff" stroke="#000" stroke-width="1.2"/>`;
    s += `<text x="${r1(L + i * bw + bw / 2)}" y="${T + ph + 14}" text-anchor="middle" ${F}>${esc(lb)}</text>`;
  });
  s += `<line x1="${L}" y1="${T + ph}" x2="${L + pw}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/><line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" stroke="#000" stroke-width="1.2"/>`;
  s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" ${F}>${esc(xlabel)}</text>`;
  s += `<text x="12" y="${T + ph / 2}" text-anchor="middle" transform="rotate(-90 12 ${T + ph / 2})" ${F}>${esc(ylabel)}</text>`;
  return s + "</svg>";
}

// HTML data table. head = [..], rows = [[..]]; cells are HTML (wrap numbers with m() yourself or pass raw).
export function table(head, rows, caption = "") {
  return `<table class="data">${caption ? `<caption>${caption}</caption>` : ""}<tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
}

// stats
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const mean = (a) => sum(a) / a.length;
export function median(a) { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
export const range = (a) => Math.max(...a) - Math.min(...a);
export function sd(a) { const mu = mean(a); return Math.sqrt(mean(a.map((x) => (x - mu) ** 2))); }
// round to d decimals and drop float noise
export const rd = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
// fraction answer strings for SPR: reduced fraction plus a grid-fitting decimal if exact enough
export function fracAccept(n, d) {
  const g = (a, b) => (b ? g(b, a % b) : a), k = Math.abs(g(n, d)), N = n / k, D = d / k;
  const out = [D === 1 ? `${N}` : `${N}/${D}`];
  if (D !== 1) { const dec = String(rd(N / D, 4)); out.push(dec); if (dec.startsWith("0.")) out.push(dec.slice(1)); }
  // first entry must be an exact value the harness can parse: drop over-long ones but keep an exact decimal first
  const ok = out.filter((s) => s.replace("-", "").length <= 5);
  return ok.length ? ok : [String(rd(N / D, 3))];
}
// true when the reduced fraction n/d fits the SPR grid exactly
export function fracFits(n, d) { const g = (a, b) => (b ? g(b, a % b) : a), k = Math.abs(g(n, d)); return `${n / k}${d / k === 1 ? "" : "/" + d / k}`.replace("-", "").length <= 5; }
// Numeric MCQ: right value + [value, mistake] candidates -> mcq() fields, choices as plain text (fmt).
export function nmcq(right, cands, fmt = (v) => num(rd(v, 4))) {
  const k = (v) => fmt(v);
  const seen = new Set([k(right)]), wrong = [];
  for (const [v, why] of cands) {
    if (v == null || !Number.isFinite(v)) continue;
    const s = k(v); if (seen.has(s)) continue;
    seen.add(s); wrong.push([s, why]);   // all candidates; the factory picks 3 per item
  }
  if (wrong.length < 3) throw new Error("need 3 distractors");
  return { choices: [k(right), ...wrong.map((w) => w[0])], answer: 0, mistakes: Object.fromEntries(wrong.map((w, i) => [i + 1, w[1]])) };
}
// Text MCQ: right string + [[text, mistake]] (first 3 distinct used)
export function tmcq(right, wrongs) {
  const seen = new Set([right]), w = [];
  for (const [t, why] of wrongs) { if (seen.has(t)) continue; seen.add(t); w.push([t, why]); }   // all; factory picks 3
  if (w.length < 3) throw new Error("need 3 distractors");
  return { choices: [right, ...w.map((x) => x[0])], answer: 0, mistakes: Object.fromEntries(w.map((x, i) => [i + 1, x[1]])), value: right };
}
export { m };
