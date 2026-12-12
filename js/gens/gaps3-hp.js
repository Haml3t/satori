// Coverage-gap batch 3: Algebra (H.*) and Advanced Math (P.*) official types with no template yet
// (gaps-ranked.md section 1 rows for H.A-H.E / P.B-P.C) plus SPR variants for the H/P format-mix rows.
// Pattern study only: official items were read privately for their shapes; no College Board wording,
// numbers or ids are reused. Imported by the owning skill files (one import + one spread each):
//   H.lin1.js -> H_LIN1, H.linf.js -> H_LINF, H.lin2.js -> H_LIN2, H.sys.js -> H_SYS,
//   H.ineq.js -> H_INEQ, P.nlf.js -> P_NLF, P.nle.js -> P_NLE.
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, num, money, gcd } from "./lib.js";
import { sg } from "./alg.js";
import { tmcq, nmcq } from "./Q.svg.js";

// ---------------------------------------------------------------------------------------------------
// shared local helpers (kept in this file so no other agent's module is touched)
// ---------------------------------------------------------------------------------------------------
const F = `font-family="sans-serif" font-size="11" fill="#000"`;
const R1 = (v) => Math.round(v * 10) / 10;
const fin = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));
const fnLab = (v) => (Number.isInteger(v) ? (v < 0 ? `\u2212${-v}` : String(v)) : fin(v).replace("-", "\u2212"));
function hstr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

// Data table (same markup/class as the other templates use).
const dataTable = (head, rows, caption = "") =>
  `<table class="data">${caption ? `<caption>${caption}</caption>` : ""}<tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>` +
  rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") + `</table>`;

// Context graph in the SAT style, with axis titles (the shared plane() has no axis titles).
// o = { xmin, xmax, ymin, ymax, xstep, ystep, xlab, ylab, xlabel, ylabel, fn, dash, pts: [[x,y,label?]], h }
export function ctxGraph(o) {
  const W = 340, L = 46, R = 16, T = 12, B = 48, H = o.h || 224;
  const pw = W - L - R, ph = H - T - B;
  const xs = o.xstep || 1, ys = o.ystep || 1;
  // label step: the caller's explicit xlab/ylab wins (templates put the values to be read on those lines);
  // (thinned only past 12 labels, which would overlap); without one, label every k-th gridline (<= ~7 labels)
  const thin = (span, step, max = 7) => step * Math.max(1, Math.ceil(span / step / max));
  const xl = o.xlab ? thin(o.xmax - o.xmin, o.xlab, 12) : thin(o.xmax - o.xmin, xs), yl = o.ylab ? thin(o.ymax - o.ymin, o.ylab, 12) : thin(o.ymax - o.ymin, ys);
  const X = (x) => R1(L + ((x - o.xmin) / (o.xmax - o.xmin)) * pw);
  const Y = (y) => R1(T + ph - ((y - o.ymin) / (o.ymax - o.ymin)) * ph);
  const id = `cg${Math.abs(hstr(JSON.stringify([o.xmin, o.xmax, o.ymin, o.ymax, o.xstep, o.ystep])))}`;
  // metadata for tools/audit_figures.cjs: window, grid and label steps, and the values the item expects to be read
  const rd = o.read || {}, meta = `data-win="${o.xmin},${o.xmax},${o.ymin},${o.ymax}" data-grid="${xs},${ys}" data-lab="${xl},${yl}"` +
    ((rd.x || []).length ? ` data-read-x="${rd.x.join(",")}"` : "") + ((rd.y || []).length ? ` data-read-y="${rd.y.join(",")}"` : "");
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="graph in the coordinate plane" ${meta} xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;display:block;margin:0 auto">`;
  s += `<defs><clipPath id="${id}"><rect x="${L}" y="${T}" width="${R1(pw)}" height="${R1(ph)}"/></clipPath></defs>`;
  for (let x = Math.ceil(o.xmin / xs) * xs; x <= o.xmax + 1e-9; x += xs) s += `<line x1="${X(x)}" y1="${T}" x2="${X(x)}" y2="${T + ph}" stroke="#dadada" stroke-width="0.7"/>`;
  for (let y = Math.ceil(o.ymin / ys) * ys; y <= o.ymax + 1e-9; y += ys) s += `<line x1="${L}" y1="${Y(y)}" x2="${L + pw}" y2="${Y(y)}" stroke="#dadada" stroke-width="0.7"/>`;
  const axY = o.ymin <= 0 && o.ymax >= 0 ? Y(0) : Y(o.ymin);      // horizontal axis
  const axX = o.xmin <= 0 && o.xmax >= 0 ? X(0) : X(o.xmin);      // vertical axis
  s += `<line x1="${L}" y1="${axY}" x2="${L + pw}" y2="${axY}" stroke="#000" stroke-width="1.3"/>`;
  s += `<line x1="${axX}" y1="${T}" x2="${axX}" y2="${T + ph}" stroke="#000" stroke-width="1.3"/>`;
  for (let x = Math.ceil(o.xmin / xs) * xs; x <= o.xmax + 1e-9; x += xs) {
    s += `<line x1="${X(x)}" y1="${axY - 3}" x2="${X(x)}" y2="${axY + 3}" stroke="#000"/>`;
    if (Math.abs(x) > 1e-9 && Math.abs(x / xl - Math.round(x / xl)) < 1e-9) s += `<text x="${X(x)}" y="${axY + 15}" text-anchor="middle" ${F}>${fnLab(x)}</text>`;
  }
  for (let y = Math.ceil(o.ymin / ys) * ys; y <= o.ymax + 1e-9; y += ys) {
    s += `<line x1="${axX - 3}" y1="${Y(y)}" x2="${axX + 3}" y2="${Y(y)}" stroke="#000"/>`;
    const hitsX = y < 0 && o.xmin < 0 && o.ymin < 0 && o.ymax > 0 && Y(y) - axY < 16;   // would sit on the negative x tick labels just below the axis
    if (Math.abs(y) > 1e-9 && !hitsX && Math.abs(y / yl - Math.round(y / yl)) < 1e-9) s += `<text x="${axX - 5}" y="${Y(y) + 4}" text-anchor="end" ${F}>${fnLab(y)}</text>`;
  }
  if (o.fn) {
    const pts = [], n = 240;
    for (let i = 0; i <= n; i++) {
      const x = o.xmin + ((o.xmax - o.xmin) * i) / n, y = o.fn(x);
      if (Number.isFinite(y)) pts.push(`${X(x)},${Y(y)}`);
    }
    s += `<polyline clip-path="url(#${id})" points="${pts.join(" ")}" fill="none" stroke="#000" stroke-width="1.8"${o.dash ? ` stroke-dasharray="6,4"` : ""}/>`;
  }
  for (const [x, y, lab] of o.pts || []) {
    s += `<circle cx="${X(x)}" cy="${Y(y)}" r="3.4" fill="#000"/>`;
    if (lab) s += `<text x="${X(x) + 6}" y="${Y(y) - 6}" ${F}>${lab}</text>`;
  }
  s += `<text x="${L + pw / 2}" y="${H - 8}" text-anchor="middle" ${F}>${o.xlabel || ""}</text>`;
  if (o.ylabel) s += `<text x="12" y="${T + ph / 2}" text-anchor="middle" transform="rotate(-90 12 ${T + ph / 2})" ${F}>${o.ylabel}</text>`;
  if (o.xmin === 0 && o.ymin === 0) s += `<text x="${X(0) - 4}" y="${Y(0) + 13}" text-anchor="end" ${F}>O</text>`;
  return s + "</svg>";
}
// round a max value up to a grid-friendly ceiling
const niceTop = (v, step) => Math.max(step, Math.ceil(v / step) * step);
// label every k-th gridline, k from 1/2/4/5/10, so a readable axis keeps <= 8 labels while every gridline stays a multiple of the step
const labStep = (top, step) => step * ([1, 2, 4, 5, 10].find((k) => top / (step * k) <= 8) || 10);
// fraction tweaks for SPR answers: "0.25" plus "1/4"
function acc2(v, den) {
  const f = fr(Math.round(v * den), den), s = fstr(f);
  return s.includes("/") ? [String(v), s] : [String(v)];
}

/* ================================= H.A (H.lin1) ================================= */
export const H_LIN1 = [
{
  id: "H.lin1.same-solution", skill: "H.lin1", fmt: "mcq", diffs: ["E"],
  tags: ["equivalent-equation", "same-solution"],
  gen(r) {
    const form = r.int(0, 2), v = r.pick(["x", "w", "t", "n"]);
    if (form === 0) {                       // k(a v + b) = c  ->  a v + b = c/k
      const k = r.pick([3, 4, 5, 6, 7, 9, 10]), a = r.int(2, 6), b = r.nonzero(-9, 9), val = r.nonzero(-8, 12), c = k * val;
      const right = `${lin(a, b, v)} = ${val}`;
      const wrongs = [
        [`${lin(a, b, v)} = ${c}`, "did not divide the other side by the outside factor"],
        [`${lin(a, b, v)} = ${c - k}`, "subtracted the outside factor instead of dividing"],
        [`${lin(a, b, v)} = ${c + k}`, "added the outside factor instead of dividing"],
        [`${lin(a, b, v)} = ${val * k}`, "multiplied the other side by the outside factor"],
        [`${lin(a, -b, v)} = ${val}`, "changed the sign of the constant term"],
        [`${lin(a + k, b, v)} = ${val}`, "added the outside factor to the coefficient"],
      ];
      return { stem: `${m(`${k}(${lin(a, b, v)}) = ${c}`)}<br>Which equation has the same solution as the given equation?`,
        ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
        expl: `Divide both sides by ${k}: ${m(right)}. Each other choice changes the value of one side, so it has a different solution.`,
        steps: ["Divide both sides by the outside factor", "Keep the equation balanced"] };
    }
    if (form === 1) {                       // a v + b = c  ->  a v = c - b
      const a = r.int(2, 9), b = r.nonzero(-15, 15), x = r.nonzero(-9, 12), c = a * x + b;
      const right = `${coef(a, v)} = ${c - b}`;
      const wrongs = [
        [`${coef(a, v)} = ${c + b}`, "added the constant to both sides instead of subtracting"],
        [`${coef(a, v)} = ${c}`, "moved the coefficient but not the constant"],
        [`${coef(a, v)} = ${c - 2 * b}`, "subtracted the constant twice"],
        [`${coef(a + 1, v)} = ${c - b}`, "changed the coefficient of the variable"],
        [`${coef(a, v)} = ${b - c}`, "subtracted in the wrong order"],
        [`${coef(a, v)} = ${c - b + a}`, "subtracted the constant, then also added the coefficient"],
      ];
      return { stem: `${m(`${lin(a, b, v)} = ${c}`)}<br>Which equation has the same solution as the given equation?`,
        ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
        expl: `Subtract ${b} from both sides: ${m(right)}. This keeps the same solution; the other choices change the value of one side.`,
        steps: ["Undo the constant on the same side as the variable", "Keep both sides balanced"] };
    }
    const a = r.int(2, 6), b = r.nonzero(-9, 9), x0 = r.nonzero(-9, 12), c = a * (x0 + b);   // a(v + b) = c
    const right = `${lin(1, b, v)} = ${c / a}`;
    const wrongs = [
      [`${lin(1, b, v)} = ${c}`, "did not divide the other side by the outside factor"],
      [`${lin(1, -b, v)} = ${c / a}`, "changed the sign of the constant term"],
      [`${lin(1, b, v)} = ${c * a}`, "multiplied the other side by the outside factor"],
      [`${lin(a, b, v)} = ${c / a}`, "distributed only to the variable term"],
      [`${lin(1, b, v)} = ${c / a + a}`, "added the outside factor to the right side"],
      [`${lin(1, b, v)} = ${c - a}`, "subtracted the outside factor instead of dividing"],
    ];
    return { stem: `${m(`${a}(${lin(1, b, v)}) = ${c}`)}<br>Which equation has the same solution as the given equation?`,
      ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
      expl: `Divide both sides by ${a}: ${m(right)}. The grouped expression keeps the same solution once the other side is divided by ${a}.`,
      steps: ["Divide both sides by the outside factor", "Leave the grouped expression intact"] };
  },
},
{
  id: "H.lin1.interpret", skill: "H.lin1", fmt: "mcq", diffs: ["E", "M"],
  tags: ["interpretation", "word-problem"],
  gen(r, d) {
    const numT = (x) => num(x).replace(/,/g, "{,}");      // thousands comma inside TeX without KaTeX's list spacing
    const ask = r.pick([
      (x) => `Which choice is the best interpretation of ${m(x)} in this context?`,
      (x) => `What does the number ${m(x)} represent in this equation?`,
      (x) => `In the equation, what is the meaning of ${m(x)}?`,
    ]);
    if (d === "E") {
      // each context: equation total = start + rate*v. Ask the rate (usually) or the start; the other one is a trap.
      const C = r.pick([
        () => { const fee = r.int(2, 9) * 25, mo = r.pick([30, 35, 40, 45, 55, 60]), t = r.int(4, 18), T = fee + mo * t;
          return { eq: `${numT(T)} = ${fee} + ${mo}t`, k: mo, c: fee,
            ctx: `A climbing gym charges a one-time fee to join plus the same charge for each month of membership. So far, Priya has paid the gym ${money(T)}. If ${m("t")} is the number of months Priya has been a member, then ${m(`${numT(T)} = ${fee} + ${mo}t`)}.`,
            kRight: "The charge, in dollars, for each month of membership", cRight: "The one-time fee, in dollars, to join the gym",
            pool: [[`The total amount, in dollars, Priya has paid for her monthly charges`, "read the number as a running total"],
              ["The number of months Priya has been a member", "read the number as the count of months"],
              ["The amount, in dollars, Priya paid in her first month, including the fee", "combined the fee with one monthly charge"],
              ["The number of months it takes to pay off the joining fee", "read the number as a time"]] }; },
        () => { const start = r.int(12, 60) * 10, wk = r.pick([15, 20, 25, 30, 40]), w = r.int(4, 24), T = start + wk * w;
          return { eq: `${numT(T)} = ${numT(start)} + ${wk}w`, k: wk, c: start,
            ctx: `Jonah opened a savings account with an opening deposit. After that he adds the same amount at the end of every week and never withdraws money. The equation ${m(`${numT(T)} = ${numT(start)} + ${wk}w`)} gives the number of weeks, ${m("w")}, after which the account holds ${money(T)}.`,
            kRight: "The amount, in dollars, Jonah adds to the account each week", cRight: "The amount, in dollars, of Jonah's opening deposit",
            pool: [["The total amount, in dollars, Jonah adds during the year", "read the number as a total"],
              [`The number of weeks until the account holds ${money(T)}`, "read the number as a time"],
              ["The amount, in dollars, in the account after one week", "combined the weekly amount with the opening deposit"],
              ["The number of deposits Jonah makes each month", "read the number as a count"]] }; },
        () => { const S = r.int(3, 30) * 10, q = r.pick([6, 8, 12, 15, 18, 25]), mins = r.int(5, 30), V = S + q * mins;
          return { eq: `${numT(V)} = ${S} + ${q}m`, k: q, c: S,
            ctx: `A tank already held some water when a hose was turned on. The hose adds water at a constant rate. The equation ${m(`${numT(V)} = ${S} + ${q}m`)} can be used to find the number of minutes, ${m("m")}, after the hose was turned on until the tank holds ${numT(V)} liters of water.`,
            kRight: "The number of liters of water the hose adds each minute", cRight: "The number of liters of water in the tank when the hose was turned on",
            pool: [[`The total number of liters the hose adds before the tank holds ${numT(V)} liters`, "read the number as a total"],
              ["The number of minutes the hose is on", "read the number as a time"],
              ["The number of liters of water in the tank one minute after the hose was turned on", "added the rate to the starting amount"],
              ["The number of liters the tank can hold when it is full", "read the number as the tank's capacity"]] }; },
      ])();
      const rateQ = r.next() < 0.7;
      const right = rateQ ? C.kRight : C.cRight;
      const wrongs = [...C.pool, rateQ ? [C.cRight, "matched the other number in the equation"] : [C.kRight, "matched the number that multiplies the variable"]];
      return { stem: `${C.ctx} ${ask(String(rateQ ? C.k : C.c))}`, ...tmcq(right, wrongs),
        expl: rateQ ? `${m(C.k)} multiplies the variable, which counts periods, so it is the amount added in each period. ${m(C.c)} is added once: it is the starting amount.`
          : `${m(C.c)} is added once, no matter how many periods pass, so it is the starting amount. ${m(C.k)} multiplies the variable, so it is the amount added in each period.`,
        steps: ["Identify what the variable counts", rateQ ? "Read a coefficient as an amount per one unit of the variable" : "A constant added once is the starting amount"] };
    }
    const C = r.pick([
      () => { const p = r.pick([2.5, 3, 3.5, 4, 4.5]), x = r.int(15, 60) * 10, fixed = r.int(8, 30) * 50, P = Math.round(p * x - fixed);
        if (P <= 0) return null;
        const pt = p.toFixed(2), termQ = r.next() < 0.6;
        return { ctx: `A bakery works out its weekly profit by taking the money it receives from bread sales and subtracting its fixed weekly expenses, all in dollars. For one week, the equation ${m(`${numT(P)} = ${pt}x - ${numT(fixed)}`)} describes this, where ${m("x")} is the number of loaves the bakery sold that week.`,
          x: termQ ? `${pt}x` : pt,
          right: termQ ? "The money, in dollars, the bakery received from selling $x$ loaves" : "The price, in dollars, of one loaf of bread",
          wrongs: termQ ? [["The money, in dollars, the bakery received for each loaf", "read the term as a per-item amount"],
            ["The cost, in dollars, of baking each loaf", "read the term as a cost per item"],
            ["The cost, in dollars, of baking $x$ loaves", "read the term as a cost, not money received"],
            ["The bakery's profit, in dollars, from selling $x$ loaves", "read the term as the profit"],
            ["The number of loaves the bakery must sell to cover its expenses", "read the term as a count"]]
            : [["The money, in dollars, the bakery received from selling $x$ loaves", "read the coefficient as the whole term"],
              ["The cost, in dollars, of baking one loaf", "read the price as a cost"],
              ["The bakery's profit, in dollars, on each loaf", "subtracted the expenses per loaf"],
              ["The number of loaves sold each day", "read the coefficient as a count"],
              ["The bakery's fixed expenses, in dollars, for each loaf", "matched the subtracted amount"]],
          expl: termQ ? `${pt} is the price of one loaf and ${m("x")} is the number sold, so ${m(`${pt}x`)} is the money received from all ${m("x")} loaves. The fixed expenses are subtracted separately.`
            : `${m(`${pt}x`)} is the money received from ${m("x")} loaves, so ${pt} is the money received for one loaf: its price.`,
          steps: ["Separate the per-item factor from the count", "A price times a number sold is the money received"] }; },
      () => { const h0 = r.int(6, 20), g = r.pick([1.5, 2, 2.5, 3, 3.5]), n = 2 * r.int(2, 6), target = h0 + g * n;
        return { ctx: `A sunflower was ${h0} inches tall when it was moved to a garden bed. The equation ${m(`${target} = ${h0} + ${g}n`)} can be used to find the number of weeks, ${m("n")}, after the move when the sunflower reached a height of ${target} inches.`,
          x: String(g), right: "The average number of inches the sunflower grew each week",
          wrongs: [["The number of weeks it took the sunflower to double its height", "read the coefficient as a time"],
            ["The height, in inches, of the sunflower when it was moved", "matched the other constant"],
            ["The average number of weeks it took the sunflower to grow 1 inch", "inverted the rate"],
            ["The total number of inches the sunflower grew after the move", "read the coefficient as a total"],
            ["The height, in inches, of the sunflower one week after the move", "added the starting height to the coefficient"]],
          expl: `${g} multiplies ${m("n")}, the number of weeks, so it is the growth per week in inches. ${h0} is the height at the move.`,
          steps: ["Match each term to its variable", "A coefficient of a time variable is a rate per unit of time"] }; },
      () => { const F = r.pick([16, 18, 20, 24]), u = r.pick([1.5, 2, 2.5]), h = 2 * r.int(1, Math.floor((F - 2) / (2 * u))), R = F - u * h;
        if (R <= 0) return null;
        return { ctx: `A delivery van's fuel tank held ${F} gallons at the start of a shift, and the van uses fuel at a steady rate while it is driven. The equation ${m(`${R} = ${F} - ${u}h`)} can be used to find the number of hours, ${m("h")}, the van was driven when ${R} gallons of fuel were left.`,
          x: String(u), right: "The number of gallons of fuel the van uses for each hour it is driven",
          wrongs: [["The number of gallons of fuel left in the tank", "read the coefficient as the amount left"],
            ["The number of gallons in the tank at the start of the shift", "matched the other constant"],
            ["The number of hours the van can be driven on 1 gallon of fuel", "inverted the rate"],
            ["The total number of gallons of fuel used during the shift", "read the coefficient as a total"],
            ["The number of hours in the shift", "read the coefficient as a time"]],
          expl: `${u} multiplies ${m("h")}, the hours driven, and the product is subtracted from the starting fuel, so ${u} is the fuel used per hour of driving.`,
          steps: ["Match each term to its variable", "A coefficient of a time variable is a rate per unit of time"] }; },
    ])();
    if (!C) return this.gen(r, d);
    return { stem: `${C.ctx} ${ask(C.x)}`, ...tmcq(C.right, C.wrongs), expl: C.expl,
      steps: C.steps || ["Identify what the variable counts", "Read the coefficient as a rate"] };
  },
},
{
  id: "H.lin1.const-solutions-spr", skill: "H.lin1", fmt: "spr", diffs: ["E", "M", "H"],
  tags: ["number-of-solutions", "constant"],
  gen(r, d) {
    if (d === "E") {                       // a x + b = a x + k  (infinitely many)
      const a = r.int(2, 9), b = r.nonzero(-30, 30);
      return { stem: `${m(`${a}x ${sg(b)} = ${a}x + k`)}<br>For one value of the constant ${m("k")}, every real number ${m("x")} is a solution of this equation. What is that value of ${m("k")}?`,
        accepted: [String(b)], value: b,
        expl: `Infinitely many solutions means the two sides are identical, so the constants must match: ${m(`k = ${b}`)}.`,
        steps: ["Compare the x-coefficients (they already match)", "Match the constants"] };
    }
    if (d === "M") {                       // a x + c = k(x + d)  (infinitely many), c = a*d
      const a = r.int(2, 9), dd = r.nonzero(-9, 9), c = a * dd;
      return { stem: `${m(`${coef(a)} ${sg(c)} = k(x ${sg(dd)})`)}<br>For one value of the constant ${m("k")}, every real number ${m("x")} is a solution of this equation. What is that value of ${m("k")}?`,
        accepted: [String(a)], value: a,
        expl: `Distribute the right side. For the sides to be identical the x-coefficients must match (${m(`k = ${a}`)}) and the constants must match (${m(`${a}(${dd}) = ${c}`)}, which they do).`,
        steps: ["Distribute on the right side", "Set the x-coefficients equal", "Check the constants also match"] };
    }
    const mm = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 14, 15]), c = r.int(2, 30), e = r.nonzero(-90, 90);   // -c x + m p x = e
    if (c % mm === 0) return this.gen(r, d);   // never fall back to the one-glance M form at H
    const p = fr(c, mm);
    return { stem: `${m(`-${c}x + ${mm}px = ${e}`)}<br>For a certain constant ${m("p")}, this equation has no solution for ${m("x")}. What is the value of ${m("p")}?`,
      accepted: [fstr(p)], value: p[0] / p[1],
      expl: `Factor the left side: ${m(`(${mm}p - ${c})x = ${e}`)}. With ${m(`${e} \\ne 0`)}, there is no solution exactly when the coefficient of ${m("x")} is 0: ${m(`${mm}p = ${c}`)}, so ${m(`p = ${ftex(p)}`)}.`,
      steps: ["Factor x out of the x-terms", "No solution means the x-coefficient is 0 but the constant is not", "Solve for p"] };
  },
},
];

