// Scratch pad: stylus/mouse ink (pressure-aware, palm rejection when a pen is seen) or typed lines.
// Step counting is deterministic:
//   typed: each non-empty line = one step
//   ink:   strokes are grouped into written lines by vertical position; each line of writing = one step
// The tutor can correct the count on the review screen.

export function createScratch(host, { onChange } = {}) {
  host.innerHTML = `
    <div class="sp-bar">
      <div class="seg"><button data-mode="ink" class="on">✎ Pen</button><button data-mode="type">⌨ Type</button></div>
      <span class="sp-tools">
        <button data-act="erase" title="Eraser">⌫ Eraser</button>
        <button data-act="undo" title="Undo">↶</button>
        <button data-act="clear" title="Clear">Clear</button>
      </span>
      <span class="sp-count" title="Steps written / steps expected"></span>
    </div>
    <div class="sp-body">
      <canvas class="sp-canvas"></canvas>
      <textarea class="sp-text" hidden placeholder="One step per line, e.g.&#10;3x + 5 = 20&#10;3x = 15&#10;x = 5"></textarea>
    </div>`;
  const cv = host.querySelector("canvas"), ta = host.querySelector("textarea"), cnt = host.querySelector(".sp-count");
  const ctx = cv.getContext("2d");
  let mode = "ink", strokes = [], cur = null, erasing = false, penSeen = false, required = 0;

  function resize() {
    const r = cv.parentElement.getBoundingClientRect(), dpr = devicePixelRatio || 1;
    cv.width = r.width * dpr; cv.height = r.height * dpr; cv.style.width = r.width + "px"; cv.style.height = r.height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    // faint ruled lines help students write one step per line
    ctx.strokeStyle = "#e8edf3"; ctx.lineWidth = 1;
    for (let y = 40; y < cv.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); }
    ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#1b2b48";
    for (const s of strokes) {
      for (let i = 1; i < s.length; i++) {
        ctx.lineWidth = 1 + 2.2 * (s[i][2] ?? 0.5);
        ctx.beginPath(); ctx.moveTo(s[i - 1][0], s[i - 1][1]); ctx.lineTo(s[i][0], s[i][1]); ctx.stroke();
      }
    }
  }
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure || 0.5]; };
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "pen") penSeen = true;
    if (penSeen && e.pointerType === "touch") return;      // palm rejection once a pen has been used
    cv.setPointerCapture(e.pointerId);
    if (erasing) { eraseAt(pt(e)); cur = "erase"; return; }
    cur = [pt(e)];
  });
  cv.addEventListener("pointermove", (e) => {
    if (!cur) return;
    if (cur === "erase") { eraseAt(pt(e)); return; }
    for (const ce of e.getCoalescedEvents?.() || [e]) cur.push(pt(ce));
    const n = cur.length; ctx.lineWidth = 1 + 2.2 * cur[n - 1][2]; ctx.strokeStyle = "#1b2b48";
    ctx.beginPath(); ctx.moveTo(cur[n - 2][0], cur[n - 2][1]); ctx.lineTo(cur[n - 1][0], cur[n - 1][1]); ctx.stroke();
  });
  const end = () => { if (cur && cur !== "erase" && cur.length > 1) strokes.push(cur); cur = null; changed(); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.style.touchAction = "none";
  function eraseAt([x, y]) {
    const before = strokes.length;
    strokes = strokes.filter((s) => !s.some((p) => Math.hypot(p[0] - x, p[1] - y) < 12));
    if (strokes.length !== before) { draw(); changed(); }
  }
  ta.addEventListener("input", changed);

  host.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => setMode(b.dataset.mode));
  host.querySelector("[data-act=undo]").onclick = () => { strokes.pop(); draw(); changed(); };
  host.querySelector("[data-act=clear]").onclick = () => { if (mode === "ink") { strokes = []; draw(); } else ta.value = ""; changed(); };
  const eb = host.querySelector("[data-act=erase]");
  eb.onclick = () => { erasing = !erasing; eb.classList.toggle("on", erasing); };

  function setMode(m) {
    mode = m;
    host.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
    cv.hidden = m !== "ink"; ta.hidden = m !== "type";
    host.querySelector(".sp-tools").style.visibility = m === "ink" ? "visible" : "hidden";
    if (m === "type") ta.focus(); else resize();
    changed();
  }

  // Lines of handwriting: sort strokes by vertical center, start a new line when the gap
  // to the current line's band exceeds ~60% of typical stroke height (min 14px).
  function inkLines() {
    if (!strokes.length) return 0;
    const boxes = strokes.map((s) => { const ys = s.map((p) => p[1]); return [Math.min(...ys), Math.max(...ys)]; })
      .filter(([a, b]) => b - a < 140);                       // ignore huge strokes (arrows, crossing out)
    if (!boxes.length) return 1;
    boxes.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    const h = Math.max(14, median(boxes.map(([a, b]) => b - a)));
    let lines = 1, lo = boxes[0][0], hi = boxes[0][1];
    for (const [a, b] of boxes.slice(1)) {
      const c = (a + b) / 2;
      if (c > hi + 0.35 * h) { lines++; lo = a; hi = b; } else { lo = Math.min(lo, a); hi = Math.max(hi, b); }
    }
    return lines;
  }
  const typedLines = () => ta.value.split("\n").filter((l) => l.trim()).length;
  // Steps shown = lines of work minus the line that just restates the problem (if more than one line).
  function count() {
    const n = mode === "ink" ? inkLines() : typedLines();
    return n;
  }
  function changed() {
    const n = count();
    cnt.textContent = required ? `steps ${Math.min(n, required)}/${required}` : `${n} lines`;
    cnt.classList.toggle("full", required && n >= required);
    onChange?.(state());
  }
  function state() { return { mode, lines: count(), strokes: mode === "ink" ? strokes : null, text: mode === "type" ? ta.value : null }; }
  function load(s, req) {
    required = req || 0;
    strokes = s?.strokes || []; ta.value = s?.text || "";
    setMode(s?.mode || (localStorage.getItem("satori.spmode") || "ink"));
  }
  new ResizeObserver(() => mode === "ink" && resize()).observe(host.querySelector(".sp-body"));
  host.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => localStorage.setItem("satori.spmode", b.dataset.mode)));
  return { load, state, resize };
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
