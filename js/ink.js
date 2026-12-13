// Scratch-pad ink off the device (worker /api/ink -> R2): the student's strokes for every answered question are kept
// in localStorage (store.js saveInk, key "<session id>:<question index>") AND, when signed in, uploaded once so the
// tutor and the student's other devices can see them on the review pages. Upload queue in localStorage
// (satori.inkq) survives reloads and offline: drain() runs after each finished set and at boot.
// Format: js/inkcodec.js (whole px, pressure tenths, delta ints); JSON gzipped with CompressionStream. A typical
// problem is a few KB. finish() hands the strokes over in memory (put()), so the upload doesn't depend on the local
// copy having fit in localStorage; after a successful PUT the local copy is marked evictable (store.markUploaded).
import * as S from "./store.js";
import { encode, decode } from "./inkcodec.js";
export { encode, decode };

const QKEY = "satori.inkq";
const readQ = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch { return []; } };
const writeQ = (q) => { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch { /* quota */ } };
const mem = new Map(), sent = new Set(); // strokes of sets finished in this page load (kept for the review page) / keys done

// pairs = [[key, strokes], ...] from a just-finished set: keep in memory, save locally (best effort), queue.
export function put(pairs) {
  for (const [k, s] of pairs) { mem.set(k, s); sent.delete(k); S.saveInk(k, s); }
  queue(pairs.map(([k]) => k));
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
    // mem keys too: with storage full, the queue write itself fails, but the strokes are still in memory.
    for (const key of [...new Set([...readQ(), ...mem.keys()])].filter((k) => !sent.has(k))) {
      const strokes = mem.get(key) || S.loadInk(key), [ses, q] = key.split(":");
      let done = !strokes?.length; // nothing local any more: drop it
      if (!done) {
        try {
          const body = await gz(JSON.stringify({ v: 1, s: encode(strokes) }));
          const r = await fetch(`/api/ink?ses=${encodeURIComponent(ses)}&q=${encodeURIComponent(q)}`, { method: "PUT", credentials: "same-origin", body, headers: { "content-type": "application/octet-stream" } });
          if (r.status === 401) break;                 // signed out: try again later
          done = r.ok || r.status === 400 || r.status === 413; // bad/oversized ink would fail forever
          if (!done) break;                            // server/network trouble: keep the queue, stop for now
          if (r.ok) S.markUploaded(key);
        } catch { break; }
      }
      sent.add(key);
      writeQ(readQ().filter((k) => k !== key));
    }
  } finally { running = false; }
}

// Strokes for one question: this device first, then the server (student's own, or a tutor's view with `student`).
export async function load(ses, q, { student = null, local = true } = {}) {
  if (local) { const s = mem.get(`${ses}:${q}`) || S.loadInk(`${ses}:${q}`); if (s?.length) return s; }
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