/* ================================= H.B (H.linf) ================================= */
// s = gridline step; j = rate as a multiple of s; i = starting value as a multiple of s (even, so it sits on a labeled line)
const LIN_CTX = [
  // intro: sentences that define the function, its input and the units. i = start multiples; when the start is 0
  // the "value at 0" question is not asked (its answer would be a trivial 0).
  { xl: "Time (minutes)", yl: "Distance (meters)", rate: "meters per minute", xw: "minutes", sym: "d", arg: "t", s: [30, 40, 45, 50], j: [1, 2], i: [0, 1, 2], xmax: 8,
    intro: [`A hiker walks away from a trailhead at a constant speed. The graph shows $d(t)$, the hiker's distance from the trailhead, in meters, $t$ minutes after a timer was started.`,
      `The graph shows the distance $d(t)$, in meters, between a hiker and a trailhead $t$ minutes after the hiker's watch was started. The hiker walks away from the trailhead at a steady pace.`] },
  { xl: "Pressure (atmospheres)", yl: "Temperature (kelvins)", rate: "kelvins per atmosphere", xw: "atmospheres", sym: "T", arg: "p", s: [20, 25, 40, 50], j: [2], i: [2, 4], xmax: 6,
    intro: [`For a sealed sample of gas, the graph shows the estimated temperature $T(p)$, in kelvins, when the pressure of the gas is $p$ atmospheres.`,
      `A lab model estimates the temperature $T(p)$, in kelvins, of a gas sample at a pressure of $p$ atmospheres. The graph of the model is shown.`] },
  { xl: "Time (minutes)", yl: "Height (inches)", rate: "inches per minute", xw: "minutes", sym: "h", arg: "t", s: [1], j: [-1, -2], i: [12, 14, 16, 18], xmax: 8,
    intro: [`Water drains from a tank at a constant rate. The graph shows $h(t)$, the height of the water in the tank, in inches, $t$ minutes after the water began to drain.`,
      `The graph shows the height $h(t)$, in inches, of the water left in a draining tank $t$ minutes after the drain was opened.`] },
  { xl: "Time (seconds)", yl: "Candy bars wrapped", rate: "candy bars per second", xw: "seconds", sym: "n", arg: "t", s: [20, 25, 30, 40], j: [1, 2], i: [0, 1, 2], xmax: 8,
    intro: [`A machine wraps candy bars at a constant rate. The graph shows $n(t)$, the total number of candy bars wrapped during a shift, $t$ seconds after an inspector started a stopwatch.`,
      `During a shift, an inspector starts a stopwatch while a wrapping machine is running. The graph shows the total number of candy bars wrapped during the shift, $n(t)$, $t$ seconds after the stopwatch started.`] },
  { xl: "Time (hours)", yl: "Battery charge (percent)", rate: "percent per hour", xw: "hours", sym: "B", arg: "t", s: [10], j: [-1], i: [8, 9], xmax: 8,
    intro: [`A phone is unplugged and then used steadily. The graph shows $B(t)$, the charge left in its battery, as a percent of a full charge, $t$ hours after it was unplugged.`,
      `The graph shows the battery charge $B(t)$, in percent, of a tablet $t$ hours after it was taken off its charger and used at a steady rate.`] },
  { xl: "Time (days)", yl: "Height (centimeters)", rate: "centimeters per day", xw: "days", sym: "H", arg: "d", s: [5, 10], j: [1, 2, 3], i: [1, 2, 3, 4], xmax: 8,
    intro: [`A bamboo shoot grows at a constant rate. The graph shows its height $H(d)$, in centimeters, $d$ days after a gardener first measured it.`,
      `The graph shows the height $H(d)$, in centimeters, of a fast-growing plant $d$ days after the start of an experiment. The plant grew at a constant rate.`] },
];
// draw a LIN_CTX model: grid every s, labels every 2s when the axis would hold > 10 labels
function linCtx(r, C) {
  const s = r.pick(C.s), mm = s * r.pick(C.j), b = s * r.pick(C.i), xmax = C.xmax;
  const top = Math.max(mm * xmax + b, b) + s * (Math.max(mm * xmax + b, b) / s > 10 ? 2 : 1);
  if (top / s > 20) return linCtx(r, C);   // more than 20 gridlines: under 6 px apart on a phone
  // label step = what ctxGraph will actually draw (it thins past 12 labels), so the read targets below are really labeled
  const yl = s * [1, 2, 4, 5, 10].find((k) => top / (s * k) <= 10);
  // unlabeled gridlines must step by a round amount (10, 20, 25, 50), never 30/40/45: re-pick until they do
  const round = (v) => [1, 2, 2.5, 5].includes(v / 10 ** Math.floor(Math.log10(v) + 1e-9));
  if (yl !== s && !round(s)) return linCtx(r, C);
  const val = (k) => mm * k + b;
  // inputs whose value is on the window and on a labeled gridline
  const ks = []; for (let k = 1; k < xmax; k++) if (val(k) > 0 && val(k) <= top && val(k) % yl === 0) ks.push(k);
  return { s, mm, b, xmax, top, yl, ks, val };
}
const linFig = (C, L, ry = []) => ctxGraph({ xmin: 0, xmax: L.xmax, ymin: 0, ymax: L.top, xstep: 1, ystep: L.s, xlab: L.xmax > 8 ? 2 : 1, ylab: L.yl,
  xlabel: C.xl, ylabel: C.yl, fn: (x) => L.mm * x + L.b, read: { y: ry } });

