// Parent mode (docs/parent-mode.md): a parent or the tutor signs in with the same email code, enters a link code
// the student made in Settings, and gets a READ-ONLY view of that student's progress. All numbers are computed
// here with the same model.js code the student's dashboard uses, from the student's server copy.
// The server checks the parent<->student link on every request (worker/index.js parentApi).
import { SKILLS, DOMAINS, skillsIn } from "./taxonomy.js";
import * as M from "./model.js";
import * as A from "./account.js";
import * as B from "./bluebook.js";
import { templates, generate } from "./gens/index.js";
import { DIFF_NAME } from "./taxonomy.js";
import { rng } from "./rng.js";
import * as R from "./review.js";
import * as SC from "./scorechart.js";
import * as X from "./a11y.js";
import * as I from "./ink.js";
import { createScratch } from "./scratch.js";
import { ACT, TYPES, MAX_COUNT, MAX_LINES, MAX_N, linesOf, lineName, lineDetail, lineDone, setDone, questionsIn } from "./assign.js";
import * as MO from "./moreof.js";

// Tutor contact shown to parents. David: edit these three lines.
export const TUTOR = {
  name: "David Sugarman",
  email: "david@davidsugarman.nyc",
  pitch: "SAT tutoring, one-on-one and groups, tailored to your student's needs and skills.",
};

const PFLAG = "satori.parentMode"; // this device signed in through the parent page (skip the student setup)
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pct = (x) => (x == null ? "–" : Math.round(x * 100) + "%");
const day = (t) => (t ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "–");
const dayTime = (t) => (t ? new Date(t).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "–");
const dur = (ms) => { if (!ms || ms < 0) return "–"; const m = Math.round(ms / 60000); return m < 1 ? "<1 min" : m < 90 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const KIND = { diagnostic: "diagnostic", full: "test", hw: "homework", paper: "homework", focus: "practice", custom: "practice", wide: "practice", more: "practice" };
const KIND_DETAIL = { diagnostic: "Diagnostic", full: "Full math section", hw: "Topic set (homework)", paper: "Homework (paper, self-marked)", focus: "Recommended set", custom: "Custom set", wide: "Mixed review", more: "More of this (flagged problems)" };
const kindOf = (k) => KIND[k] || "practice";
const answered = (a) => a && (a.choice != null || String(a.spr ?? "").trim() !== "");

async function api(path, opts = {}) {
  try {
    const r = await fetch(path, { credentials: "same-origin", ...opts, headers: opts.body ? { "content-type": "application/json" } : {} });
    let body = {}; try { body = await r.json(); } catch { /* not json */ }
    return { status: r.status, ok: r.ok && body.ok !== false, body };
  } catch { return { status: 0, ok: false, body: { error: "Can't reach the server. Check your connection." } }; }
}
const post = (path, b) => api(path, { method: "POST", body: JSON.stringify(b || {}) });

// app.js boot: a signed-in account with no student on this device -> parent page instead of the student setup?
export async function isParent() {
  if (localStorage.getItem(PFLAG)) return true;
  const r = await api("/api/me");
  return !!(r.body?.parentOf > 0);
}

let go = null;
const state = { get sid() { return sessionStorage.getItem("satori.parentSid"); },
  set sid(v) { v ? sessionStorage.setItem("satori.parentSid", v) : sessionStorage.removeItem("satori.parentSid"); } };
const app = () => $("#app");

export const storedSid = () => state.sid; // app.js history: the student this tab last viewed
// ---------- entry ----------
// History (app.js go): each screen is its own entry: go("parent") = last viewed (or the list), go("parent", "") = the
// list, go("parent", sid) = one student. Browser Back from a student returns to the list.
export function parentView(goFn, sid = null) {
  go = goFn; if (sid != null) state.sid = sid || null;
  if (!A.signedIn()) return signin();
  return state.sid ? student(state.sid) : list();
}

function frame(body, { back = true } = {}) {
  app().innerHTML = `<div class="page pv">
    <header class="top"><h1 class="brand">SATori <small>supporter view</small></h1>
      <span class="who">${A.signedIn() ? `<span class="acct">${esc(A.user.email)}</span> · <a href="#" id="pvout">sign out</a> · ` : ""}<a href="#" id="pvapp">practice app</a></span></header>
    ${body}
    ${tutorBlock()}
    <details class="pv-a11y small"><summary>Accessibility (colorblind colors, text size)</summary>${X.html()}</details>
  </div>`;
  X.wire(app());
  $("#pvapp").onclick = (e) => { e.preventDefault(); state.sid = null; go("home"); };
  $("#pvout")?.addEventListener("click", async (e) => {
    e.preventDefault(); if (!confirm("Sign out on this device?")) return;
    await A.signOut(); localStorage.removeItem(PFLAG); state.sid = null; (go.replace || go)("home");
  });
  $("#pvback")?.addEventListener("click", (e) => { e.preventDefault(); go("parent", ""); });
  void back;
}

const tutorBlock = () => `<section class="pv-tutor"><h3>Questions about your student's progress?</h3>
  <p><b>${esc(TUTOR.name)}</b> · <a href="mailto:${esc(TUTOR.email)}">${esc(TUTOR.email)}</a> · <a href="https://davidsugarman.nyc/tutoring/?src=satori-parent">davidsugarman.nyc/tutoring</a></p><p class="muted">${esc(TUTOR.pitch)}</p></section>`;

// ---------- sign in (same email code as students, but skips the student-profile setup) ----------
function signin() {
  frame(`<div class="narrowin"><h2>Supporter sign-in (parents and tutors)</h2>
    <p class="muted">Sign in with <b>your own</b> email (not your student's). Then enter the link code your student makes in SATori under Settings → Parents.</p>
    <form id="ef" class="row"><input name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="254"><button class="btn primary">Email me a code</button></form>
    <form id="cf" class="row" hidden><input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" placeholder="6-digit code" required><button class="btn primary">Sign in</button></form>
    <p id="amsg" class="small"></p></div>`);
  const msg = (t, bad) => { const m = $("#amsg"); m.textContent = t; m.className = "small " + (bad ? "bad" : "muted"); };
  let addr = "";
  $("#ef").onsubmit = async (e) => {
    e.preventDefault(); addr = e.target.email.value.trim();
    const b = e.target.querySelector("button"); b.disabled = true; msg("Sending…");
    const r = await A.startCode(addr); b.disabled = false;
    if (!r.ok) return msg(r.body.error || "Something went wrong. Try again.", true);
    $("#cf").hidden = false; $("#cf input").focus();
    if (r.body.dev_code) $("#cf input").dataset.dev = r.body.dev_code; // local dev only
    msg(`Code sent to ${addr}. It expires in 10 minutes. Check spam if it doesn't arrive.`);
  };
  $("#cf").onsubmit = async (e) => {
    e.preventDefault();
    const r = await A.verify(addr, e.target.code.value);
    if (!r.ok) { if (r.body.locked) $("#cf").hidden = true; return msg(r.body.error || "That code didn't work.", true); }
    localStorage.setItem(PFLAG, "1"); list();
  };
}

// ---------- linked students ----------
async function list() {
  frame(`<div class="loading">Loading…</div>`);
  const r = await api("/api/parent/students");
  if (r.status === 401) return signin();
  const kids = r.body.students || [];
  frame(`<h2>Your students</h2>
    ${kids.length ? `<div class="pv-kids">${kids.map((k) => `<button class="card pick pv-kid" data-sid="${esc(k.id)}"><b>${esc(k.name || k.email)}</b>
      ${k.name ? `<span class="pv-email">${esc(k.email)}</span>` : ""}
      <span class="pv-meta">${k.updated ? "Last saved " + day(k.updated) : "No practice saved yet"} · ${k.role === "tutor" ? "Tutor" : "Parent"}</span></button>`).join("")}</div>`
      : `<p class="muted">No students linked yet.</p>`}
    <h3>Link a student</h3>
    <p class="small muted">Your student opens SATori, signs in, and goes to Settings → Parents → <i>Make a link code</i>. The code works once and expires after 7 days.</p>
    <form id="lf" class="row"><input name="code" placeholder="e.g. K7QM-4XRT" maxlength="12" autocomplete="off" autocapitalize="characters" required><button class="btn primary">Link</button></form>
    <p id="lmsg" class="small"></p>`);
  app().querySelectorAll("[data-sid]").forEach((b) => b.onclick = () => go("parent", b.dataset.sid));
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const res = await post("/api/parent/link", { code: e.target.code.value });
    if (!res.ok) { const m = $("#lmsg"); m.textContent = res.body.error || "That didn't work."; m.className = "small bad"; return; }
    go("parent", res.body.student_id);
  };
}

