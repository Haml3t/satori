// Bluebook score entry screen + dashboard section (data model and parsers: js/bluebook.js).
import { DOMAINS } from "./taxonomy.js";
import * as B from "./bluebook.js";
import * as S from "./store.js";
import * as M from "./model.js";
import { logEvent } from "./log.js";

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// ---------- PDF text, in the browser (pdf.js, vendored; the file never leaves the device) ----------
let pdfjs = null;
export async function pdfText(file) {
  if (!pdfjs) {
    pdfjs = await import("../vendor/pdfjs/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  let out = "";
  for (let p = 1; p <= Math.min(doc.numPages, 4); p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    out += tc.items.map((it) => it.str + (it.hasEOL ? "\n" : " ")).join("") + "\n";
  }
  return out;
}

// ---------- dashboard section ----------
export function dashboardSection(st) {
  const bl = B.list(st), last = bl.at(-1);
  if (!last) return `<section class="bbsec" id="bbsec"><div class="bb-head"><h3>Bluebook practice tests</h3><button class="btn" id="bbadd">Add a Bluebook score</button></div>
    <p class="small muted">Took an official practice test in Bluebook? Add your score: type it in, or read it from the score report PDF or the Score Details page in My Practice. Weak domains then get more practice here.</p></section>`;
  const dm = M.domainMastery(st), prev = bl.at(-2), bars = B.latestWithBars(st);
  const delta = prev ? last.math - prev.math : null;
  return `<section class="bbsec" id="bbsec"><div class="bb-head"><h3>Bluebook practice tests</h3><button class="btn" id="bbadd">Add a Bluebook score</button></div>
    <div class="bb-grid">
      <div class="bb-latest"><span class="small muted">Latest: ${esc(last.test)} · ${B.fmtDate(last.date)}</span>
        <div class="bb-scores"><div><b>${last.total}</b><span>total</span></div><div><b>${last.rw}</b><span>Reading and Writing</span></div><div class="m"><b>${last.math}</b><span>Math${delta != null ? ` <em class="${delta >= 0 ? "ok" : "bad"}">${delta >= 0 ? "+" : ""}${delta}</em>` : ""}</span></div></div>
        ${bl.length > 1 ? `<div class="bb-trendbox"><span class="small muted">Math across ${bl.length} tests</span>${B.trendSvg(bl, "math")}<span class="small muted">${bl.map((e) => e.math).join(" → ")}</span></div>` : ""}
      </div>
      <div>${B.domainRows(bars, dm)}<p class="small muted">${bars ? `Bluebook bars: College Board's 7-segment domain bars from ${bars === last ? "this test" : `${esc(bars.test)} (${B.fmtDate(bars.date)})`}.` : "Bluebook bars: not entered yet (count the filled segments under Knowledge and Skills in My Practice)."} SATori mastery: your average skill mastery here.</p></div>
    </div>
    ${B.missedList(last)}
    <details class="bb-more"><summary>All Bluebook scores (${bl.length})</summary>${B.historyTable(bl, { del: true })}</details>
  </section>`;
}
export function wireDashboard(go) {
  $("#bbadd")?.addEventListener("click", () => go("bluebook"));
  document.querySelectorAll("[data-bbdel]").forEach((b) => b.onclick = () => {
    if (!confirm("Delete this Bluebook score?")) return;
    B.remove(S.current(), b.dataset.bbdel); S.persist(); go("dashboard");
  });
}

// ---------- entry screen ----------
export function entryView(go) {
  const app = $("#app"), st = S.current();
  let pending = { source: "manual", questions: null, correct: null };
  const opts = B.TESTS.map((t) => `<option>${t}</option>`).join("");
  app.innerHTML = `<div class="page narrow bbform"><h1 class="brand">Add a Bluebook score</h1>
    <p class="muted">Enter the scores from an official practice test you took in Bluebook. Find them in <b>My Practice</b> (mypractice.collegeboard.org).</p>
    <details class="bb-import" id="pdfbox"><summary>Read it from the practice score report PDF <span class="tag">beta</span></summary>
      <p class="small muted">In My Practice, click the download icon on the test's score card, then choose the PDF here. It's read on this device; the file isn't uploaded anywhere.</p>
      <label class="btn" for="bbpdf">Choose PDF…</label><input type="file" id="bbpdf" accept="application/pdf,.pdf" hidden>
      <div id="pdfmsg" class="small"></div></details>
    <details class="bb-import" id="pastebox"><summary>Paste the Score Details page</summary>
      <p class="small muted">In My Practice, open <b>Score Details</b>, set <b>View: All</b>, select the whole page (Ctrl/Cmd+A), copy, and paste here. SATori keeps which questions you got right or wrong. The text stays on this device except the right/wrong list saved with your progress.</p>
      <textarea id="bbpaste" rows="6" placeholder="Paste here…"></textarea>
      <p><button class="btn" id="bbread" type="button">Read pasted table</button></p><div id="pastemsg" class="small"></div></details>
    <form id="bbf" class="form" novalidate>
      <label>Practice test<select name="test" id="bbtest">${opts}<option value="other">Other…</option></select></label>
      <label id="otherwrap" hidden>Test name<input name="other" maxlength="60" placeholder="e.g. Practice Test 3 or PSAT/NMSQT and PSAT 10 Practice 1"></label>
      <label>Date taken<input name="date" type="date" value="${today()}" max="${today()}"></label>
      <div class="bb-row3">
        <label>Total<input name="total" type="number" inputmode="numeric" min="400" max="1600" step="10" placeholder="400-1600"></label>
        <label>Reading and Writing<input name="rw" type="number" inputmode="numeric" min="200" max="800" step="10" placeholder="200-800"></label>
        <label>Math<input name="math" type="number" inputmode="numeric" min="200" max="800" step="10" placeholder="200-800"></label>
      </div>
      <p class="small muted" id="sumhint"></p>
      <fieldset class="bb-bars"><legend>Math domain bars <span class="small muted">(optional: count the filled segments, 1 to 7, under Knowledge and Skills)</span></legend>
        ${B.MATH_DOMAINS.map((d) => `<label>${esc(DOMAINS[d].name)}<select name="dom_${d}"><option value="">–</option>${[1, 2, 3, 4, 5, 6, 7].map((v) => `<option>${v}</option>`).join("")}</select></label>`).join("")}
      </fieldset>
      <div id="bbextra" class="small"></div>
      <ul id="bberr" class="bad small"></ul>
      <button class="btn primary">Save score</button> <button type="button" class="btn" id="bbback">Cancel</button>
    </form>
    <p class="small muted">Only math feeds SATori's practice; your Reading and Writing score is stored for your record. <a href="https://github.com/Haml3t/satori/blob/main/docs/bluebook-import.md" target="_blank" rel="noopener">What can be imported, and why</a></p></div>`;
  const f = $("#bbf");
  const sel = $("#bbtest");
  const syncOther = () => { $("#otherwrap").hidden = sel.value !== "other"; };
  sel.onchange = () => { syncOther(); syncScale(); };
  const testName = () => (sel.value === "other" ? f.other.value.trim() : sel.value);
  const syncScale = () => { const sc = B.scaleFor(testName());
    f.total.min = sc.total[0]; f.total.max = sc.total[1]; f.total.placeholder = `${sc.total[0]}-${sc.total[1]}`;
    for (const k of ["rw", "math"]) { f[k].min = sc.sec[0]; f[k].max = sc.sec[1]; f[k].placeholder = `${sc.sec[0]}-${sc.sec[1]}`; } };
  f.other.oninput = syncScale;
  const hint = () => { const r = +f.rw.value, m = +f.math.value, t = +f.total.value;
    $("#sumhint").textContent = r && m ? (t && t !== r + m ? `Reading and Writing + Math = ${r + m}, but total says ${t}.` : `Reading and Writing + Math = ${r + m}.`) : ""; };
  f.rw.oninput = f.math.oninput = f.total.oninput = hint;
  const setTest = (name) => { if (B.TESTS.includes(name)) sel.value = name; else { sel.value = "other"; f.other.value = name; } syncOther(); syncScale(); };
  const fill = (r) => {
    if (r.test) setTest(r.test);
    if (r.date) f.date.value = r.date;
    for (const k of ["total", "rw", "math"]) if (r[k] != null) f[k].value = r[k];
    hint();
  };
  const showExtra = () => {
    const bits = [];
    if (pending.correct) bits.push(`Questions correct: Math ${pending.correct.math}/${pending.correct.mathTotal}, Reading and Writing ${pending.correct.rw}/${pending.correct.rwTotal}.`);
    if (pending.questions) { const m = pending.questions.filter((q) => q.section === "math"); bits.push(`${pending.questions.length} question rows attached (${m.filter((q) => q.ok).length}/${m.length} math right).`); }
    $("#bbextra").innerHTML = bits.length ? `<p class="bb-note">${esc(bits.join(" "))} Saved with this score.</p>` : "";
  };
  $("#bbback").onclick = () => go("dashboard");
  $("#bbpdf").onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    const msg = $("#pdfmsg"); msg.className = "small muted"; msg.textContent = "Reading the PDF on this device…";
    try {
      const text = await pdfText(file);
      const r = B.parseReport(text);
      if (r.total == null && r.math == null && !r.test) { msg.className = "small bad"; msg.textContent = "Couldn't find scores in that PDF. Is it the practice score report from My Practice? You can type the scores below."; return; }
      fill(r); pending.source = "pdf"; if (r.correct) pending.correct = r.correct; showExtra();
      msg.className = "small bb-read";
      msg.innerHTML = `<b>Read from the PDF:</b> ${esc([r.test, r.date, r.total && `total ${r.total}`, r.rw && `R&W ${r.rw}`, r.math && `math ${r.math}`].filter(Boolean).join(" · "))}<br>
        <span class="muted">Not found: ${esc(r.missing.join("; ") || "nothing")}. Check every field below before saving.</span>`;
    } catch (err) { msg.className = "small bad"; msg.textContent = "Couldn't read that file: " + (err?.message || err); }
  };
  $("#bbread").onclick = () => {
    const text = $("#bbpaste").value, msg = $("#pastemsg");
    const r = B.parseScoreDetails(text), head = B.parseReport(text);
    if (!r.questions.length) { msg.className = "small bad"; msg.textContent = r.note; return; }
    pending.questions = r.questions; if (pending.source === "manual") pending.source = "paste";
    fill(head); showExtra();
    msg.className = "small bb-read";
    msg.innerHTML = `<b>Read ${r.questions.length} questions:</b> Math ${r.math.right}/${r.math.n} right${r.rw.n ? `, Reading and Writing ${r.rw.right}/${r.rw.n}` : ""}${r.modulesSeen.includes(2) ? " (modules 1 and 2)" : ""}.<br><span class="muted">${esc(r.note)}</span>`;
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    const entry = { test: testName(), date: f.date.value, total: f.total.value, rw: f.rw.value, math: f.math.value,
      domains: Object.fromEntries(B.MATH_DOMAINS.map((d) => [d, f[`dom_${d}`].value || null])), source: pending.source,
      questions: pending.questions, correct: pending.correct };
    const errs = B.validate(entry);
    $("#bberr").innerHTML = errs.map((x) => `<li>${esc(x)}</li>`).join("");
    if (errs.length) return;
    const dup = (st.bluebook || []).find((x) => x.test === entry.test && x.date === entry.date);
    if (dup && !confirm(`You already have ${entry.test} on this date. Add it again?`)) return;
    const saved = B.add(st, B.normalize(entry));
    S.persist();
    const mq = (saved.questions || []).filter((q) => q.section === "math");
    logEvent(st, "bluebook_add", saved.id, { test: saved.test, date: saved.date, total: saved.total, rw: saved.rw, math: saved.math, domains: saved.domains,
      source: saved.source, correct: saved.correct || null, mathRows: mq.length, mathMissed: mq.filter((q) => !q.ok).map((q) => `M${q.module}#${q.n}`) });
    go("dashboard");
  };
  syncOther(); syncScale();
}
