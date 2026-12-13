// Scratch pad: stylus/mouse ink (pressure-aware, palm rejection when a pen is seen) or typed lines.
// Step counting is deterministic:
//   typed: each non-empty line = one step
//   ink:   strokes are grouped into written lines by vertical position; each line of writing = one step
// The tutor can correct the count on the review screen.

// Keyboard: E toggles pen <-> eraser, P = pen (ink mode only; ignored while typing in an input/textarea or with
// Ctrl/Cmd/Alt). One document listener drives whichever pad is on screen (the runner re-creates the pad per question).
let activePad = null;
addEventListener("keydown", (e) => {
  if (!activePad || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target?.closest?.("input, textarea, select, [contenteditable]")) return;
  const k = e.key.toLowerCase();
  if (k !== "e" && k !== "p") return;
  if (activePad(k === "e" ? "toggle" : "pen")) e.preventDefault();
});

export function createScratch(host, { onChange } = {}) {
  host.innerHTML = `
    <div class="sp-bar">
      <div class="seg"><button data-mode="ink" class="on">✎ Pen</button><button data-mode="type">⌨ Type</button></div>
      <span class="sp-tools">
        <button data-act="erase" title="Eraser (shortcut: E toggles pen / eraser; or hold the pen's side button). Hold Shift while drawing for a straight line (snaps to horizontal, vertical or 45°).">⌫ Eraser <kbd>E</kbd></button>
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
  // Whole CSS px and pressure in tenths: raw floats (~16 digits each) from a pen tablet filled localStorage (Dec 13 2026).
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [Math.round(e.clientX - r.left), Math.round(e.clientY - r.top), Math.round((e.pressure || 0.5) * 10) / 10]; };
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "pen") penSeen = true;
    if (penSeen && e.pointerType === "touch") return;      // palm rejection once a pen has been used
    cv.setPointerCapture(e.pointerId);
    // eraser end of the pen (buttons & 32) or the barrel button held (buttons & 2) erases without switching modes
    if (erasing || (e.pointerType === "pen" && (e.buttons & 34))) { eraseAt(pt(e)); cur = "erase"; return; }
    cur = [pt(e)];
  });
  cv.addEventListener("pointermove", (e) => {
    if (!cur) return;
    if (cur === "erase") { eraseAt(pt(e)); return; }
    // Shift held: the stroke becomes a straight line from where it started, snapped to horizontal, vertical or 45°.
    // Points are spaced ~6 px along it so the eraser (which looks for nearby points) can still hit its middle.
    if (e.shiftKey) {
      const a = cur[0], b = pt(e), dx = b[0] - a[0], dy = b[1] - a[1];
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.max(0, dx * Math.cos(ang) + dy * Math.sin(ang));
      const steps = Math.max(1, Math.ceil(len / 6)), pr = a[2];
      cur.length = 1;
      for (let i = 1; i <= steps; i++) cur.push([Math.round(a[0] + Math.cos(ang) * len * i / steps), Math.round(a[1] + Math.sin(ang) * len * i / steps), pr]);
      cur.snapped = true;
      draw(); ctx.strokeStyle = "#1b2b48"; ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = 1 + 2.2 * pr;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(cur.at(-1)[0], cur.at(-1)[1]); ctx.stroke();
      return;
    }
    // Pen tablets deliver several points per event (coalesced): draw EVERY new segment,
    // not just the last one, or the stroke comes out dotted until the next full redraw.
    const start = cur.length;
    for (const ce of e.getCoalescedEvents?.() || [e]) { // skip points that land on the same pixel as the last one
      const p = pt(ce), l = cur[cur.length - 1];
      if (p[0] !== l[0] || p[1] !== l[1]) cur.push(p);
    }
    ctx.strokeStyle = "#1b2b48"; ctx.lineCap = ctx.lineJoin = "round";
    for (let i = Math.max(1, start); i < cur.length; i++) {
      ctx.lineWidth = 1 + 2.2 * cur[i][2];
      ctx.beginPath(); ctx.moveTo(cur[i - 1][0], cur[i - 1][1]); ctx.lineTo(cur[i][0], cur[i][1]); ctx.stroke();
    }
  });
  const end = () => {
    if (cur && cur !== "erase") { const dot = cur.length === 1; if (dot) cur.push([...cur[0]]); delete cur.snapped; strokes.push(cur); if (dot) draw(); } // a tap = a dot (decimal point)
    cur = null; changed();
  };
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
  const setErase = (on) => { erasing = on; eb.classList.toggle("on", erasing); };
  eb.onclick = () => setErase(!erasing);
  activePad = (cmd) => {
    if (!host.isConnected || mode !== "ink") return false;
    setErase(cmd === "toggle" ? !erasing : false); return true;
  };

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
  // Lines of handwriting: group strokes by vertical center (a new line starts when a stroke's
  // center is > 28px below the current line's average center, ~0.7 of the 40px ruling), then
  // count only lines with real width (>= 60px of ink across): a lone "=", dot or tick isn't a step.
  function inkLines() {
    const bs = strokes.map((s) => {
      const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    }).filter((b) => b.y1 - b.y0 < 140).map((b) => ({ ...b, c: (b.y0 + b.y1) / 2 }));
    bs.sort((a, b) => a.c - b.c);
    const lines = [];
    for (const b of bs) {
      const L = lines[lines.length - 1];
      if (L && b.c - L.sum / L.n <= 28) { L.sum += b.c; L.n++; L.x0 = Math.min(L.x0, b.x0); L.x1 = Math.max(L.x1, b.x1); }
      else lines.push({ sum: b.c, n: 1, x0: b.x0, x1: b.x1 });
    }
    return lines.filter((L) => L.x1 - L.x0 >= 60).length;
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