// ---------- one student, read only ----------
async function student(sid) {
  state.sid = sid;
  frame(`<div class="loading">Loading…</div>`);
  const r = await api(`/api/parent/student?id=${encodeURIComponent(sid)}`);
  if (r.status === 401) return signin();
  if (!r.ok) { frame(`<p><a href="#" id="pvback">← All students</a></p><p class="bad">${esc(r.body.error || "Couldn't load this student.")}</p>`); return; }
  const meta = r.body.student, st = r.body.data;
  cache = { sid, meta, st };
  const head = `<p><a href="#" id="pvback">← All students</a></p>`;
  const consent = consentBlock(meta, st);
  if (!st || !Array.isArray(st.attempts)) {
    frame(`${head}<h2>${esc(meta.email)}</h2>
      <p class="pv-empty">This student hasn't saved any practice to their account yet. Practice done while signed out stays on that device only, so it doesn't show here. Once they sign in on the device they use and answer a few questions, it will.</p>${meta.role === "tutor" ? `<section id="tutorhw" class="pv-assign"></section>` : ""}${consent}`);
    wireConsent(meta); if (meta.role === "tutor") mountTutor($("#tutorhw"), meta, null); return;
  }
  st.settings ??= { ...M.DEFAULTS }; st.skills ??= {}; st.sessions ??= [];
  const est = M.estimateScore(st), ce = M.confidentErrors(st), cal = M.calibration(st), estIf = M.estimateIfNoConfErr(st); const ts = M.testScore(st);
  const lastActive = Math.max(meta.lastEvent || 0, meta.updated || 0, ...st.sessions.map((x) => x.end || 0), st.attempts.at(-1)?.t || 0);
  const acc = st.attempts.length ? st.attempts.filter((a) => a.ok).length / st.attempts.length : null;
  frame(`${head}
    <h2 class="pv-name">${esc(st.name)} <span class="small muted">${esc(meta.email)}</span></h2>
    <p class="small muted">${meta.role === "tutor" ? "Tutor view: you can assign homework below; everything else is read-only." : "Read-only."} Last active ${dayTime(lastActive)} · ${meta.answersWeek} answers in the last 7 days · ${st.attempts.length} answers in total.</p>
    <section class="stats">
      ${ts ? `<div class="stat big tscore"><b>${ts.score}</b><span>test score<br><em>${ts.kind === "full" ? "full test" : "diagnostic"} ${day(ts.at)} · ${ts.right}/${ts.total}${ts.n > 1 ? ` · average of last ${ts.avgN}: ${ts.avg}` : ""}</em><br><em>diagnostics and full tests only</em></span></div>` : ""}
      <div class="stat big"><b>${est.measured ? est.score : "?"}</b><span>combined estimate<br><em>practice + tests${ts ? " (practice targets their weakest skills, so it can run lower)" : ""}</em>${est.measured < 10 ? `<br><em>(${est.measured}/19 skills measured)</em>` : ""}<br><em>rough estimate, not College Board scoring</em>${est.measured && estIf.flipped ? `<br><em class="ifest">~<strong class="ifv">${estIf.score}</strong> if their ${estIf.flipped} confident error${estIf.flipped === 1 ? "" : "s"} (last ${M.RECENT}) had been right</em>` : ""}${B.latest(st) ? `<br><em class="bb-real">latest Bluebook math: <b>${B.latest(st).math}</b> (${esc(B.latest(st).test)})</em>` : ""}</span></div>
      <div class="stat"><b>${pct(acc)}</b><span>accuracy<br><em>all ${st.attempts.length} answers</em></span></div>
      ${ce.total ? `<div class="stat ifce"><b>${pct(ce.right / ce.total)}</b><span>score (last ${ce.total} answers, practice + tests) · ${ce.right}/${ce.total}<br><em><strong class="ifv">${pct((ce.right + ce.errors) / ce.total)}</strong> if their ${ce.errors} confident error${ce.errors === 1 ? "" : "s"} had been right</em></span></div>` : ""}
      <div class="stat ${ce.rate > 0.15 ? "warn" : ""}"><b>${pct(ce.rate)}</b><span>confident errors<br><em>wrong when they said "Sure" (${ce.errors}/${ce.n}, last ${M.RECENT})</em></span></div>
      <div class="stat"><b>${ce.streak}</b><span>streak<br><em>"Sure" answers right in a row</em></span></div>
    </section>
    <p class="small muted pv-explain">Students mark every answer <i>Sure</i>, <i>Educated guess</i> or <i>Weak guess</i>. A <b>confident error</b> is a wrong answer marked Sure: the habit that costs the most points on test day. Guessing honestly is encouraged. Guess accuracy: Sure ${pct(cal.sure.acc)} (${cal.sure.n}), Educated ${pct(cal.educated.acc)} (${cal.educated.n}), Weak ${pct(cal.weak.acc)} (${cal.weak.n}).</p>
    ${meta.role === "tutor" ? `<section id="tutorhw" class="pv-assign"></section><section id="tutormore" class="pv-more"></section>` : homeworkBlock(st)}
    ${bluebookBlock(st)}
    ${diagnosticBlock(st, meta)}
    ${SC.chartHTML(st, "they")}
    ${sessionsBlock(st, meta)}
    ${skillsBlock(st)}
    ${meta.role === "tutor" ? `<section id="tutorrules" class="pv-rules"></section>` : ""}
    ${consent}`);
  wireConsent(meta);
  if (meta.role === "tutor") { mountTutor($("#tutorhw"), meta, st); mountRules($("#tutorrules"), meta, st); mountMore($("#tutormore"), meta, st); }
  app().querySelectorAll("[data-ses]").forEach((el) => el.onclick = (e) => { e.preventDefault(); go("parentReview", sid, el.dataset.ses, -1); });
}