export const H_LINF = [
{
  id: "H.linf.table-rule", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"],
  tags: ["table", "function-notation", "equation-from-table"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h", "k"]);
    const a = d === "E" ? r.nonzero(-6, 6) : r.nonzero(-9, 9);
    const dx = d === "E" ? 1 : r.pick([2, 3, 4]);
    const x0 = d === "E" ? 0 : r.int(-4, 4);
    const b = r.int(-20, 40);
    const xs = [x0, x0 + dx, x0 + 2 * dx], ys = xs.map((x) => a * x + b);
    const tbl = dataTable([m("x"), m(`${f}(x)`)], xs.map((x, i) => [m(x), m(ys[i])]));
    const right = m(`${f}(x) = ${lin(a, b)}`);
    const wrongs = [
      [m(`${f}(x) = ${lin(b, a)}`), "swapped the slope and the intercept"],
      [m(`${f}(x) = ${lin(-a, b)}`), "sign error on the slope"],
      [m(`${f}(x) = ${lin(a * dx, b)}`), "used the change in the outputs without dividing by the change in the inputs"],
      [m(`${f}(x) = ${lin(a, ys[0])}`), "used the first output as the intercept"],
      [m(`${f}(x) = ${lin(a, b + a)}`), "added the slope to the intercept"],
      [m(`${f}(x) = ${lin(a, b - x0)}`), "subtracted the starting x-value instead of adding it"],
      [m(`${f}(x) = ${lin(-a, -b)}`), "changed both signs"],
      [m(`${f}(x) = ${lin(a + 1 === 0 ? a - 1 : a + 1, b)}`), "miscounted the change in the outputs (slope off by one)"],
    ];
    const pre = [
      `The table lists three inputs ${m("x")} of a linear function ${m(f)} with the matching outputs ${m(`${f}(x)`)}.`,
      `Three input-output pairs of the linear function ${m(f)} appear in the table.`,
      `For the linear function ${m(f)}, the values of ${m("x")} in the table increase by ${dx} at a time.`,
      `The table shows values of a linear function ${m(f)} for three inputs, starting at ${m(`x = ${x0}`)}.`,
    ];
    const askQ = [
      `Which equation defines ${m(f)}?`,
      `Which of the following equations defines ${m(f)}?`,
      `Which equation represents ${m(f)}?`,
      `Which of the following could define ${m(f)}?`,
    ];
    return { passage: tbl, stem: `${pre[r.int(0, pre.length - 1)]} ${askQ[r.int(0, askQ.length - 1)]}`,
      ...tmcq(right, wrongs),
      expl: `Slope ${m(`= \\frac{${ys[1]} - (${ys[0]})}{${x0 + dx} - (${x0})} = \\frac{${ys[1] - ys[0]}}{${dx}} = ${a}`)}. Then ${m(`${ys[0]} = ${a}(${x0}) + b`)}, so ${m(`b = ${b}`)}.`,
      steps: ["Compute the slope from two rows (change in outputs ÷ change in inputs)", "Substitute one row to find the intercept", "Write the equation"] };
  },
},
{
  id: "H.linf.table-const", skill: "H.linf", fmt: "mcq", diffs: ["M", "H"],
  tags: ["table", "intercept", "function-notation"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]);
    const a = r.nonzero(-9, 9), b = r.nonzero(-40, 40), x0 = r.int(1, 4), dx = r.pick([1, 2, 3]);
    const xs = [0, 1, 2, 3].map((i) => x0 + i * dx), ys = xs.map((x) => a * x + b);
    const tbl = dataTable([m("x"), m(`${f}(x)`)], xs.map((x, i) => [m(x), m(ys[i])]));
    if (d === "M") {
      const right = b;
      const cands = [[ys[0], "used the first output as the intercept"], [a, "gave the slope instead of the intercept"],
        [a * x0, "forgot to subtract the slope times the input"], [b + a, "added the slope to the intercept"],
        [b - a, "subtracted the slope from the intercept"], [-b, "sign error on the intercept"],
        [ys[1] - ys[0], "gave the change in the outputs"], [xs[3], "gave the last input"]];
      const pre = [
        `Four inputs of the function ${m(f)} and the matching outputs are listed in the table.`,
        `In the table, each input is ${dx} more than the one before it, and each output is the value of ${m(f)} at that input.`,
        `The table lists outputs of the linear function ${m(f)} for inputs starting at ${m(`x = ${x0}`)}.`,
      ];
      const q = [
        `The function can be written as ${m(`${f}(x) = mx + b`)}, where ${m("m")} and ${m("b")} are constants. What is the value of ${m("b")}?`,
        `The function is defined by ${m(`${f}(x) = mx + b`)}, where ${m("m")} and ${m("b")} are constants. What is the value of ${m("b")}?`,
      ];
      return { passage: tbl, stem: `${pre[r.int(0, pre.length - 1)]} ${q[r.int(0, q.length - 1)]}`,
        ...nmcq(right, cands),
        expl: `The outputs change by ${m(`\\frac{${ys[1] - ys[0]}}{${dx}} = ${a}`)} for each 1-unit increase in ${m("x")}, so ${m(`m = ${a}`)}. Then ${m(`b = ${ys[0]} ${sg(-a)}(${x0}) = ${b}`)}.`,
        steps: ["Find the slope from two rows", "Substitute one row into f(x) = mx + b", "Solve for b"], value: right };
    }
    const right = a - b;
    const cands = [[b - a, "subtracted in the wrong order"], [a + b, "added instead of subtracting"], [a, "gave the slope only"],
      [b, "gave the intercept only"], [ys[0], "used the first output"], [ys[3] - ys[0], "gave the change in the outputs"],
      [-right, "sign error"], [a * b, "multiplied the slope and the intercept"]];
    const preH = [
      `Four inputs of the function ${m(f)} and the matching outputs are listed in the table.`,
      `In the table, each input is ${dx} more than the one before it, and each output is the value of ${m(f)} at that input.`,
      `The table gives some values of the function ${m(f)}; the inputs begin at ${m(`x = ${x0}`)}.`,
    ];
    const qH = [
      `The function is defined by ${m(`${f}(x) = ax + b`)}, where ${m("a")} and ${m("b")} are constants. What is the value of ${m("a - b")}?`,
      `The function can be written as ${m(`${f}(x) = ax + b`)}, where ${m("a")} and ${m("b")} are constants. What is the value of ${m("a - b")}?`,
    ];
    return { passage: tbl,
      stem: `${preH[r.int(0, preH.length - 1)]} ${qH[r.int(0, qH.length - 1)]}`,
      ...nmcq(right, cands),
      expl: `${m(`a = \\frac{${ys[1]} - (${ys[0]})}{${dx}} = ${a}`)} and ${m(`b = ${ys[0]} ${sg(-a)}(${x0}) = ${b}`)}, so ${m(`a - b = ${a} - (${b}) = ${a - b}`)}.`,
      steps: ["Find the slope a from two rows", "Find b by substituting a row", "Subtract"], value: right };
  },
},
{
  id: "H.linf.table-value", skill: "H.linf", fmt: "spr", diffs: ["M", "H"],
  tags: ["table", "linear-model", "evaluate"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]);
    const a = r.nonzero(-8, 9), b = r.nonzero(-30, 40);
    if (d === "M") {                        // two rows, ask a value outside the table
      const x1 = r.int(-3, 2), x2 = x1 + r.pick([2, 3, 4]), x3 = x2 + (x2 - x1) * r.pick([1, 2]);
      const rows = [[x1, a * x1 + b], [x2, a * x2 + b]];
      const v = a * x3 + b;
      return { passage: dataTable([m("x"), m(`${f}(x)`)], rows.map(([x, y]) => [m(x), m(y)])),
        stem: `The table gives two inputs of a linear function ${m(f)} and the outputs ${m(`${f}(x)`)} that go with them. Find ${m(`${f}(${x3})`)}.`,
        accepted: [String(v)], value: v,
        expl: `The outputs change by ${m(a * (x2 - x1))} when ${m("x")} increases by ${m(x2 - x1)}, so the slope is ${m(a)} and ${m(`b = ${rows[0][1]} ${sg(-a)}(${x1}) = ${b}`)}. Then ${m(`${f}(${x3}) = ${a}(${x3}) ${sg(b)} = ${v}`)}.`,
        steps: ["Find the rate of change from the two rows", "Write the rule", "Evaluate at the new input"] };
    }
    const x1 = r.int(0, 3), x2 = x1 + r.pick([2, 3, 4]);   // ask for the input giving a stated output
    const rows = [[x1, a * x1 + b], [x2, a * x2 + b]];
    const xk = x2 + (x2 - x1) * r.pick([1, 2, -2, -3]), k = a * xk + b;   // never a row of the table (its output would be given)
    return { passage: dataTable([m("x"), m(`${f}(x)`)], rows.map(([x, y]) => [m(x), m(y)])),
      stem: `The table gives two inputs of a linear function ${m(f)} and the outputs ${m(`${f}(x)`)} that go with them. Which input ${m("x")} gives ${m(`${f}(x) = ${k}`)}?`,
      accepted: [String(xk)], value: xk,
      expl: `Slope ${m(`= \\frac{${rows[1][1]} - (${rows[0][1]})}{${x2 - x1}} = ${a}`)}, and ${m(`b = ${b}`)}. Solve ${m(`${coef(a)} ${sg(b)} = ${k}`)}: ${m(`x = ${xk}`)}.`,
      steps: ["Find the slope from the table", "Write the rule", "Solve f(x) = k for x"] };
  },
},
{
  id: "H.linf.table-match", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"],
  tags: ["table", "table-of-values", "function-notation"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]);
    const a = d === "E" ? r.pick([2, 3, 4, 5, 6, 7]) : r.pick([-5, -4, -3, 4, 5, 7, 9]), b = d === "E" ? r.int(-9, 12) : r.int(-20, 20);
    const xs = [-1, 0, 1], ys = xs.map((x) => a * x + b);
    const show = (vals, head) => `${m("x")}: ${m(xs.join(",\\ "))}<br>${m(`${head}(x)`)}: ${m(vals.join(",\\ "))}`;
    const right = show(ys, f);
    const wrongs = [
      [show([ys[0], ys[1], ys[2] + 1], f), "one table entry is off by one"],
      [show(ys.map((y) => -y), f), "used the opposites of the outputs"],
      [show([a + b, b, b - a], f), "reversed the order of the outputs"],
      [show(xs.map((x) => x * b + a), f), "swapped the slope and the intercept"],
      [show(xs.map((x) => a * x + b + a), f), "added the slope to every output"],
      [show([b, b + a, b + 2 * a].reverse(), f), "evaluated at x = 0, 1, 2 and listed the outputs in reverse"],
    ];
    return { stem: `${m(`${f}(x) = ${lin(a, b)}`)}<br>Which table correctly lists the outputs of ${m(f)} for the inputs shown?`,
      ...tmcq(right, wrongs.filter(([t]) => t !== right)),
      expl: `Substitute ${m("x = -1, 0, 1")}: ${[-1, 0, 1].map((x, i) => m(`${a}(${x})${b ? " " + sg(b) : ""} = ${ys[i]}`)).join(", ")}.`,
      steps: ["Substitute each x-value into the rule", "Match every row, not just the middle one"] };
  },
},
{
  id: "H.linf.graph-context", skill: "H.linf", fmt: "mcq", diffs: ["E", "M", "H"],
  tags: ["graph", "context", "linear-model"],
  gen(r, d) {
    const C = r.pick(LIN_CTX), L = linCtx(r, C), { mm, b, xmax } = L;
    const bLab = b % L.yl === 0, startOk = b !== 0 && bLab;   // a start of 0 makes "value at 0" a trivial 0; an off-label start can't be read
    if (!L.ks.length || (d === "H" && !bLab) || (d === "M" && (bLab ? 1 : 0) + L.ks.length < 2)) return this.gen(r, d);
    const k = r.pick(L.ks), v = L.val(k);
    const what = d === "E" ? "value" : d === "H" ? "eq" : startOk && r.next() < 0.5 ? "start" : "rate";
    const fig = linFig(C, L, what === "value" ? [v] : what === "start" ? [b] : []);
    const intro = r.pick(C.intro);
    if (d === "E") {
      const cands = [[mm * k, "forgot the starting value"], [v + mm, "counted one unit too many"], [v - mm, "counted one unit too few"],
        [b, "read the starting value"], [mm, "gave the rate instead of the value"], [k, "gave the input instead of the output"],
        [v + L.s, "misread the scale"]];
      return { passage: fig, stem: `${intro} According to the graph, what is the value of ${m(`${C.sym}(${k})`)}?`,
        ...mcq(m(v), distract(v, cands).map(([u, w]) => [m(u), w])),
        expl: `Go from ${m(`${C.arg} = ${k}`)} on the horizontal axis up to the line and across to the vertical axis: ${m(`${C.sym}(${k}) = ${v}`)}.`,
        steps: ["Find the input on the horizontal axis", "Move to the line, then to the vertical axis", "Read the value with the axis scale"], value: v };
    }
    if (d === "M") {
      if (what === "rate") {
        const cands = [[mm, "gave the value at the last labeled input"], [b, "read the starting value"], [Math.round(mm / 2), "used half the change"],
          [mm + L.s, "misread the scale"], [xmax, "gave the maximum input"], [mm * xmax + b, "gave the last output"], [1, "assumed a 1-unit-per-step rate"]];
        return { passage: fig, stem: `${intro} According to the graph, what is the rate of change, in ${C.rate}, of ${m(C.sym)} with respect to ${m(C.arg)}?`,
          ...mcq(m(mm), distract(mm, cands).map(([u, w]) => [m(u), w])),
          expl: `The line rises (or falls) by ${m(Math.abs(mm))} for each increase of 1 in ${m(C.arg)}, so the rate of change is ${m(mm)} ${C.rate}.`,
          steps: ["Pick two points on the line", "Divide the change in the output by the change in the input"], value: mm };
      }
      const cands = [[mm, "gave the rate instead of the starting value"], [b + mm, "read the value after one unit"], [b - mm, "read the value one unit before the start"],
        [0, "assumed the graph starts at 0"], [Math.max(mm * xmax + b, b), "gave the largest value shown"], [b + L.s, "misread the scale"]];
      return { passage: fig, stem: `${intro} According to the graph, what was the value of ${m(C.sym)} when ${m(`${C.arg} = 0`)}?`,
        ...mcq(m(b), distract(b, cands).map(([u, w]) => [m(u), w])),
        expl: `At ${m(`${C.arg} = 0`)} the line meets the vertical axis at ${m(b)}.`,
        steps: ["Find where the horizontal axis is 0", "Read the height of the line there"], value: b };
    }
    const right = m(`${C.sym} = ${lin(mm, b, C.arg)}`);
    const cands = [[m(`${C.sym} = ${lin(b === 0 ? 1 : b, mm, C.arg)}`), "swapped the rate and the starting value"],
      [m(`${C.sym} = ${lin(-mm, b, C.arg)}`), "sign error on the rate"], [m(`${C.sym} = ${lin(mm, -b, C.arg)}`), "sign error on the starting value"],
      [m(`${C.sym} = ${lin(mm, 0, C.arg)}`), "dropped the starting value"], [m(`${C.sym} = ${lin(mm + 1, b, C.arg)}`), "misread the rate"],
      [m(`${C.sym} = ${lin(mm * xmax + b, 0, C.arg)}`), "used the last value as the rate"]];
    return { passage: fig, stem: `${intro} Which equation could represent the relationship shown in the graph?`,
      ...mcq(right, distract(right, cands, (z) => z).map(([u, w]) => [u, w])),
      expl: `The line meets the vertical axis at ${m(b)} and changes by ${m(mm)} for each increase of 1 in ${m(C.arg)}, so ${right}.`,
      steps: ["Read the vertical-axis intercept", "Read the rate from the slope of the line", "Write y = (rate)x + (start)"], value: right };
  },
},
{
  id: "H.linf.graph-context-spr", skill: "H.linf", fmt: "spr", diffs: ["E", "M"],
  tags: ["graph", "context", "linear-model"],
  gen(r, d) {
    const C = r.pick(LIN_CTX), L = linCtx(r, C), { mm, b, xmax } = L;
    const bLab = b % L.yl === 0, startOk = b !== 0 && bLab;   // no "value at 0" question when it is a trivial 0 or off a labeled line
    if (!L.ks.length || (d === "M" && (bLab ? 1 : 0) + L.ks.length < 2)) return this.gen(r, d);
    // M: the value at an input that is NOT on the vertical axis is the E task, so M asks the start or the rate
    const what = d === "E" ? "value" : startOk && r.next() < 0.5 ? "start" : "rate";
    const k = r.pick(L.ks), v = L.val(k);
    const fig = linFig(C, L, what === "value" ? [v] : what === "start" ? [b] : []);
    const introS = r.pick(C.intro);
    if (what === "value") {
      return { passage: fig, stem: `${introS} According to the graph, what is the value of ${m(`${C.sym}(${k})`)}?`,
        accepted: [String(v)], value: v,
        expl: `At ${m(`${C.arg} = ${k}`)} the line is at ${m(v)} on the vertical axis.`,
        steps: ["Find the input on the horizontal axis", "Move to the line", "Read the output on the vertical axis"] };
    }
    if (what === "rate") {
      return { passage: fig, stem: `${introS} What is the rate of change, in ${C.rate}, of ${m(C.sym)} with respect to ${m(C.arg)}?`,
        accepted: [String(mm)], value: mm,
        expl: `Each increase of 1 in ${m(C.arg)} changes ${m(C.sym)} by ${m(mm)}.`,
        steps: ["Pick two points on the line", "Change in output ÷ change in input"] };
    }
    return { passage: fig, stem: `${introS} What is the value of ${m(C.sym)} when ${m(`${C.arg} = 0`)}?`,
      accepted: [String(b)], value: b,
      expl: `The line meets the vertical axis at ${m(b)}, so ${m(`${C.sym}(0) = ${b}`)}.`,
      steps: ["Locate x = 0", "Read the height of the line there"] };
  },
},
{
  id: "H.linf.intercept-slope", skill: "H.linf", fmt: "mcq", diffs: ["E", "M", "H"],
  tags: ["intercept", "slope", "function-rule"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]);
    if (d === "E") {
      const [p, q] = r.pick([[1, 1], [1, 2], [1, 4], [1, 10], [2, 3], [3, 4]]), b = r.nonzero(-9, 9);
      const rule = q === 1 ? m(`${f}(x) = ${lin(p, b)}`) : m(`${f}(x) = ${ftex(fr(p, q))}x ${sg(b)}`);
      const val = b;
      const right = `(0, ${val})`;
      const cands = [[`(${val}, 0)`, "swapped the coordinates of the intercept"], [`(0, ${ftex(fr(p, q))})`, "used the slope as the y-value"],
        [`(${ftex(fr(p, q))}, 0)`, "used the slope as the x-value"], [`(0, ${-val})`, "sign error"], [`(${-val}, 0)`, "sign error and swapped the coordinates"],
        [`(0, ${val + 1})`, "arithmetic slip"]];
      const wrong = distract(right, cands, (z) => z);
      return { stem: `${rule}<br>What is the ${m("y")}-intercept of the graph of ${m(`y = ${f}(x)`)} in the ${m("xy")}-plane?`,
        ...mcq(m(right), wrong.map(([u, w]) => [m(u), w])),
        expl: `The y-intercept is the output when ${m("x = 0")}: ${m(`${f}(0) = ${val}`)}, so the point is ${m(`(0, ${val})`)}.`,
        steps: ["Substitute x = 0", "Write the intercept as an ordered pair"], value: m(right) };
    }
    if (d === "M") {
      const a = r.nonzero(-9, 9), b = r.nonzero(-40, 40);
      const xi = fr(-b, a);                                    // x-intercept
      if (xi[1] !== 1) return this.gen(r, d);
      const v = xi[0] + b;
      const cands = [[xi[0] - b, "sign error on the y-intercept"], [-xi[0] - b, "sign errors on both intercepts"], [b, "forgot the x-intercept"],
        [xi[0], "gave the x-intercept only"], [-(xi[0]) + b, "sign error on the x-intercept"], [xi[0] * b, "multiplied instead of adding"],
        [a + b, "used the slope instead of the x-intercept"]];
      return { stem: `${m(`${f}(x) = ${lin(a, b)}`)}<br>When ${m(`y = ${f}(x)`)} is graphed in the ${m("xy")}-plane, it crosses the ${m("x")}-axis at ${m(`(a, 0)`)} and the ${m("y")}-axis at ${m(`(0, b)`)}. What is ${m("a + b")}?`,
        ...mcq(m(v), distract(v, cands).map(([u, w]) => [m(u), w])),
        expl: `The y-intercept is ${m(b)}. Set ${m(`${f}(x) = 0`)}: ${m(`${coef(a)} ${sg(b)} = 0`)}, so ${m(`a = ${xi[0]}`)} and ${m(`a + b = ${v}`)}.`,
        steps: ["Read b from the rule", "Solve f(x) = 0 for the x-intercept", "Add"], value: v };
    }
    // H: slope from the two intercepts, or the x-intercept of a fractional-slope rule
    const xi = r.nonzero(-12, 12), yi = r.nonzero(-30, 30);
    const sl = fr(-yi, xi);
    const right = m(ftex(sl));
    const cands = [[m(ftex(fr(yi, xi))), "sign error on the slope"], [m(ftex(fr(-xi, yi))), "used the reciprocal"], [m(ftex(fr(xi, yi))), "used the reciprocal with a sign error"],
      [m(String(yi)), "used the y-intercept as the slope"], [m(String(xi)), "used the x-intercept as the slope"], [m(ftex(fr(yi, -xi))), "divided the intercepts the wrong way round"],
      [m(ftex(fr(-1, 1))), "assumed a slope of -1"]];
    const wrong = distract(right, cands, (z) => z);
    if (wrong.length < 3) return this.gen(r, d);
    return { stem: `Line ${m("t")} in the ${m("xy")}-plane has an ${m("x")}-intercept of ${m(`(${xi}, 0)`)} and a ${m("y")}-intercept of ${m(`(0, ${yi})`)}. What is the slope of line ${m("t")}?`,
      ...mcq(right, wrong.map(([u, w]) => [u, w])),
      expl: `Slope ${m(`= \\frac{${yi} - 0}{0 - (${xi})} = ${ftex(sl)}`)}.`,
      steps: ["Use the two intercepts as two points", "Change in y ÷ change in x"], value: right };
  },
},
{
  id: "H.linf.intercept-slope-spr", skill: "H.linf", fmt: "spr", diffs: ["M", "H"],
  tags: ["intercept", "slope", "parallel"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]);
    const a = r.nonzero(-9, 9), b = r.nonzero(-40, 40);
    if (d === "M" && r.next() < 0.5) {          // slope of a parallel line
      return { stem: `${m(`${f}(x) = ${lin(a, b)}`)}<br>In the ${m("xy")}-plane, line ${m("j")} never meets the graph of ${m(`y = ${f}(x)`)}. What is the slope of line ${m("j")}?`,
        accepted: [String(a)], value: a,
        expl: `Parallel lines have equal slopes, so the slope of line ${m("j")} is the slope of ${m(f)}, which is ${m(a)}.`,
        steps: ["Read the slope from the rule", "Parallel lines share the slope"] };
    }
    if (d === "M") {                             // x-coordinate of the x-intercept from slope and y-intercept
      const m0 = r.nonzero(-9, 9); let yi = r.nonzero(-60, 60) * m0;
      if (yi === 0) yi = m0;
      const xi = -yi / m0;
      return { stem: `Line ${m("k")} in the ${m("xy")}-plane crosses the ${m("y")}-axis at ${m(`(0, ${yi})`)} and has slope ${m(m0)}. At what ${m("x")}-value does line ${m("k")} cross the ${m("x")}-axis?`,
        accepted: [String(xi)], value: xi,
        expl: `The line is ${m(`y = ${lin(m0, yi)}`)}. Set ${m("y = 0")}: ${m(`${coef(m0)} ${sg(yi)} = 0`)}, so ${m(`x = ${xi}`)}.`,
        steps: ["Write the rule from the slope and y-intercept", "Set y = 0", "Solve for x"] };
    }
    const [p, q] = r.pick([[2, 3], [3, 4], [2, 5], [5, 2], [3, 2], [4, 3]]), k = r.int(2, 9) * q;   // x-intercept integer
    const b2 = -p * k;                                  // f(x) = (p/q)x + b2 -> x-int at q*b2/(-p)?? recompute
    const sl = fr(p, q), xi = fr(-b2 * q, p);
    if (xi[1] !== 1 || Math.abs(xi[0]) > 99999) return this.gen(r, d);
    return { stem: `${m(`${f}(x) = ${ftex(sl)}x ${sg(b2)}`)}<br>What is the ${m("x")}-coordinate of the ${m("x")}-intercept of the graph of ${m(`y = ${f}(x)`)} in the ${m("xy")}-plane?`,
      accepted: [String(xi[0])], value: xi[0],
      expl: `Set ${m(`${f}(x) = 0`)}: ${m(`${ftex(sl)}x ${sg(b2)} = 0`)}. Multiply by ${q} if needed and solve: ${m(`x = ${xi[0]}`)}.`,
      steps: ["Set the output equal to 0", "Clear the fraction by multiplying both sides", "Solve for x"] };
  },
},
];

