// Scratch-pad ink off the device (worker /api/ink -> R2): the student's strokes for every answered question are kept
// in localStorage (store.js saveInk, key "<session id>:<question index>") AND, when signed in, uploaded once so the
// tutor and the student's other devices can see them on the review pages. Upload queue in localStorage
// (satori.inkq) survives reloads and offline: drain() runs after each finished set and at boot.
// Format: points rounded to whole px, pressure to tenths; each stroke = flat ints [x0, y0, p0, dx, dy, dp, ...];
// JSON gzipped with CompressionStream. A typical problem is a few KB.
import * as S from "./store.js";

const QKEY = "satori.inkq";
const readQ = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch { return []; } };
const writeQ = (q) => { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch { /* quota */ } };

export function encode(strokes) {
  return strokes.map((s) => {
    const out = []; let px = 0, py = 0, pp = 0;
    s.forEach((p, i) => {
      const x = Math.round(p[0]), y = Math.round(p[1]), pr = Math.round((p[2] ?? 0.5) * 10);
      if (i) out.push(x - px, y - py, pr - pp); else out.push(x, y, pr);
      px = x; py = y; pp = pr;
    });
    return out;
  });
}
export function decode(enc) {
  return enc.map((s) => {
    const pts = []; let x = 0, y = 0, p = 0;
    for (let i = 0; i + 2 < s.length; i += 3) { x += s[i]; y += s[i + 1]; p += s[i + 2]; pts.push([x, y, p / 10]); }
    return pts;
  });
}
async function gz(text) { return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); }
async function ungz(buf) { return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text(); }

// key = "<session id>:<question index>"
export function queue(keys) { if (!keys.length) return; const q = readQ(); for (const k of keys) if (!q.includes(k)) q.push(k); writeQ(q); }

// Once per device: queue every saved session's ink that's still in this browser (work from before ink uploads
// existed, e.g. AJ's diagnostic on Dec 13 2026).
export function backfill(st) {
  if (!st || localStorage.getItem("satori.inkbf")) return;
  const keys = [];
  for (const ses of st.sessions || []) (ses.snapshot || []).forEach((_, k) => { if (S.loadInk(`${ses.id}:${k}`)?.length) keys.push(`${ses.id}:${k}`); });
  queue(keys); try { localStorage.setItem("satori.inkbf", "1"); } catch { /* ignore */ }
}

let running = false;
export async function drain(signedIn) {
  if (running || !signedIn || typeof CompressionStream === "undefined") return;
  running = true;
  try {
    for (const key of readQ()) {
      const strokes = S.loadInk(key), [ses, q] = key.split(":");
      let done = !strokes?.length; // nothing local any more: drop it
      if (!done) {
        try {
          const body = await gz(JSON.stringify({ v: 1, s: encode(strokes) }));
          const r = await fetch(`/api/ink?ses=${encodeURIComponent(ses)}&q=${encodeURIComponent(q)}`, { method: "PUT", credentials: "same-origin", body, headers: { "content-type": "application/octet-stream" } });
          if (r.status === 401) break;                 // signed out: try again later
          done = r.ok || r.status === 400 || r.status === 413; // bad/oversized ink would fail forever
          if (!done) break;                            // server/network trouble: keep the queue, stop for now
        } catch { break; }
      }
      writeQ(readQ().filter((k) => k !== key));
    }
  } finally { running = false; }
}

// Strokes for one question: this device first, then the server (student's own, or a tutor's view with `student`).
export async function load(ses, q, { student = null, local = true } = {}) {
  if (local) { const s = S.loadInk(`${ses}:${q}`); if (s?.length) return s; }
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const r = await fetch(`/api/ink?ses=${encodeURIComponent(ses)}&q=${q}${student ? `&student=${encodeURIComponent(student)}` : ""}`, { credentials: "same-origin" });
    if (!r.ok) return null;
    const d = JSON.parse(await ungz(await r.arrayBuffer()));
    return d?.s ? decode(d.s) : null;
  } catch { return null; }
}

// Draw strokes on a canvas, scaled to fit its CSS width (crisp on retina); height follows the writing.
export function draw(cv, strokes) {
  const pts = strokes.flat(); if (!pts.length) return false;
  const minX = Math.max(0, Math.min(...pts.map((p) => p[0])) - 10), minY = Math.max(0, Math.min(...pts.map((p) => p[1])) - 10);
  const maxX = Math.max(...pts.map((p) => p[0])) + 10, maxY = Math.max(...pts.map((p) => p[1])) + 10;
  const cssW = Math.min(cv.parentElement?.clientWidth || 600, 720), sc = Math.min(1.2, cssW / (maxX - minX));
  const cssH = Math.max(60, (maxY - minY) * sc), dpr = window.devicePixelRatio || 1;
  cv.style.width = `${Math.round((maxX - minX) * sc)}px`; cv.style.height = `${Math.round(cssH)}px`;
  cv.width = Math.round((maxX - minX) * sc * dpr); cv.height = Math.round(cssH * dpr);
  const ctx = cv.getContext("2d"); ctx.setTransform(sc * dpr, 0, 0, sc * dpr, -minX * sc * dpr, -minY * sc * dpr);
  ctx.fillStyle = "#fff"; ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#1b2b48";
  for (const s of strokes) for (let i = 1; i < s.length; i++) {
    ctx.lineWidth = 1 + 2.2 * (s[i][2] ?? 0.5); ctx.beginPath(); ctx.moveTo(s[i - 1][0], s[i - 1][1]); ctx.lineTo(s[i][0], s[i][1]); ctx.stroke();
  }
  cv.hidden = false; return true;
}