// ---------- tutor: one session question by question (same pages as the student's Results, js/review.js) ----------
// k = -1: overview (score, confident errors, score if those were right, grid of every question); k >= 0: one question.
// Tutor links only: parents see summaries until David decides what parents get (docs/parent-mode.md).
let cache = null; // last student loaded by student(): {sid, meta, st}
export async function reviewView(goFn, sid, sesId, k = -1, filt = null) {
  go = goFn; state.sid = sid;
  if (!A.signedIn()) return signin();
  if (cache?.sid !== sid) {
    frame(`<div class="loading">Loading…</div>`);
    const r = await api(`/api/parent/student?id=${encodeURIComponent(sid)}`);
    if (r.status === 401) return signin();
    if (!r.ok) return frame(`<p><a href="#" id="pvback">← All students</a></p><p class="bad">${esc(r.body.error || "Couldn't load this student.")}</p>`);
    cache = { sid, meta: r.body.student, st: r.body.data };
  }
  const { meta, st } = cache, ses = (st?.sessions || []).find((x) => x.id === sesId);
  const head = `<p><a href="#" id="pvstu">← ${esc(st?.name || meta.email)}</a></p>`;
  if (meta.role !== "tutor" || !ses?.snapshot) { frame(`${head}<p class="muted">${meta.role !== "tutor" ? "Question-by-question review is available to the student's tutor." : "This session has no question details saved."}</p>`); return wireStu(sid); }
  // the tutor's own "reviewed" checks (worker /api/tutor/reviews), cached per session
  const mk = `${sid}:${sesId}`;
  if (!marksCache.has(mk)) { const r = await api(`/api/tutor/reviews?student=${encodeURIComponent(sid)}&ses=${encodeURIComponent(sesId)}`); marksCache.set(mk, new Set(r.ok ? r.body.marks || [] : [])); }
  const marks = marksCache.get(mk);
  const title = `<h2 class="pv-name">${esc(st.name)}: ${esc(KIND_DETAIL[ses.kind] || "Practice")} <span class="small muted">${dayTime(ses.start)}</span></h2>`;
  if (k < 0) {
    frame(`${head}${title}${R.statsHTML(ses, { they: true })}${R.overviewHTML(ses, { marks })}`);
    R.wire(app(), { onOpen: (j) => go("parentReview", sid, sesId, j), onWG: () => { const wg = R.wgList(ses); if (wg.length) go("parentReview", sid, sesId, wg[0], "wg"); } });
  } else {
    k = Math.min(k, ses.snapshot.length - 1);
    const only = filt === "wg" ? R.wgList(ses) : null;
    const it = ses.snapshot[k].item;
    await loadMore(sid);
    const mine = () => tutorFlagOn(st, sid, it);
    frame(`${head}${title}${R.detailHTML(ses, k, { marks, only, otherMark: ses.snapshot[k].reviewed ? `${st.name} marked this reviewed` : "",
      more: { on: mine(), note: MO.flagsBy(st, it).includes("student") ? `${st.name} flagged this type for more practice.` : "" } })}`);
    window.renderMathInElement?.(app(), { delimiters: [{ left: "$", right: "$", display: false }], ignoredClasses: ["nomath"], throwOnError: false });
    R.showInk(app(), I, ses, k, { student: sid, local: false });
    R.mountTry(app(), createScratch, ses, k, { load: () => I.loadRework(ses.id, k, { student: sid, local: false }),
      note: `Shows ${st.name}'s saved rework (latest when you opened this question). Your marks here aren't saved.` });
    R.wire(app(), { onOpen: (j) => go.replace("parentReview", sid, sesId, j, filt), onNav: (j) => go.replace("parentReview", sid, sesId, j, filt), onAll: () => (go.back || go)("parentReview", sid, sesId, -1),
      onWG: (on) => { const wg = R.wgList(ses); go.replace("parentReview", sid, sesId, on && !wg.includes(k) ? wg[0] : k, on ? "wg" : null); },
      onMark: async (on) => {
        on ? marks.add(k) : marks.delete(k);
        app().querySelector(`.rjump [data-q="${k}"]`)?.classList.toggle("rv", on);
        const r = await post("/api/tutor/review", { student_id: sid, ses: sesId, q: k, on });
        if (!r.ok) { on ? marks.delete(k) : marks.add(k); const c = $("#rvchk"); if (c) { c.checked = !on; c.closest(".rvbox")?.classList.toggle("on", !on); } app().querySelector(`.rjump [data-q="${k}"]`)?.classList.toggle("rv", !on); alert(r.body.error || "Couldn't save the checkmark. Try again."); }
      },
      onMore: async (on) => {
        const r = await setTutorFlag(sid, it, on);
        if (!r.ok) { R.setMore(app(), !on); alert(r.body.error || "Couldn't save. Try again."); }
      } });
  }
  wireStu(sid);
}
const marksCache = new Map(); // "<student>:<session>" -> Set of question indexes the tutor checked