/* ================================= H.C (H.lin2) ================================= */
const sTex = (Fc, v = "x") => (Fc[1] === 1 ? coef(Fc[0], v) : `${ftex(Fc)}${v}`);
const sysTex = (e1, e2) => `$\\begin{aligned} ${e1} \\\\ ${e2} \\end{aligned}$`;
const COMBOS = [
  { a: "team caps", b: "water bottles", pa: "team cap", pb: "water bottle", unit: "a team fundraiser" },
  { a: "shares of stock A", b: "shares of stock B", pa: "share of stock A", pb: "share of stock B", unit: "a certain brokerage" },
  { a: "pounds of tangerines", b: "pounds of lemons", pa: "pound of tangerines", pb: "pound of lemons", unit: "a certain store" },
  { a: "wallflowers", b: "cornflowers", pa: "wallflower", pb: "cornflower", unit: "the Garden Store" },
];
// a grid step that divides the intercept and gives at most ~7 intervals, so the intercept lands on a labeled tick
const divStep = (v) => { for (const s of [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 20, 24, 30]) if (s >= v / 7 && v % s === 0) return s; return 1; };

export const H_LIN2 = [
{
  id: "H.lin2.line-eq", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M", "H"],
  tags: ["line-equation", "slope", "parallel-perpendicular"],
  gen(r, d) {
    const L = r.pick(["k", "t", "q", "s", "l"]);
    if (d === "E") {                                    // slope + y-intercept
      const [p, q] = r.pick([[1, 1], [2, 1], [3, 1], [4, 1], [-2, 1], [-3, 1], [1, 2], [3, 2], [1, 3], [2, 3], [1, 4], [3, 4]]);
      const F = fr(p, q), b = r.nonzero(-9, 9);
      const right = `y = ${sTex(F)} ${sg(b)}`;
      const wrongs = [
        [`y = ${sTex(fr(-p, q))} ${sg(b)}`, "sign error on the slope"],
        [`y = ${sTex(F)} ${sg(-b)}`, "sign error on the y-intercept"],
        [`y = ${sTex(fr(q, p))} ${sg(b)}`, "used the reciprocal of the slope"],
        [`y = ${sTex(fr(q, p))} ${sg(-b)}`, "used the reciprocal with a sign error"],
        [`y = ${sTex(fr(b))} ${sg(p)}`, "swapped the slope and the y-intercept"],
        [`y = ${sTex(fr(2 * p, q))} ${sg(b)}`, "doubled the slope"],
        [`y = ${sTex(F)} ${sg(p)}`, "used the slope as the y-intercept"],
      ];
      return { stem: `A line in the ${m("xy")}-plane has a slope of ${m(ftex(F))} and passes through the point ${m(`(0, ${b})`)}. Which equation represents this line?`,
        ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
        expl: `A line with slope ${m(ftex(F))} and y-intercept ${m(b)} is ${m(right)}.`,
        steps: ["Write y = (slope)x + (y-intercept)", "Substitute the slope and the point's y-value"] };
    }
    if (d === "M") {                                    // two points
      const a = r.nonzero(-7, 8), b = r.int(-20, 30), x1 = r.int(-4, 3), dx = r.pick([2, 3, 4]), x2 = x1 + dx;
      const y1 = a * x1 + b, y2 = a * x2 + b;
      const right = `y = ${lin(a, b)}`;
      const wrongs = [
        [`y = ${sTex(fr(1, a))} ${sg(b)}`, "used run over rise for the slope"],
        [`y = ${lin(-a, b)}`, "sign error on the slope"],
        [`y = ${lin(a, y1)}`, "used one of the given y-values as the intercept"],
        [`y = ${lin(a, -b)}`, "sign error on the intercept"],
        [`y = ${lin(a * dx, b)}`, "used the change in y without dividing by the change in x"],
        [`y = ${lin(b, a)}`, "swapped the slope and the intercept"],
        [`y = ${lin(a, y2)}`, "used the other y-value as the intercept"],
      ];
      return { stem: `Line ${m(L)} in the ${m("xy")}-plane contains both ${m(`(${x1}, ${y1})`)} and ${m(`(${x2}, ${y2})`)}. Which equation describes line ${m(L)}?`,
        ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
        expl: `Slope ${m(`= \\frac{${y2} - (${y1})}{${x2} - (${x1})} = ${a}`)}. Substitute ${m(`(${x1}, ${y1})`)}: ${m(`${y1} = ${a}(${x1}) + b`)}, so ${m(`b = ${b}`)} and ${m(right)}.`,
        steps: ["Compute the slope from the two points", "Substitute one point to find the intercept", "Write the equation"] };
    }
    const [p, q] = r.pick([[2, 1], [3, 1], [4, 1], [3, 2], [5, 2], [2, 3], [5, 3], [4, 3], [5, 4]]);
    const orig = fr(p, q), c0 = r.nonzero(-9, 9), c = r.nonzero(-12, 14);
    if (r.next() < 0.45) {                              // parallel through a point
      const right = `y = ${sTex(orig)} ${sg(c)}`;
      const wrongs = [
        [`y = ${sTex(fr(-q, p))} ${sg(c)}`, "used the perpendicular slope"],
        [`y = ${sTex(fr(-p, q))} ${sg(c)}`, "sign error on the slope"],
        [`y = ${sTex(fr(q, p))} ${sg(c)}`, "used the reciprocal of the slope"],
        [`y = ${sTex(orig)} ${sg(c0)}`, "used the other line's y-intercept"],
        [`y = ${sTex(orig)} ${sg(-c)}`, "sign error on the intercept"],
        [`y = ${sTex(orig)} ${sg(0)}`.replace("+ 0", ""), "dropped the intercept"],
      ];
      return { stem: `In the ${m("xy")}-plane, line ${m(L)} is defined by ${m(`y = ${sTex(orig)} ${sg(c0)}`)}. A second line, ${m("j")}, has the same steepness and direction as line ${m(L)} and meets the ${m("y")}-axis at ${m(`(0, ${c})`)}. Which equation describes line ${m("j")}?`,
        ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
        expl: `Parallel lines have equal slopes, so line ${m("j")} has slope ${m(ftex(orig))} and y-intercept ${m(c)}: ${m(right)}.`,
        steps: ["Parallel lines share the slope", "Use the given point as the y-intercept"] };
    }
    const perp = fr(-q, p);
    const right = `y = ${sTex(perp)} ${sg(c)}`;
    const wrongs = [
      [`y = ${sTex(orig)} ${sg(c)}`, "used the slope of the given line instead of the perpendicular slope"],
      [`y = ${sTex(fr(p, q))} ${sg(c)}`, "sign error taking the negative reciprocal"],
      [`y = ${sTex(fr(q, p))} ${sg(c)}`, "flipped without changing the sign"],
      [`y = ${sTex(fr(-2 * q, p))} ${sg(c)}`, "doubled the rise while taking the reciprocal"],
      [`y = ${sTex(perp)} ${sg(c0)}`, "used the other line's y-intercept"],
      [`y = ${sTex(perp)} ${sg(-c)}`, "sign error on the intercept"],
    ];
    return { stem: `In the ${m("xy")}-plane, line ${m(L)} is defined by ${m(`y = ${sTex(orig)} ${sg(c0)}`)}. A second line, ${m("j")}, meets line ${m(L)} at a right angle and crosses the ${m("y")}-axis at ${m(`(0, ${c})`)}. Which equation describes line ${m("j")}?`,
      ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
      expl: `The slope of line ${m(L)} is ${m(ftex(orig))}, so the perpendicular slope is the negative reciprocal ${m(ftex(perp))}. With y-intercept ${m(c)}, ${m(right)}.`,
      steps: ["Read the slope of the given line", "Take the negative reciprocal", "Write the line with the given y-intercept"] };
  },
},
{
  id: "H.lin2.how-much-more", skill: "H.lin2", fmt: "spr", diffs: ["M", "H"],
  tags: ["coefficients", "context", "difference"],
  gen(r, d) {
    if (d === "M") {                                    // decimal prices
      const C = r.pick([{ a: "topsoil", b: "crushed stone", ua: "cubic yards", ub: "tons" },
        { a: "sand", b: "river rock", ua: "cubic yards", ub: "tons" },
        { a: "gravel", b: "mulch", ua: "cubic yards", ub: "cubic yards" },
        { a: "seeds", b: "fertilizer", ua: "pounds", ub: "pounds" }]);
      const p1c = r.pick([125, 150, 175, 225, 245, 250, 275, 325]), dC = r.pick([25, 50, 75, 125, 150]);
      const p2c = p1c + dC, x0 = r.int(4, 30), y0 = r.int(2, 18), T = (p1c * x0 + p2c * y0) / 100;
      const p1 = p1c / 100, p2 = p2c / 100, diff = dC / 100;
      return { stem: `${m(`${fin(p1)}x + ${fin(p2)}y = ${fin(T)}`)}<br>A landscaper paid ${money(T)} for ${m("x")} ${C.ua} of ${C.a} and ${m("y")} ${C.ub} of ${C.b}, as described by the equation above. By how many dollars does the price of one ${C.ub.replace(/s$/, "")} of ${C.b} exceed the price of one ${C.ua.replace(/s$/, "")} of ${C.a}?`,
        accepted: acc2(diff, 100), value: diff,
        expl: `Each coefficient is the cost of one unit: ${num(p1)} dollars per ${C.ua.replace(/s$/, "")} of ${C.a} and ${num(p2)} dollars per ${C.ub.replace(/s$/, "")} of ${C.b}. The difference is ${num(diff)} dollars; the total ${money(T)} does not change the per-unit costs.`,
        steps: ["Read each coefficient as a cost per one unit", "Subtract the smaller cost from the larger"] };
    }
    const a1 = r.pick([4, 5, 10, 12, 15, 18, 20]), dI = r.pick([3, 5, 7, 8, 9, 20]), a2 = a1 + dI;
    const x0 = r.int(2, 6), y0 = r.int(2, 6), tot = a1 * x0 + a2 * y0;
    const style = r.pick(["courses", "tokens"]);
    if (style === "courses") {
      return { stem: `${m(`${a1}x + ${a2}y = ${tot}`)}<br>A trainee's schedule includes ${m("x")} classroom workshops and ${m("y")} video workshops, for ${tot} hours of training in all, as shown by the equation above. How many more hours long is one video workshop than one classroom workshop?`,
        accepted: [String(dI)], value: dI,
        expl: `The coefficients give the hours per workshop: ${a1} hours for a classroom workshop and ${a2} hours for a video workshop. The difference is ${m(`${a2} - ${a1} = ${dI}`)}.`,
        steps: ["Read each coefficient as hours per course", "Subtract the smaller coefficient from the larger"] };
    }
    return { stem: `${m(`${a1}S + ${a2}C = ${tot}`)}<br>In an arcade, star tickets and coin tickets are worth different numbers of points. Dana collected ${m("S")} star tickets and ${m("C")} coin tickets with a combined value of ${tot} points, as the equation above shows. How many more points is one coin ticket worth than one star ticket?`,
      accepted: [String(dI)], value: dI,
      expl: `Each coefficient is the point value of one ticket: ${a1} for a star ticket and ${a2} for a coin ticket, so the difference is ${m(dI)} points.`,
      steps: ["Read each coefficient as the value of one ticket", "Subtract"] };
  },
},
{
  id: "H.lin2.how-much-more-mcq", skill: "H.lin2", fmt: "mcq", diffs: ["M"],
  tags: ["coefficients", "context", "difference"],
  gen(r) {
    const a1 = r.pick([25, 45, 60, 70, 80]), dI = r.pick([5, 8, 10, 12, 15]), a2 = a1 + dI;
    const x0 = r.int(3, 12), y0 = r.int(3, 12), T = a1 * x0 + a2 * y0;
    const right = dI;
    const cands = [[a1, "gave the value of the other ticket"], [a2, "gave the value of one ticket instead of the difference"],
      [a1 + a2, "added the two values"], [T, "gave the total"], [T - a1 - a2, "subtracted both coefficients from the total"],
      [dI * 2, "doubled the difference"], [Math.abs(a2 - a1) + 5, "arithmetic slip"]];
    return { stem: `${m(`${a1}S + ${a2}C = ${T}`)}<br>In an arcade, Dana collected ${m("S")} star tickets and ${m("C")} coin tickets worth ${T} points altogether, as the equation above shows. By how many points does one coin ticket's value exceed one star ticket's value?`,
      ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
      expl: `A star ticket is worth ${a1} points and a coin ticket is worth ${a2} points (the coefficients), so a coin ticket is worth ${m(dI)} more points.`,
      steps: ["Read each coefficient as the point value of one ticket", "Subtract the smaller value from the larger"], value: right };
  },
},
{
  id: "H.lin2.graph-context", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M", "H"],
  tags: ["graph", "context", "standard-form"],
  gen(r, d) {
    const C = r.pick(COMBOS);
    let p = r.int(2, 9), q = r.int(2, 9);
    while (q === p) q = r.int(2, 9);
    const K = r.int(2, 10), X = q * K, Y = p * K, T = p * q * K;
    // gridlines every q on x and every p on y: each lattice point of the line is a labeled (x, y) pair
    const fig = ctxGraph({ xmin: 0, xmax: X + q, ymin: 0, ymax: Y + p,
      xstep: q, ystep: p, xlab: q, ylab: p, xlabel: `Number of ${C.a}`, ylabel: `Number of ${C.b}`, fn: (x) => (T - p * x) / q, read: { x: [X], y: [Y] } });
    const intro = `Each point on the graph is a pair: ${m("x")} ${C.a} and ${m("y")} ${C.b} that together cost exactly ${money(T)} at ${C.unit}.`;
    if (d === "E") {
      const s = r.int(1, K - 1), k = q * s, v = p * (K - s);
      const cands = [[K - s, "read the number of pairs instead of the number of items"], [s, "read the number of units on the other axis"],
        [v + q, "counted one grid step too many"], [v > q ? v - q : v + 2 * q, "counted one grid step too few"], [k, "gave the other coordinate"], [Math.abs(T - k), "subtracted the count from the total"],
        [v + 1, "arithmetic slip"]];
      return { passage: fig, stem: `${intro} If ${k} ${C.a} are purchased, how many ${C.b} can be purchased for the same total?`,
        ...mcq(m(v), distract(v, cands).map(([u, w]) => [m(u), w])),
        expl: `Go from ${m(`x = ${k}`)} to the line and across to the vertical axis: ${m(`y = ${v}`)} ${C.b}.`,
        steps: ["Locate the given count on the horizontal axis", "Move to the line", "Read the other count on the vertical axis"], value: v };
    }
    if (d === "M" && r.next() < 0.5) {
      const right = `${lin2(p, q)} = ${T}`;
      const cands = [[`${lin2(q, p)} = ${T}`, "swapped the prices of the two items"],
        [`y = ${lin(p, 0)}`, "wrote a line through the origin instead of a constant-total constraint"],
        [`${lin2(p, q)} = ${p * q * K + p}`, "misread the total"],
        [`${lin2(p, -q)} = ${T}`, "subtracted the second cost instead of adding"],
        [`${lin2(p + q, p + q)} = ${T}`, "used one price for both items"],
        [`x + y = ${T}`, "treated the total cost as a count"], [right, ""]];
      const wrong = distract(right, cands, (z) => z).filter(([, w]) => w);
      return { passage: fig, stem: `${intro} Which equation could represent this relationship?`,
        ...mcq(m(right), wrong.map(([t, w]) => [m(t), w])),
        expl: `The intercepts are ${m(`(${X}, 0)`)} and ${m(`(0, ${Y})`)}, so one ${C.pa} costs ${num(p)} dollars and one ${C.pb} costs ${num(q)} dollars. The total is ${m(`${lin2(p, q)} = ${T}`)}.`,
        steps: ["Read both intercepts", "Each intercept is the total divided by one price", "Write (price of x)x + (price of y)y = total"], value: m(right) };
    }
    if (d === "M") {
      const x0 = q * r.int(1, K - 1), y0 = p * (K - x0 / q);
      const right = `${x0} ${C.a} and ${y0} ${C.b} cost a total of ${money(T)}.`;
      const wrongs = [[`${x0} ${C.a} and ${y0} ${C.b} cost a total of ${money(x0 + y0)}.`, "added the two counts as if they were dollars"],
        [`${y0} ${C.a} and ${x0} ${C.b} cost a total of ${money(T)}.`, "swapped the two counts"],
        [`${x0} ${C.a} and ${y0} ${C.b} cost a total of ${money(p * x0)}.`, "counted only one type of item"],
        [`One ${C.pa} costs ${money(x0)} and one ${C.pb} costs ${money(y0)}.`, "read the coordinates as prices"],
        [`${x0} ${C.a} and ${y0} ${C.b} cost a total of ${money(T + p)}.`, "misread the total"]];
      return { passage: fig, stem: `${intro} Which statement is the best interpretation of the point ${m(`(${x0}, ${y0})`)} in this context?`,
        ...tmcq(right, wrongs),
        expl: `A point on the graph pairs a number of ${C.a} with a number of ${C.b} whose total cost is ${money(T)}.`,
        steps: ["The x-coordinate is the number of the first item", "The y-coordinate is the number of the second item", "Every point on the line costs the same total"] };
    }
    const right2 = T;
    const cands2 = [[p * K, "multiplied the price by a count on the other axis"], [X, "gave an intercept"], [X * Y, "multiplied the two intercepts"],
      [T + p, "misread the total"], [q * K, "used the other intercept"], [T - q, "subtracted one price"]];
    return { passage: fig, stem: `Each point on the graph is a pair: ${m("x")} ${C.a} and ${m("y")} ${C.b} that together use up a budget at ${C.unit}. The price of each ${C.pa} is ${money(p)}. What is the total amount, in dollars, that was budgeted for these purchases?`,
      ...mcq(money(T), distract(money(T), cands2.map(([u, w]) => [money(u), w]), (z) => z)),
      expl: `The x-intercept ${m(X)} is the number of ${C.a} that can be bought for the whole amount, so the total is ${m(`${p}(${X}) = ${T}`)} dollars.`,
      steps: ["Read the x-intercept (number of the first item with none of the second)", "Multiply by the price of one", "That product is the total"], value: money(T) };
  },
},
{
  id: "H.lin2.graph-context-spr", skill: "H.lin2", fmt: "spr", diffs: ["M", "H"],
  tags: ["graph", "context", "unit-price"],
  gen(r, d) {
    const C = r.pick(COMBOS);
    let p = r.int(2, 9), q = r.int(2, 9);
    while (q === p) q = r.int(2, 9);
    const K = r.int(2, 10), X = q * K, Y = p * K, T = p * q * K;
    // gridlines every q on x and every p on y: each lattice point of the line is a labeled (x, y) pair
    const fig = ctxGraph({ xmin: 0, xmax: X + q, ymin: 0, ymax: Y + p,
      xstep: q, ystep: p, xlab: q, ylab: p, xlabel: `Number of ${C.a}`, ylabel: `Number of ${C.b}`, fn: (x) => (T - p * x) / q, read: { x: [X], y: [Y] } });
    if (d === "M") {
      return { passage: fig, stem: `Each point on the graph is a pair: ${m("x")} ${C.a} and ${m("y")} ${C.b} that together cost exactly ${money(T)} at ${C.unit}. What is the price, in dollars, of one ${C.pa}?`,
        accepted: [String(p)], value: p,
        expl: `The x-intercept is ${m(X)}, the number of ${C.a} that can be purchased with the whole ${num(T)} dollars: ${m(`${T} \\div ${X} = ${p}`)} dollars each.`,
        steps: ["Read the x-intercept", "Divide the total by that intercept"] };
    }
    const s = r.int(1, K - 1), k = q * s, v = p * (K - s);
    return { passage: fig, stem: `Each point on the graph is a pair: ${m("x")} ${C.a} and ${m("y")} ${C.b} that together cost exactly ${money(T)} at ${C.unit}. How many ${C.b} can be purchased along with ${k} ${C.a}?`,
      accepted: [String(v)], value: v,
      expl: `At ${m(`x = ${k}`)} the line gives ${m(`y = ${v}`)}.`,
      steps: ["Locate the given count on the horizontal axis", "Move to the line", "Read the other count"] };
  },
},
{
  id: "H.lin2.slope-int-spr", skill: "H.lin2", fmt: "spr", diffs: ["E", "M", "H"],
  tags: ["slope", "intercept", "standard-form"],
  gen(r, d) {
    if (d === "E") {                                     // y-intercept value
      const a = r.nonzero(-9, 9), b = r.pick([2, 3, 4, 5, 6]), t = r.nonzero(-9, 9), c = b * t;
      return { stem: `The ${m("y")}-intercept of the graph of ${m(`${lin2(a, b)} = ${c}`)} in the ${m("xy")}-plane is ${m(`(0, y)`)}. What is the value of ${m("y")}?`,
        accepted: [String(t)], value: t,
        expl: `Substitute ${m("x = 0")}: ${m(`${b}y = ${c}`)}, so ${m(`y = ${t}`)}.`,
        steps: ["Set x = 0", "Divide by the coefficient of y"] };
    }
    if (d === "M") {                                     // slope (or x-intercept) from standard form
      const a = r.nonzero(-9, 9), b = r.nonzero(-9, 9);
      if (r.next() < 0.5) {
        const sl = fr(-a, b), tc = r.nonzero(-9, 9), c = b * tc;
        return { stem: `What is the slope of the line ${m(`${lin2(a, b)} = ${c}`)} when it is graphed in the ${m("xy")}-plane?`,
          accepted: [fstr(sl)], value: sl[0] / sl[1],
          expl: `Solve for ${m("y")}: ${m(`${coef(b, "y")} = ${coef(-a)} ${sg(c)}`)}, so ${m(`y = ${sl[1] === 1 ? coef(sl[0]) : ftex(sl) + "x"} ${sg(tc)}`)}. The slope is ${m(ftex(sl))}.`,
          steps: ["Solve the equation for y", "The coefficient of x is the slope"] };
      }
      const t = r.nonzero(-9, 9), c = a * t;
      return { stem: `The ${m("x")}-intercept of the graph of ${m(`${lin2(a, b)} = ${c}`)} in the ${m("xy")}-plane is ${m(`(x, 0)`)}. What is the value of ${m("x")}?`,
        accepted: [String(t)], value: t,
        expl: a === 1 ? `Substitute ${m("y = 0")}: ${m(`x = ${t}`)}.` : `Substitute ${m("y = 0")}: ${m(`${coef(a)} = ${c}`)}, so ${m(`x = ${t}`)}.`,
        steps: ["Set y = 0", "Solve for x"] };
    }
    const a = r.pick([2, 3, 4, 5, 6]), b = r.pick([2, 3, 4, 5, 6]);   // translate down k units
    const k = r.pick([2, 3, 4, 5, 6]), t = r.int(-6, 8);
    if ((b * k) % a !== 0) return this.gen(r, d);
    // down k: the new graph is a x + b(y + k) = c (a point (x, y) is on it when (x, y + k) was on the old one)
    const c = a * t, ans = t - (b * k) / a;
    if (Math.abs(ans) > 9999) return this.gen(r, d);
    return { stem: `In the ${m("xy")}-plane, every point of the line ${m(`${lin2(a, b)} = ${c}`)} is moved ${k} units straight down. Where does the new line cross the ${m("x")}-axis? Give the ${m("x")}-coordinate.`,
      accepted: [String(ans)], value: ans,
      expl: `Translating down ${k} units moves each point ${m(`(x, y)`)} of the graph to ${m(`(x, y - ${k})`)}, so a point ${m(`(x, y)`)} is on the new graph when ${m(`(x, y + ${k})`)} is on the old one: ${m(`${a}x + ${b}(y + ${k}) = ${c}`)}. Set ${m("y = 0")}: ${m(`${a}x + ${b * k} = ${c}`)}, so ${m(`${a}x = ${c - b * k}`)} and ${m(`x = ${ans}`)}.`,
      steps: ["Write the translated equation", "Set y = 0", "Solve for x"] };
  },
},
];

