// Tutor log: send events to /api/log when the app is served by the SATori worker.
// Batched, fire-and-forget; failures are queued in localStorage and retried later.
const Q = "satori.logq";
let queue = (() => { try { return JSON.parse(localStorage.getItem(Q)) || []; } catch { return []; } })();
let timer = null;
let uid = null;                 // account id while signed in (set by account.js)
export function setLogUser(id) { uid = id || null; }

export function logEvent(st, kind, session, data) {
  if (location.hash === "#demo-paper") return; // demo: nothing is logged
  queue.push({ sid: st?.id, name: st?.name, kind, session, data, t: Date.now(), ...(uid ? { uid } : {}) });
  if (queue.length > 500) queue = queue.slice(-500);
  localStorage.setItem(Q, JSON.stringify(queue));
  clearTimeout(timer); timer = setTimeout(flush, kind === "answer" ? 300 : 0);
}

export async function flush() {
  if (!queue.length || location.protocol === "file:") return;
  const batch = queue.slice(0, 50);
  try {
    const r = await fetch("/api/log", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(batch), keepalive: true });
    if (!r.ok) return;
    queue = queue.slice(batch.length); localStorage.setItem(Q, JSON.stringify(queue));
    if (queue.length) setTimeout(flush, 200);
  } catch { /* offline: retry on next event */ }
}
addEventListener("pagehide", flush);
setTimeout(flush, 2000);