// ---------- tutor: "More of this later" flags (worker /api/tutor/more; js/moreof.js) ----------
// The tutor's flags live in D1 more_of (the student's app copies them into st.tutorMore on sync); her own flags and
// retirements come from her progress copy. moreState() merges both into the shape moreof.js reads.
const moreCache = new Map(); // student id -> [{tpl, skill, diff, at, by: "tutor"}] (D1 rows)
async function loadMore(sid, force = false) {
  if (moreCache.has(sid) && !force) return moreCache.get(sid);
  const r = await api(`/api/tutor/more?student=${encodeURIComponent(sid)}`);
  const list = r.ok ? (r.body.more || []).map((f) => ({ tpl: f.tpl || null, skill: f.skill, diff: f.diff, at: Number(f.at), by: "tutor" })) : null;
  if (list) moreCache.set(sid, list);
  return list || [];
}
const moreState = (st, sid) => ({ moreOf: st?.moreOf || [], moreDone: st?.moreDone || {}, moreRun: st?.moreRun || {}, tutorMore: moreCache.get(sid) || st?.tutorMore || [] });
const tutorFlagOn = (st, sid, it) => MO.flagsBy(moreState(st, sid), it).includes("tutor");
async function setTutorFlag(sid, it, on) {
  const r = await post("/api/tutor/more", { student_id: sid, tpl: it.tpl || null, skill: it.skill, diff: it.diff, on });
  if (r.ok) {
    const k = MO.keyOf(it), list = (moreCache.get(sid) || []).filter((f) => MO.keyOf(f) !== k);
    if (on) list.unshift({ tpl: it.tpl || null, skill: it.skill, diff: it.diff, at: Number(r.body.at) || Date.now(), by: "tutor" });
    moreCache.set(sid, list);
  }
  return r;
}
// Supporter view list: every flag serving now (yours with Undo, hers read-only) + your retired ones (Flag again).
async function mountMore(el, meta, st) {
  if (!el) return;
  await loadMore(meta.id, true);
  const ms = moreState(st, meta.id), name = st?.name || "the student", act = MO.active(ms);
  const done = (moreCache.get(meta.id) || []).filter((f) => (ms.moreDone[MO.keyOf(f)] || 0) >= f.at);
  const who = (f) => { const b = MO.flagsBy(ms, f); return b.includes("tutor") ? (b.includes("student") ? `you + ${name}` : "you") : name; };
  el.innerHTML = `<h3>Flagged for more practice (${act.length})</h3>
    <p class="small muted">Problem types flagged with "+ More of this later" on a review page. About 3 of 10 questions in ${esc(name)}'s Recommended sets and Mixed reviews come from these, with new numbers; the activity <i>${esc(ACT.more.name)}</i> in Assign homework gives a set of only these. A flag stops after ${MO.RETIRE_AFTER} answers in a row on that type that are right and marked Sure.</p>
    ${act.length ? `<ul class="morelist">${act.map((f) => `<li><span>${esc(MO.nameOf(f))} <span class="small muted">flagged by ${esc(who(f))} · ${day(f.at)}${ms.moreRun[MO.keyOf(f)] ? ` · ${ms.moreRun[MO.keyOf(f)]} of ${MO.RETIRE_AFTER} Sure-right in a row` : ""}</span></span>
      ${MO.flagsBy(ms, f).includes("tutor") ? `<button class="btn tiny" data-moreoff="${esc(MO.keyOf(f))}">Undo</button>` : ""}</li>`).join("")}</ul>` : `<p class="small muted">Nothing flagged right now.</p>`}
    ${done.length ? `<p class="small"><b>Done</b> (${MO.RETIRE_AFTER} Sure-right in a row):</p><ul class="morelist done">${done.map((f) => `<li><span>${esc(MO.nameOf(f))} <span class="small muted">retired ${day(ms.moreDone[MO.keyOf(f)])}</span></span>
      <button class="btn tiny" data-moreon="${esc(MO.keyOf(f))}">Flag again</button> <button class="btn tiny" data-moreoff="${esc(MO.keyOf(f))}">Remove</button></li>`).join("")}</ul>` : ""}
    ${act.some((f) => !MO.flagsBy(ms, f).includes("tutor")) ? `<p class="small muted">Only ${esc(name)} can undo the flags ${esc(name)} set.</p>` : ""}`;
  const find = (k) => (moreCache.get(meta.id) || []).find((f) => MO.keyOf(f) === k);
  el.querySelectorAll("[data-moreoff],[data-moreon]").forEach((b) => b.onclick = async () => {
    const f = find(b.dataset.moreoff || b.dataset.moreon); if (!f) return;
    b.disabled = true;
    const r = await setTutorFlag(meta.id, f, !!b.dataset.moreon);
    if (!r.ok) { b.disabled = false; return alert(r.body.error || "Couldn't save. Try again."); }
    mountMore(el, meta, st);
  });
}
function wireStu(sid) { $("#pvstu")?.addEventListener("click", (e) => { e.preventDefault(); go("parent", sid); }); }

// ---------- tutor: step-skip and guessing rules (worker /api/tutor/settings; the student's app applies them on sync) ----------
async function mountRules(el, meta, st) {
  if (!el) return;
  const r = await api(`/api/tutor/settings?student=${encodeURIComponent(meta.id)}`);
  const cur = { ...M.DEFAULTS, ...(st?.settings || {}), ...(r.ok && r.body.settings ? r.body.settings : {}) };
  const pending = r.ok && r.body.updated && !(st?.settingsFrom >= r.body.updated);
  el.innerHTML = `<h3>Step-skip and guessing rules</h3>
    <p class="small muted">Only you can change these. The student's app picks them up the next time it opens (or within a minute on the dashboard).${pending ? " <b>Saved; not picked up by the student's app yet.</b>" : ""}</p>
    <form id="rulesf" class="form">
      <label>Step-skip bar (accuracy needed to unlock skipping steps)<input name="skipBar" type="number" step="0.01" min="0.5" max="1" value="${cur.skipBar}"></label>
      <label>Rolling window (attempts)<input name="skipWindow" type="number" min="5" max="100" value="${cur.skipWindow}"></label>
      <label>Minimum attempts before unlocking<input name="skipMinAttempts" type="number" min="1" max="100" value="${cur.skipMinAttempts}"></label>
      <label>Guessing "allowed" when guess accuracy is at least<input name="guessBar" type="number" step="0.05" min="0.25" max="1" value="${cur.guessBar}"></label>
      <label>Guesses needed before judging<input name="guessMin" type="number" min="1" max="100" value="${cur.guessMin}"></label>
      <button class="btn primary">Save rules</button> <span class="small" id="rulesmsg"></span></form>`;
  $("#rulesf", el).onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, +v]));
    const res = await post("/api/tutor/settings", { student_id: meta.id, data });
    const m = $("#rulesmsg", el); m.textContent = res.ok ? "Saved. The student's app applies them when it next syncs." : (res.body.error || "Couldn't save."); m.className = "small " + (res.ok ? "ok" : "bad");
  };
}

// ---------- tutor: assign homework (worker /api/tutor/*) ----------
// Only for a student linked with role "tutor" (the server also checks TUTOR_EMAILS). The assignment is stored in its
// own table; the student's app copies it into her profile when she next opens SATori (account.js applyAssignments).
// Items are {tpl, diff}: fresh numbers on every attempt, templates chosen with the same weighted picker as practice
// sets (gens/index.js generate), so only templates in the deployed build can be assigned.
const genSkills = () => Object.keys(SKILLS).filter((k) => templates(k).length);
export function pickHomework(skills, diffs, n, seed) {
  const r = rng(`tutorhw:${seed}`), sk = r.shuffle([...skills]), out = [], used = new Set();
  for (let i = 0; i < n; i++) {
    // round-robin skills; difficulty = (round + skill slot) mod k, so each skill cycles through the chosen levels
    // and every round mixes them (the total stays as even as the count allows)
    const skill = sk[i % sk.length], diff = diffs[(Math.floor(i / sk.length) + (i % sk.length)) % diffs.length];
    let it = generate(skill, diff, `${seed}:${i}`, null, used);
    if (it && it.diff !== diff) it = generate(skill, diff, `${seed}:${i}:r`); // all of this level used: repeat one (new numbers)
    if (!it || it.diff !== diff) continue;
    used.add(it.tpl); out.push({ tpl: it.tpl, diff, skill });
  }
  return out;
}
// Per-line progress of one assignment, from her synced progress: finished sessions carry aid + line (old single-set
// sessions carry only aid = line 0); an unfinished run is the line's draft in st.tutorSets.
function asgProgress(a, st) {
  const lines = linesOf(a.data), ses = (st?.sessions || []).filter((x) => x.aid === a.id);
  const mine = (st?.tutorSets || []).find((t) => t.aid === a.id);
  const per = lines.map((l, i) => {
    const runs = ses.filter((x) => (x.line ?? 0) === i), cnt = Math.max(runs.length, (mine?.lines?.[i]?.done || []).length);
    const draft = mine?.lines?.[i]?.draft;
    return { l, runs, done: Math.min(cnt, l.count), draft: draft ? `${(draft.ans || []).filter(answered).length} of ${(draft.items || []).length} answered${draft.module === 2 ? " (module 2)" : ""}` : null };
  });
  return { per, all: per.every((p) => p.done >= p.l.count), mine, ses };
}
const runText = (x) => `${x.right}/${x.total}${x.scale ? ` ~${x.scale}` : ""}`;
const asgLinesHtml = (pr) => `<ul class="asg-lines">${pr.per.map((p) => `<li><b>${esc(lineName(p.l))}</b> <span class="small muted">${esc(lineDetail(p.l))}</span><br>
  <span class="small ${p.done >= p.l.count ? "ok" : ""}">${p.done} of ${p.l.count} done</span>${p.runs.length ? ` <span class="small">· ${p.runs.map(runText).join(", ")}</span>` : ""}${p.draft ? ` <span class="tag warn">in progress</span> <span class="small muted">${esc(p.draft)}</span>` : ""}</li>`).join("")}</ul>`;