/* ================================= H.D (H.sys) ================================= */
export const H_SYS = [
{
  id: "H.sys.num-solutions", skill: "H.sys", fmt: "mcq", diffs: ["M", "H"],
  tags: ["number-of-solutions", "intersection"],
  gen(r, d) {
    if (d === "M") {
      // three outcomes in about equal shares: parallel (0), crossing (1), the same line written another way (infinitely many)
      const m1 = r.nonzero(-9, 9), b1 = r.nonzero(-20, 20), kind = r.pick(["none", "one", "inf"]);
      let second;
      if (kind === "none") second = `y = ${lin(m1, b1 + r.pick([-7, -4, -2, 3, 5]))}`;
      else if (kind === "one") { let m2; do { m2 = r.nonzero(-9, 9); } while (m2 === m1); second = `y = ${lin(m2, b1 + r.pick([-4, 0, 3]))}`; }
      else { const k = r.pick([2, 3, 4, 5]); second = `${k}y = ${lin(k * m1, k * b1)}`; }
      const eqs = sysTex(`y = ${lin(m1, b1)}`, second);
      const right = { none: "Zero", one: "Exactly one", inf: "Infinitely many" }[kind];
      const why = {
        none: { "Exactly one": "thought lines with different y-intercepts must cross", "Exactly two": "thought two lines can cross twice", "Infinitely many": "saw equal slopes and assumed the same line" },
        one: { "Zero": "thought different y-intercepts mean parallel lines", "Exactly two": "thought two lines can cross twice", "Infinitely many": "confused crossing lines with the same line" },
        inf: { "Zero": "saw equal slopes and assumed the lines are parallel without dividing out the factor", "Exactly one": "did not notice the second equation is a multiple of the first", "Exactly two": "thought two lines can cross twice" },
      }[kind];
      return { stem: `${eqs}<br>If both equations are graphed in the ${m("xy")}-plane, how many points do the two graphs have in common?`,
        ...tmcq(right, Object.entries(why)),
        expl: kind === "none" ? `Both lines have slope ${m(m1)} but different y-intercepts, so they are parallel and never intersect.`
          : kind === "one" ? `The slopes are different, so the lines cross exactly once.`
          : `Divide the second equation by its ${m("y")}-coefficient: it becomes ${m(`y = ${lin(m1, b1)}`)}, the same line as the first, so every point on it is shared: infinitely many.`,
        steps: ["Write both equations in slope-intercept form", "Compare the slopes, then the intercepts"], value: right };
    }
    const a = r.nonzero(-9, 9), b = r.nonzero(-9, 9), c = r.nonzero(-30, 30), kf = r.pick([2, 3, 4, -2, -3]);
    const same = r.next() < 0.5, c2 = same ? kf * c : kf * c + r.pick([6, 9, 12, 15, -6, -9]);
    const eqs = sysTex(`${lin2(a, b)} = ${c}`, `${lin2(kf * a, kf * b)} = ${c2}`);
    const right = same ? "Infinitely many" : "Zero";
    const words = ["Zero", "Exactly one", "Exactly two", "Infinitely many"];
    const wrongs = words.filter((w) => w !== right).map((w) => [w,
      w === "Zero" ? "saw proportional coefficients and assumed parallel lines without checking the constants" : w === "Infinitely many" ? "saw proportional coefficients but did not check the constants"
        : w === "Exactly two" ? "thought two lines can cross twice" : "assumed two different-looking equations cross once"]);
    return { stem: `${eqs}<br>How many ordered pairs ${m("(x, y)")} satisfy both equations above?`,
      ...tmcq(right, wrongs),
      expl: `The second equation is ${kf} times the coefficients of the first. ${same ? `Its constant is also ${kf} times the first constant, so the equations describe the same line: infinitely many solutions.` : `Its constant is not ${kf} times the first constant, so the lines are parallel: no solution.`}`,
      steps: ["Compare the ratio of the x- and y-coefficients", "Compare the ratio of the constants", "Same ratios: one line; coefficients in proportion but constants not: parallel"], value: right };
  },
},
];

/* ================================= H.E (H.ineq) ================================= */
export const H_INEQ = [
{
  id: "H.ineq.interpret", skill: "H.ineq", fmt: "mcq", diffs: ["E", "H"],
  tags: ["interpretation", "inequality", "context"],
  gen(r, d) {
    if (d === "E") {                                     // a point of a perimeter / load-limit inequality
      if (r.next() < 0.5) {
        const A = r.pick([5, 8, 10, 12, 15]), B = r.pick([20, 25, 30, 40]), p = r.int(2, 9), q = r.int(2, 9), L = A * p + B * q + r.pick([5, 10, 20, 35]);
        const right = `The cart can carry ${p} small boxes and ${q} large boxes without going over ${L} pounds.`;
        const wrongs = [[`The cart can carry ${q} small boxes and ${p} large boxes without going over ${L} pounds.`, "swapped the coordinates"],
          [`The cart must carry at least ${L} pounds when it holds ${p} small boxes and ${q} large boxes.`, "reversed the inequality"],
          [`The cart holds exactly ${L} pounds when it carries ${p} small boxes and ${q} large boxes.`, "read at most as exactly"],
          [`The cart can carry at most ${p + q} boxes in all.`, "read the point as a limit on the number of boxes"],
          [`The cart can carry ${p} small boxes or ${q} large boxes, but not both.`, "read the pair as two separate choices"]];
        return { stem: `${m(`${A}x + ${B}y \\le ${L}`)}<br>A delivery cart can hold at most ${L} pounds. Small boxes weigh ${A} pounds each and large boxes weigh ${B} pounds each, and the inequality above describes loads of ${m("x")} small boxes and ${m("y")} large boxes that the cart can hold. Which statement is the best interpretation of the fact that ${m(`(${p}, ${q})`)} is a solution to the inequality?`,
          ...tmcq(right, wrongs),
          expl: `${m("x")} counts small boxes and ${m("y")} counts large boxes. ${m(`${A}(${p}) + ${B}(${q}) = ${A * p + B * q} \\le ${L}`)}, so ${p} small and ${q} large boxes stay within the ${L}-pound limit.`,
          steps: ["Match each coordinate to the variable it represents", "Check the inequality with the given values"] };
      }
      const l = r.int(5, 11), w = r.int(2, 6), P = 2 * l + 2 * w + r.pick([1, 2, 3, 5]);
      const right = `If the rectangle has length ${l} and width ${w}, then its perimeter is at most ${P}.`;
      const wrongs = [[`If the rectangle has length ${w} and width ${l}, then its perimeter is at least ${P}.`, "swapped the coordinates and reversed the inequality"],
        [`If the rectangle has length ${l} and width ${w}, then its perimeter is at least ${P}.`, "reversed the inequality"],
        [`If the rectangle has length ${l} and width ${w}, then its area is at most ${P}.`, "read the inequality as an area"],
        [`The rectangle can have length ${l} and width ${w} only if its perimeter is exactly ${P}.`, "read at most as exactly"],
        [`If the rectangle has length ${l} and width ${w}, then its perimeter is at most ${l + w}.`, "used the sum of the sides instead of the perimeter"]];
      return { stem: `${m(`2l + 2w \\le ${P}`)}<br>For a rectangle with length ${m("l")} inches and width ${m("w")} inches, the inequality above holds exactly when the rectangle's perimeter is ${P} inches or less. What does it mean in this context that the inequality is true for ${m(`(l, w) = (${l}, ${w})`)}?`,
        ...tmcq(right, wrongs),
        expl: `The pair says length ${l} and width ${w}; since ${m(`2(${l}) + 2(${w}) = ${2 * l + 2 * w} \\le ${P}`)}, that rectangle's perimeter is at most ${P}.`,
        steps: ["Match each coordinate to the variable it represents", "Check the inequality with the given values"] };
    }
    const pa = r.int(8, 13), pb = r.int(14, 19), n0 = r.int(2, 9), y0 = r.int(2, 9), budget = pa * n0 + pb * y0 + r.int(0, 12);
    const W = r.pick([
      { who: "Marcus", he: "he", lead: `Marcus has at most ${money(budget)} to spend on ${m("x")} small sandwich trays and ${m("y")} large sandwich trays for a club meeting`, s1: "small tray", s2: "large tray", p2: "large trays", p1: "small trays" },
      { who: "the school store", he: "the store", lead: `A school store can spend at most ${money(budget)} restocking ${m("x")} boxes of pencils and ${m("y")} boxes of markers`, s1: "box of pencils", s2: "box of markers", p2: "boxes of markers", p1: "boxes of pencils" },
      { who: "Dev", he: "he", lead: `Dev has at most ${money(budget)} to spend on ${m("x")} paperback books and ${m("y")} hardcover books at a used-book sale`, s1: "paperback book", s2: "hardcover book", p2: "hardcover books", p1: "paperback books" },
    ]);
    const Who = W.who[0].toUpperCase() + W.who.slice(1);
    const right = `The total amount, in dollars, ${W.who} will spend on ${W.p2}.`;
    const wrongs = [[`The amount, in dollars, ${W.who} will spend on each ${W.s2}.`, "read the term as a per-item amount"],
      [`The amount, in dollars, ${W.who} will spend on each ${W.s1}.`, "matched the term to the other variable"],
      [`The total amount, in dollars, ${W.who} will spend on ${W.p1}.`, "matched the variable to the wrong item"],
      [`The total number of ${W.p2} ${W.who} will buy.`, "read the term as a count"],
      [`The total amount, in dollars, ${W.who} can spend.`, "read the term as the budget"]];
    void Who;
    return { stem: `${m(`${pa}x + ${pb}y \\le ${budget}`)}<br>${W.lead}, as the inequality above shows. What does ${m(`${pb}y`)} represent in this situation?`,
      ...tmcq(right, wrongs),
      expl: `${pb} is the price of one ${W.s2} and ${m("y")} is the number of ${W.p2}, so ${m(`${pb}y`)} is the total spent on ${W.p2}. ${money(budget)} is the most that can be spent in all.`,
      steps: ["Match the coefficient to the price of one item", "A price times a count is a total for that item"] };
  },
},
];

