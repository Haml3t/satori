// Headless-Chrome figure/render linter for tools/audit_solvable.mjs (REPORT ONLY).
// Renders items in the app's test-screen markup (css/app.css + KaTeX auto-render, <!DOCTYPE html>) at 390px and
// 820px and inspects every SVG figure + the rendered text.
// Usage: PW=<dir with node_modules/playwright-core> CHROME=<chrome> node tools/audit_figures.cjs items.json out.json pngDir repoRoot
const path = require("path"), fs = require("fs");
const pwDir = process.env.PW || "playwright-core";
const { chromium } = require(fs.existsSync(path.join(pwDir, "node_modules/playwright-core")) ? path.join(pwDir, "node_modules/playwright-core") : pwDir);
const [itemsFile, outFile, pngDir, ROOT] = process.argv.slice(2);
const CHROME = process.env.CHROME || path.join(process.env.HOME, ".cache/ms-playwright/chromium-1234/chrome-linux64/chrome");
const BATCH = +(process.env.BATCH || 60);
const items = JSON.parse(fs.readFileSync(itemsFile, "utf8"));
fs.mkdirSync(pngDir, { recursive: true });

// figure helper -> source (for the "needs instrumentation" list and the report)
const HELPERS = {
  "graph in the xy-plane": "js/gens/graph.js:11 plane()",
  "graph in the coordinate plane": "js/gens/gaps3-hp.js:27 ctxGraph()",
  "scatterplot": "js/gens/Q.svg.js:12 scatter()",
  "dot plot": "js/gens/Q.svg.js:44 dotplot()",
  "bar graph": "js/gens/Q.svg.js:60 bars()",
  "histogram": "js/gens/gaps2-b-svg.js:9 histogram()",
  "box plot": "js/gens/gaps2-b-svg.js:31 boxplot()",
  "line graph": "js/gens/gaps3-qs.js:22 lineGraph()",
  "bar chart": "js/gens/gaps3-qs.js:44 barChart()",
  "geo": "js/gens/geo.js:9 svg() (triFig/sectorFig/...)",
};

