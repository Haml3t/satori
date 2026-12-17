// Score over time (David, Dec 17 2026): the test-only score (diagnostics + full tests) and the combined estimate
// (practice + tests) by date, plus official Bluebook math scores as their own points. Shared by the student
// dashboard and the supporter view. Plain inline SVG, Okabe-Ito colours (readable with colour blindness), no library.
import * as M from "./model.js";
import * as B from "./bluebook.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (t) => { const d = new Date(t); return `${MON[d.getMonth()]} ${d.getDate()}`; };
const bbTime = (e) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(e.date || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12).getTime() : e.added || null; };

export function series(st) {
  const h = M.scoreHistory(st);
  const bb = B.list(st).filter((e) => e.math && bbTime(e)).map((e) => ({ t: bbTime(e), score: +e.math, test: e.test }));
  return { ...h, bluebook: bb };
}

// who = "you" | "they" (wording only)
export function chartHTML(st, who = "you") {
  const { combined, tests, bluebook } = series(st);
  if (combined.length + tests.length + bluebook.length < 2) {
    return `<section class="scorechart"><h3>Score over time</h3><p class="muted small">The graph appears after ${who === "you" ? "you've" : "they've"} practised on two different days or taken a test.</p></section>`;
  }
  const all = [...combined, ...tests, ...bluebook];
  let t0 = Math.min(...all.map((p) => p.t)), t1 = Math.max(...all.map((p) => p.t));
  if (t1 - t0 < 86400000) { t0 -= 43200000; t1 += 43200000; }
  let lo = Math.min(...all.map((p) => p.score)), hi = Math.max(...all.map((p) => p.score));
  lo = Math.max(200, Math.floor((lo - 40) / 50) * 50); hi = Math.min(800, Math.ceil((hi + 40) / 50) * 50);
  const W = 640, H = 240, L = 44, R = 12, T = 12, Bm = 28;
  const x = (t) => L + (t - t0) / (t1 - t0) * (W - L - R), y = (v) => T + (hi - v) / (hi - lo) * (H - T - Bm);
  const step = hi - lo > 300 ? 100 : 50;
  let g = "";
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="sc-grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="sc-ax">${v}</text>`;
  const ticks = 5; for (let i = 0; i <= ticks; i++) { const t = t0 + (t1 - t0) * i / ticks; g += `<text x="${x(t)}" y="${H - 8}" text-anchor="${i === 0 ? "start" : i === ticks ? "end" : "middle"}" class="sc-ax">${fmt(t)}</text>`; }
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.score).toFixed(1)}`).join("");
  const comb = combined.length ? `<path d="${path(combined)}" class="sc-comb"/>${combined.map((p) => `<circle cx="${x(p.t)}" cy="${y(p.score)}" r="2.5" class="sc-comb-d"><title>${fmt(p.t)}: combined estimate ${p.score}</title></circle>`).join("")}` : "";
  const tst = tests.length ? `${tests.length > 1 ? `<path d="${path(tests)}" class="sc-test"/>` : ""}${tests.map((p) => `<circle cx="${x(p.t)}" cy="${y(p.score)}" r="5" class="sc-test-d"><title>${fmt(p.t)}: ${p.kind === "full" ? "full test" : "diagnostic"} ${p.score} (${p.right}/${p.total})</title></circle>`).join("")}` : "";
  const bb = bluebook.map((p) => { const cx = x(p.t), cy = y(p.score); return `<path d="M${cx},${cy - 7}L${cx + 7},${cy}L${cx},${cy + 7}L${cx - 7},${cy}Z" class="sc-bb"><title>${fmt(p.t)}: Bluebook ${esc(p.test)} math ${p.score}</title></path>`; }).join("");
  const last = (a) => a.length ? a.at(-1).score : null;
  return `<section class="scorechart"><h3>Score over time</h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Math score over time: tests only ${last(tests) ?? "none yet"}, combined ${last(combined) ?? "none yet"}">${g}${comb}${tst}${bb}</svg>
    <p class="sc-legend small"><span class="k k-test"></span> Tests only (diagnostic / full test score)${tests.length ? `: ${tests.length} test${tests.length === 1 ? "" : "s"}` : ": none yet"}
      <span class="k k-comb"></span> Combined estimate (practice + tests, by day)
      ${bluebook.length ? `<span class="k k-bb"></span> Bluebook (official practice test)` : ""}</p>
    <p class="small muted">SATori numbers are rough estimates, not College Board scoring. Practice is aimed at ${who === "you" ? "your" : "their"} weakest skills, so the combined line can sit below the test points.</p></section>`;
}