/* ================================= P.C (P.nlf) ================================= */
export const P_NLF = [
{
  id: "P.nlf.quad-product", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"],
  tags: ["quadratic-model", "word-problem", "product"],
  gen(r, d) {
    if (d === "M") {
      const x = r.int(4, 16), dd = r.int(3, 12), P = x * (x + dd);
      const stem = r.pick([
        `When a positive number ${m("x")} is multiplied by a number that is ${dd} greater than ${m("x")}, the result is ${P}. What is the value of ${m("x")}?`,
        `A positive number ${m("x")} times the number ${m(`x + ${dd}`)} equals ${P}. What is the value of ${m("x")}?`,
      ]);
      return { stem, accepted: [String(x)], value: x,
        expl: `${m(`x(x + ${dd}) = ${P}`)} gives ${m(`x^{2} + ${dd}x - ${P} = 0`)}, which factors as ${m(`(x - ${x})(x + ${x + dd}) = 0`)}. Since ${m("x")} is positive, ${m(`x = ${x}`)}.`,
        steps: ["Write the product as a quadratic equation", "Factor (or use the quadratic formula)", "Keep the positive solution"] };
    }
    const s = r.int(5, 18), k = r.pick([2, 2, 3]), c = r.int(2, 14), P = s * (k * s + c);
    if (P > 9999) return this.gen(r, d);
    const kw = k === 2 ? "twice" : "three times";
    const stem = r.pick([
      `Two positive integers multiply to ${num(P)}. The larger one is ${c} more than ${kw} the smaller one. What is the smaller integer?`,
      `The larger of two positive integers is ${c} more than ${kw} the smaller, and their product is ${num(P)}. What is the smaller of the two integers?`,
    ]);
    return { stem, accepted: [String(s)], value: s,
      expl: `Let ${m("s")} be the smaller integer, so the larger is ${m(`${k}s + ${c}`)}. Then ${m(`s(${k}s + ${c}) = ${P}`)} gives ${m(`${k}s^{2} + ${c}s - ${P} = 0`)}. Its positive solution is ${m(`s = ${s}`)}, and the larger integer is ${m(k * s + c)}.`,
      steps: ["Let s be the smaller integer and write the other in terms of s", "Set the product equal to the given value", "Solve the quadratic and keep the positive integer"] };
  },
},
{
  id: "P.nlf.quad-context-model", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"],
  tags: ["quadratic-model", "modeling", "word-problem"],
  gen(r, d) {
    if (d === "M" && r.next() < 0.5) {                   // length of a rectangle from an EXPANDED area expression (factor out w)
      const b = r.pick([3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15]);
      const [obj, u] = r.pick([["placemat", "centimeters"], ["garden plot", "feet"], ["rug", "feet"], ["photograph", "inches"], ["solar panel", "inches"]]);
      const right = m(`w + ${b}`);
      const wrongs = [[m(`w^{2} + ${b}`), "divided only the second term by w"], [m(`${b}w`), "kept only the second term"],
        [m(`w + ${b}w`), "divided only the first term by w"], [m(String(b)), "gave the extra amount instead of the whole length"],
        [m(`w - ${b}`), "sign error when factoring"], [m(`${b}w^{2}`), "multiplied the terms instead of factoring"]];
      return { stem: `A rectangular ${obj} is ${m("w")} ${u} wide, and its area, in square ${u}, is given by ${m(`w^{2} + ${b}w`)}. Which expression gives the length of the ${obj}, in ${u}?`,
        ...tmcq(right, wrongs),
        expl: `Area is width times length. Factor out the width: ${m(`w^{2} + ${b}w = w(w + ${b})`)}, so the length is ${m(`w + ${b}`)}.`,
        steps: ["Area of a rectangle = width × length", "Factor the width out of the area expression"], value: right };
    }
    if (d === "M") {                                     // choose the equation for a product
      const x = r.int(4, 15), dd = r.int(3, 11), P = x * (x + dd);
      const right = m(`x(x + ${dd}) = ${P}`);
      const wrongs = [[m(`x + (x + ${dd}) = ${P}`), "added instead of multiplying"], [m(`x(x + ${dd}) = ${x + dd}`), "set the product equal to one of the numbers"],
        [m(`(x + ${dd})^{2} = ${P}`), "squared the larger number instead of multiplying the two numbers"], [m(`x^{2} + ${dd} = ${P}`), "added the constant without the x-term"],
        [m(`${dd}x^{2} = ${P}`), "multiplied instead of adding the constant"], [m(`x(x - ${dd}) = ${P}`), "subtracted the constant"]];
      return { stem: `When a positive number ${m("x")} is multiplied by a second number that is ${dd} greater than ${m("x")}, the result is ${P}. Which equation models this?`,
        ...tmcq(right, wrongs),
        expl: `The two numbers are ${m("x")} and ${m(`x + ${dd}`)}, so their product gives ${right}.`,
        steps: ["Translate 'd more than x' as x + d", "Multiply the two numbers and set the product equal to the given value"], value: right };
    }
    if (r.next() < 0.5) {                                // triangle area with a relation between base and height
      const b0 = r.int(4, 12), hExtra = r.pick([3, 4, 5]), A = (b0 * (b0 + hExtra)) / 2;
      if (!Number.isInteger(A)) return this.gen(r, d);
      const right = m(`\\frac{1}{2}b(b + ${hExtra}) = ${A}`);
      const wrongs = [[m(`\\frac{1}{2}b(b + ${hExtra}) = ${2 * A}`), "forgot to halve the product"],
        [m(`b(b + ${hExtra}) = ${A}`), "used base times height as the area"],
        [m(`\\frac{1}{2}b^{2} + ${hExtra} = ${A}`), "added the height without the x-term"],
        [m(`\\frac{1}{2}b(2b + ${hExtra}) = ${A}`), "doubled the base"],
        [m(`b + (b + ${hExtra}) = ${A}`), "added the base and height"],
        [m(`\\frac{1}{2}b(b + ${hExtra}) = ${A} + b`), "added the base to the area"]];
      return { stem: `A triangle has a base of ${m("b")} centimeters and a height that is ${hExtra} centimeters more than the base. The area of the triangle is ${A} square centimeters. Which equation could be used to find the base of the triangle?`,
        ...tmcq(right, wrongs),
        expl: `The height is ${m(`b + ${hExtra}`)} and the area of a triangle is one-half of base times height: ${right}.`,
        steps: ["Write the height in terms of the base", "Use area = (1/2)(base)(height)", "Set it equal to the given area"], value: right };
    }
    // H: build the model from the launch height and the TIME and VALUE of the maximum (vertex form), no term handed over
    const h0 = r.int(2, 9), tm = r.pick([1, 1.5, 2, 2.5, 3, 3.5, 4]), H = h0 + 16 * tm * tm;
    const right = m(`h(t) = -16(t - ${tm})^{2} + ${H}`);
    const wrongs = [[m(`h(t) = -16(t + ${tm})^{2} + ${H}`), "used the wrong sign for the horizontal shift"],
      [m(`h(t) = -16(t - ${tm})^{2} + ${h0}`), "used the launch height as the maximum height"],
      [m(`h(t) = 16(t - ${tm})^{2} + ${H}`), "made the parabola open upward"],
      [m(`h(t) = -16(t - ${H})^{2} + ${tm}`), "swapped the time and the height of the maximum"],
      [m(`h(t) = -16t^{2} + ${H}`), "ignored the time at which the maximum occurs"],
      [m(`h(t) = -16(t - ${tm})^{2} + ${H + h0}`), "added the launch height to the maximum height"]];
    return { stem: `A ball is thrown upward from a platform ${h0} feet above the ground. It reaches its greatest height, ${H} feet, ${tm} ${tm === 1 ? "second" : "seconds"} after it is thrown. Its height ${m("h")}, in feet, ${m("t")} seconds after it is thrown is modeled by a quadratic function whose ${m("t^{2}")}-coefficient is ${m("-16")}. Which equation could define ${m("h")}?`,
      ...tmcq(right, wrongs),
      expl: `The vertex is ${m(`(${tm}, ${H})`)}, so ${m(`h(t) = -16(t - ${tm})^{2} + ${H}`)}. Check: ${m(`h(0) = -16(${tm})^{2} + ${H} = ${h0}`)}, the platform height.`,
      steps: ["Start with the -16t² gravity term", "Add the initial velocity term", "Add the starting height"], value: right };
  },
},
{
  id: "P.nlf.quad-projectile", skill: "P.nlf", fmt: "mcq", diffs: ["H"],
  tags: ["quadratic-model", "projectile", "vertex-form"],
  gen(r) {
    const t1 = r.int(2, 5), k = r.int(t1 + 1, t1 + 3), a = r.int(1, 4);
    const h0 = a * (k * k - t1 * t1), H = a * k * k, T = t1 + k;
    if (h0 < 1 || H > 400) return this.gen(r);
    const ask = r.pick(["T", "H", "h0"]);
    if (ask === "T") {
      const right = T;
      const cands = [[2 * t1, "doubled the time to the maximum (that only works when launched from ground level)"],
        [t1 + 2 * k, "counted past the ground"], [t1, "gave the time of the maximum height"],
        [2 * k, "doubled the time from the maximum to the ground"], [T + 1, "counted one second too many"],
        [k, "gave the time from the maximum to the ground"], [h0, "gave the launch height"]];
      return { stem: `A ball is thrown upward from the roof of a building. Its height above the ground, in meters, is modeled as a quadratic function of the number of seconds since it was thrown. In the model, the ball is ${h0} meters above the ground when it is thrown and is highest, at ${H} meters, ${t1} seconds after the throw. According to the model, how many seconds after the throw does the ball hit the ground?`,
        ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
        expl: `In vertex form the height is ${m(`h(t) = -a(t - ${t1})^{2} + ${H}`)}. At ${m("t = 0")} it is ${h0}, so the ball rises ${H - h0} meters in ${t1} seconds: ${m(`a(${t1})^{2} = ${H - h0}`)} and ${m(`a = ${a}`)}. It hits the ground when ${m(`${a}(t - ${t1})^{2} = ${H}`)}, so ${m(`(t - ${t1})^{2} = ${H / a}`)}, ${m(`t - ${t1} = ${T - t1}`)}, and ${m(`t = ${T}`)}.`,
        steps: ["Use the vertex form with the given maximum and launch height", "Find a from h(0)", "Set h = 0 and keep the positive solution"], value: right };
    }
    if (ask === "H") {
      const right = H;
      const cands = [[h0, "gave the launch height"], [a, "gave the leading coefficient"], [k * k, "gave the square of the time to the ground"],
        [H + a, "added one unit of height"], [a * t1 * t1, "used the time of the maximum instead of the time to the ground"],
        [h0 + a * t1, "added a·t instead of a·t²"], [T, "gave the landing time"]];
      return { stem: `A ball is thrown upward from the roof of a building. Its height above the ground, in meters, is modeled as a quadratic function of the number of seconds since it was thrown. In the model, the ball is ${h0} meters above the ground when it is thrown, is highest ${t1} seconds after the throw, and hits the ground ${T} seconds after the throw. According to the model, what is the greatest height, in meters, that the ball reaches?`,
        ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
        expl: `Write ${m(`h(t) = -a(t - ${t1})^{2} + H`)}. Landing gives ${m(`H = a(${T} - ${t1})^{2} = ${a}(${k})^{2}`)}, and the launch height gives ${m(`${h0} = H - a(${t1})^{2}`)}, both satisfied by ${m(`a = ${a}`)} and ${m(`H = ${H}`)}.`,
        steps: ["Use vertex form", "Set h(T) = 0 to relate a and H", "Check with the launch height"], value: right };
    }
    const right = h0;
    const cands = [[H, "gave the maximum height"], [H - a * t1, "subtracted a·t instead of a·t²"], [a * t1 * t1, "gave the drop from the maximum"],
      [H - a * k, "used the landing time instead of the time of the maximum"], [0, "assumed the projectile was launched from the ground"],
      [H - a * a * t1 * t1, "squared the coefficient as well"], [a, "gave the leading coefficient"]];
    return { stem: `A ball is thrown upward from the roof of a building. Its height above the ground, in meters, is modeled as a quadratic function of the number of seconds since it was thrown. In the model, the ball is highest, at ${H} meters, ${t1} seconds after the throw, and it hits the ground ${T} seconds after the throw. According to the model, how high above the ground, in meters, was the ball when it was thrown?`,
      ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
      expl: `With ${m(`h(t) = -a(t - ${t1})^{2} + ${H}`)} and ${m(`h(${T}) = 0`)}: ${m(`a = \\frac{${H}}{${k * k}} = ${a}`)}. Then ${m(`h(0) = ${H} - ${a}(${t1})^{2} = ${h0}`)}.`,
      steps: ["Use vertex form with the maximum", "Find a from the landing point", "Evaluate at t = 0"], value: right };
  },
},
{
  id: "P.nlf.quad-context-value", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"],
  tags: ["quadratic-model", "vertex-form", "evaluate"],
  gen(r, d) {
    if (d === "M") {                                     // depth model, symmetric about the maximum
      const a = r.int(2, 6), h = r.int(2, 6), D = a * h * h, j = r.int(1, h - 1);
      const t1 = r.next() < 0.5 ? h + j : h - j, v = a * (h * h - j * j);   // symmetric: before or after the deepest point
      const an = r.pick(["seal", "dolphin", "penguin", "sea lion", "walrus"]), un = r.pick(["meters", "feet"]);
      return { stem: `During one dive, a ${an}'s depth under the water's surface, in ${un}, is modeled by a quadratic function ${m("g")} of the time ${m("t")}, in minutes, since the dive began. In the model, the ${an} is deepest, ${D} ${un} down, at ${m(`t = ${h}`)}, and it is back at the surface at ${m(`t = ${2 * h}`)}. According to the model, how deep, in ${un}, was the ${an} at ${m(`t = ${t1}`)}?`,
        accepted: [String(v)], value: v,
        expl: `Write ${m(`g(t) = -a(t - ${h})^{2} + ${D}`)}. Since ${m(`g(${2 * h}) = 0`)}, ${m(`a = \\frac{${D}}{${h * h}} = ${a}`)}. Then ${m(`g(${t1}) = ${D} - ${a}(${j})^{2} = ${v}`)}.`,
        steps: ["Use vertex form with the maximum depth", "Find a from the point where the seal reaches the surface", "Evaluate at the given time"] };
    }
    const a = r.int(2, 5), h = r.int(2, 5), H = a * h * h + r.int(2, 20), h0 = H - a * h * h, j = r.int(1, h), v = H - a * j * j;
    if (h0 < 0) return this.gen(r, d);
    return { stem: `The quadratic function ${m("h")} estimates the height, in feet, of a model rocket above the ground ${m("t")} seconds after it is launched. The model estimates that the rocket reached its maximum height of ${H} feet ${h} seconds after launch, and that its height at launch was ${h0} feet. Based on the model, what is the estimated height, in feet, of the rocket ${h + j} seconds after launch?`,
      accepted: [String(v)], value: v,
      expl: `Write ${m(`h(t) = -a(t - ${h})^{2} + ${H}`)}, where ${m(`a = \\frac{${H - h0}}{${h * h}} = ${a}`)} from the launch height. Then ${m(`h(${h + j}) = ${H} - ${a}(${j})^{2} = ${v}`)}.`,
      steps: ["Use vertex form with the maximum", "Find a from the launch height", "Evaluate at the given time"] };
  },
},
{
  id: "P.nlf.graph-context", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M"],
  tags: ["graph", "context", "quadratic-model", "exponential-model"],
  gen(r, d) {
    if (r.next() < 0.62) {                               // graphed projectile height
      const h = r.pick([2, 3]), a = r.int(2, 5), H = a * h * h;
      const fn = (x) => -a * (x - h) ** 2 + H, T = 2 * h;
      // every height at a whole second is a multiple of a: grid and label every a (<= 10 labels)
      const ystep = a, ytop = H + a;
      const fig = ctxGraph({ xmin: 0, xmax: T + 1, ymin: 0, ymax: ytop, xstep: 1, ystep, xlab: 1, ylab: ystep, xlabel: "Time (seconds)", ylabel: "Height (meters)", fn, read: { y: [H] } });
      const who = r.pick(["an object", "a projectile", "a model rocket", "a ball"]);
      const intro = r.pick([
        `The graph gives the height ${m("y")}, in meters, of ${who} above the ground ${m("x")} seconds after launch.`,
        `The graph shows the height, ${m("y")}, in meters, of ${who} during the first ${m(T)} seconds after launch.`,
        `The graph gives the height above ground, ${m("y")}, in meters, of ${who} for ${m(`0 \\le x \\le ${T}`)}.`,
      ]);
      if (d === "E" && r.next() < 0.5) {
        const right = `From ${m("x = 0")} to ${m(`x = ${h}`)}`;
        const wrongs = [[`From ${m("x = 0")} to ${m(`x = ${T}`)}`, "included the part where the object is falling"],
          [`From ${m(`x = ${h}`)} to ${m(`x = ${T}`)}`, "gave the interval where the height is decreasing"],
          [`From ${m(`x = ${h}`)} to ${m(`x = ${h + 1}`)}`, "gave a single second of the rise"],
          [`From ${m(`x = ${T - 1}`)} to ${m(`x = ${T}`)}`, "gave the last second before landing"],
          [`From ${m("x = 0")} to ${m(`x = ${h + 1}`)}`, "went one second past the maximum"]];
        return { passage: fig, stem: `${intro} For which interval of time was the height increasing?`,
          ...tmcq(right, wrongs),
          expl: `The graph rises from ${m("x = 0")} until the maximum at ${m(`x = ${h}`)}, then falls.`,
          steps: ["Read the graph from left to right", "The height increases wherever the graph goes up"], value: right };
      }
      const right = H;
      const cands = [[h, "gave the time of the maximum instead of the height"], [a, "gave the coefficient"], [H - a, "read one grid step low"],
        [H + a, "read one grid step high"], [T, "gave the time when the object lands"], [0, "gave the height at launch"]];
      return { passage: fig, stem: `${intro} ${d === "E" ? "What is the maximum height, in meters, above the ground that the object reached?" : "According to the model, what is the maximum value of " + m("y") + "?"}`,
        ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
        expl: `The highest point of the graph is ${m(`(${h}, ${H})`)}, so the maximum height is ${m(H)} meters.`,
        steps: ["Find the highest point of the curve", "Read its y-coordinate with the axis scale"], value: right };
    }
    const a0 = r.pick([2, 3, 5, 8, 10]), yr = r.pick([2, 3, 4]);
    const fn = (x) => a0 * 2 ** (x / yr);
    const xmax = 3 * yr, ymax = 9 * a0;   // gridline + label every a0: start and every doubling sit on labeled lines
    const fig = ctxGraph({ xmin: 0, xmax, ymin: 0, ymax, xstep: yr, ystep: a0, xlab: yr, ylab: a0, xlabel: "Time (hours)", ylabel: "Number of cells", fn, read: { x: [yr, 2 * yr], y: [a0, 2 * a0, 4 * a0] } });
    const intro = r.pick([
      `The graph models the number of cells, ${m("y")}, in a culture ${m("x")} hours after the culture was first measured.`,
      `The graph shows the number of cells, ${m("y")}, in a culture over the first ${m(xmax)} hours after it was first measured.`,
      `The graph shows how the number of bacteria, ${m("y")}, in a culture changes over ${m(xmax)} hours.`,
    ]);

    if (d === "E") {
      const right = a0;
      const cands = [[fn(yr), "read the value after one doubling period"], [0, "assumed the graph starts at 0"],
        [a0 * 2, "read the wrong starting point"], [fn(xmax), "read the last value on the graph"], [a0 + yr, "added the doubling period"]];
      return { passage: fig, stem: `${intro} According to the model, what was the number of cells when the culture was first measured?`,
        ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
        expl: `The graph meets the vertical axis at ${m(a0)}, so ${m(`${a0}`)} cells were present at ${m("x = 0")}.`,
        steps: ["Locate x = 0", "Read the y-intercept"], value: right };
    }
    const k = r.pick([1, 2, 3]), right = fn(k * yr);
    const cands = [[a0 * (k + 1), "added one doubling instead of multiplying"], [a0 + k, "added the number of periods"],
      [a0 * 2 ** k + a0, "added the starting number"], [right / 2, "used one fewer doubling"], [right * 2, "used one extra doubling"], [k * yr, "gave the time"]];
    return { passage: fig, stem: `${intro} According to the model, what is the predicted number of cells ${k * yr} hours after the culture was first measured?`,
      ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
      expl: `The number doubles every ${yr} hours, so after ${k * yr} hours it has doubled ${k} times: ${m(`${a0}(${2 ** k}) = ${right}`)}.`,
      steps: ["Read the starting value", "Count the doubling periods", "Multiply by 2 for each period"], value: right };
  },
},
{
  id: "P.nlf.graph-context-spr", skill: "P.nlf", fmt: "spr", diffs: ["E", "M"],
  tags: ["graph", "context", "model-reading"],
  gen(r, d) {
    if (r.next() < 0.55) {
      const h = r.pick([2, 3]), a = r.int(2, 5), H = a * h * h, T = 2 * h;
      const fn = (x) => -a * (x - h) ** 2 + H;
      const ystep = a, ytop = H + a;
      const k = r.int(1, T - 1), v = -a * (k - h) ** 2 + H;
      const fig = ctxGraph({ xmin: 0, xmax: T + 1, ymin: 0, ymax: ytop, xstep: 1, ystep, xlab: 1, ylab: ystep, xlabel: "Time (seconds)", ylabel: "Height (meters)", fn, read: { y: [v] } });
      if (v <= 0) return this.gen(r, d);
      const whoS = r.pick(["an object", "a projectile", "a model rocket", "a ball"]);
      const introP = r.pick([
        `The graph gives the height ${m("y")}, in meters, of ${whoS} above the ground ${m("x")} seconds after launch.`,
        `The graph shows the height, ${m("y")}, in meters, of ${whoS} over the first ${m(T)} seconds after launch.`,
        `The graph gives the height above ground, ${m("y")}, in meters, of ${whoS} for ${m(`0 \\le x \\le ${T}`)}.`,
      ]);
      return { passage: fig, stem: `${introP} ${d === "E" ? `According to the graph, what is the height of the object ${k} second${k === 1 ? "" : "s"} after it was launched?` : `According to the graph, what is the height of the object at its highest point?`}`,
        accepted: [String(d === "E" ? v : H)], value: d === "E" ? v : H,
        expl: d === "E" ? `At ${m(`x = ${k}`)} the graph is at ${m(v)} meters.` : `The highest point of the graph is ${m(`(${h}, ${H})`)}.`,
        steps: ["Find the given input on the horizontal axis", "Move to the curve", "Read the height on the vertical axis"] };
    }
    const a0 = r.pick([2, 3, 5, 8, 10]), yr = r.pick([2, 3, 4]), xmax = 3 * yr;
    const fn = (x) => a0 * 2 ** (x / yr), ymax = 9 * a0;
    const fig = ctxGraph({ xmin: 0, xmax, ymin: 0, ymax, xstep: yr, ystep: a0, xlab: yr, ylab: a0, xlabel: "Time (hours)", ylabel: "Number of cells", fn, read: { x: [yr, 2 * yr], y: [a0, 2 * a0, 4 * a0] } });
    const k = r.pick([1, 2]), v = fn(k * yr);
    return { passage: fig, stem: `${r.pick([`The graph models the number of cells, ${m("y")}, in a culture ${m("x")} hours after the culture was first measured.`, `The graph shows the number of cells, ${m("y")}, in a culture over the first ${m(xmax)} hours after it was first measured.`, `The graph shows how the number of bacteria, ${m("y")}, in a culture changes over ${m(xmax)} hours.`])} According to the graph, what is the predicted number of cells ${k * yr} hours after the culture was first measured?`,
      accepted: [String(v)], value: v,
      expl: `${k * yr} hours is ${k} doubling period${k === 1 ? "" : "s"} after the start: ${m(`${a0}(${2 ** k}) = ${v}`)}.`,
      steps: ["Read the starting value at x = 0", "Count the doubling periods", "Multiply by 2 for each period"] };
  },
},
{
  id: "P.nlf.exp-context-value", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"],
  tags: ["exponential-model", "doubling", "initial-value"],
  gen(r, d) {
    if (d === "M") {
      if (r.next() < 0.5) {                              // doubling backwards
        const k = r.pick([10, 15, 20, 25, 30]), n = r.int(2, 4), P0 = r.int(4, 40) * 250, P = P0 * 2 ** n;   // n >= 2: one doubling is a bare halving
        const Y2 = r.int(1980, 2010), Y1 = Y2 - k * n;
        return { stem: `From ${Y1} to ${Y2}, the number of residents of a village doubled every ${k} years. In ${Y2} the village had ${num(P)} residents. How many residents did it have in ${Y1}?`,
          accepted: [String(P0)], value: P0,
          expl: `${Y2} − ${Y1} = ${k * n} years, which is ${n} doubling periods of ${k} years. So ${m(`${num(P).replace(",", "{,}")} \\div 2^{${n}} = ${num(P0).replace(",", "{,}")}`)}.`,
          steps: ["Count the doubling periods in the time span", "Divide by 2 once per period"] };
      }
      // value after 1-3 periods from y = a(b)^x (the old "value at x = 0" ask was just the coefficient)
      const C = r.pick([["years since a sample was first measured", "the predicted number of bacteria in a growth medium", "bacteria", "years"],
        ["weeks since a new video was posted", "the predicted number of views of the video", "views", "weeks"],
        ["days since a patch of mold was first measured", "the predicted area, in square millimeters, of the patch", "square millimeters", "days"],
        ["months since a new store opened", "the predicted number of loyalty-card members", "members", "months"]]);
      const [b, bs] = r.pick([[1.5, "1.5"], [2, "2"], [2.5, "2.5"], [3, "3"], [1.2, "1.2"], [4, "4"]]), x = r.int(2, 3), a = r.pick([20, 40, 50, 80, 120, 125, 200, 250, 400, 500]);
      const v = Math.round(a * b ** x * 1000) / 1000;
      if (!Number.isInteger(v) || v > 99999) return this.gen(r, d);
      return { stem: `${m(`y = ${num(a)}(${bs})^{x}`)}<br>In the given equation, ${m("x")} is the number of ${C[0]} and ${m("y")} is ${C[1]}. According to the equation, what is the predicted value of ${m("y")} ${x} ${x === 1 ? C[3].replace(/s$/, "") : C[3]} after the first measurement?`,
        accepted: [String(v)], value: v,
        expl: `Substitute ${m(`x = ${x}`)}: ${m(`y = ${num(a)}(${bs})^{${x}} = ${num(v).replace(",", "{,}")}`)} ${C[2]}.`,
        steps: ["Substitute the number of periods for x", "Evaluate the power, then multiply"] };
    }
    // H: time to reach a multiple, for doubling/tripling growth or halving decay, in varied contexts
    const kind = r.pick(["double", "double", "triple", "half"]);
    const ctx = r.pick([
      ["The number of bacteria in a culture", "hours"], ["The number of users of a new app", "weeks"],
      ["The value of an investment", "years"], ["The population of a colony of insects", "days"],
      ["The number of cells in a sample", "hours"], ["The area covered by an algae bloom", "days"]]);
    const decay = kind === "half";
    const base = kind === "triple" ? 3 : 2, word = { double: "doubles", triple: "triples", half: "is cut in half" }[kind];
    const thing = decay ? r.pick([["The mass of a radioactive substance", "years"], ["The amount of a medication in a patient's bloodstream", "hours"], ["The number of atoms of an unstable isotope", "days"]]) : ctx;
    const k = r.pick(decay ? [3, 4, 5, 6, 8, 10, 12] : [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40]);
    const n = r.int(base === 3 ? 2 : 3, base === 3 ? 4 : 6), f = base ** n;
    const askStart = r.next() < 0.4;
    let stem, val, expl;
    if (decay) {
      const A0 = f * r.int(2, 9) * (r.next() < 0.5 ? 1 : 10), A = A0 / f;
      stem = askStart
        ? `${thing[0]} ${word} every ${k} ${thing[1]}. After ${k * n} ${thing[1]}, ${num(A)} units remain. How many units were there at the start?`
        : `${thing[0]} ${word} every ${k} ${thing[1]}. How many ${thing[1]} does it take for the amount to decrease to ${m(`\\frac{1}{${f}}`)} of its original value?`;
      val = askStart ? A0 : k * n;
      expl = askStart ? `${k * n} ${thing[1]} is ${n} halvings, so the start was ${m(`${num(A)} \\cdot 2^{${n}} = ${num(A0)}`)}.`
        : `${m(`\\frac{1}{${f}} = \\left(\\frac{1}{2}\\right)^{${n}}`)}: ${n} halvings of ${k} ${thing[1]} each, ${m(`${n}(${k}) = ${k * n}`)}.`;
    } else {
      const S0 = r.int(2, 12) * r.pick([10, 25, 100]), S = S0 * f;
      stem = askStart
        ? `${thing[0]} ${word} every ${k} ${thing[1]}. After ${k * n} ${thing[1]} it is ${num(S)}. What was it at the start?`
        : `${thing[0]} ${word} every ${k} ${thing[1]}. How many ${thing[1]} does it take to increase by a factor of ${num(f)}?`;
      val = askStart ? S0 : k * n;
      expl = askStart ? `${k * n} ${thing[1]} is ${n} periods, so the start was ${m(`${num(S)} \\div ${base}^{${n}} = ${num(S0)}`)}.`
        : `${m(`${num(f)} = ${base}^{${n}}`)}: ${n} periods of ${k} ${thing[1]}, ${m(`${n}(${k}) = ${k * n}`)}.`;
    }
    return { stem, accepted: [String(val)], value: val, expl,
      steps: askStart ? ["Count the periods in the time span", `Undo the growth once per period`] : ["Write the factor as a power of the growth factor", "Multiply the number of periods by the period length"] };
  },
},
{
  id: "P.nlf.exp-context-time", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"],
  tags: ["exponential-model", "doubling", "time"],
  gen(r, d) {
    const a0 = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15]), per = r.pick([2, 3, 4, 5, 6]);
    const C = r.pick([["A culture of bacteria", "million bacteria per milliliter", "hours", "At the start of an experiment there were"],
      ["The number of followers of a new online account", "thousand followers", "weeks", "When the account was first checked it had"],
      ["The area of a patch of algae on a pond", "square meters", "days", "When it was first measured the patch covered"],
      ["A colony of ants", "thousand ants", "months", "When the colony was first counted it had"]]);
    if (d === "M") {
      const m0 = r.int(2, 4), v = a0 * 2 ** m0;
      const cands = [[a0 * 2 * m0, "doubled once and multiplied by the number of periods"], [a0 + m0, "added the periods"],
        [a0 * m0, "multiplied instead of doubling"], [v / 2, "used one fewer doubling"], [v * 2, "used one extra doubling"],
        [a0 * 2 ** (m0 + 1), "counted one period too many"], [v + 2, "added the period length"], [v - 2, "subtracted the period length"], [a0 * 3 ** m0, "tripled instead of doubling"], [v + a0, "added the starting amount"]];
      return { stem: `${C[0]} doubles every ${per} ${C[2]}. ${C[3]} ${a0} ${C[1]}. According to this pattern, how many ${C[1]} will there be ${per * m0} ${C[2]} later?`,
        ...mcq(m(v), distract(v, cands).map(([u, w]) => [m(u), w])),
        expl: `${per * m0} ${C[2]} is ${m0} doubling period${m0 === 1 ? "" : "s"}: ${m(`${a0}(2^{${m0}}) = ${v}`)}.`,
        steps: ["Count the doubling periods", "Multiply by 2 once per period"], value: v };
    }
    const n = r.int(3, 5), target = a0 * 2 ** n;
    const right = per * n;
    const cands = [[per * (n - 1), "used one fewer doubling"], [per * (n + 1), "used one extra doubling"], [n, "gave the number of doublings"],
      [target - a0, "gave the increase instead of the time"], [per, "gave one doubling time"], [a0 * n, "multiplied the start by the periods"]];
    return { stem: `${C[0]} doubles every ${per} ${C[2]}. ${C[3]} ${a0} ${C[1]}. According to this pattern, how many ${C[2]} after that will there be ${target} ${C[1]}?`,
      ...mcq(m(right), distract(right, cands).map(([u, w]) => [m(u), w])),
      expl: `${m(`${target} \\div ${a0} = ${2 ** n} = 2^{${n}}`)}, so the amount doubles ${n} times: ${m(`${n}(${per}) = ${right}`)} ${C[2]}.`,
      steps: ["Divide the target by the starting amount", "Write the ratio as a power of 2", "Multiply the number of doublings by the period"], value: right };
  },
},
{
  id: "P.nlf.input-for-output", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"],
  tags: ["input-for-output", "inverse", "nonlinear"],
  gen(r, d) {
    const f = r.pick(["f", "g", "p"]);
    const ints = (cs) => cs.filter(([u]) => Number.isInteger(u));   // no raw floats (sqrt of a non-square, v/(3a)) as choices
    if (d === "E") {
      if (r.next() < 0.5) {                              // f(x) = a sqrt(x)
        const a = r.int(2, 6), x0 = r.pick([4, 9, 16, 25, 36, 49, 64, 81, 100]), v = a * Math.sqrt(x0);
        const cands = ints([[v / a, "divided instead of squaring"], [v * v / a, "squared the output but not the coefficient"],
          [v - a, "subtracted the coefficient"], [v * v, "squared the output without dividing by the coefficient"], [v * a, "multiplied instead of dividing"],
          [v + a, "added the coefficient"]]);
        return { stem: `The function ${m(f)} is defined by ${m(`${f}(x) = ${a}\\sqrt{x}`)}. For what value of ${m("x")} does ${m(`${f}(x) = ${v}`)}?`,
          ...mcq(m(x0), distract(x0, cands).map(([u, w]) => [m(u), w])),
          expl: `${m(`${a}\\sqrt{x} = ${v}`)} gives ${m(`\\sqrt{x} = ${v / a}`)}, so ${m(`x = ${x0}`)}.`,
          steps: ["Divide both sides by the coefficient", "Square both sides"], value: x0 };
      }
      const r0 = r.int(2, 9), c = r.int(1, 20), v = r0 * r0 + c;
      const cands = ints([[-r0, "used the negative square root"], [v - c + r0, "added the constant a second time"], [v + c, "added the constant instead of subtracting"],
        [v, "gave the output"], [Math.sqrt(v), "ignored the constant"], [r0 * r0, "forgot to take the square root"], [Math.round((v - c) / 2), "divided by 2 instead of taking the square root"]]);
      return { stem: `The function ${m(f)} is defined by ${m(`${f}(x) = x^{2} + ${c}`)}. For which value of ${m("x")} is ${m(`${f}(x) = ${v}`)}?`,
        ...mcq(m(r0), distract(r0, cands).map(([u, w]) => [m(u), w])),
        expl: `${m(`x^{2} + ${c} = ${v}`)} gives ${m(`x^{2} = ${v - c}`)}, so ${m(`x = ${r0}`)} or ${m(`x = ${-r0}`)}; only ${m(r0)} is a choice.`,
        steps: ["Subtract the constant", "Take the square root"], value: r0 };
    }
    if (d === "M") {
      if (r.next() < 0.5) {                              // p n^3 = v
        const a = r.pick([2, 4, 5, 7]), r0 = r.int(2, 5), v = a * r0 ** 3;
        const cands = ints([[v / a, "stopped after dividing (did not take the cube root)"], [r0 ** 3, "cubed the solution"],
          [v / (3 * a), "divided by 3 instead of taking a cube root"], [r0 * a, "multiplied by the coefficient"],
          [r0 ** 2, "took a square root instead of a cube root"], [v - a, "subtracted the coefficient"], [r0 + 1, "took the cube root of the output without dividing first"]]);
        return { stem: `If ${m(`${f}(n) = ${a}n^{3}`)}, for what value of ${m("n")} does ${m(`${f}(n) = ${v}`)}?`,
          ...mcq(m(r0), distract(r0, cands).map(([u, w]) => [m(u), w])),
          expl: `${m(`${a}n^{3} = ${v}`)} gives ${m(`n^{3} = ${v / a}`)}, so ${m(`n = ${r0}`)}.`,
          steps: ["Divide both sides by the coefficient", "Take the cube root"], value: r0 };
      }
      const a = r.pick([2, 3, 4, 5]), b = r.int(1, 8), e = r.int(2, 4), v = 10 ** e, x0 = (e + b) / a;
      if (!Number.isInteger(x0)) return this.gen(r, d);
      // exact fractions, all typeset as TeX (no mixed plain-text / TeX choices)
      const cands = [[fr(e - b, a), "subtracted b instead of adding it"], [fr(e + b + a * b, a), "added b twice"], [fr(e, a), "ignored b"],
        [fr(e + b, 1), "forgot to divide by a"], [fr(v + b, a), "set the exponent equal to the output"], [fr(e * a + b, 1), "multiplied by a instead of dividing"]];
      return { stem: `The function ${m(f)} is defined by ${m(`${f}(x) = 10^{${a}x ${sg(-b)}}`)}. What is the value of ${m("x")} when ${m(`${f}(x)`)} is equal to ${num(v)}?`,
        ...mcq(m(String(x0)), distract(fr(x0), cands, (z) => fstr(z)).map(([u, w]) => [m(ftex(u)), w])),
        expl: `${num(v)} ${m(`= 10^{${e}}`)}, so ${m(`${a}x ${sg(-b)} = ${e}`)} and ${m(`x = ${x0}`)}.`,
        steps: ["Write the output as a power of 10", "Set the exponents equal", "Solve for x"], value: m(String(x0)) };
    }
    // H: f(x) = |c - ax|, f(k) = mk. Two cases; the case c - ak = -mk gives a negative k, which f (never negative) rejects.
    const a = r.pick([1, 2, 3]), mu = r.pick([3, 4, 5]), c = r.int(11, 80);
    if (a >= mu) return this.gen(r, d);
    const kf = fr(c, a + mu);
    const cands = [[fr(c, a - mu), "kept the negative solution of the second case (an absolute value is never negative)"], [fr(c, mu - a), "subtracted a from the multiplier"],
      [fr(c, a), "set f(k) equal to 0"], [fr(mu * c, a + mu), "found f(k) instead of k"], [fr(c, mu), "ignored the ax term"], [fr(2 * c, a + mu), "doubled the constant"]];
    return { stem: `${m(`${f}(x) = |${c} - ${coef(a)}|`)}<br>The function ${m(f)} is defined by the given equation. Which value of ${m("k")} makes ${m(`${f}(k) = ${mu}k`)} true?`,
      ...mcq(m(ftex(kf)), distract(kf, cands, (z) => fstr(z)).map(([u, w]) => [m(ftex(u)), w])),
      expl: `${m(`|${c} - ${coef(a, "k")}| = ${mu}k`)} needs ${m(`${mu}k \\ge 0`)}. Case 1: ${m(`${c} - ${coef(a, "k")} = ${mu}k`)} gives ${m(`k = ${ftex(kf)}`)}, which is positive. Case 2: ${m(`${c} - ${coef(a, "k")} = -${mu}k`)} gives ${m(`k = ${ftex(fr(c, a - mu))}`)}, which is negative, so it is not a solution.`,
      steps: ["Split the absolute value into two cases", "Solve each linear equation", "Reject a value that makes the right side negative"], value: m(ftex(kf)) };
  },
},
{
  id: "P.nlf.graph-read-spr", skill: "P.nlf", fmt: "spr", diffs: ["E", "M", "H"],
  tags: ["graph", "intercepts", "quadratic"],
  gen(r, d) {
    const a = (r.next() < 0.5 ? 1 : -1) * r.pick([1, 2]), h = r.int(1, 4), rr = r.int(1, 4);
    if (h === rr) return this.gen(r, d);
    const kk = -a * rr * rr, yi = a * h * h + kk;
    if (yi === 0 || yi % 2) return this.gen(r, d);   // the y-intercept is read off the y-axis: keep it on a labeled line (every 2)
    const xmin = Math.min(h - rr, 0) - 2, xmax = Math.max(h + rr, 0) + 2;
    const ymin = Math.min(kk, yi, -2) - 2, ymax = Math.max(kk, yi, 2) + 2;   // always show the x-axis (the intercepts are asked)
    const ylab = (ymax - ymin) / 2 > 12 ? 4 : 2;
    if (yi % ylab) return this.gen(r, d);                // the y-intercept sits on a labeled line
    const fig = ctxGraph({ xmin, xmax, ymin, ymax, xstep: 1, ystep: 2, xlab: 1, ylab, xlabel: "x", ylabel: "y", fn: (x) => a * (x - h) ** 2 + kk, read: { x: [h - rr, h + rr], y: [yi] } });
    const shown = r.pick([
      `The graph of the quadratic function ${m("f")} is shown in the ${m("xy")}-plane.`,
      `The graph of ${m("y = f(x)")} is shown for ${m(`${xmin} \\le x \\le ${xmax}`)}.`,
      `The graph of the quadratic function ${m("f")}, which opens ${a > 0 ? "upward" : "downward"}, is shown in the coordinate plane.`,
      `Shown is the graph of ${m("f")}, a quadratic function, for ${m(`${xmin} \\le x \\le ${xmax}`)}.`,
      `The graph of ${m("f")} is shown for ${m(`${xmin} \\le x \\le ${xmax}`)}, where ${m("f")} is a quadratic function.`,
      `The graph of the quadratic function ${m("f")} is shown for ${m("x")} between ${m(xmin)} and ${m(xmax)}.`,
    ]);
    if (d === "E") {
      return { passage: fig, stem: `${shown} The ${m("y")}-intercept of the graph is ${m(`(0, y)`)}. What is the value of ${m("y")}?`,
        accepted: [String(yi)], value: yi,
        expl: `The graph crosses the vertical axis at ${m(yi)}.`,
        steps: ["Locate x = 0 on the graph", "Read the y-value there"] };
    }
    if (d === "M") {
      // the parabola has two x-intercepts: say which one, so exactly one answer is correct
      const big = r.next() < 0.5, z = big ? h + rr : h - rr;
      return { passage: fig, stem: `${shown} The graph has two ${m("x")}-intercepts. The ${m("x")}-intercept with the ${big ? "greater" : "lesser"} ${m("x")}-coordinate is ${m(`(x, 0)`)}. What is the value of ${m("x")}?`,
        accepted: [String(z)], value: z,
        expl: `The graph crosses the horizontal axis at ${m(h - rr)} and ${m(h + rr)}; the ${big ? "greater" : "lesser"} of the two is ${m(z)}.`,
        steps: ["Find where the graph meets the horizontal axis", "Read the x-coordinate"] };
    }
    return { passage: fig, stem: `${shown} The graph of ${m("y = f(x) + c")} passes through the origin. What is the value of ${m("c")}?`,
      accepted: [String(-yi)], value: -yi,
      expl: `The graph of ${m("y = f(x)")} has y-intercept ${m(yi)}. Shifting it by ${m("c")} puts the y-intercept at ${m(yi + " + c")}; for that to be 0, ${m(`c = ${-yi}`)}.`,
      steps: ["Read the y-intercept of f", "Shifting by c changes the y-intercept by c", "Solve for c so the new intercept is 0"] };
  },
},
];