const esc = (s) => String(s);
function pageHtml(batch) {
  const LET = "ABCD";
  const cards = batch.map((it, i) => `<div class="item" data-i="${i}"><main class="bb-main with-sp">
    <section class="bb-left">${it.passage ? `<div class="passage">${it.passage}</div>` : ""}</section>
    <section class="bb-right"><div class="stem">${it.stem}</div>
    ${it.fmt === "mcq" && it.choices ? `<div class="choices">${it.choices.map((c, k) => `<div class="choice-row"><button class="choice"><span class="letter">${LET[k]}</span><span class="ctext">${c}</span></button></div>`).join("")}</div>` : `<div class="spr"><input></div>`}
    </section></main></div>`).join("\n");
  const base = `file://${ROOT.replace(/\/$/, "")}/`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${base}vendor/katex/katex.min.css"><link rel="stylesheet" href="${base}css/app.css">
<script src="${base}vendor/katex/katex.min.js"></script><script src="${base}vendor/katex/auto-render.min.js"></script>
<style>.item{border-bottom:3px solid #888;background:#fff} .bb-left{min-height:0!important}</style></head><body>${cards}
<script>renderMathInElement(document.body,{delimiters:[{left:"$",right:"$",display:false}],ignoredClasses:["nomath"],throwOnError:false});document.body.dataset.ready=1</script></body></html>`;
}

// ------------------------------------------------------------------ in-page measurement
function measure({ width, meta }) {
  const out = [];
  const lum = (c) => { if (!c) return 0; c = c.trim().toLowerCase(); if (c === "black") return 0; if (c === "white") return 1;
    const m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/); if (!m) return 0; let h = m[1]; if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    return (parseInt(h.slice(0, 2), 16) + parseInt(h.slice(2, 4), 16) + parseInt(h.slice(4, 6), 16)) / 765; };
  const numOf = (s) => { const t = s.replace(/\u2212/g, "-").replace(/[,$%]/g, "").trim(); return /^-?\d+(\.\d+)?$/.test(t) ? +t : null; };
  const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const nice = (v) => { if (!(v > 0)) return false; const e = Math.pow(10, Math.floor(Math.log10(v) + 1e-9)); const m = Math.round((v / e) * 1000) / 1000; return [1, 2, 2.5, 5].includes(m); };
  document.querySelectorAll(".item").forEach((el, i) => {
    const M = meta[i]; const flags = []; const add = (cls, detail) => flags.push({ cls, detail });
    // KaTeX errors / raw TeX
    const ke = el.querySelectorAll(".katex-error"); if (ke.length) add("katex-error", (ke[0].getAttribute("title") || ke[0].textContent).slice(0, 120));
    const cl = el.cloneNode(true); cl.querySelectorAll(".katex, svg, input").forEach((n) => n.remove());
    const txt = cl.innerText || cl.textContent;
    const raw = txt.match(/\\[a-zA-Z]+|\\[{}]|\^\{|_\{|\$(?![\d.,\-])/);
    if (raw) add("raw-tex", txt.slice(Math.max(0, raw.index - 30), raw.index + 30).replace(/\s+/g, " "));
    // overflow of the question card (scroll containers) or anything poking past the viewport
    for (const sec of el.querySelectorAll(".bb-left, .bb-right")) if (sec.scrollWidth > sec.clientWidth + 1) add("card-overflow", `${sec.className.split(" ")[0]} scrollWidth ${sec.scrollWidth} > ${sec.clientWidth} @${width}px`);
    // figures
    el.querySelectorAll("svg").forEach((svg, si) => {
      const vb = (svg.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
      const label = svg.getAttribute("aria-label") || (svg.getAttribute("font-size") === "15" ? "geo" : "other");
      const sr = svg.getBoundingClientRect(); if (!sr.width) return;
      const scale = vb.length === 4 ? sr.width / vb[2] : 1;
      const texts = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim());
      const rects = texts.map((t) => t.getBoundingClientRect());
      const tag = `fig${si + 1}(${label})`;
      // SVG text is never run through KaTeX: any TeX there shows raw ("40\\sqrt{3}")
      for (const t of texts) if (/\\[a-zA-Z]+|\$|\^\{|_\{/.test(t.textContent)) { add("raw-tex", `${tag} figure label "${t.textContent.trim().slice(0, 40)}"`); break; }
      // text outside viewBox (clipped)
      rects.forEach((r, k) => { if (r.left < sr.left - 2 || r.right > sr.right + 2 || r.top < sr.top - 2 || r.bottom > sr.bottom + 2) add("text-outside-viewbox", `${tag} "${texts[k].textContent.trim().slice(0, 30)}"`); });
      // overlapping text boxes
      for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) {
        const A = rects[a], B = rects[b];
        const w = Math.min(A.right, B.right) - Math.max(A.left, B.left) - 1, h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) - 1;
        if (w > 1 && h > 1 && w * h > 0.15 * Math.min(A.width * A.height, B.width * B.height)) { add("text-overlap", `${tag} "${texts[a].textContent.trim().slice(0, 20)}" x "${texts[b].textContent.trim().slice(0, 20)}"`); }
      }
      // font size
      if (width <= 400 && texts.length) {
        const mn = Math.min(...texts.map((t) => parseFloat(getComputedStyle(t).fontSize) * scale));
        if (mn < 10) add("font<10px@390", `${tag} smallest text ${mn.toFixed(1)}px`);
      }
      // ------------- chart semantics (user units from attributes; helpers use no transforms except rotated titles)
      const CHART = ["graph in the xy-plane", "graph in the coordinate plane", "scatterplot", "dot plot", "bar graph", "histogram", "box plot", "line graph", "bar chart"];
      if (!CHART.includes(label)) return;
      const A = (n, k) => parseFloat(n.getAttribute(k));
      const lines = [...svg.querySelectorAll("line")].map((l) => ({ x1: A(l, "x1"), y1: A(l, "y1"), x2: A(l, "x2"), y2: A(l, "y2"), st: l.getAttribute("stroke"), sw: parseFloat(l.getAttribute("stroke-width") || "1") }));
      const light = lines.filter((l) => { const v = lum(l.st); return v > 0.6 && v < 0.99; });
      const black = lines.filter((l) => lum(l.st) < 0.2 && Math.hypot(l.x2 - l.x1, l.y2 - l.y1) > 40);
      const vGrid = [...light.filter((l) => Math.abs(l.x1 - l.x2) < 0.01).map((l) => l.x1), ...black.filter((l) => Math.abs(l.x1 - l.x2) < 0.01).map((l) => l.x1)];
      const hGrid = [...light.filter((l) => Math.abs(l.y1 - l.y2) < 0.01).map((l) => l.y1), ...black.filter((l) => Math.abs(l.y1 - l.y2) < 0.01).map((l) => l.y1)];
      const T = texts.map((t) => ({ s: t.textContent.trim(), x: A(t, "x"), y: A(t, "y"), anc: t.getAttribute("text-anchor") || "start", rot: /rotate/.test(t.getAttribute("transform") || ""), n: numOf(t.textContent) }));
      const mode = (arr) => { const c = {}; arr.forEach((v) => (c[Math.round(v)] = (c[Math.round(v)] || 0) + 1)); const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return best ? [+best[0], best[1]] : [null, 0]; };
      const midNum = T.filter((t) => t.anc === "middle" && !t.rot && t.n != null);
      const xCand = midNum.length >= 2 ? midNum : T.filter((t) => t.anc === "middle" && !t.rot && t.y > vb[3] * 0.55);
      const [xRow] = mode(xCand.map((t) => t.y));
      const xTicks = xCand.filter((t) => Math.abs(t.y - xRow) < 1.5);
      const yCand = T.filter((t) => t.anc === "end" && t.n != null);
      const [yCol] = mode(yCand.map((t) => t.x));
      const yTicks = yCand.filter((t) => Math.abs(t.x - yCol) < 1.5);
      const isO = T.some((t) => t.s === "O");
      const xNum = xTicks.filter((t) => t.n != null), yNum = yTicks.filter((t) => t.n != null);
      const needY = !["dot plot", "box plot"].includes(label), xNumeric = ["graph in the xy-plane", "graph in the coordinate plane", "scatterplot", "dot plot", "box plot"].includes(label) || (label === "histogram" && xNum.length >= 2);
      const nz = (a) => a.filter((t) => Math.abs(t.n) > 1e-9);
      // A. tick labels present
      if (xNumeric && nz(xNum).length < 2) add("figure-missing-tick-labels", `${tag} x-axis has ${nz(xNum).length} non-zero numeric labels`);
      if (!xNumeric && xTicks.length < 2) add("figure-missing-tick-labels", `${tag} x-axis has ${xTicks.length} category labels`);
      if (needY && nz(yNum).length < 2) add("figure-missing-tick-labels", `${tag} y-axis has ${nz(yNum).length} non-zero numeric labels`);
      // calibration value -> user units
      const fit = (pairs) => { if (pairs.length < 2) return null; const n = pairs.length, mx = pairs.reduce((a, p) => a + p[0], 0) / n, my = pairs.reduce((a, p) => a + p[1], 0) / n;
        let sxx = 0, sxy = 0; pairs.forEach(([v, u]) => { sxx += (v - mx) ** 2; sxy += (v - mx) * (u - my); }); if (!sxx) return null; const a = sxy / sxx, b = my - a * mx;
        const res = Math.max(...pairs.map(([v, u]) => Math.abs(a * v + b - u))); return { a, b, res, toU: (v) => a * v + b, toV: (u) => (u - b) / a }; };
      const calX = xNumeric ? fit(xNum.map((t) => [t.n, t.x])) : null;
      const calY = needY ? fit(yNum.map((t) => [t.n, t.y - 4])) : null;
      if (calX && calX.res > 1.5) add("scale-inconsistent", `${tag} x labels off a linear scale by ${calX.res.toFixed(1)}`);
      if (calY && calY.res > 1.5) add("scale-inconsistent", `${tag} y labels off a linear scale by ${calY.res.toFixed(1)}`);
      // B. scale readability: label step vs grid step
      const axisInfo = (cal, grid, ticks, name) => {
        if (!cal) return null;
        const gv = [...new Set(grid.map((u) => Math.round(cal.toV(u) * 1e6) / 1e6))].sort((a, b) => a - b);
        const diffs = gv.slice(1).map((v, k) => v - gv[k]).filter((d) => d > 1e-9);
        let gstep = median(diffs);
        const lv = ticks.map((t) => t.n).sort((a, b) => a - b), ldiffs = lv.slice(1).map((v, k) => v - lv[k]);
        const lstep = median(ldiffs);
        const lo = Math.min(cal.toV(Math.min(...grid)), cal.toV(Math.max(...grid))), hi = Math.max(cal.toV(Math.min(...grid)), cal.toV(Math.max(...grid)));
        if (gstep && lstep) {
          const k = lstep / gstep;
          if (Math.abs(k - Math.round(k)) <= 0.08) { gstep = lstep / Math.round(k); }   // snap pixel-rounding noise
          if (Math.abs(k - Math.round(k)) > 0.08) add("axis-scale-unreadable", `${tag} ${name}: labels every ${+lstep.toFixed(4)} but gridlines every ${+gstep.toFixed(4)} (labels fall between gridlines)`);
          else if (k > 5.01) add("axis-scale-unreadable", `${tag} ${name}: ${Math.round(k) - 1} unlabeled gridlines between labels (grid ${+gstep.toFixed(4)}, labels ${+lstep.toFixed(4)})`);
          else if (k > 1.01 && !nice(gstep)) add("grid-step-odd", `${tag} ${name}: unlabeled gridlines every ${+gstep.toFixed(4)} (not a round step)`);
        }
        if (gstep && width <= 400) { const px = Math.abs(cal.a * gstep) * scale; if (px < 6) add("grid-too-dense", `${tag} ${name}: gridlines ${px.toFixed(1)}px apart at ${width}px (grid ${+gstep.toFixed(4)})`); }
        return { gv, gstep, lstep, lo, hi, labels: lv };
      };
      const ax = xNumeric ? axisInfo(calX, vGrid, xNum, "x") : null;
      const ay = needY ? axisInfo(calY, hGrid, yNum, "y") : null;
      // C. axis titles where the item has a real-world context
      const titleX = T.some((t) => t.anc === "middle" && !t.rot && t.n == null && t.y > (xRow || 0) + 4 && t.s.length > 1);
      const titleY = T.some((t) => t.rot && t.s.length > 1);
      if (M.ctx) {
        if (label === "graph in the xy-plane") add("context-plane-no-titles", `${tag} context item drawn with plane() (axes only 'x'/'y', no titles or units)`);
        else if (!titleX || (needY && !titleY)) add("axis-title-missing", `${tag} missing ${!titleX ? "x" : ""}${!titleX && needY && !titleY ? "+" : ""}${needY && !titleY ? "y" : ""} axis title`);
      }
      const onGrid = (u, grid, tol = 1.1) => grid.some((g) => Math.abs(g - u) <= tol);
      // D. marked points on gridline intersections (plane / context graph / line graph)
      if (["graph in the xy-plane", "graph in the coordinate plane", "line graph"].includes(label)) {
        for (const c of svg.querySelectorAll("circle")) {
          const cx = A(c, "cx"), cy = A(c, "cy");
          const labelled = T.some((t) => Math.hypot(t.x - cx, t.y - cy) < 22 && /\d/.test(t.s) && /[(,]/.test(t.s));
          if (labelled) continue;
          const okX = label === "line graph" ? true : onGrid(cx, vGrid), okY = onGrid(cy, hGrid);
          if (!okX || !okY) add("point-off-grid", `${tag} point at (${calX ? +calX.toV(cx).toFixed(2) : cx}, ${calY ? +calY.toV(cy).toFixed(2) : cy}) not on a gridline`);
        }
      }
      // E. bar tops on gridlines
      if (["bar graph", "bar chart", "histogram"].includes(label)) {
        for (const r of svg.querySelectorAll("rect")) { const y = A(r, "y"); if (!onGrid(y, hGrid, 0.9)) add("bar-off-grid", `${tag} bar top ${calY ? +calY.toV(y).toFixed(2) : y} between gridlines`); }
      }
      // F. curves: lattice points the student can read the equation from
      if (["graph in the xy-plane", "graph in the coordinate plane"].includes(label) && hGrid.length && vGrid.length) {
        const x0 = Math.min(...vGrid), x1 = Math.max(...vGrid), y0 = Math.min(...hGrid), y1 = Math.max(...hGrid);
        for (const pl of svg.querySelectorAll("polyline")) {
          const P = pl.getAttribute("points").trim().split(/\s+/).map((p) => p.split(",").map(Number)).filter((p) => p.length === 2);
          if (P.length < 3) continue;
          const hits = new Set();
          for (const gx of new Set(vGrid)) {
            for (let k = 1; k < P.length; k++) {
              const [ax_, ay_] = P[k - 1], [bx, by] = P[k];
              if ((ax_ - gx) * (bx - gx) > 0 || ax_ === bx) continue;
              const y = ay_ + ((gx - ax_) / (bx - ax_)) * (by - ay_);
              if (y < y0 - 0.5 || y > y1 + 0.5) continue;
              if (onGrid(y, hGrid, 1.2)) hits.add(`${Math.round(gx)},${Math.round(y)}`);
            }
          }
          if (hits.size < 2) add("curve-lattice<2", `${tag} plotted curve passes through ${hits.size} gridline intersection(s)`);
        }
      }
      // G. read targets: values the stem asks the student to read off the figure must sit on a gridline
      if (M.read && (ax || ay)) {
        const axes = [ax && ["x", ax], ay && ["y", ay]].filter(Boolean);
        const inRange = (v, a) => v >= a.lo - 1e-9 && v <= a.hi + 1e-9;
        const onAx = (v, a) => a.gstep ? a.gv.some((g) => Math.abs(g - v) < 0.05 * a.gstep) : a.labels.includes(v);
        const argOut = ax && M.read.args.some((v) => !inRange(v, ax));   // asked at an x outside the figure: answered from the equation, not read
        if (M.read.key != null && !argOut && !M.read.eqGiven) {
          const cands = axes.filter(([, a]) => inRange(M.read.key, a));
          if (cands.length && !cands.some(([, a]) => onAx(M.read.key, a))) add("read-target-off-grid", `${tag} key ${M.read.key} lies inside the ${cands.map((c) => c[0]).join("/")} range but on no gridline`);
          if (!cands.length && M.read.args.length && ay && ["graph in the xy-plane", "graph in the coordinate plane"].includes(label)) add("read-target-outside-window", `${tag} key ${M.read.key} is outside the drawn y range [${+ay.lo.toFixed(2)}, ${+ay.hi.toFixed(2)}]`);
        }
        if (ax) for (const v of M.read.args) if (inRange(v, ax) && !onAx(v, ax)) add("read-target-off-grid", `${tag} stem value x=${v} is not on an x gridline`);
      }
    });
    out.push(flags);
  });
  return out;
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--allow-file-access-from-files"] });
  const res = {}, pngs = {}, shot = new Set(); let pages = 0;
  const tmpHtml = path.join(path.dirname(itemsFile), "batch.html");
  const t0 = Date.now();
  for (const width of [390, 820]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: width <= 400 ? 2 : 1 });
    page.on("pageerror", (e) => console.error("pageerror", e.message));
    for (let b = 0; b < items.length; b += BATCH) {
      const batch = items.slice(b, b + BATCH);
      fs.writeFileSync(tmpHtml, pageHtml(batch));
      await page.goto("file://" + tmpHtml);
      await page.waitForSelector("body[data-ready]", { timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      const meta = batch.map((it) => ({ ctx: it.ctx, read: it.read }));
      const flags = await page.evaluate(measure, { width, meta });
      pages++;
      for (let i = 0; i < batch.length; i++) {
        const it = batch[i]; const arr = (res[it.k] ??= []);
        for (const f of flags[i]) if (!arr.some((x) => x.cls === f.cls && x.detail.replace(/@\d+px/, "") === f.detail.replace(/@\d+px/, ""))) arr.push(f);
        // one PNG per cell x defect class (first example) + items the text pass asked for
        const keys = flags[i].map((f) => `${it.tpl}|${it.diff}|${f.cls}`).filter((k) => !shot.has(k));
        const wantText = width === 390 && it.wantPng && !pngs[it.k];
        if ((keys.length || wantText) && !pngs[it.k]) {
          keys.forEach((k) => shot.add(k));
          const file = path.join(pngDir, `${it.tpl}_${it.diff}_${it.seed}_${width}.png`.replace(/[^\w.\-]/g, "_"));
          try { await (await page.$(`.item[data-i="${i}"]`)).screenshot({ path: file }); pngs[it.k] = file; } catch (e) { console.error("shot", it.k, e.message); }
        }
      }
      if (pages % 20 === 0) console.error(`  fig pass: width ${width}, ${b + batch.length}/${items.length} items, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    await page.close();
  }
  await browser.close();
  // helpers that expose no metadata: the read-target and title checks above are inferred from SVG geometry
  const needsInstrumentation = Object.entries(HELPERS).map(([k, v]) => ({ helper: v, figure: k,
    why: "no metadata about which value the stem asks the student to read; read-target checks infer it from the stem text + tick labels" }));
  fs.writeFileSync(outFile, JSON.stringify({ items: res, pngs, meta: { needsInstrumentation, helpers: HELPERS } }));
  console.error(`figure pass done: ${items.length} items x 2 widths, ${Object.keys(pngs).length} PNGs, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})().catch((e) => { console.error(e); process.exit(1); });
