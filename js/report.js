// "Report a problem" on a question: small form -> POST /api/report (worker -> D1 reports).
// Generated items carry template + seed + difficulty, so the exact item can be rebuilt (tools/regen_item.mjs).
const KINDS = [
  ["answer_key", "The answer key is wrong"],
  ["cant_solve", "It can't be solved (missing or contradictory information)"],
  ["figure", "The figure or table is unreadable or wrong"],
  ["typo", "Typo or confusing wording"],
  ["other", "Something else"],
];
const LETTERS = "ABCD";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Payload for one item. `ctx` = { student, session, given, place }.
export function reportPayload(it, kind, note, ctx = {}) {
  return {
    item_id: it.id, template: it.tpl || null, seed: it.seed == null ? null : String(it.seed), difficulty: it.diff || null,
    skill: it.skill || null, fmt: it.fmt || null, stem: it.stem || "", passage: it.passage || null,
    choices: it.choices || null, answer_key: it.fmt === "mcq" ? it.answer : it.accepted || null,
    given: ctx.given ?? null, kind, note: note || null, place: ctx.place || null,
    student_id: ctx.student?.id || null, student: ctx.student?.name || null, session: ctx.session || null,
  };
}

// Open the form. onDone(true) after a successful send.
export function openReport(it, ctx = {}, onDone = () => {}) {
  document.querySelector("#rpmodal")?.remove();
  const el = document.createElement("div");
  el.id = "rpmodal"; el.className = "modal";
  const yours = ctx.given == null || ctx.given === "" ? "" : it.fmt === "mcq" && typeof ctx.given === "number" ? LETTERS[ctx.given] : String(ctx.given);
  el.innerHTML = `<div class="modal-in report" role="dialog" aria-labelledby="rph"><h3 id="rph">Report a problem with this question</h3>
    <form id="rpf">
      <fieldset class="rpk"><legend class="small muted">What's wrong?</legend>
        ${KINDS.map(([k, l]) => `<label><input type="radio" name="kind" value="${k}" required> ${esc(l)}</label>`).join("")}</fieldset>
      <label class="rpnote">Details (optional)<textarea name="note" maxlength="1000" rows="3" placeholder="For example: I got 12 and checked it twice; the graph's y-axis has no numbers"></textarea></label>
      <p class="small muted">We save this question exactly as you saw it${yours ? ` and your answer (${esc(yours)})` : ""}, so it can be checked and fixed. Nothing else about you is sent.</p>
      <p id="rpmsg" class="small"></p>
      <p><button class="btn primary" id="rpsend">Send report</button> <button type="button" class="btn" id="rpcancel">Cancel</button></p>
    </form></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.querySelector("#rpcancel").onclick = close;
  el.onclick = (e) => { if (e.target === el) close(); };
  el.querySelector("#rpf").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), msg = el.querySelector("#rpmsg"), btn = el.querySelector("#rpsend");
    const show = (t, bad) => { msg.textContent = t; msg.className = "small " + (bad ? "bad" : "muted"); };
    if (location.protocol === "file:") return show("Reports work on the hosted site only.", true);
    btn.disabled = true; show("Sending…");
    try {
      const r = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(reportPayload(it, f.get("kind"), String(f.get("note") || "").trim(), ctx)) });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) { btn.disabled = false; return show(b.error || "Couldn't send the report. Try again.", true); }
      el.querySelector(".modal-in").innerHTML = `<h3>Thanks, report sent</h3><p>We'll check this question and fix it if it's wrong.</p><p><button class="btn primary" id="rpok">Close</button></p>`;
      el.querySelector("#rpok").onclick = close;
      onDone(true);
    } catch { btn.disabled = false; show("Couldn't reach the server. Check your connection and try again.", true); }
  };
}