/* ================================= P.B (P.nle) ================================= */
export const P_NLE = [
{
  id: "P.nle.quad-formula-k", skill: "P.nle", fmt: "spr", diffs: ["M", "H"],
  tags: ["quadratic-formula", "radical-form", "discriminant"],
  gen(r, d) {
    if (d === "M") {                                     // x^2 + bx + c = 0, one solution (-b + sqrt k)/2
      const bOdd = r.next() < 0.5;
      const b = bOdd ? r.pick([3, 5, 7, 9, -3, -5, -7]) : r.pick([4, 6, 8, -4, -6]);
      const kc = bOdd ? r.pick([5, 13, 17, 21, 29, 33]) : r.pick([8, 12, 20, 24, 32]);
      if ((b * b - kc) % 4 !== 0) return this.gen(r, d);
      const c = (b * b - kc) / 4;
      const num0 = -b;
      return { stem: `${m(`x^{2} ${sg(b)}x ${sg(c)} = 0`)}<br>One solution to the given equation can be written as ${m(`\\frac{${num0 < 0 ? `- ${-num0}` : num0} + \\sqrt{k}}{2}`)}, where ${m("k")} is a constant. What is the value of ${m("k")}?`,
        accepted: [String(kc)], value: kc,
        expl: `For ${m(`x^{2} ${sg(b)}x ${sg(c)} = 0`)}, the quadratic formula gives ${m(`x = \\frac{${num0} \\pm \\sqrt{${b * b} - 4(${c})}}{2} = \\frac{${num0} \\pm \\sqrt{${kc}}}{2}`)}. So ${m(`k = ${kc}`)}.`,
        steps: ["Identify a, b and c", "Compute b² − 4ac", "Match the radical part to k"] };
    }
    const b = r.pick([4, 6, 8, -4, -6, -8]), k0 = r.pick([7, 11, 15, 17, 19, 23, 29]), c = (b * b) / 4 - k0;
    if (!Number.isInteger(c) || c === 0) return this.gen(r, d);
    // roots of x^2 + bx + c = 0 are -b/2 +- sqrt(b^2/4 - c) = -b/2 +- sqrt(k0)
    const half = -b / 2;
    return { stem: `${m(`x^{2} ${sg(b)}x ${sg(c)} = 0`)}<br>One solution to the given equation can be written as ${m(`${half} + \\sqrt{k}`)}, where ${m("k")} is a constant. What is the value of ${m("k")}?`,
      accepted: [String(k0)], value: k0,
      expl: `The quadratic formula gives ${m(`x = \\frac{${-b} \\pm \\sqrt{${b * b} - 4(${c})}}{2} = \\frac{${-b} \\pm \\sqrt{${b * b - 4 * c}}}{2}`)}. Since ${m(`\\sqrt{${b * b - 4 * c}} = \\sqrt{4 \\cdot ${k0}} = 2\\sqrt{${k0}}`)}, this is ${m(`x = ${half} \\pm \\sqrt{${k0}}`)}. So ${m(`k = ${k0}`)}.`,
      steps: ["Use the quadratic formula and simplify the root", "Write the square root as one radical", "Match k"] };
  },
},
{
  id: "P.nle.quad-formula-all", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"],
  tags: ["quadratic-formula", "radical-form", "solutions"],
  gen(r, d) {
    const a = d === "M" ? r.pick([1, 2]) : r.pick([2, 3]), b = r.nonzero(-9, 9), c = r.pick([-9, -6, -4, -2, 2, 3, 4, 6]);
    const disc = b * b - 4 * a * c;
    if (disc <= 0 || Number.isInteger(Math.sqrt(disc))) return this.gen(r, d);
    // simplified radical form, as official keys print it: (B +- S sqrt Q) / D with sqrt Q squarefree and gcd(B, S, D) = 1
    const sqf = (n) => { let s = 1; for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; s *= k; } return [s, n]; };
    const surd = (s, q) => `${s === 1 ? "" : s}\\sqrt{${q}}`;
    const form = (B, D0, den, pm = "\\pm") => {     // x = (B pm sqrt(D0)) / den, simplified; null if D0 is not a positive non-square
      if (!(D0 > 0) || Number.isInteger(Math.sqrt(D0))) return null;
      let [s, q] = sqf(D0), D = den; if (D < 0) { D = -D; B = -B; }
      const g = gcd(gcd(B, s), D); B /= g; s /= g; D /= g;
      const top = `${B === 0 ? "" : `${B} `}${B === 0 && pm === "+" ? "" : pm} ${surd(s, q)}`.trim();
      return `x = ${D === 1 ? top : `\\frac{${top}}{${D}}`}`;
    };
    const right = form(-b, disc, 2 * a);
    const [s0, q0] = sqf(disc);
    const wrongs = [
      [form(b, disc, 2 * a), "sign error on the b term"],
      [form(-b, b * b - a * c, 2 * a), "used b² − ac under the radical"],
      [form(-b, b * b + 4 * a * c, 2 * a), "added 4ac instead of subtracting"],
      [form(-b, disc, a), "forgot the 2 in the denominator"],
      [a > 1 ? form(-b, disc, 2) : null, "used 2 as the denominator instead of 2a"],
      [`x = ${ftex(fr(-b, 2 * a))} \\pm ${surd(s0, q0)}`, "divided only the b term by 2a"],
      [form(-b, disc, 2 * a, "+"), "gave only one of the two solutions"],
      [form(-b, b * b - 2 * a * c, 2 * a), "used 2ac instead of 4ac"],
    ].filter(([t]) => t && t !== right);
    return { stem: `${m(`${a === 1 ? "" : a}x^{2} ${b < 0 ? "-" : "+"} ${coef(Math.abs(b))} ${sg(c)} = 0`)}<br>What are all possible solutions to the given equation?`,
      ...tmcq(m(right), wrongs.map(([t, w]) => [m(t), w])),
      expl: `The quadratic formula: ${m(`x = \\frac{${-b} \\pm \\sqrt{${b * b} - 4(${a})(${c})}}{${2 * a}} = \\frac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}}`)}${s0 > 1 ? `. Since ${m(`\\sqrt{${disc}} = ${surd(s0, q0)}`)}, this simplifies to ${m(right)}` : right !== `x = \\frac{${-b} \\pm \\sqrt{${disc}}}{${2 * a}}` ? `, which simplifies to ${m(right)}` : ""}.`,
      steps: ["Identify a, b and c", "Compute b² − 4ac", "Simplify the radical and reduce", "Write both solutions with ±"] };
  },
},
{
  id: "P.nle.system-param", skill: "P.nle", fmt: "spr", diffs: ["H"],
  tags: ["system", "parameter", "tangent"],
  gen(r) {
    if (r.next() < 0.6) {                                // line and parabola meet exactly once
      const x0 = r.int(3, 9), c1 = r.pick([1, 2, 3, 4, 5, 6, 7, 9, 11]);
      const twice = x0 * x0 + c1;
      const kNum = twice / 2, B = 2 * x0 - 1;
      const acc = Number.isInteger(kNum) ? [String(kNum)] : [String(kNum), `${twice}/2`];
      return { stem: `${sysTex(`y + k = x + ${c1}`, `y - k = x^{2} - ${B}x`)}<br>For exactly one value of the constant ${m("k")}, the graphs of these two equations meet at a single point. What is that value of ${m("k")}?`,
        accepted: acc, value: kNum,
        expl: `Substitute: ${m(`x + ${c1} - k = x^{2} - ${B}x + k`)}, so ${m(`x^{2} - ${B + 1}x + 2k - ${c1} = 0`)}. Exactly one solution means the discriminant is 0: ${m(`${(B + 1) * (B + 1)} - 4(2k - ${c1}) = 0`)}, so ${m(`k = ${twice}/2 = ${kNum}`)}.`,
        steps: ["Substitute one equation into the other", "Set the discriminant of the quadratic equal to 0", "Solve for k"] };
    }
    // x^2 + Bx + (k - c2) = 0 has no real roots when B^2 - 4(k - c2) < 0, i.e. k > B^2/4 + c2
    const B = r.pick([4, 6, 8, 10]), c2 = r.pick([2, 4, 6, 8]);
    const thr = (B * B) / 4 + c2, least = Math.floor(thr) + 1;
    return { stem: `${sysTex(`y = ${c2}`, `y = x^{2} + ${B}x + k`)}<br>Here ${m("k")} is a positive integer, and no ordered pair ${m("(x, y)")} satisfies both equations. What is the smallest value ${m("k")} could have?`,
      accepted: [String(least)], value: least,
      expl: `Substitute: ${m(`x^{2} + ${B}x + k - ${c2} = 0`)}. No real solutions needs ${m(`k > ${thr}`)}, so the least integer is ${m(least)}.`,
      steps: ["Substitute the linear equation into the quadratic", "Write it as a quadratic equal to 0", "Require the discriminant to be negative", "Take the least integer k"] };
  },
},
];
