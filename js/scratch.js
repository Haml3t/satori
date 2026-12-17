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
        <button data-act="erase" title="Eraser (shortcut: E toggles pen / eraser; or hold the pen's side button). Hold Shift while drawing for a straight line.">⌫ Eraser <kbd>E</kbd></button>
        <button data-act="undo" title="Undo">↶</button>
        <button data-act="clear" title="Clear">Clear</button>
      </span>
      <span class="sp-zoom" title="Zoom: pinch with two fingers (or Ctrl + mouse wheel); drag with two fingers to move around the page">
        <button data-z="out" title="Zoom out (more room)">−</button><button data-z="reset" class="sp-zv" title="Back to 100%, top left">100%</button><button data-z="in" title="Zoom in">+</button>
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
  // View (Cece, Dec 17 2026: "pinch zoom and pan for more space"): strokes stay in PAD coordinates (CSS px at 100%,
  // top-left = 0,0, never negative), so saved ink, the R2 upload, step counting and the review pages are unchanged.
  // screen = (pad - o) * s.  Zoom 40%-300%; the pan offset o is clamped at >= 0 (the page grows right and down).
  let s = 1, ox = 0, oy = 0, cssW = 0, cssH = 0, dpr = 1;
  const S_MIN = 0.4, S_MAX = 3;
  const touches = new Map(); let pinch = null; // two-finger gesture state

  function resize() {
    const r = cv.parentElement.getBoundingClientRect(); dpr = devicePixelRatio || 1;
    cssW = r.width; cssH = r.height;
    cv.width = r.width * dpr; cv.height = r.height * dpr; cv.style.width = r.width + "px"; cv.style.height = r.height + "px";
    draw();
  }
  const view = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, -ox * s * dpr, -oy * s * dpr);
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); view();
    // faint ruled lines help students write one step per line (every 40 pad px, across the visible part of the page)
    const x0 = ox, x1 = ox + cssW / s, y1 = oy + cssH / s;
    ctx.strokeStyle = "#e8edf3"; ctx.lineWidth = 1 / s;
    for (let y = 40 * Math.max(1, Math.ceil(oy / 40)); y < y1; y += 40) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
    ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#1b2b48";
    for (const s of strokes) {
      for (let i = 1; i < s.length; i++) {
        ctx.lineWidth = 1 + 2.2 * (s[i][2] ?? 0.5);
        ctx.beginPath(); ctx.moveTo(s[i - 1][0], s[i - 1][1]); ctx.lineTo(s[i][0], s[i][1]); ctx.stroke();
      }
    }
  }
  // Whole CSS px and pressure in tenths: raw floats (~16 digits each) from a pen tablet filled localStorage (Dec 13 2026).
  // Pad coordinates of an event (screen -> pad through the current zoom/pan).
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / s + ox), Math.round((e.clientY - r.top) / s + oy), Math.round((e.pressure || 0.5) * 10) / 10]; };
  const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const zv = host.querySelector(".sp-zv");
  function setView(ns, nx, ny) {
    s = Math.min(S_MAX, Math.max(S_MIN, ns)); ox = Math.max(0, nx); oy = Math.max(0, ny);
    zv.textContent = `${Math.round(s * 100)}%`; zv.classList.toggle("on", s !== 1 || ox > 0 || oy > 0); draw();
  }
  // zoom around a screen point (local CSS px), keeping the pad point under it fixed
  const zoomAt = (ns, mx, my) => { ns = Math.min(S_MAX, Math.max(S_MIN, ns)); const px = mx / s + ox, py = my / s + oy; setView(ns, px - mx / ns, py - my / ns); };
  function startPinch() {
    const [a, b] = [...touches.values()];
    pinch = { s0: s, d0: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ox0: ox, oy0: oy };
  }
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "pen") penSeen = true;
    if (e.pointerType === "touch") {
      touches.set(e.pointerId, local(e));
      if (touches.size >= 2) { // second finger: pinch/pan; a finger stroke that just started is dropped, not saved
        if (cur && cur !== "erase") { cur = null; draw(); }
        cur = null; cv.setPointerCapture(e.pointerId); startPinch(); return;
      }
      if (penSeen) return;                                  // palm rejection once a pen has been used (one finger)
    }
    cv.setPointerCapture(e.pointerId);
    // eraser end of the pen (buttons & 32) or the barrel button held (buttons & 2) erases without switching modes
    if (erasing || (e.pointerType === "pen" && (e.buttons & 34))) { eraseAt(pt(e)); cur = "erase"; return; }
    cur = [pt(e)];
  });
  cv.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" && touches.has(e.pointerId)) {
      touches.set(e.pointerId, local(e));
      if (pinch && touches.size >= 2) {
        const [a, b] = [...touches.values()], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const ns = Math.min(S_MAX, Math.max(S_MIN, pinch.s0 * d / pinch.d0));
        const px = pinch.m0[0] / pinch.s0 + pinch.ox0, py = pinch.m0[1] / pinch.s0 + pinch.oy0; // pad point under the start midpoint
        setView(ns, px - m[0] / ns, py - m[1] / ns);           // ...stays under the fingers' midpoint
        return;
      }
    }
    if (!cur) return;
    if (cur === "erase") { eraseAt(pt(e)); return; }
    // Shift held: line tool. The stroke becomes a straight line from where it started to the pen, at any angle.
    // Points are spaced ~6 px along it so the eraser (which looks for nearby points) can still hit its middle.
    if (e.shiftKey) {
      const a = cur[0], b = pt(e), dx = b[0] - a[0], dy = b[1] - a[1];
      const ang = Math.atan2(dy, dx), len = Math.hypot(dx, dy);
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
  const end = (e) => {
    if (e?.pointerType === "touch" && touches.delete(e.pointerId) && pinch) {
      if (touches.size >= 2) startPinch(); else if (touches.size < 2) pinch = null;
      cur = null; return;                                       // lifting a pinch finger never draws
    }
    if (cur && cur !== "erase") { const dot = cur.length === 1; if (dot) cur.push([...cur[0]]); delete cur.snapped; strokes.push(cur); if (dot) draw(); } // a tap = a dot (decimal point)
    cur = null; changed();
  };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.style.touchAction = "none";
  // Old iPad (Cece, Dec 17 2026): writing sometimes selected/highlighted the pad box instead of drawing. iOS starts a
  // text selection / callout / magnifier on a long press unless the touch's default action is cancelled. Pointer
  // events still fire after preventDefault on touchstart, so drawing is unaffected. The CSS side: .sp-host user-select.
  for (const t of ["touchstart", "touchmove"]) cv.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  for (const t of ["selectstart", "contextmenu", "dblclick"]) host.querySelector(".sp-body").addEventListener(t, (e) => { if (e.target === cv) e.preventDefault(); });
  // Mouse / trackpad: Ctrl + wheel (trackpad pinch) zooms; a plain wheel moves the page only once it is zoomed or moved.
  cv.addEventListener("wheel", (e) => {
    const [mx, my] = local(e);
    if (e.ctrlKey) { e.preventDefault(); zoomAt(s * Math.exp(-e.deltaY / 200), mx, my); return; }
    if (s === 1 && ox === 0 && oy === 0) return;
    e.preventDefault(); setView(s, ox + (e.shiftKey ? e.deltaY : e.deltaX) / s, oy + (e.shiftKey ? 0 : e.deltaY) / s);
  }, { passive: false });
  host.querySelectorAll("[data-z]").forEach((b) => b.onclick = () => {
    const z = b.dataset.z;
    if (z === "reset") setView(1, 0, 0); else zoomAt(s * (z === "in" ? 1.25 : 0.8), 0, 0);
  });
  function eraseAt([x, y]) {
    const before = strokes.length, rr = 12 / s; // 12 screen px at any zoom
    strokes = strokes.filter((s) => !s.some((p) => Math.hypot(p[0] - x, p[1] - y) < rr));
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
    host.querySelector(".sp-zoom").style.visibility = m === "ink" ? "visible" : "hidden";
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
  function s_reset() { s = 1; ox = 0; oy = 0; zv.textContent = "100%"; zv.classList.remove("on"); }
  function load(s, req) {
    required = req || 0;
    strokes = s?.strokes || []; ta.value = s?.text || ""; s_reset();
    setMode(s?.mode || (localStorage.getItem("satori.spmode") || "ink"));
  }
  new ResizeObserver(() => mode === "ink" && resize()).observe(host.querySelector(".sp-body"));
  host.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => localStorage.setItem("satori.spmode", b.dataset.mode)));
  return { load, state, resize };
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