const asgStatus = (a, st, pr) => {
  if (a.withdrawn) return `<span class="tag">withdrawn</span> <span class="small muted">${day(a.withdrawn)}</span>`;
  if (pr.all) { const last = pr.ses.at(-1); return `<span class="tag ok">done</span>${last ? ` ${day(last.end)}` : ""}`; }
  if (pr.mine) return `<span class="tag warn">on her dashboard</span>`;
  if ((st?.seenAssign || []).includes(a.id)) return `<span class="tag">not on her dashboard</span> <span class="small muted">replaced by a newer set in an older app version</span>`;
  return `<span class="tag">sent</span> <span class="small muted">shows up when she next opens SATori</span>`;
};
async function mountTutor(el, meta, st) {
  if (!el) return;
  el.innerHTML = `<h3>Homework</h3><p class="small muted">Loading…</p>`;
  const r = await api(`/api/tutor/assignments?student=${encodeURIComponent(meta.id)}`);
  if (!r.ok) { el.innerHTML = `<h3>Homework</h3><p class="bad small">${esc(r.body.error || "Couldn't load assignments.")}</p>`; return; }
  const list = r.body.assignments || [], name = st?.name || meta.email;
  const other = st?.assigned && !st.assigned.aid ? st.assigned : null; // paper packet / hand-written set already in her profile
  el.innerHTML = `<h3>Homework</h3>
    ${other ? `<p class="small">In her profile now: <b>${esc(other.title || "Homework")}</b> · ${other.items?.length || 0} questions${other.kind === "paper" ? " · paper packet" : ""} · ${other.doneAt ? `done ${day(other.doneAt)}` : other.draft ? "in progress" : "not started"}${other.kind === "paper" && !other.doneAt ? `. Sets you assign show as their own buttons and don't replace it.` : ""}</p>` : ""}
    <p><button class="btn primary" id="asgnew">Assign homework</button> <span class="small muted">any of the activities she can start herself, as many times as you like; several assignments can be open at once</span></p>
    <div id="asgform"></div>
    ${list.length ? `<div class="pv-scroll"><table class="skills asg-list"><thead><tr><th>Assigned</th><th>Homework</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map((a) => { const pr = asgProgress(a, st); return `<tr data-aid="${esc(a.id)}"><td>${day(a.created)}</td><td><b>${esc(a.data.title)}</b>${a.data.note ? ` <span class="small muted">${esc(a.data.note)}</span>` : ""}${asgLinesHtml(pr)}</td>
        <td>${a.data.due ? esc(a.data.due) : "–"}</td><td>${asgStatus(a, st, pr)}</td>
        <td>${!a.withdrawn && !pr.all ? `<button class="btn tiny danger" data-wd="${esc(a.id)}">Withdraw</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`
      : `<p class="small muted">Nothing assigned from here yet.</p>`}
    <p class="small muted">Status comes from ${esc(name)}'s saved progress${meta.updated ? ` (last saved ${dayTime(meta.updated)})` : ""}. Reload this page to refresh it.</p>`;
  $("#asgnew", el).onclick = () => assignForm($("#asgform", el), meta, st, () => mountTutor(el, meta, st));
  el.querySelectorAll("[data-wd]").forEach((b) => b.onclick = async () => {
    if (!confirm("Withdraw this homework? It disappears from her dashboard the next time she opens SATori (runs she already finished keep their results).")) return;
    const w = await post("/api/tutor/withdraw", { id: b.dataset.wd });
    if (!w.ok) return alert(w.body.error || "Couldn't withdraw.");
    mountTutor(el, meta, st);
  });
}
// The form: title / note / due for the assignment, then activity lines. Each line = one of the student's own
// activities (js/assign.js ACT) with the parameters her own screens allow, done `count` times.
function assignForm(box, meta, st, done) {
  const skills = genSkills(), ms = (k) => (st && M.skillState(st, k).n ? M.mastery(st, k) : null);
  const today = new Date(), iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const lines = [];
  const moreFlags = () => MO.active(moreState(st, meta.id));
  let seed = String(Date.now()), hwItems = [];
  const topics = () => Object.entries(DOMAINS).map(([d, D]) => `<fieldset class="dom"><legend><label><input type="checkbox" class="domall" data-d="${d}"> <b>${esc(D.name)}</b></label></legend>
      ${skillsIn(d).filter((k) => skills.includes(k)).map((k) => `<label class="sk"><input type="checkbox" name="sk" value="${k}" data-d="${d}"> ${esc(SKILLS[k].name)}
        <span class="small muted">${ms(k) != null ? `mastery ${ms(k)}` : ""}</span></label>`).join("")}</fieldset>`).join("");
  const diffBoxes = (auto) => `<p>${auto ? `<label class="chip"><input type="checkbox" name="auto" checked> Auto (matched to her level)</label> ` : ""}${["E", "M", "H"].map((d) => `<label class="chip"><input type="checkbox" name="df" value="${d}" ${d !== "E" ? "checked" : ""}> ${DIFF_NAME[d]}</label>`).join(" ")}</p>`;
  const nBox = (v) => `<label>Questions each time<input type="number" name="n" min="1" max="${MAX_N}" value="${v}"></label>`;
  const PARAMS = {
    hw: () => `<h4>Topics</h4>${topics()}<h4>Difficulty</h4>${diffBoxes(false)}<div class="asg-fields">${nBox(10)}</div>
      <h4>Questions <button type="button" class="btn tiny" id="lrepick">Pick other questions</button></h4><div id="lhwprev" class="asg-prev small muted">Pick at least one topic.</div>`,
    custom: () => `<h4>Topics</h4>${topics()}<h4>Difficulty</h4>${diffBoxes(true)}<div class="asg-fields">${nBox(10)}</div>`,
    more: () => `<div class="asg-fields">${nBox(5)}</div><p class="small muted">${moreFlags().length ? `Flagged now: ${moreFlags().map((f) => esc(MO.nameOf(f))).join("; ")}.` : `<b>Nothing is flagged yet</b>: flag questions with "+ More of this later" on her review pages first, or she'll get a message that there's nothing to practise.`}</p>`,
    skill: () => `<div class="asg-fields"><label>Topic<select name="skill">${Object.entries(DOMAINS).map(([d, D]) => `<optgroup label="${esc(D.name)}">${skillsIn(d).filter((k) => skills.includes(k)).map((k) => `<option value="${k}">${esc(SKILLS[k].name)}${ms(k) != null ? ` (mastery ${ms(k)})` : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>${nBox(10)}</div>`,
  };
  box.innerHTML = `<form id="af" class="asg-form">
    <div class="asg-fields">
      <label>Title<input name="title" maxlength="80" required value="Homework ${esc(today.toLocaleDateString(undefined, { month: "short", day: "numeric" }))}"></label>
      <label>Due date (optional)<input type="date" name="due" min="${iso(today)}"></label>
      <label class="wide">Note for her (optional)<textarea name="note" maxlength="500" rows="2" placeholder="e.g. Show every step on the scratch pad."></textarea></label>
    </div>
    <h4>Activities in this assignment</h4>
    <div id="llines"></div>
    <fieldset class="asg-add"><legend>Add an activity</legend>
      <div class="asg-fields"><label>Activity<select id="ltype">${TYPES.map((t) => `<option value="${t}">${esc(ACT[t].name)}</option>`).join("")}</select></label>
        <label>Times<input type="number" id="lcount" min="1" max="${MAX_COUNT}" value="1"></label></div>
      <p class="small muted" id="lwhat"></p>
      <div id="lparams"></div>
      <p id="lerr" class="bad small"></p>
      <button type="button" class="btn" id="ladd">Add to assignment</button> <span id="lpend" class="small muted"></span>
    </fieldset>
    <h4>Preview</h4>
    <div id="aprev" class="asg-prev small"></div>
    <p id="aerr" class="bad small"></p>
    <button class="btn primary" id="asgo">Assign to ${esc(st?.name || meta.email)}</button> <button type="button" class="btn" id="acancel">Cancel</button>
  </form>`;
  const f = $("#af", box), P = $("#lparams", box), type = () => $("#ltype", box).value;
  const vals = () => { const fd = new FormData(f); return { skills: fd.getAll("sk"), diffs: fd.getAll("df"), auto: !!fd.get("auto"), n: Math.max(1, Math.min(MAX_N, Math.round(+fd.get("n")) || 10)), skill: fd.get("skill") }; };
  const hwPreview = () => {
    const o = vals(), pv = $("#lhwprev", box); if (!pv) return;
    if (!o.skills.length || !o.diffs.length) { hwItems = []; pv.textContent = o.skills.length ? "Pick at least one difficulty." : "Pick at least one topic."; return; }
    hwItems = pickHomework(o.skills, o.diffs, o.n, seed);
    const by = {}; for (const x of hwItems) { const b = (by[x.skill] ??= { E: 0, M: 0, H: 0, n: 0 }); b[x.diff]++; b.n++; }
    pv.innerHTML = `<b>${hwItems.length} questions</b>${hwItems.length < o.n ? ` (only ${hwItems.length} could be made)` : ""} · fresh numbers every time she opens it · answers checked one by one
      <ul>${Object.entries(by).map(([k, b]) => `<li>${esc(SKILLS[k].name)}: ${b.n} <span class="muted">(${["E", "M", "H"].filter((d) => b[d]).map((d) => `${DIFF_NAME[d]} ${b[d]}`).join(", ")})</span></li>`).join("")}</ul>`;
  };
  const syncAuto = () => { const a = P.querySelector("[name=auto]"); if (!a) return; P.querySelectorAll("[name=df]").forEach((x) => { x.disabled = a.checked; x.parentElement.style.opacity = a.checked ? .4 : 1; }); };
  const drawParams = () => {
    const t = type(); $("#lwhat", box).textContent = ACT[t].what; $("#lerr", box).textContent = "";
    P.innerHTML = PARAMS[t] ? PARAMS[t]() : `<p class="small muted">No settings: it runs exactly like her own ${esc(ACT[t].name)} button.</p>`;
    P.querySelectorAll(".domall").forEach((b) => { const boxes = () => P.querySelectorAll(`input[name=sk][data-d=${b.dataset.d}]`);
      b.onchange = () => { boxes().forEach((x) => (x.checked = b.checked)); if (t === "hw") hwPreview(); }; });
    $("#lrepick", box)?.addEventListener("click", () => { seed = String(Date.now()); hwPreview(); });
    syncAuto(); if (t === "hw") hwPreview();
  };
  P.addEventListener("change", (e) => { if (e.target.name === "auto") syncAuto(); if (type() === "hw" && !e.target.classList.contains("domall")) hwPreview(); });
  $("#ltype", box).onchange = drawParams;
  // current settings -> a line, or an error string
  const readLine = () => {
    const t = type(), o = vals(), count = Math.round(+$("#lcount", box).value);
    if (!(count >= 1 && count <= MAX_COUNT)) return `Times must be 1-${MAX_COUNT}.`;
    if (t === "hw") { hwPreview(); if (!hwItems.length) return "Pick at least one topic and one difficulty."; return { type: t, items: hwItems.map(({ tpl, diff }) => ({ tpl, diff })), count }; }
    if (t === "custom") { if (!o.skills.length) return "Pick at least one topic."; if (!o.auto && !o.diffs.length) return "Pick a difficulty or Auto.";
      return { type: t, skills: o.skills, diffs: o.auto ? [] : o.diffs, auto: o.auto, n: o.n, count }; }
    if (t === "skill") { if (!o.skill) return "Pick a topic."; return { type: t, skill: o.skill, n: o.n, count }; }
    if (t === "more") return { type: t, n: o.n, count };
    return { type: t, count };
  };
  const drawLines = () => {
    $("#llines", box).innerHTML = lines.length ? `<ol class="asg-lines">${lines.map((l, i) => `<li><b>${esc(lineName(l))}</b>${l.count > 1 ? ` <b>× ${l.count}</b>` : ""} <span class="small muted">${esc(lineDetail(l))}</span> <button type="button" class="btn tiny" data-rm="${i}">Remove</button></li>`).join("")}</ol>`
      : `<p class="small muted">None yet: pick an activity below and tap <i>Add to assignment</i>.</p>`;
    $("#llines", box).querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { lines.splice(+b.dataset.rm, 1); drawLines(); });
    const runs = lines.reduce((s, l) => s + l.count, 0), qs = lines.reduce((s, l) => s + l.count * questionsIn(l), 0);
    $("#aprev", box).innerHTML = lines.length ? `<b>${lines.length} ${lines.length === 1 ? "activity" : "activities"}, ${runs} ${runs === 1 ? "run" : "runs"}, about ${qs} questions.</b> Her dashboard shows this assignment as a card with one button per activity and its progress (e.g. <i>${esc(lineName(lines[0]))}${lines[0].count > 1 ? ` 1 of ${lines[0].count}` : ""}</i>); each button opens the same screen she'd use herself. It stays there until every activity is done ${lines.some((l) => l.count > 1) ? "the given number of times " : ""}or you withdraw it. Other open assignments stay too.`
      : `<span class="muted">Add at least one activity.</span>`;
    $("#ladd", box).textContent = lines.length ? "Add another activity" : "Add to assignment";
  };
  // pending = the tutor touched "Add an activity" since the last add; Assign then takes that activity too
  // (or asks, if it isn't complete) instead of silently dropping it when the list already has lines.
  let pending = false;
  const setPending = (v) => { pending = v; const s = $("#lpend", box); if (s) s.textContent = v && lines.length ? "Not added yet: Assign will add it too." : ""; };
  $(".asg-add", box).addEventListener("change", () => setPending(true));
  $(".asg-add", box).addEventListener("input", () => setPending(true));
  $("#ladd", box).onclick = () => {
    const l = readLine(); if (typeof l === "string") { $("#lerr", box).textContent = l; return; }
    if (lines.length >= MAX_LINES) { $("#lerr", box).textContent = `At most ${MAX_LINES} activities per assignment.`; return; }
    lines.push(l); seed = String(Date.now()); $("#lcount", box).value = 1; drawParams(); drawLines(); setPending(false);
  };
  $("#acancel", box).onclick = () => { box.innerHTML = ""; };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const err = $("#aerr", box), fd = new FormData(f);
    if (!lines.length) { const l = readLine(); if (typeof l === "string") { err.textContent = "Add at least one activity."; return; } lines.push(l); drawLines(); setPending(false); } // filled in but not added: take it
    else if (pending) {
      const l = readLine();
      if (typeof l === "string") { if (!confirm(`The activity under "Add an activity" isn't added (${l}). Assign without it?`)) { $("#lerr", box).textContent = l; return; } }
      else if (lines.length >= MAX_LINES) { if (!confirm(`The activity under "Add an activity" isn't added (at most ${MAX_LINES} per assignment). Assign without it?`)) return; }
      else { lines.push(l); drawLines(); }
      setPending(false);
    }
    const data = { title: String(fd.get("title") || "").trim(), note: String(fd.get("note") || "").trim(), due: fd.get("due") || null, lines };
    if (!data.title) { err.textContent = "Give it a title."; return; }
    const b = $("#asgo", box); b.disabled = true;
    const r = await post("/api/tutor/assign", { student_id: meta.id, data });
    b.disabled = false;
    if (!r.ok) { err.textContent = r.body.error || "Couldn't assign."; return; }
    done();
  };
  drawParams(); drawLines();
}

function skillsBlock(st) {
  const rows = Object.entries(DOMAINS).map(([d, D]) => `<tr class="dom"><th colspan="5">${esc(D.name)}</th></tr>${skillsIn(d).map((k) => {
    const s = M.skillState(st, k), ms = M.mastery(st, k), cek = M.confidentErrors(st, { skill: k });
    const at = st.attempts.filter((a) => a.skill === k).slice(-M.RECENT), right = at.filter((a) => a.ok).length;
    return `<tr><td>${esc(SKILLS[k].name)}</td><td><div class="bar"><i style="width:${s.n ? ms : 0}%"></i></div><span class="small">${s.n ? ms : "–"}</span></td>
      <td>${at.length ? `${pct(right / at.length)} <span class="small muted">${right}/${at.length}</span>` : "–"}</td>
      <td class="${cek.errors ? "bad" : ""}">${cek.n ? `${cek.errors}/${cek.n}` : "–"}</td><td>${s.n}</td></tr>`;
  }).join("")}`).join("");
  return `<section><h3>Skills</h3><p class="small muted">Mastery (0-100) = predicted chance of getting a medium-difficulty question right, the same number the student sees. Confident errors = wrong "Sure" answers out of "Sure" answers (last ${M.RECENT} in that skill).</p>
    <div class="pv-scroll"><table class="skills"><thead><tr><th>Skill</th><th>Mastery</th><th>Right <span class="small muted">(last ${M.RECENT})</span></th><th>Confident errors</th><th>Answers</th></tr></thead><tbody>${rows}</tbody></table></div>
    <details class="small muted skillhelp"><summary>What these columns mean</summary><ul>
      <li><b>Mastery</b> (0-100): the student's predicted chance of getting a medium question in that skill right, updated after every answer (harder questions count for more; a lucky guess counts for less). It's the same number the student sees.</li>
      <li><b>Right</b>: plain right / answered over the student's last ${M.RECENT} questions in that skill, guesses included, however sure they were.</li>
      <li><b>Confident errors</b>: wrong answers marked Sure, out of the answers marked Sure (the student's last ${M.RECENT} in that skill). Red when above 0.</li>
      <li><b>Answers</b>: how many questions the student has answered in that skill.</li></ul></details></section>`;
}

function sessionsBlock(st, meta) {
  const ses = st.sessions.slice(-20).reverse();
  if (!ses.length) {
    const ev = meta.sessionEnds || [];
    return `<section><h3>Recent sessions</h3>${ev.length ? `<p class="small muted">From the activity log:</p><ul>${ev.slice(0, 10).map((e) => `<li>${dayTime(e.ts)} · ${kindOf(e.kind)} · ${e.nright ?? "?"}/${e.total ?? "?"}</li>`).join("")}</ul>` : `<p class="muted">No sessions yet.</p>`}</section>`;
  }
  return `<section><h3>Recent sessions</h3><div class="pv-scroll"><table class="skills pv-ses"><thead><tr><th>Date</th><th>Kind</th><th>Questions</th><th>Score</th><th>Confident errors</th><th>Time</th></tr></thead><tbody>
    ${ses.map((x) => {
      const cerr = (x.snapshot || []).filter((r) => r.a?.conf === "sure" && !r.ok && (r.a.choice != null || r.a.spr || r.a.paper)).length;
      const open = meta.role === "tutor" && x.snapshot ? ` data-ses="${esc(x.id)}" class="pv-open"` : "";
      return `<tr${open}><td>${open ? `<a href="#">${dayTime(x.start)}</a>` : dayTime(x.start)}</td><td><span class="tag k-${kindOf(x.kind)}">${kindOf(x.kind)}</span> <span class="small muted">${esc(KIND_DETAIL[x.kind] || "Skill practice")}${x.aid ? " · assigned" : ""}</span></td>
      <td>${x.total ?? "–"}</td><td><b>${x.right ?? "–"}/${x.total ?? "–"}</b> <span class="small muted">${x.total ? pct(x.right / x.total) : ""}${x.scale ? ` · ~${x.scale}` : ""}</span></td>
      <td class="${cerr ? "bad" : ""}">${x.snapshot ? cerr : "–"}</td><td>${x.kind === "paper" ? "on paper" : dur((x.end || 0) - (x.start || 0))}</td></tr>`;
    }).join("")}</tbody></table></div></section>`;
}

function diagnosticBlock(st, meta) {
  const diags = st.sessions.filter((x) => x.kind === "diagnostic");
  if (!diags.length) return `<section><h3>Diagnostic</h3><p class="muted">Not taken yet.</p></section>`;
  return `<section><h3>Diagnostic</h3>${diags.slice(-3).reverse().map((x) => {
    const by = {}; for (const r of x.snapshot || []) { const d = SKILLS[r.item?.skill]?.domain; if (!d) continue; (by[d] ??= [0, 0])[1]++; if (r.ok) by[d][0]++; }
    const rs = R.sessionStats(x), open = meta?.role === "tutor" && x.snapshot;
    return `<div class="pv-diag"><b>${day(x.start)}: ${x.right}/${x.total}${x.scale ? ` · estimated ${x.scale}` : ""}</b> <span class="small">· ${rs.ce} confident error${rs.ce === 1 ? "" : "s"} · ${rs.ifRight}/${rs.total}${rs.scaleIf ? ` (~${rs.scaleIf})` : ""} if those were right</span>${open ? ` <a href="#" class="btn tiny" data-ses="${esc(x.id)}">Review question by question</a>` : ""}${x.route ? ` <span class="small muted">(module 2: ${x.route === "hard" ? "harder" : "easier"} route)</span>` : ""}
      <div class="pv-doms">${Object.entries(DOMAINS).map(([d, D]) => by[d] ? `<span>${esc(D.name)}: <b>${by[d][0]}/${by[d][1]}</b></span>` : "").join("")}</div></div>`;
  }).join("")}</section>`;
}

function bluebookBlock(st) {
  const bl = B.list(st);
  if (!bl.length) return `<section class="pv-bb"><h3>Bluebook practice tests</h3><p class="muted">No official practice test scores recorded yet. Students add them from their dashboard after taking a Bluebook practice test.</p></section>`;
  const last = bl.at(-1);
  return `<section class="pv-bb"><h3>Bluebook practice tests</h3>
    <p class="small muted">Official College Board practice tests taken in Bluebook, entered by the student (typed, or read from the score report PDF or the Score Details page). Read-only.</p>
    ${bl.length > 1 ? `<p class="bb-trendbox">${B.trendSvg(bl, "math")} <span class="small muted">Math: ${bl.map((e) => e.math).join(" → ")} · Total: ${bl.map((e) => e.total).join(" → ")}</span></p>` : ""}
    ${B.historyTable(bl)}
    ${B.latestWithBars(st) ? `<h4>Domain bars from ${esc(B.latestWithBars(st).test)}, ${B.fmtDate(B.latestWithBars(st).date)}, next to SATori mastery</h4>${B.domainRows(B.latestWithBars(st), M.domainMastery(st))}` : `<p class="small muted">No domain bars entered.</p>`}
    ${B.missedList(last)}</section>`;
}

function homeworkBlock(st) {
  const hw = st.assigned, sets = (st.tutorSets || []).filter((t) => !setDone(t));
  const out = [];
  if (hw?.items?.length) {
    const n = hw.items.length;
    let status;
    if (hw.doneAt) {
      const ses = [...st.sessions].reverse().find((x) => (x.kind === "hw" || x.kind === "paper") && Math.abs((x.end || 0) - hw.doneAt) < 60000);
      status = `<span class="tag ok">done</span> ${day(hw.doneAt)}${ses ? ` · ${ses.right}/${ses.total}` : ""}`;
    } else if (hw.draft) status = `<span class="tag warn">in progress</span> ${(hw.draft.ans || []).filter(answered).length} of ${n} answered`;
    else status = `<span class="tag">not started</span>`;
    out.push(`<p><b>${esc(hw.title || "Homework")}</b> · ${n} questions${hw.kind === "paper" ? " · paper packet" : ""}${hw.at ? ` · assigned ${day(hw.at)}` : ""}<br>${status}</p>`);
  }
  for (const t of sets) out.push(`<div class="pv-hwset"><b>${esc(t.title || "Homework")}</b>${t.due ? ` · due ${esc(t.due)}` : ""} · assigned ${day(t.at)}
    <ul class="asg-lines">${t.lines.map((l) => `<li>${esc(lineName(l))} · <span class="${lineDone(l) ? "ok" : ""}">${Math.min((l.done || []).length, l.count)} of ${l.count} done</span>${l.draft ? ` <span class="tag warn">in progress</span>` : ""}</li>`).join("")}</ul></div>`);
  return `<section><h3>Homework</h3>${out.join("") || `<p class="muted">No homework assigned in the app.</p>`}</section>`;
}

function consentBlock(meta) {
  const canSet = meta.role === "parent";
  return `<section class="pv-consent setsec"><h3>Leaderboards</h3>
    <label class="pv-toggle"><input type="checkbox" id="lbc" ${meta.consent.value ? "checked" : ""} ${canSet ? "" : "disabled"}> May show my child's first name on SATori leaderboards</label>
    <p class="small muted" id="lbmsg">${meta.consent.at ? `Last changed ${dayTime(meta.consent.at)}.` : "Off unless you turn it on."} Leaderboards aren't live yet; this records your choice now.${canSet ? "" : " Only a parent can change this."}</p></section>`;
}
function wireConsent(meta) {
  const cb = $("#lbc"); if (!cb || cb.disabled) return;
  cb.onchange = async () => {
    const r = await post("/api/parent/consent", { student_id: meta.id, value: cb.checked });
    const m = $("#lbmsg");
    if (!r.ok) { cb.checked = !cb.checked; m.textContent = r.body.error || "Couldn't save."; m.className = "small bad"; return; }
    m.textContent = `Saved ${dayTime(r.body.at)}: ${r.body.value ? "first name may be shown" : "not shown"}.`; m.className = "small muted";
  };
}

// ---------- student side: Settings → Parents ----------
export async function mountStudentSection(el) {
  if (!el) return;
  if (!A.signedIn()) {
    el.innerHTML = `<h3>Parents</h3><p class="small muted">Sign in first; then you can link a parent or your tutor so they can see your progress (read-only).</p>`;
    return;
  }
  el.innerHTML = `<h3>Parents</h3><p class="small muted">Loading…</p>`;
  const [r, me] = await Promise.all([api("/api/link/parents"), api("/api/me")]);
  const ps = r.body.parents || [], lb = me.body.leaderboardConsent;
  el.innerHTML = `<h3>Parents</h3>
    <p class="small muted">A linked parent or tutor can see your skills, scores and session history. They can't answer questions or change anything. You can remove them any time.</p>
    ${ps.length ? `<ul class="pv-plist">${ps.map((p) => `<li><span><b>${esc(p.email)}</b> <span class="small muted">${p.role === "tutor" ? "tutor" : "parent"} · since ${day(p.created)}</span></span><button class="btn tiny danger" data-rm="${esc(p.id)}">Remove</button></li>`).join("")}</ul>` : `<p class="small">No one is linked.</p>`}
    <p><button class="btn" id="mkcode">Make a link code</button> ${r.body.codeExpires ? `<span class="small muted">A code is active until ${day(r.body.codeExpires)}; a new one replaces it.</span>` : ""}</p>
    <p id="codeout"></p>
    <p class="small muted">Leaderboards: ${lb?.value ? `your parent allowed showing your first name${lb.by ? ` (${esc(lb.by)}, ${day(lb.at)})` : ""}.` : "not allowed (a linked parent decides)."}</p>`;
  el.querySelectorAll("[data-rm]").forEach((b) => b.onclick = async () => {
    if (!confirm("Remove this person? They lose access right away.")) return;
    await post("/api/link/revoke", { parent_id: b.dataset.rm }); mountStudentSection(el);
  });
  $("#mkcode", el).onclick = async () => {
    const c = await post("/api/link/code");
    const out = $("#codeout", el);
    if (!c.ok) { out.className = "bad"; out.textContent = c.body.error || "Couldn't make a code."; return; }
    out.className = "pv-code";
    out.innerHTML = `<b data-code>${esc(c.body.code)}</b><span class="small">Give this to your parent or tutor. They sign in at <b>${esc(location.host)}</b> → <i>Parent or tutor</i> and enter it. Works once, expires ${day(c.body.expires)}.</span>`;
  };
}
