// SATori: SAT math practice. Static app, no build step, no server needed.
import { SKILLS, DOMAINS, DIFF_NAME, skillsIn, shortSkill } from "./taxonomy.js";
import * as M from "./model.js";
import * as S from "./store.js";
import { initBank, buildModule, buildFocus, buildCustom, buildMore, coveredSkills, fixedCount } from "./bank.js";
import * as MO from "./moreof.js";
import { createScratch } from "./scratch.js";
import { logEvent } from "./log.js";
import { openReport, openFeedback } from "./report.js";
import { make, templates } from "./gens/index.js";
import * as A from "./account.js";
import * as P from "./parent.js";
import * as BU from "./bluebook-ui.js";
import * as B from "./bluebook.js";
import { lineName, lineDetail, lineDone, setDone } from "./assign.js";
import * as R from "./review.js";
import * as SC from "./scorechart.js";
import * as X from "./a11y.js";
import * as I from "./ink.js";
import { refSheetHTML } from "./refsheet.js";
const KIND_NAME = { diagnostic: "Diagnostic", full: "Full math section", hw: "Topic set", paper: "Homework (paper)", focus: "Recommended set", custom: "Custom set", wide: "Mixed review", skill: "Skill practice", more: "More of this (flagged problems)" };

const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const tex = (el) => window.renderMathInElement?.(el, { delimiters: [{ left: "$", right: "$", display: false }], ignoredClasses: ["nomath"], throwOnError: false });
const pct = (x) => (x == null ? "–" : Math.round(x * 100) + "%");
const LETTERS = "ABCD";
const CONF_LABEL = { sure: "Sure", educated: "Educated guess", weak: "Weak guess" };
// Practice sets check each answer right away (David, 2026-12-10); diagnostics/full sections and the in-app paper homework
// keep test-style grading at the end.
const instant = () => !!test && !test.adaptive && test.kind !== "paper" && !test.scored; // Build your own: "Scored" = test-style

let bankInfo = null;
let test = null;           // active test state
let timerId = null;

// ---------- answer checking ----------
function parseNum(s) {
  s = String(s).trim().replace(/\s+/g, "").replace(/^\+/, "");
  if (/^-?\d*\.?\d+$/.test(s)) return +s;
  const f = s.match(/^(-?\d+)\/(-?\d+)$/); if (f && +f[2] !== 0) return +f[1] / +f[2];
  return null;
}
export function sprCorrect(item, input) {
  const v = parseNum(input); if (v == null) return false;
  return (item.accepted || []).some((a) => {
    const t = parseNum(a); if (t == null) return String(a).trim() === String(input).trim();
    // SAT accepts decimals truncated or rounded to fill the grid (4 chars positive, 5 negative)
    if (Math.abs(v - t) < 1e-9) return true;
    const room = t < 0 ? 4 : 4; const s = String(input).trim();
    return s.includes(".") && s.length >= room && Math.abs(v - t) < 10 ** -(s.split(".")[1].length) + 1e-12;
  });
}
const isCorrect = (item, a) => a && (item.fmt === "mcq" ? a.choice === item.answer : sprCorrect(item, a.spr ?? ""));
const answered = (a) => a && (a.choice != null || (a.spr ?? "").trim() !== "");

// ---------- routing ----------
export function applyTheme() {
  const t = localStorage.getItem("satori.theme") || "light";
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  X.apply();
}
applyTheme(); matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);
let view = null;
// Browser history (Back/Forward, iPad Safari swipe-back): every user-visible screen change pushes one entry
// {sat: LOAD, n, pos, v}; the view args stay in memory (entries, keyed by n) because they can be objects (results
// session, builder options). Rules:
// - go() pushes; a go() made while another view renders (redirect, e.g. home -> dashboard) REPLACES the entry, so
//   do re-renders of the same screen and explicit goReplace() (sync refresh, post-login redirects, Exit, results).
// - going to the screen you just came from (same view + args as the entry before) calls history.back() instead of
//   pushing, so in-app Back buttons and the browser Back button agree and Back never ping-pongs.
// - a whole question run (diagnostic, full section, practice set, homework, tutor activity) is ONE entry. Browser
//   Back during it acts like the in-app Exit: homework/tutor runs keep their draft (resume via Continue), other
//   sets ask first ("Leave this set?"), and Cancel keeps her in the set with every answer. Finishing replaces the
//   run's entry with Results, so Back from Results returns to the screen before the run.
// - entries from an earlier page load (after a reload) or a finished run fall back to dashboard/home; Forward into
//   them re-renders that, it never restarts a run.
const LOAD = Math.random().toString(36).slice(2, 8);
const entries = new Map(), byPos = new Map(); // n -> {n, v, args, pos}; history position -> n (this page load)
let cur = null, seq = 0, depth = 0;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const sameArgs = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function go(v, ...args) { nav(v, args, false); }
function goReplace(v, ...args) { nav(v, args, true); }
go.replace = goReplace; // parent.js gets go(); sign-out uses go.replace
go.back = (...a) => backTo(...a); // parent.js review: "All questions" returns to the list entry when it's the previous one
function nav(v, args, replace) {
  if (!replace && (!cur || depth > 0 || (cur.v === v && sameArgs(cur.args, args)))) replace = true;
  if (!replace && !test && v !== "startTest") {
    const prev = entries.get(byPos.get(cur.pos - 1));
    // only screens named by plain values (not a results session object: opening a history row is a new step)
    if (prev && prev.v === v && sameArgs(prev.args, args) && args.every((x) => typeof x !== "object")) { history.back(); return; } // popstate renders it
  }
  const pos = !cur ? 0 : replace ? cur.pos : cur.pos + 1, ent = { n: ++seq, v, args, pos };
  entries.set(ent.n, ent); byPos.set(pos, ent.n);
  if (!replace) for (const k of [...byPos.keys()]) if (k > pos) byPos.delete(k);
  const state = { sat: LOAD, n: ent.n, pos, v };
  try { replace ? history.replaceState(state, "") : history.pushState(state, ""); } catch { /* file:// or sandbox: no history */ }
  cur = ent; show(v, args);
}
const CALC_VIEWS = new Set(["reviewItem", "results", "parentReview", "startTest"]); // the floating Desmos panel survives these
function show(v, args) {
  clearInterval(timerId); view = v; depth++;
  if (!CALC_VIEWS.has(v)) document.getElementById("calcpanel")?.remove();
  try { VIEWS[v](...args); } finally { depth--; }
  window.scrollTo(0, 0);
}
const NEEDS_STUDENT = new Set(["dashboard", "settings", "custom", "results", "reviewItem", "paperMark", "bluebook", "startTest"]);
const SAFE = new Set(["dashboard", "home", "settings", "custom", "browse", "parent", "bluebook"]); // argless views
function showEntry(s) {
  const mine = s && s.sat === LOAD, ent = mine ? entries.get(s.n) : null;
  const fallback = () => S.current() ? "dashboard" : "home";
  if (!ent) { // earlier page load or hand-edited hash: re-render that kind of screen without args, or the dashboard
    byPos.clear(); cur = { n: 0, v: null, args: [], pos: 0 };
    return goReplace(SAFE.has(s?.v) && s.v !== "startTest" ? s.v : fallback());
  }
  cur = ent; byPos.set(ent.pos, ent.n);
  if (ent.v === "startTest") return goReplace(fallback()); // a run that was finished or left: never restart it
  if (NEEDS_STUDENT.has(ent.v) && !S.current()) return goReplace("home");
  if (ent.v === "paperMark" && !(S.current().assigned?.items && !S.current().assigned.doneAt)) return goReplace("dashboard");
  show(ent.v, ent.args);
}
addEventListener("popstate", (e) => {
  const s = e.state;
  if (test && !(s && s.sat === LOAD && s.n === test.entry)) return leaveTest(s);
  showEntry(s);
});
// Browser Back/Forward during a question run = the in-app Exit (see above).
function leaveTest(s) {
  const keep = test.kind === "paper" || !!test.asg;
  if (keep || confirm("Leave this set? Your answers in it won't be saved.\n\nTap Cancel to keep working.")) {
    try { stamp(); } catch { /* break screen */ }
    if (keep) saveDraft();
    const kind = test.kind; test = null;
    if (keep) alert(kind === "paper" ? "Your answers are saved. Tap \"Continue your homework\" to pick up where you left off."
      : "Your answers are saved. Tap the same button on your dashboard to pick up where you left off.");
    return showEntry(s);
  }
  const T = entries.get(test.entry); // stay: put the run's entry back on top
  T.pos = (s && s.sat === LOAD ? s.pos : T.pos - 1) + 1; byPos.set(T.pos, T.n);
  try { history.pushState({ sat: LOAD, n: T.n, pos: T.pos, v: T.v }, ""); } catch { /* ignore */ }
  cur = T;
}
// Tutor homework (worker /api/assignments -> A.applyAssignments): checked when the dashboard shows (at most once a
// minute) and when the tab comes back to the front, so a set assigned while her iPad tab sat open still appears.
function checkAssignments(minGap = 60000) {
  if (!A.signedIn() || S.DEMO) return;
  A.syncAssignments({ minGap }).then((ch) => { if (ch && view === "dashboard" && !test) goReplace("dashboard"); }).catch(() => {});
}
addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && view === "dashboard" && !test) checkAssignments(); });
// Tutor assignments (js/assign.js): st.tutorSets, each with activity lines done `count` times. All open ones stack.
const openSets = (st) => (st.tutorSets || []).filter((t) => !setDone(t))
  .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || a.at - b.at);
const asgLine = (st, ref) => st?.tutorSets?.find((t) => t.aid === ref.aid)?.lines?.[ref.line] || null;
const dueText = (due) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(due || ""); if (!m) return "";
  return "due " + new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); };
const VIEWS = { paperMark, home, dashboard, startTest, results, reviewItem, settings, browse, custom, signin, linkDevice, parent: (sid) => { // pin "last viewed" to an explicit sid/"" in the history entry, so Back re-renders the same screen
    if (sid == null) { sid = P.storedSid() || ""; if (cur?.v === "parent") cur.args = [sid]; }
    return P.parentView(go, sid); }, parentReview: (sid, sesId, k, filt) => P.reviewView(go, sid, sesId, k, filt), bluebook: () => BU.entryView(go) };

// General Feedback (every page): a small fixed button; the question runner has it in its footer instead (CSS hides the
// fixed one there so it never covers answer choices or Next).
const screenName = () => test ? `${test.brk ? "break" : "question"}:${test.kind}${test.adaptive ? `:m${test.module}` : ""}${test.asg ? ":tutor" : ""}`
  : view === "parent" ? `supporter:${A.signedIn() ? (P.storedSid() ? "student" : "list") : "signin"}` : view || "loading";
function feedback0() { openFeedback({ screen: screenName(), student: S.current(), signedIn: A.signedIn(), email: A.user?.email }); }
function mountFeedback() {
  if (document.querySelector("#fbbtn")) return;
  const b = document.createElement("button");
  b.id = "fbbtn"; b.type = "button"; b.textContent = "Feedback"; b.title = "Feedback or report a problem";
  b.onclick = feedback0; document.body.appendChild(b);
}

async function boot() {
  mountFeedback();
  app.innerHTML = `<div class="loading">Loading question bank…</div>`;
  if (S.DEMO) { // demo of the paper-homework entry screen: fresh profile each load, no account, no logging
    bankInfo = await initBank();
    const d = await (await fetch("demo/paper-demo.json")).json();
    for (const s of S.students()) S.remove(s.id);
    const st = S.create("Demo student");
    st.assigned = { kind: "paper", title: d.title, at: Date.now(), items: d.items }; S.persist();
    document.body.insertAdjacentHTML("afterbegin", `<div style="background:#fef5e7;color:#7a4b00;padding:6px 10px;font-size:14px;text-align:center">Demo: nothing here is saved to any account. Reload to start over.</div>`);
    return go("dashboard");
  }
  const [info, acct] = await Promise.all([initBank(), A.init().catch(() => "anon")]);
  bankInfo = info;
  A.onRemoteUpdate(() => { if (!test) goReplace(S.current() ? "dashboard" : "home"); });
  if (acct === "first") return go((await P.isParent()) ? "parent" : "linkDevice");
  S.compactInk(); // raw-float copies from before Dec 13 2026 -> compact format
  if (A.signedIn()) { I.backfill(S.current()); I.drain(true); I.drainRework(true); }
  S.current() ? go("dashboard") : go("home");
}

// ---------- account: email code sign-in ----------
function signin(email = "") {
  app.innerHTML = `<div class="page narrow"><h1 class="brand">Sign in</h1>
    <p class="muted">We'll email you a 6-digit code. Your progress is then saved to your account and follows you to any device. You only sign in once per device.</p>
    <form id="ef" class="row"><input name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="254" value="${esc(email)}"><button class="btn primary">Email me a code</button></form>
    <form id="cf" class="row" hidden><input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" placeholder="6-digit code" required><button class="btn primary">Sign in</button></form>
    <p id="amsg" class="small"></p>
    <p class="small muted">We store only your email and your practice progress. A parent's email is fine.</p>
    <p><button class="btn" id="back">Back</button></p></div>`;
  const msg = (t, bad) => { const m = $("#amsg"); m.textContent = t; m.className = "small " + (bad ? "bad" : "muted"); };
  let addr = "";
  $("#back").onclick = () => go(S.current() ? "dashboard" : "home");
  $("#ef").onsubmit = async (e) => {
    e.preventDefault(); addr = e.target.email.value.trim();
    const b = e.target.querySelector("button"); b.disabled = true; msg("Sending…");
    const r = await A.startCode(addr); b.disabled = false;
    if (!r.ok) return msg(r.body.error || "Something went wrong. Try again.", true);
    $("#cf").hidden = false; $("#cf input").focus();
    if (r.body.dev_code) $("#cf input").dataset.dev = r.body.dev_code; // local dev only (DEV_CODE_ECHO)
    msg(`Code sent to ${addr}. It expires in 10 minutes. Check spam if it doesn't arrive.`);
  };
  $("#cf").onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector("button"); b.disabled = true;
    const r = await A.verify(addr, e.target.code.value); b.disabled = false;
    if (!r.ok) { if (r.body.locked) $("#cf").hidden = true; return msg(r.body.error || "That code didn't work.", true); }
    goReplace("linkDevice"); // post-login: Back must not return to the code form
  };
}
async function linkDevice() {
  app.innerHTML = `<div class="loading">Loading your account…</div>`;
  let res; try { res = await A.firstLogin(); } catch (e) { alert(e.message); return goReplace("home"); }
  if (res.kind === "done") return goReplace("dashboard");
  const sum = (st) => `<b>${esc(st.name)}</b><span>${st.attempts.length} answers · ${st.sessions.length} sets</span>`;
  const page = (body) => { app.innerHTML = `<div class="page narrow"><h1 class="brand">Welcome</h1><p class="muted">Signed in as ${esc(A.user.email)}.</p>${body}</div>`; };
  const finish = async (p) => { if (!(await p)) alert("Couldn't save to your account yet; we'll retry automatically."); goReplace("dashboard"); };
  if (res.kind === "choose") {
    page(`<h2>Which progress should we keep?</h2><p class="small muted">Your account already has progress, and this device has its own. Pick one; the other is not merged.</p>
      <div class="cards"><button class="card pick" id="dev">This device's progress ${sum(res.local)}</button><button class="card pick" id="acc">Account progress ${sum(res.server)}</button></div>`);
    $("#dev").onclick = () => { if (confirm("Replace the account's progress with this device's?")) finish(A.adopt("device")); };
    $("#acc").onclick = () => finish(A.adopt("account", { server: res.server }));
  } else if (res.kind === "upload") {
    page(`<h2>Save this device's progress to your account?</h2>
      <div class="cards"><button class="card pick" id="dev">Use this device's progress ${sum(res.local)}</button><button class="card pick" id="fresh"><b>Start fresh</b><span>new profile in the account</span></button></div>`);
    $("#dev").onclick = () => finish(A.adopt("device"));
    $("#fresh").onclick = () => askName();
  } else askName();
  function askName() {
    page(`<h2>What's your name?</h2><form class="row" id="nf"><input name="n" placeholder="Your name" required maxlength="40"><button class="btn primary">Start</button></form><p class="small muted">You can change it later in Settings.</p>`);
    $("#nf").onsubmit = (e) => { e.preventDefault(); finish(A.adopt("new", { name: e.target.n.value.trim() })); };
  }
}
async function signOut() {
  if (!confirm("Sign out on this device? Your progress stays saved in your account.")) return;
  await A.signOut(); goReplace(S.current() ? "dashboard" : "home");
}

// ---------- home: pick student ----------
function home() {
  if (A.signedIn() && A.student()) return go("dashboard");
  const list = S.students();
  app.innerHTML = `
  <div class="page narrow">
    <h1 class="brand">SATori <small>SAT math practice</small></h1>
    <p class="muted">Free and open source. Without an account, progress is saved in this browser only.</p>
    ${location.protocol.startsWith("http") ? `<p><button class="btn primary" id="signin">Sign in with email</button> <span class="small muted">saves progress across devices</span></p>` : ""}
    <h2>Who's practicing?</h2>
    <div class="cards">${list.map((s) => `<button class="card pick" data-id="${s.id}"><b>${esc(s.name)}</b><span>${s.attempts.length} answers</span></button>`).join("")}</div>
    <form class="row" id="new"><input name="n" placeholder="Your name" required maxlength="40"><button class="btn primary">Start</button></form>
    <label class="filebtn">Import progress file<input type="file" accept=".json" id="imp" hidden></label>
    ${location.protocol.startsWith("http") ? `<p class="small"><a href="#" id="parentlink">Parent or tutor? See a student's progress</a></p>` : ""}
    <p class="small tutorline">Want 1-on-1 help? This app is made by <b>${esc(P.TUTOR.name)}</b>, SAT tutor: <a href="mailto:${esc(P.TUTOR.email)}">${esc(P.TUTOR.email)}</a> · <a href="https://davidsugarman.nyc/tutoring/?src=satori-app">more</a></p>
    <p class="small muted">${bankInfo.templates} question generators · ${bankInfo.fixed} fixed questions</p>
  </div>`;
  app.querySelectorAll(".pick").forEach((b) => b.onclick = () => { S.select(b.dataset.id); go("dashboard"); });
  $("#signin")?.addEventListener("click", () => go("signin"));
  $("#new").onsubmit = (e) => { e.preventDefault(); S.create(e.target.n.value.trim()); go("dashboard"); };
  $("#parentlink")?.addEventListener("click", (e) => { e.preventDefault(); go("parent"); });
  $("#imp").onchange = async (e) => { try { await S.importJSON(e.target.files[0]); go("dashboard"); } catch (err) { alert(err.message); } };
}

// ---------- dashboard ----------
function dashboard() {
  const st = S.current(); if (!st) return go("home");
  const est = M.estimateScore(st), ce = M.confidentErrors(st), cal = M.calibration(st), estIf = M.estimateIfNoConfErr(st);
  const pri = M.priorities(st), bbLast = B.latest(st); const ts = M.testScore(st);
  const hasDiag = st.sessions.some((x) => x.kind === "diagnostic");
  const paper = st.assigned?.kind === "paper" && !st.assigned.doneAt ? st.assigned : null;
  if (A.migrateAssigned(st)) S.persist(); // old single in-app set -> st.tutorSets (paper packets stay in st.assigned)
  const sets = openSets(st);
  checkAssignments();
  const sinceFull = st.sessions.length - 1 - st.sessions.map((x) => x.kind).lastIndexOf("full");
  const suggestFull = hasDiag && sinceFull >= 6;
  const rows = Object.entries(DOMAINS).map(([d, D]) => `
    <tr class="dom"><th colspan="8">${D.name}</th></tr>
    ${skillsIn(d).map((k) => {
      const s = M.skillState(st, k), ms = M.mastery(st, k), ss = M.stepStats(st, k), gs = M.guessStats(st, k), cek = M.confidentErrors(st, { skill: k }), ra = M.recentAccuracy(st, k);
      return `<tr><td>${esc(SKILLS[k].name)}${coveredSkills().includes(k) ? "" : ' <span class="tag">bank only</span>'}</td>
        <td><div class="bar"><i style="width:${s.n ? ms : 0}%"></i></div><span class="small">${s.n ? ms : "–"}</span></td>
        <td>${s.n}</td><td>${ra.n ? `${ra.right}/${ra.n} <span class="small muted">${pct(ra.right / ra.n)}</span>` : "–"}</td><td class="${cek.errors ? "bad" : ""}">${cek.n ? `${cek.errors}/${cek.n}` : "–"}</td>
        <td>${ss.n ? pct(ss.shownRate) : "–"}${ss.unlocked ? ' <span class="tag ok">skip OK</span>' : ""}</td>
        <td>${gs.n ? `${gs.right}/${gs.n}` : "–"}</td>
        <td><button class="btn tiny" data-focus="${k}">Practice</button></td></tr>`;
    }).join("")}`).join("");
  app.innerHTML = `
  <div class="page">
    <header class="top"><h1 class="brand">SATori</h1><span class="who">${esc(st.name)}${A.signedIn() ? ` · <span class="acct">${esc(A.user.email)}</span> · <a href="#" id="signout">sign out</a>` : ` · <a href="#" id="switch">switch</a> · <a href="#" id="signin">sign in</a>`} · <a href="#" id="set">settings</a></span></header>
    <section class="stats">
      ${ts ? `<div class="stat big tscore"><b>${ts.score}</b><span>test score<br><em>${ts.kind === "full" ? "full test" : "diagnostic"} ${new Date(ts.at).toLocaleDateString()} · ${ts.right}/${ts.total}${ts.n > 1 ? ` · average of last ${ts.avgN}: ${ts.avg}` : ""}</em><br><em>diagnostics and full tests only</em></span></div>` : ""}
      <div class="stat big"><b>${est.measured ? est.score : "?"}</b><span>combined estimate<br><em>practice + tests${ts ? ", aimed at your weakest skills, so it can run lower" : ""}</em>${est.measured < 10 ? `<br><em>(${est.measured}/19 skills measured)</em>` : ""}${est.measured && estIf.flipped ? `<br><em class="ifest">~<strong class="ifv">${estIf.score}</strong> if your ${estIf.flipped} confident error${estIf.flipped === 1 ? "" : "s"} (last ${M.RECENT}) had been right</em>` : ""}${bbLast ? `<br><em class="bb-real">latest Bluebook math: <b>${bbLast.math}</b> (${esc(bbLast.test)}, ${B.fmtDate(bbLast.date)})</em>` : ""}</span></div>
      ${ce.total ? `<div class="stat ifce"><b>${pct(ce.right / ce.total)}</b><span>score (last ${ce.total} answers, practice + tests) · ${ce.right}/${ce.total}<br><em><strong class="ifv">${pct((ce.right + ce.errors) / ce.total)}</strong> if your ${ce.errors} confident error${ce.errors === 1 ? "" : "s"} had been right</em></span></div>` : ""}
      <div class="stat ${ce.rate > 0.15 ? "warn" : ""}"><b>${pct(ce.rate)}</b><span>confident errors<br><em>wrong when you said Sure (${ce.errors}/${ce.n}, last ${M.RECENT})</em></span></div>
      <div class="stat"><b>${ce.streak}</b><span>streak<br><em>Sure answers right in a row</em></span></div>
      <div class="stat"><b>${ce.points}</b><span>points (last ${M.RECENT})</span></div>
    </section>
    ${sets.map((t) => { const first = t.lines.findIndex((l) => !lineDone(l)), nd = t.lines.filter(lineDone).length;
      return `<section class="asg-card" data-aid="${esc(t.aid)}"><div class="asg-head"><b>${esc(t.title || "Homework from your tutor")}</b>
        <span class="small">${t.due ? `<span class="asg-due">${esc(dueText(t.due))}</span> · ` : ""}${t.lines.length > 1 ? `${nd} of ${t.lines.length} activities done` : "from your tutor"}</span>
        ${t.note ? `<span class="small muted">${esc(t.note)}</span>` : ""}</div>
        <div class="actions">${t.lines.map((l, i) => lineDone(l)
          ? `<span class="asg-done">✓ ${esc(lineName(l))}<small>${l.count > 1 ? `all ${l.count} done` : "done"}</small></span>`
          : `<button class="btn ${i === first ? "primary " : ""}xl" data-asg="${esc(t.aid)}" data-line="${i}">${l.draft ? "Continue: " : ""}${esc(lineName(l))}${l.count > 1 ? ` ${(l.done || []).length + 1} of ${l.count}` : ""}<small>${l.draft ? `${l.draft.ans.filter(answered).length} of ${l.draft.items.length} answered${l.draft.module === 2 ? " in module 2" : ""} · ` : ""}${(l.done || []).length} of ${l.count} done · ${esc(lineDetail(l, true))}</small></button>`).join("")}</div></section>`; }).join("")}
    <section class="actions">
      ${paper && !paper.enterOnly ? `<button class="btn primary xl" data-go="paper">${paper.draft ? "Continue your homework" : "Do your homework here"}<small>${paper.draft ? `${paper.draft.ans.filter(answered).length} of ${paper.items.length} answered · ` : ""}${esc(paper.title)} · the same ${paper.items.length} questions as the paper packet, graded for you · no timer</small></button>` : ""}
      ${paper ? `<button class="btn ${paper.enterOnly ? "primary " : ""}xl" id="paperbtn">Already did it on paper? Enter it<small>${paper.enterOnly ? `${esc(paper.title)} · ` : ""}tap each number that was wrong or guessed: the answer put + how sure</small></button>` : ""}
      ${hasDiag ? "" : `<button class="btn ${sets.length || paper ? "" : "primary"} xl" data-go="diagnostic">Take the diagnostic<small>2 adaptive modules · 22 questions · ${X.moduleMs() ? `${X.moduleMs() / 60000} min each` : "untimed"}</small></button>`}
      <button class="btn ${hasDiag ? "primary" : ""} xl" data-go="focus">Recommended set<small>10 questions picked for you: ${pri.slice(0, 3).map((p) => esc(shortSkill(p.skill))).join(", ")} + review · difficulty matched to your level</small></button>
      <button class="btn xl" id="custombtn">Build your own set<small>pick topics, difficulty and length</small></button>
      <button class="btn xl" data-go="wide">Mixed review<small>15 questions from every area</small></button>
      <button class="btn xl ${suggestFull ? "primary" : ""}" data-go="full">Full math section${suggestFull ? " (due)" : ""}<small>Bluebook format, adaptive, timed</small></button>
    </section>
    ${moreFold(st)}
    ${BU.dashboardSection(st)}
    <section class="calib">
      <h3>How good are your guesses?</h3>
      <div class="calrow">${["sure", "educated", "weak"].map((c) => `<div><b>${pct(cal[c].acc)}</b><span>${CONF_LABEL[c]} · ${cal[c].n} answers</span></div>`).join("")}<div><b>25%</b><span>random guess (4 choices)</span></div></div>
      <p class="small muted">Scoring: Sure right +3, <b>Sure wrong −6</b>. Educated guess +2 / −1. Weak guess +1 / 0. Marking a guess honestly never breaks your streak.</p>
    </section>
    <table class="skills"><thead><tr><th>Skill</th><th>Mastery</th><th>Answers</th><th>Right <span class="small muted">(last ${M.RECENT})</span></th><th>Confident errors</th><th>Steps shown</th><th>Guesses right</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <details class="small muted skillhelp"><summary>What these columns mean</summary><ul>
      <li><b>Mastery</b> (0-100): your predicted chance of getting a medium question in that skill right, updated after every answer (harder questions count for more; a lucky guess counts for less).</li>
      <li><b>Answers</b>: how many questions you've answered in that skill.</li>
      <li><b>Right</b>: plain right / answered over your last ${M.RECENT} questions in that skill, guesses included, however sure you were.</li>
      <li><b>Confident errors</b>: wrong answers you marked Sure, out of the answers you marked Sure (your last ${M.RECENT} in that skill).</li>
      <li><b>Steps shown</b>: how many of each question's steps you wrote on the scratch pad, averaged over your last 20 questions there. <i>skip OK</i> = you're accurate enough there (90%+ over 10+ questions) to skip steps.</li>
      <li><b>Guesses right</b>: right answers out of the ones you marked Educated or Weak guess.</li></ul></details>
    ${SC.chartHTML(st, "you")}
    <section class="history"><h3>History</h3>${st.sessions.slice(-12).reverse().map((x) => `<a href="#" class="hist" data-sid="${x.id}">${new Date(x.start).toLocaleDateString()} · ${x.kind} · ${x.right}/${x.total}${x.scale ? ` · ~${x.scale}` : ""}${x.snapshot ? " · review every question ›" : ""}</a>`).join("") || '<p class="muted">Nothing yet.</p>'}</section>
    <p class="small tutorline">Want 1-on-1 help? This app is made by <b>${esc(P.TUTOR.name)}</b>, SAT tutor: <a href="mailto:${esc(P.TUTOR.email)}">${esc(P.TUTOR.email)}</a> · <a href="https://davidsugarman.nyc/tutoring/?src=satori-app">more</a></p>
    <p class="small muted"><a href="#" id="browse">Browse question generators</a> · <a href="#" id="exp">Export progress</a>${A.signedIn() ? ` · <a href="#" id="parentlink">Supporter view</a>` : ""}</p>
  </div>`;
  app.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => go("startTest", b.dataset.go));
  app.querySelectorAll("[data-asg]").forEach((b) => b.onclick = () => go("startTest", "asg", { aid: b.dataset.asg, line: +b.dataset.line }));
  app.querySelectorAll("[data-focus]").forEach((b) => b.onclick = () => go("custom", { skills: [b.dataset.focus], auto: true, n: 10 }));
  app.querySelectorAll(".hist").forEach((a) => a.onclick = (e) => { e.preventDefault(); const ses = st.sessions.find((x) => x.id === a.dataset.sid); if (ses?.snapshot) go("results", ses); });
  $("#custombtn").onclick = () => go("custom");
  $("#morego")?.addEventListener("click", () => go("startTest", "more", { n: Math.min(10, Math.max(5, MO.active(st).length)) }));
  app.querySelectorAll("[data-moreoff]").forEach((b) => b.onclick = () => {
    const f = MO.active(st).find((x) => MO.keyOf(x) === b.dataset.moreoff); if (!f) return;
    MO.toggleOwn(st, f, false); S.persist(); goReplace("dashboard");
    setTimeout(() => { const d = $("#morefold"); if (d) d.open = true; }, 0);
  });
  BU.wireDashboard(go);
  $("#paperbtn")?.addEventListener("click", () => go("paperMark"));
  $("#switch")?.addEventListener("click", (e) => { e.preventDefault(); go("home"); });
  $("#signin")?.addEventListener("click", (e) => { e.preventDefault(); go("signin"); });
  $("#signout")?.addEventListener("click", (e) => { e.preventDefault(); signOut(); });
  $("#set").onclick = (e) => { e.preventDefault(); go("settings"); };
  $("#exp").onclick = (e) => { e.preventDefault(); S.exportJSON(st); };
  $("#browse").onclick = (e) => { e.preventDefault(); go("browse"); };
  $("#parentlink")?.addEventListener("click", (e) => { e.preventDefault(); go("parent"); });
}

// ---------- test runner (Bluebook-style) ----------
const MIX = { route: { E: 0.33, M: 0.34, H: 0.33 }, hard: { E: 0.1, M: 0.4, H: 0.5 }, easy: { E: 0.5, M: 0.4, H: 0.1 } };
// A tutor assignment line launches the SAME flow she'd start herself, with the tutor's parameters (js/assign.js).
function startAsg(ref) {
  const st = S.current(), t = st.tutorSets?.find((x) => x.aid === ref.aid), L = t?.lines?.[ref.line];
  if (!L || lineDone(L)) return go("dashboard");
  if (L.draft) return resumeDraft(L.draft, ref);
  const run = { hw: ["hw", { items: L.items, title: t.title }], custom: ["custom", { skills: L.skills, diffs: L.diffs || [], auto: !!L.auto, n: L.n }],
    skill: ["custom", { skills: [L.skill], diffs: [], auto: true, n: L.n }], focus: ["focus"], wide: ["wide"], diagnostic: ["diagnostic"], full: ["full"], more: ["more", { n: L.n }] }[L.type];
  if (!run) { alert("This app version can't open that activity yet. Reload the page."); return go("dashboard"); }
  return startTest(run[0], run[1], ref);
}
function startTest(kind, skill, asg = null) {
  if (kind === "asg") return startAsg(skill);
  const st = S.current(); const seed = `${st.id}:${Date.now()}`;
  const adaptive = kind === "diagnostic" || kind === "full";
  let items, title, minutes;
  if (kind === "custom") { items = buildCustom(seed, skill.skills, skill.diffs, skill.n, skill.auto ? (k) => M.skillState(st, k).theta : null);
    title = skill.skills.length === 1 ? SKILLS[skill.skills[0]].name : "Custom set"; minutes = 0; }
  else if (adaptive) { items = buildModule(seed + ":m1", { mix: MIX.route }); title = "Section 2, Module 1: Math"; minutes = 35; }
  else if (kind === "focus") { items = buildFocus(seed, M.priorities(st), 10, (k) => M.skillState(st, k).theta, MO.active(st)); title = "Recommended set"; minutes = 0; }
  else if (kind === "more") { // only flagged problem types ("More of this later" on review pages; tutor line `more`)
    if (!MO.active(st).length) { alert("Nothing is flagged for more practice right now. Tap \"+ More of this later\" on a question in Results to add one."); return go("dashboard"); }
    items = buildMore(seed, MO.active(st), skill?.n || 5); title = "More of this"; minutes = 0; }
  else if (kind === "paper") { items = st.assigned.items.map((x) => ({ ...x })); title = st.assigned.title || "Homework"; minutes = 0; }
  else if (kind === "hw") { // tutor topic set: exact templates + difficulties, fresh numbers each attempt
    const all = templates();
    items = skill.items.map((x, i) => { const t = all.find((u) => u.id === x.tpl); if (!t) return null;
      const d = t.diffs.includes(x.diff) ? x.diff : t.diffs.at(-1), re = x.match ? new RegExp(x.match, "i") : null;
      for (let j = 0; j < 80; j++) { try { const it = make(t, d, `${seed}:hw:${i}:${j}`); if (!re || re.test(it.passage + " " + it.stem)) return it; } catch { /* next seed */ } }
      return null; }).filter(Boolean);
    title = skill.title || "Homework"; minutes = 0; }
  else if (kind === "wide") { items = buildModule(seed, { n: 15, mix: MIX.route, more: MO.active(st) }); title = "Mixed review"; minutes = 0; }
  else { // one skill, 10 questions pitched at the student's level
    items = buildFocus(seed, [{ skill }, { skill }, { skill }, { skill }], 10, () => M.skillState(st, skill).theta);
    title = SKILLS[skill].name; minutes = 0;
  }
  if (!items.length) { alert("No questions available for that yet."); return go("dashboard"); }
  test = { kind, seed, adaptive, title, minutes, module: 1, modules: [], items, i: 0, ans: items.map(() => ({ conf: "sure", flag: false, elim: [] })), start: Date.now(), qStart: Date.now() };
  if (kind === "paper" && st.assigned.draft?.ans?.length === items.length) { test.ans = st.assigned.draft.ans; test.i = st.assigned.draft.i || 0; restoreInkDraft(); }
  test.deadline = minutes ? (adaptive ? (X.moduleMs() ? Date.now() + X.moduleMs() : 0) : Date.now() + minutes * 60000) : 0;
  test.sid = Date.now().toString(36);
  if (asg) test.asg = asg;
  if (kind === "custom" && skill?.scored) test.scored = true;
  test.entry = cur?.n; // the history entry of this run (Back away from it = Exit)
  logEvent(st, "session_start", test.sid, { kind, skill: kind === "hw" ? null : skill || null, ...(asg ? { aid: asg.aid, line: asg.line } : {}), set: seed, module: 1, items: items.map(brief) });
  saveDraft(); // an assigned activity is resumable from the first question on
  render();
}
// Resume an assigned activity after a reload / killed tab / Exit: same items, answers, position, module and time left.
function resumeDraft(d, ref) {
  test = { kind: d.kind, seed: d.seed, adaptive: d.adaptive, title: d.title, minutes: d.minutes || 0, module: d.module || 1, modules: d.modules || [],
    items: d.items, ans: d.ans.map((a) => ({ conf: "sure", flag: false, elim: [], ...a })), i: Math.min(d.i || 0, d.items.length - 1),
    start: d.start, qStart: Date.now(), sid: d.sid, asg: ref, entry: cur?.n, ...(d.route ? { route: d.route } : {}) };
  test.deadline = test.minutes && !d.untimed ? Date.now() + Math.max(1000, d.left || 0) : 0; // untimed (Accessibility) stays untimed
  restoreInkDraft(); // handwriting from before the reload (kept outside the draft, see saveInkDraft)
  if (d.brk) return moduleBreak();
  render();
}

function feedback(it, a) {
  const ok = isCorrect(it, a), right = it.fmt === "mcq" ? LETTERS[it.answer] : (it.accepted || []).join(" or ");
  const mistake = it.fmt === "mcq" && !ok ? it.mistakes?.[a.choice] : null;
  return `<div class="fb ${ok ? "ok" : "no"}"><b>${ok ? "✓ Correct" : "✗ Not quite"}</b>${ok ? "" : ` · Correct answer: <b>${esc(right)}</b>`}${mistake ? ` · Likely mistake: ${esc(mistake)}` : ""}${!ok && a.conf === "sure" ? ` <span class="small">(you said Sure)</span>` : ""}
    ${it.expl ? `<div class="expl"><b>Explanation.</b> ${it.expl}</div>` : ""}</div>`;
}

function render() {
  const it = test.items[test.i], a = test.ans[test.i];
  app.innerHTML = `
  <div class="bb">
    <header class="bb-top">
      <div class="bb-title"><b>${esc(test.title)}</b><button class="link" id="dirs">Directions ▾</button></div>
      <div class="bb-timer"><span id="clock"></span><button class="pill" id="hideclock">Hide</button></div>
      <div class="bb-tools">
        <button class="tool" id="calc"><span>⊞</span>Calculator</button>
        <button class="tool" id="ref"><span>𝑥²</span>Reference</button>
        <button class="tool" id="sp"><span>✎</span>Scratch</button>
        <button class="tool" id="quit"><span>⋮</span>Exit</button>
      </div>
    </header>
    <main class="bb-main ${test.showScratch === false ? "" : "with-sp"}">
      <section class="bb-left">
        ${it.passage ? `<div class="passage">${it.passage}</div>` : ""}
        <div class="sp-host" id="sphost"></div>
      </section>
      <section class="bb-right">
        <div class="qhead"><span class="qnum">${test.i + 1}</span>
          <button class="flag ${a.flag ? "on" : ""}" id="flag">${a.flag ? "⚑" : "⚐"} Mark for Review</button>
          ${it.fmt === "mcq" ? `<button class="abc ${test.elimMode ? "on" : ""}" id="elimmode" title="Answer eliminator">A̶B̶C̶</button>` : ""}
          <button class="rpbtn" id="report" title="Report a problem with this question">${a.reported ? "Reported ✓" : "⚠ Report"}</button>
        </div>
        <div class="stem">${it.stem}</div>
        ${it.fmt === "mcq" ? `<div class="choices">${it.choices.map((c, k) => `
          <div class="choice-row ${a.elim.includes(k) ? "elim" : ""}">
            <button class="choice ${a.choice === k ? "sel" : ""} ${a.checked ? (k === it.answer ? "is-right" : a.choice === k ? "is-wrong" : "") : ""}" data-k="${k}" ${a.checked ? "disabled" : ""}><span class="letter">${LETTERS[k]}</span><span class="ctext">${c}</span></button>
            ${test.elimMode ? `<button class="x" data-x="${k}">${a.elim.includes(k) ? "Undo" : LETTERS[k]}</button>` : ""}
          </div>`).join("")}</div>`
        : `<div class="spr"><input id="spr" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(a.spr ?? "")}" placeholder=" " ${a.checked ? "disabled" : ""}><div class="preview">Answer Preview: <b id="sprprev">${esc(a.spr ?? "")}</b></div>
            <p class="small muted">Enter a number, fraction (like 3/4) or decimal. If there's more than one right answer, enter just one.</p></div>`}
        <div class="conf"><span>How sure are you?</span>${["sure", "educated", "weak"].map((c) => `<button data-conf="${c}" class="${a.conf === c ? "on" : ""}" ${a.checked ? "disabled" : ""}>${CONF_LABEL[c]}</button>`).join("")}</div>
        ${a.checked ? feedback(it, a) : ""}
      </section>
    </main>
    <footer class="bb-bot">
      <span class="who">${esc(S.current().name)} · <button class="link fblink" id="fblink">Feedback</button></span>
      <button class="navbtn" id="nav">Question ${test.i + 1} of ${test.items.length} ▴</button>
      <span><button class="btn" id="back" ${test.i ? "" : "disabled"}>Back</button><button class="btn primary" id="next">${instant() && answered(a) && !a.checked ? "Check answer" : "Next"}</button></span>
    </footer>
    <div id="pop"></div>
  </div>`;
  tex(app);
  // scratch pad
  const req = it.steps?.length || 0;
  test.sp = createScratch($("#sphost"), { onChange: (s) => { a.scratch = s; a._inkDirty = true; inkSoon(); } });
  test.sp.load(a.scratch, req);
  // handlers
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
    if (a.checked) return;
    const k = +b.dataset.k; if (a.elim.includes(k)) a.elim = a.elim.filter((x) => x !== k);
    a.choice = a.choice === k ? null : k; render();
  });
  app.querySelectorAll(".x").forEach((b) => b.onclick = () => { const k = +b.dataset.x; a.elim = a.elim.includes(k) ? a.elim.filter((x) => x !== k) : [...a.elim, k]; if (a.choice === k) a.choice = null; render(); });
  const spr = $("#spr"); if (spr) spr.oninput = () => { spr.value = spr.value.replace(/[^0-9./-]/g, ""); a.spr = spr.value; $("#sprprev").textContent = spr.value; const nb = $("#next"); if (nb && instant() && !a.checked) nb.textContent = answered(a) ? "Check answer" : "Next"; };
  app.querySelectorAll("[data-conf]").forEach((b) => b.onclick = () => { if (a.checked) return; a.conf = b.dataset.conf; app.querySelectorAll("[data-conf]").forEach((x) => x.classList.toggle("on", x === b)); });
  $("#flag").onclick = () => { a.flag = !a.flag; render(); };
  $("#report").onclick = () => openReport(it, { student: S.current(), session: test.sid, given: it.fmt === "mcq" ? a.choice ?? null : a.spr || null, place: "test", screen: screenName() },
    () => { a.reported = true; const b = $("#report"); if (b) b.textContent = "Reported ✓"; });
  const em = $("#elimmode"); if (em) em.onclick = () => { test.elimMode = !test.elimMode; render(); };
  $("#back").onclick = () => move(test.i - 1);
  $("#next").onclick = () => {
    if (instant() && answered(a) && !a.checked) { stamp(); a.checked = true; logAnswer(test.i); saveDraft(); render(); $(".fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    return test.i === test.items.length - 1 ? reviewPage() : move(test.i + 1);
  };
  $("#nav").onclick = navPop;
  $("#fblink").onclick = feedback0;
  $("#calc").onclick = toggleCalc;
  $("#ref").onclick = refSheet;
  $("#sp").onclick = () => { test.showScratch = test.showScratch === false; render(); };
  $("#quit").onclick = () => {
    if (test.kind === "paper") { // long homework: keep answers so she can finish later
      saveDraft();
      alert("Your answers are saved. Tap \"Do your homework here\" to pick up where you left off."); test = null; return goReplace("dashboard");
    }
    if (test.asg) { // assigned activity: keep it so she can finish later
      saveDraft(); alert("Your answers are saved. Tap the same button on your dashboard to pick up where you left off."); test = null; return goReplace("dashboard");
    }
    if (confirm("Exit without saving this test?")) { test = null; goReplace("dashboard"); } };
  $("#dirs").onclick = () => popup(`<h3>Directions</h3><p>The questions in this section address a number of important math skills. Use of a calculator is permitted for all questions. A reference sheet, calculator, and these directions can be accessed throughout the test.</p><p>Unless otherwise indicated: all variables represent real numbers, figures are drawn to scale, and the domain of a function is all real x for which f(x) is real.</p><p><b>For student-produced responses:</b> if you find more than one correct answer, enter only one. You can enter up to 5 characters for a positive answer and up to 6 (including the negative sign) for a negative answer. Fractions that don't fit: enter the decimal equivalent.</p><p><b>SATori extras:</b> use the scratch pad on the left, one step per line (press <b>E</b> to switch between pen and eraser; hold <b>Shift</b> while drawing for a straight line). Mark each answer Sure, Educated guess or Weak guess.</p>`);
  $("#hideclock").onclick = () => { test.hideClock = !test.hideClock; tick(); };
  tick(); timerId = setInterval(tick, 1000);
  if (test.calcOpen) toggleCalc(true);
}
// Every logged item carries template + seed + diff: make(template, diff, seed) rebuilds it exactly (tools/regen_item.mjs).
const brief = (it) => ({ id: it.id, tpl: it.tpl || null, seed: it.seed == null ? null : String(it.seed), skill: it.skill, diff: it.diff, fmt: it.fmt, ...(it.more ? { more: true } : {}) });
function logAnswer(k) {
  const it = test.items[k], a = test.ans[k]; if (!answered(a)) return;
  const key = JSON.stringify([a.choice, a.spr, a.conf, a.scratch?.lines, a.scratch?.text]);
  if (a._logged === key) return; a._logged = key;
  const ok = isCorrect(it, a);
  logEvent(S.current(), "answer", test.sid, { q: k + 1, module: test.module, ...brief(it), stem: it.stem, choices: it.choices || null,
    answer: it.fmt === "mcq" ? a.choice : a.spr, correct: ok, conf: a.conf, flag: a.flag, ms: a.ms || 0,
    steps: { lines: a.scratch?.lines ?? 0, required: it.steps?.length || 0, mode: a.scratch?.mode || null, text: a.scratch?.text || null },
    mistake: it.fmt === "mcq" && !ok ? it.mistakes?.[a.choice] ?? null : null });
}
function move(j) { stamp(); logAnswer(test.i); test.i = Math.max(0, Math.min(test.items.length - 1, j)); test.qStart = Date.now(); saveDraft(); render(); }
// Paper homework autosave: keep the draft on every move and when the tab is hidden/closed, so a reload, app switch or
// closed tab never loses answers (2026-12-10: Cece lost 12 answers because the draft was only saved on Exit).
// Assigned activities (tutor lines) keep the whole run in the line's draft the same way: items, answers (minus ink),
// position, module 1 results, route and time left (the timer pauses while she's away).
// Drafts keep the pad's mode, line count and typed text but not the strokes (the progress record syncs to the server
// on every save); handwriting goes to per-question local keys instead (store.saveInkDraft), so a reload or killed tab
// mid-set keeps it too. Only strokes that changed since the last save are rewritten.
const lite = ({ scratch, _inkDirty, ...a }) => scratch ? { ...a, scratch: { mode: scratch.mode, lines: scratch.lines || 0, text: scratch.text ?? null } } : a;
function inkRun() {
  if (!test) return null;
  if (test.kind === "paper") { const at = S.current()?.assigned?.at; return at ? `p${at}` : null; }
  return test.asg ? `a${test.sid}` : null;
}
function saveInkDraft() {
  const run = inkRun(); if (!run) return;
  const each = (mod, ans) => ans.forEach((a, k) => { if (!a._inkDirty) return;
    S.saveInkDraft(run, mod, k, a.scratch?.mode === "type" ? null : a.scratch?.strokes); delete a._inkDirty; });
  test.modules.forEach((m) => each(m.module, m.ans)); each(test.module, test.ans);
}
function restoreInkDraft() {
  const run = inkRun(); if (!run) return;
  // copies first: the answers may still be the draft's own objects, and strokes must never land in the progress record
  test.ans = test.ans.map((a) => ({ ...a })); test.modules = test.modules.map((m) => ({ ...m, ans: m.ans.map((a) => ({ ...a })) }));
  const each = (mod, ans) => ans.forEach((a, k) => { const s = S.loadInkDraft(run, mod, k);
    if (s?.length) a.scratch = { mode: "ink", lines: 0, text: null, ...a.scratch, strokes: s }; });
  test.modules.forEach((m) => each(m.module, m.ans)); each(test.module, test.ans);
}
let inkTimer = 0;
function inkSoon() { clearTimeout(inkTimer); inkTimer = setTimeout(() => { try { saveInkDraft(); } catch { /* best effort */ } }, 1500); }
function saveDraft() {
  if (!test) return;
  const st = S.current();
  if (test.kind === "paper") {
    if (!st?.assigned || st.assigned.doneAt) return;
    st.assigned.draft = { i: test.i, ans: test.ans.map(({ _logged, ...a }) => lite(a)) }; S.persist(); saveInkDraft(); return;
  }
  if (!test.asg) return;
  const L = asgLine(st, test.asg); if (!L || lineDone(L)) return;
  const strip = (ans) => ans.map(lite); // _logged stays: resumed answers aren't logged twice
  L.draft = { kind: test.kind, title: test.title, seed: test.seed, adaptive: test.adaptive, minutes: test.minutes, module: test.module, route: test.route || null,
    modules: test.modules.map((m) => ({ module: m.module, items: m.items, ans: strip(m.ans) })), items: test.items, ans: strip(test.ans), i: test.i,
    start: test.start, sid: test.sid, left: test.deadline ? Math.max(0, test.deadline - Date.now()) : 0, untimed: !test.deadline, brk: !!test.brk };
  S.persist(); saveInkDraft();
}
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { try { if (test) stamp(); saveDraft(); } catch { /* ignore */ } } });
addEventListener("pagehide", () => { try { saveDraft(); } catch { /* ignore */ } });
function stamp() { const a = test.ans[test.i]; a.ms = (a.ms || 0) + (Date.now() - test.qStart); test.qStart = Date.now(); }
function tick() {
  const el = $("#clock"); if (!el) return;
  const hb = $("#hideclock");
  if (!test.deadline) { const s = Math.floor((Date.now() - test.start) / 1000); el.textContent = test.hideClock ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  else {
    const left = Math.max(0, Math.round((test.deadline - Date.now()) / 1000));
    el.textContent = test.hideClock && left > 300 ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    el.classList.toggle("low", left <= 300);
    if (left === 0) { clearInterval(timerId); stamp(); submitModule(); return; }
  }
  if (hb) hb.textContent = test.hideClock ? "Show" : "Hide";
}
function popup(html) { const p = $("#pop"); p.innerHTML = `<div class="modal"><div class="modal-in">${html}<button class="btn primary" id="close">Close</button></div></div>`; tex(p); $("#close").onclick = () => (p.innerHTML = ""); }
function navPop() {
  const p = $("#pop");
  p.innerHTML = `<div class="navpop"><div class="navpop-in"><b>${esc(test.title)} Questions</b>
    <div class="legend"><span><i class="cur"></i>Current</span><span><i class="un"></i>Unanswered</span><span><i class="fl">⚑</i>For Review</span></div>
    <div class="grid">${test.items.map((_, k) => `<button data-j="${k}" class="${k === test.i ? "cur " : ""}${answered(test.ans[k]) ? "" : "un"}">${k + 1}${test.ans[k].flag ? "<i>⚑</i>" : ""}</button>`).join("")}</div>
    <button class="btn" id="gorev">Go to Review Page</button></div></div>`;
  p.querySelectorAll("[data-j]").forEach((b) => b.onclick = () => { p.innerHTML = ""; move(+b.dataset.j); });
  $("#gorev").onclick = () => { p.innerHTML = ""; reviewPage(); };
  p.firstChild.onclick = (e) => { if (e.target === p.firstChild) p.innerHTML = ""; };
}
function reviewPage() {
  stamp(); logAnswer(test.i);
  app.innerHTML = `<div class="bb"><header class="bb-top"><div class="bb-title"><b>${esc(test.title)}</b></div><div class="bb-timer"><span id="clock"></span></div><div></div></header>
  <main class="revpage"><h2>Check Your Work</h2><p>On test day, you won't be able to move on to the next module until time expires. For these practice questions, you can click <b>Next</b> when you're ready to move on.</p>
    <div class="navpop-in static"><div class="legend"><span><i class="un"></i>Unanswered</span><span><i class="fl">⚑</i>For Review</span></div>
    <div class="grid">${test.items.map((_, k) => `<button data-j="${k}" class="${answered(test.ans[k]) ? "" : "un"}">${k + 1}${test.ans[k].flag ? "<i>⚑</i>" : ""}</button>`).join("")}</div></div></main>
  <footer class="bb-bot"><span class="who">${esc(S.current().name)}</span><span></span><span><button class="btn" id="back">Back</button><button class="btn primary" id="next">Next</button></span></footer></div>`;
  app.querySelectorAll("[data-j]").forEach((b) => b.onclick = () => move(+b.dataset.j));
  $("#back").onclick = () => move(test.items.length - 1);
  $("#next").onclick = () => {
    const un = test.items.filter((_, k) => !answered(test.ans[k])).length;
    if (test.kind === "paper" && un && !confirm(`${un} of ${test.items.length} questions are unanswered. Submit and finish the homework anyway?\n\nTap Cancel to keep working (your answers are saved).`)) return;
    submitModule();
  };
  tick(); timerId = setInterval(tick, 1000);
}

function submitModule() {
  clearInterval(timerId);
  test.modules.push({ items: test.items, ans: test.ans, module: test.module });
  if (test.adaptive && test.module === 1) {
    const right = test.items.filter((it, k) => isCorrect(it, test.ans[k])).length;
    const harder = right / test.items.length >= 0.6;           // routing threshold
    test.route = harder ? "hard" : "easy";
    test.module = 2; test.title = "Section 2, Module 2: Math";
    test.items = buildModule(test.seed + ":m2:" + test.route, { mix: MIX[test.route] });
    test.ans = test.items.map(() => ({ conf: "sure", flag: false, elim: [] }));
    test.i = 0; test.deadline = X.moduleMs() ? Date.now() + X.moduleMs() : 0; test.qStart = Date.now();
    logEvent(S.current(), "module_start", test.sid, { kind: test.kind, set: test.seed, module: 2, route: test.route, items: test.items.map(brief) });
    return moduleBreak();
  }
  finish();
}
function moduleBreak() {
  clearInterval(timerId); test.brk = true; saveDraft();
  app.innerHTML = `<div class="page narrow center"><h2>Module 1 complete</h2><p>Take a short breath. Module 2 starts when you're ready (${X.moduleMs() ? `${X.moduleMs() / 60000} minutes` : "untimed"}).</p><button class="btn primary" id="go">Start Module 2</button></div>`;
  $("#go").onclick = () => { test.brk = false; test.deadline = X.moduleMs() ? Date.now() + X.moduleMs() : 0; test.qStart = Date.now(); saveDraft(); render(); };
}

function finish() {
  const st = S.current(); const sid = `${Date.now().toString(36)}`;
  const rows = [], inks = [], run = inkRun(); clearTimeout(inkTimer);
  for (const mod of test.modules) mod.items.forEach((it, k) => {
    const a = mod.ans[k], ok = isCorrect(it, a), req = it.steps?.length || 0;
    const lines = a.scratch?.lines || 0, shown = req ? Math.min(lines, req) : null;
    const mistake = it.fmt === "mcq" && a.choice != null && !ok ? it.mistakes?.[a.choice] ?? null : null;
    if (answered(a) || test.adaptive) {
      M.record(st, { item: it, ok, conf: answered(a) ? a.conf : "weak", steps: req ? { shown, required: req } : null, ms: a.ms, session: sid, mistake });
    }
    if (a.scratch?.mode !== "type" && a.scratch?.strokes?.length) inks.push([`${sid}:${rows.length}`, a.scratch.strokes]);
    rows.push({ item: it, a: { choice: a.choice, spr: a.spr, conf: a.conf, flag: a.flag, ms: a.ms, text: a.scratch?.text, lines, mode: a.scratch?.mode }, ok, shown, req, mistake, module: mod.module });
  });
  const right = rows.filter((r) => r.ok).length;
  // Scale estimate for adaptive sections: raw score with a penalty for the easier route (rough, not CB tables)
  let scale = null;
  if (test.adaptive) {
    const raw = right, route = test.route;
    const top = route === "hard" ? 800 : 650; scale = Math.round((200 + (raw / rows.length) * (top - 200)) / 10) * 10;
  }
  const ses = { ...(test.scored ? { scored: true } : {}), id: sid, log: test.sid, kind: test.kind, start: test.start, end: Date.now(), total: rows.length, right, route: test.route ?? null, scale, snapshot: rows };
  if (test.kind === "paper" && st.assigned) { st.assigned.doneAt = Date.now(); delete st.assigned.draft; }
  if (test.asg) { // assigned activity: aid + line let the tutor page match results; the line counts one more run
    ses.aid = test.asg.aid; ses.line = test.asg.line;
    const L = asgLine(st, test.asg); if (L) { (L.done ||= []).push(sid); delete L.draft; }
  }
  MO.afterSession(st, rows); // flagged types: 3 Sure-right in a row retires the flag
  st.sessions.push(ses); S.persist(); // progress first: ink must never crowd out the saved session
  if (run) S.dropInkDrafts(run); // the finished set's ink now lives under its session keys (and R2)
  I.put(inks); I.drain(A.signedIn()); // upload from memory; the local copy is best effort
  logEvent(st, "session_end", test.sid, { kind: test.kind, right, total: rows.length, route: test.route ?? null, scale,
    rows: rows.map((r, k) => ({ q: k + 1, ...brief(r.item), ok: r.ok, ans: r.item.fmt === "mcq" ? r.a.choice : r.a.spr, conf: r.a.conf, shown: r.shown, req: r.req, ms: r.a.ms, mistake: r.mistake })) });
  test = null;
  goReplace("results", ses); // the run's history entry becomes Results: Back goes to the screen before the run
}


// ---------- paper homework: enter what she wrote on paper (answer + certainty per number) ----------
// Default for every number = right + Sure. Tap a number, tap her letter (or type her answer), tap her certainty.
// Right/wrong comes from the answer key, and a wrong MCQ letter records its named mistake.
function paperMark() {
  const st = S.current(), hw = st.assigned, items = hw.items;
  const ent = hw.markDraft?.length === items.length ? hw.markDraft : items.map(() => ({ choice: null, spr: "", conf: "sure", set: false }));
  let open = null;
  const CONF = { sure: "Sure", educated: "Educated guess", weak: "Weak guess" };
  const CS = { sure: "", educated: "E", weak: "W" };
  const okOf = (i) => !ent[i].set || isCorrect(items[i], ent[i]);
  const blank = (i) => ent[i].set && !answered(ent[i]);
  const keyTxt = (it) => it.fmt === "mcq" ? LETTERS[it.answer] : (it.accepted || [String(it.value)]).join(" or ");
  const cellLbl = (i) => { const e = ent[i]; if (!e.set) return ""; if (blank(i)) return "—";
    const a = items[i].fmt === "mcq" ? LETTERS[e.choice] : esc(e.spr).slice(0, 5); return `${a}${okOf(i) ? "" : "✗"}${CS[e.conf] ? " " + CS[e.conf] : ""}`; };
  const cls = (i) => blank(i) ? "wrong" : !okOf(i) ? (ent[i].conf === "sure" ? "wrong" : "gwrong") : ent[i].conf !== "sure" ? "guess" : "";
  const save = () => { hw.markDraft = ent; S.persist(); };
  const editor = (i) => { const it = items[i], e = ent[i];
    return `<div class="pedit" id="pedit"><p><b>#${(hw.offset || 0) + i + 1}</b> <span class="muted small">${esc(shortSkill(it.skill))} · key: <b>${esc(keyTxt(it))}</b></span></p>
      <p class="small muted">Answer on paper:</p>
      ${it.fmt === "mcq" ? `<div class="prow">${it.choices.map((c, j) => `<button class="btn pch ${e.set && e.choice === j ? (j === it.answer ? "on ok" : "on bad") : ""}" data-ch="${j}">${LETTERS[j]}</button>`).join("")}</div>`
        : `<div class="prow"><input id="pspr" inputmode="decimal" autocomplete="off" value="${esc(e.spr)}" placeholder="answer on paper"> <button class="btn" id="psprok">OK</button></div>`}
      <p class="small muted">How sure?</p>
      <div class="prow">${Object.keys(CONF).map((c) => `<button class="btn pcf ${e.conf === c ? "on" : ""}" data-cf="${c}">${CONF[c]}</button>`).join("")}</div>
      <div class="prow"><button class="btn" id="pblank">Left blank</button> <button class="btn" id="preset">Reset to right + Sure</button> <button class="btn primary" id="pdone">Done</button></div>
      <p class="rprow"><button class="btn tiny rpbtn" id="prep">${e.reported ? "Reported ✓" : "⚠ Report a problem with this question"}</button></p></div>`; };
  const draw = () => {
    const nWrong = items.filter((_, i) => !okOf(i)).length, nGuess = ent.filter((e) => e.set && e.conf !== "sure").length;
    app.innerHTML = `<div class="page narrow"><h1 class="brand">${esc(hw.title)}</h1>
      <p class="muted">Every number starts as <b>right, Sure</b>. For each one that was wrong or guessed: tap the number, tap the answer on paper, then how sure. Right/wrong is checked against the key.</p>
      <div class="pgrid">${items.map((it, i) => `<button class="pcell ${cls(i)} ${open === i ? "sel" : ""}" data-i="${i}"><b>${(hw.offset || 0) + i + 1}</b><span>${cellLbl(i)}</span></button>`).join("")}</div>
      ${open != null ? editor(open) : ""}
      <p class="small">${items.length - nWrong}/${items.length} right · ${nWrong} wrong · ${nGuess} guessed</p>
      <p><button class="btn primary" id="psave">Save results</button> <button class="btn" id="pback">Back</button></p></div>`;
    app.querySelectorAll(".pcell").forEach((b) => b.onclick = () => { open = open === +b.dataset.i ? null : +b.dataset.i; draw(); if (open != null) $("#pedit")?.scrollIntoView({ block: "nearest" }); $("#pspr")?.focus(); });
    if (open != null) { const e = ent[open], it = items[open];
      app.querySelectorAll(".pch").forEach((b) => b.onclick = () => { e.choice = +b.dataset.ch; e.set = true; save(); draw(); });
      app.querySelectorAll(".pcf").forEach((b) => b.onclick = () => { e.conf = b.dataset.cf; e.set = true; if (it.fmt === "mcq" && e.choice == null) e.choice = it.answer; if (it.fmt !== "mcq" && !e.spr) e.spr = $("#pspr")?.value || (it.accepted?.[0] ?? String(it.value)); save(); open = null; draw(); });
      const sprSet = () => { e.spr = $("#pspr").value.trim(); e.set = true; save(); draw(); };
      $("#psprok") && ($("#psprok").onclick = sprSet);
      $("#pspr") && $("#pspr").addEventListener("keydown", (ev) => { if (ev.key === "Enter") sprSet(); });
      $("#pblank").onclick = () => { e.choice = null; e.spr = ""; e.conf = "weak"; e.set = true; save(); open = null; draw(); };
      $("#preset").onclick = () => { ent[open] = { choice: null, spr: "", conf: "sure", set: false }; save(); open = null; draw(); };
      $("#prep").onclick = () => openReport(it, { student: st, session: null, given: e.set ? (it.fmt === "mcq" ? e.choice ?? null : e.spr || null) : null, place: "paper", screen: "paperMark" },
        () => { e.reported = true; save(); const b = $("#prep"); if (b) b.textContent = "Reported ✓"; });
      $("#pdone").onclick = () => { if (it.fmt !== "mcq" && $("#pspr").value.trim() !== e.spr) { e.spr = $("#pspr").value.trim(); e.set = !!e.spr || e.set; } save(); open = null; draw(); };
    }
    $("#pback").onclick = () => { save(); go("dashboard"); };
    $("#psave").onclick = () => {
      if (!confirm("Save these results? They update the skill levels.")) return;
      const sid = Date.now().toString(36), rows = [];
      items.forEach((it, i) => {
        const e = ent[i], ok = okOf(i), conf = e.conf;
        const a = !e.set ? (it.fmt === "mcq" ? { choice: it.answer } : { spr: it.accepted?.[0] ?? String(it.value) }) : { choice: e.choice, spr: e.spr };
        const mistake = it.fmt === "mcq" && !ok && a.choice != null ? it.mistakes?.[a.choice] ?? null : null;
        M.record(st, { item: it, ok, conf, session: sid, mistake });
        rows.push({ item: it, a: { choice: it.fmt === "mcq" ? a.choice : undefined, spr: it.fmt === "mcq" ? undefined : a.spr, conf, paper: true }, ok, mistake, module: 1 });
      });
      const ses = { id: sid, kind: "paper", start: hw.at || Date.now(), end: Date.now(), total: rows.length, right: rows.filter((r) => r.ok).length, snapshot: rows, ...(hw.offset ? { offset: hw.offset } : {}) };
      hw.doneAt = Date.now(); delete hw.markDraft; st.sessions.push(ses); S.persist();
      logEvent(st, "session_end", sid, { kind: "paper", title: hw.title, right: ses.right, total: ses.total,
        rows: rows.map((r, k) => ({ q: (hw.offset || 0) + k + 1, ...brief(r.item), ok: r.ok, ans: r.item.fmt === "mcq" ? r.a.choice : r.a.spr, conf: r.a.conf, mistake: r.mistake })) });
      goReplace("results", ses); // Back must not reopen the (now done) entry screen
    };
  };
  draw();
}

// ---------- results / review (js/review.js builds the HTML; the tutor view uses the same pages) ----------
// results(ses) = score + confident errors + score if those were right, a grid of every question and a list;
// reviewItem(ses, k) = one question in detail with Previous/Next (replaces its own history entry, so Back = the list).
function results(ses) {
  app.innerHTML = `<div class="page">
    <header class="top"><h1 class="brand">Results</h1><button class="btn" id="home">Back to dashboard</button></header>
    <p class="muted">${esc(KIND_NAME[ses.kind] || ses.kind)}${ses.scored ? " (scored)" : ""} · ${new Date(ses.start).toLocaleDateString()}</p>
    ${R.statsHTML(ses)}
    ${R.overviewHTML(ses, { marks: myMarks(ses) })}</div>`;
  $("#home").onclick = () => go("dashboard");
  R.wire(app, { onOpen: (k) => go("reviewItem", ses, k), onWG: () => { const wg = R.wgList(ses); if (wg.length) go("reviewItem", ses, wg[0], "wg"); } });
}
// The student's own "reviewed" checks live on the session's snapshot rows (synced with progress).
const liveSes = (ses) => S.current()?.sessions?.find((x) => x.id === ses.id) || ses;
const myMarks = (ses) => new Set((liveSes(ses).snapshot || []).map((r, k) => (r.reviewed ? k : -1)).filter((k) => k >= 0));

// "More of this later" toggle on a review page (js/moreof.js): the button is the student's own flag; a tutor flag on
// the same problem type is mentioned next to it (only the tutor can remove that one).
const moreOpt = (st, it) => st ? { on: MO.flagsBy(st, it).includes("student"), note: MO.flagsBy(st, it).includes("tutor") ? "Your tutor flagged this type for more practice." : "" } : null;
// Dashboard fold: every flagged type (newest first), undo for her own flags, "Practice these" = a set of only those.
function moreFold(st) {
  const fl = MO.active(st); if (!fl.length) return "";
  const own = (f) => MO.flagsBy(st, f).includes("student"), tut = (f) => MO.flagsBy(st, f).includes("tutor");
  return `<details class="morefold" id="morefold"><summary><b>Flagged for more practice (${fl.length})</b> <span class="small muted">problem types that come back in your Recommended sets and Mixed reviews</span></summary>
    <ul class="morelist">${fl.map((f) => `<li><span>${esc(MO.nameOf(f))} <span class="small muted">${tut(f) ? (own(f) ? "you + your tutor" : "from your tutor") : "you"} · ${new Date(f.at).toLocaleDateString()}${st.moreRun?.[MO.keyOf(f)] ? ` · ${st.moreRun[MO.keyOf(f)]} of ${MO.RETIRE_AFTER} Sure-right in a row` : ""}</span></span>
      ${own(f) ? `<button class="btn tiny" data-moreoff="${esc(MO.keyOf(f))}">Undo</button>` : ""}</li>`).join("")}</ul>
    <p><button class="btn primary" id="morego">Practice these</button> <span class="small muted">${Math.min(10, Math.max(5, fl.length))} questions, only these types, new numbers</span></p>
    <p class="small muted">A flag stops by itself after ${MO.RETIRE_AFTER} answers in a row on that type that are right and marked Sure. Only your tutor can remove the ones your tutor flagged.</p></details>`;
}

// Return to a screen that is the history entry right before this one (history.back keeps Back/Forward in step), else replace.
function backTo(v, ...args) {
  const prev = entries.get(byPos.get(cur.pos - 1));
  if (prev && prev.v === v && sameArgs(prev.args, args)) return history.back();
  goReplace(v, ...args);
}
function reviewItem(ses, k, filt = null) {
  const st = S.current();
  ses = liveSes(ses);
  k = Math.max(0, Math.min((ses.snapshot?.length || 1) - 1, k | 0));
  const only = filt === "wg" ? R.wgList(ses) : null;
  const extra = (r, k) => `${r.req && !r.a.paper ? `<p class="small">Step count above is read from your ${r.a.mode === "type" ? "typed lines" : "handwriting"}. Tutor fix: <input type="number" min="0" max="${r.req}" value="${r.shown}" data-fix="${k}" class="fix"></p>` : ""}
    <p class="rprow"><button class="btn tiny rpbtn" data-rep="${k}">${r.reported ? "Reported ✓" : "⚠ Report a problem with this question"}</button></p>`;
  app.innerHTML = `<div class="page">
    <header class="top"><h1 class="brand">Review</h1><button class="btn" id="home">Back to dashboard</button></header>
    ${R.detailHTML(ses, k, { extra, marks: myMarks(ses), only, more: moreOpt(st, ses.snapshot[k].item) })}</div>`;
  tex(app);
  $("#home").onclick = () => go("dashboard");
  R.wire(app, { onOpen: (j) => goReplace("reviewItem", ses, j, filt), onNav: (j) => goReplace("reviewItem", ses, j, filt), onAll: () => backTo("results", ses),
    onWG: (on) => { const wg = R.wgList(ses); goReplace("reviewItem", ses, on && !wg.includes(k) ? wg[0] : k, on ? "wg" : null); },
    onMark: (on) => { ses.snapshot[k].reviewed = on || undefined; S.persist(); app.querySelector(`.rjump [data-q="${k}"]`)?.classList.toggle("rv", on); },
    onMore: (on) => { MO.toggleOwn(st, ses.snapshot[k].item, on); S.persist(); } });
  app.querySelectorAll("[data-rep]").forEach((b) => b.onclick = () => {
    const r = ses.snapshot[+b.dataset.rep], it = r.item;
    openReport(it, { student: st, session: ses.log || null, given: r.a.paper ? null : it.fmt === "mcq" ? r.a.choice ?? null : r.a.spr || null, place: "review", screen: "results" },
      () => { r.reported = true; b.textContent = "Reported ✓"; S.persist(); });
  });
  R.showInk(app, I, ses, k);
  R.mountTry(app, createScratch, ses, k, { load: () => I.loadRework(ses.id, k), save: (s) => I.saveRework(ses.id, k, s, A.signedIn()),
    note: A.signedIn() ? "Saved as you go; your tutor can see it." : "Saved on this device (sign in so your tutor can see it)." });
  app.querySelectorAll(".fix").forEach((inp) => inp.onchange = () => {
    const k = +inp.dataset.fix, r = ses.snapshot[k], v = Math.max(0, Math.min(r.req, +inp.value));
    r.shown = v;
    // update the matching attempt row + skill history (same session, same item id)
    const row = st.attempts.find((x) => x.session === ses.id && x.id === r.item.id); if (row) row.shown = v;
    const h = M.skillState(st, r.item.skill).hist.find((x) => x.req === r.req && x.t >= ses.start && x.t <= ses.end + 5000 && x.ok === r.ok); if (h) h.shown = v;
    S.persist();
  });
}

// ---------- custom set builder ----------
function custom(preset) {
  const st = S.current();
  const last = { skills: [], diffs: ["E", "M", "H"], n: 10, auto: false, ...(st.lastCustom || {}), ...(preset || {}) };
  const n = (k) => M.skillState(st, k).n;
  app.innerHTML = `<div class="page narrow"><h1 class="brand">Build your own set</h1>
    <form id="cf">
      <h3>Topics</h3>
      ${Object.entries(DOMAINS).map(([d, D]) => `<fieldset class="dom"><legend><label><input type="checkbox" class="domall" data-d="${d}"> <b>${D.name}</b></label></legend>
        ${skillsIn(d).map((k) => `<label class="sk"><input type="checkbox" name="sk" value="${k}" data-d="${d}" ${last.skills.includes(k) ? "checked" : ""}> ${esc(SKILLS[k].name)}
          <span class="small muted">${coveredSkills().includes(k) ? "" : "(fixed bank only)"} ${n(k) ? `· mastery ${M.mastery(st, k)}` : ""}</span></label>`).join("")}</fieldset>`).join("")}
      <h3>Difficulty</h3>
      <p><label class="chip"><input type="checkbox" name="auto" id="auto" ${last.auto ? "checked" : ""}> Auto (matched to my level)</label>
        ${["E", "M", "H"].map((d) => `<label class="chip"><input type="checkbox" name="df" value="${d}" ${last.diffs.includes(d) ? "checked" : ""}> ${DIFF_NAME[d]}</label>`).join(" ")}</p>
      <h3>How many questions</h3>
      <p><input type="number" name="n" min="1" max="44" value="${last.n}" style="width:5rem"></p>
      <h3>Mode</h3>
      <p class="seg modeseg"><label class="chip"><input type="radio" name="mode" value="practice" ${last.scored ? "" : "checked"}> Practice</label><label class="chip"><input type="radio" name="mode" value="scored" ${last.scored ? "checked" : ""}> Scored</label></p>
      <p class="small muted" id="modehelp"></p>
      <p id="cerr" class="bad"></p>
      <button class="btn primary">Start</button> <button type="button" class="btn" id="back">Back</button>
    </form></div>`;
  app.querySelectorAll(".domall").forEach((b) => {
    const boxes = () => app.querySelectorAll(`input[name=sk][data-d=${b.dataset.d}]`);
    b.checked = [...boxes()].every((x) => x.checked);
    b.onchange = () => boxes().forEach((x) => (x.checked = b.checked));
  });
  const syncAuto = () => app.querySelectorAll("input[name=df]").forEach((x) => { x.disabled = $("#auto").checked; x.parentElement.style.opacity = $("#auto").checked ? .4 : 1; });
  $("#auto").onchange = syncAuto; syncAuto();
  const syncMode = () => { $("#modehelp").textContent = app.querySelector("input[name=mode]:checked")?.value === "scored"
    ? "Scored: like a test. No answers shown until you finish; then you get your score and can review every question."
    : "Practice: check each answer as you go and see the right answer and explanation right away."; };
  app.querySelectorAll("input[name=mode]").forEach((x) => x.onchange = syncMode); syncMode();
  $("#back").onclick = () => go("dashboard");
  $("#cf").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const opts = { skills: f.getAll("sk"), diffs: f.getAll("df"), auto: !!f.get("auto"), n: Math.max(1, Math.min(44, +f.get("n") || 10)), scored: f.get("mode") === "scored" };
    if (!opts.skills.length) return ($("#cerr").textContent = "Pick at least one topic.");
    if (!opts.auto && !opts.diffs.length) return ($("#cerr").textContent = "Pick at least one difficulty.");
    st.lastCustom = opts; S.persist();
    go("startTest", "custom", opts);
  };
}

// ---------- settings (tutor) ----------
function settings() {
  const st = S.current();
  const theme = localStorage.getItem("satori.theme") || "light";
  app.innerHTML = `<div class="page narrow"><header class="top sethead"><h1 class="brand">Settings</h1><button class="btn primary" id="back">← Back to dashboard</button></header>
    <section class="setsec"><h3>Appearance</h3>
      <p>${["light", "dark", "system"].map((t) => `<label class="chip"><input type="radio" name="theme" value="${t}" ${theme === t ? "checked" : ""}> ${t[0].toUpperCase() + t.slice(1)}</label>`).join(" ")}</p>
      <p class="small muted">Saved on this device. The scratch pad stays white like paper.</p></section>
    ${X.html()}
    <section class="setsec"><h3>Step-skip and guessing rules</h3>
      <p class="small muted">Set by your tutor: skipping steps unlocks at ${Math.round(st.settings.skipBar * 100)}% accuracy over your last ${st.settings.skipWindow} questions in a skill (at least ${st.settings.skipMinAttempts}); guessing counts as "allowed" in a skill at ${Math.round(st.settings.guessBar * 100)}% guess accuracy (after ${st.settings.guessMin} guesses).</p></section>
    <section class="setsec"><h3>Account</h3>
      ${A.signedIn() ? `<p>Signed in as <b>${esc(A.user.email)}</b>. Progress saves to your account automatically.</p>
        <form class="row" id="nm"><input name="n" value="${esc(st.name)}" required maxlength="40" aria-label="Name"><button class="btn">Save name</button></form>
        <p><button class="btn" id="signout">Sign out</button></p>`
      : location.protocol.startsWith("http") ? `<p class="small muted">Not signed in: progress is saved in this browser only.</p><p><button class="btn primary" id="signin">Sign in with email</button></p>` : `<p class="small muted">Accounts work on the hosted site only.</p>`}
    </section>
    <section class="setsec" id="parents"></section>
    <section class="setsec"><h3>Data</h3><p><button class="btn" id="exp">Export progress file</button> ${A.signedIn() ? "" : `<button class="btn danger" id="del">Delete this student</button>`}</p></section>
    <p class="setfoot"><button class="btn primary xl" id="back2">Done: back to dashboard</button></p></div>`;
  app.querySelectorAll("input[name=theme]").forEach((x) => x.onchange = () => { localStorage.setItem("satori.theme", x.value); applyTheme(); });
  X.wire(app);
  $("#back").onclick = $("#back2").onclick = () => go("dashboard");
  $("#exp").onclick = () => S.exportJSON(st);
  $("#nm")?.addEventListener("submit", (e) => { e.preventDefault(); st.name = e.target.n.value.trim() || st.name; S.persist(); go("settings"); });
  $("#signin")?.addEventListener("click", () => go("signin"));
  $("#signout")?.addEventListener("click", signOut);
  if (location.protocol.startsWith("http")) P.mountStudentSection($("#parents")); else $("#parents").remove();
  $("#del")?.addEventListener("click", () => { if (confirm(`Delete ${st.name} and all progress?`)) { S.remove(st.id); goReplace("home"); } });
}

// ---------- browse generators (for the tutor) ----------
async function browse() {
  const { templates, make } = await import("./gens/index.js");
  const seed = Math.floor(Math.random() * 1e6);
  app.innerHTML = `<div class="page"><header class="top"><h1 class="brand">Question generators</h1><span><button class="btn" id="again">New numbers</button> <button class="btn" id="home">Back</button></span></header>
    ${templates().map((t) => t.diffs.map((d) => { const it = make(t, d, seed); return `<div class="gcard"><div class="gmeta"><code>${t.id}</code> · ${DIFF_NAME[d]} · ${t.fmt.toUpperCase()} · ${(t.tags || []).join(", ")}</div>${it.passage}<div class="stem">${it.stem}</div>
      ${it.choices ? `<ol type="A">${it.choices.map((c, j) => `<li class="${j === it.answer ? "right" : ""}">${c}${it.mistakes?.[j] ? ` <span class="why">(${esc(it.mistakes[j])})</span>` : ""}</li>`).join("")}</ol>` : `<p>Answer: <b>${it.accepted.join(", ")}</b></p>`}
      <div class="small"><b>Steps:</b> ${it.steps.join(" → ")}</div></div>`; }).join("")).join("")}</div>`;
  tex(app);
  $("#home").onclick = () => go("dashboard"); $("#again").onclick = () => go("browse");
}

// ---------- calculator + reference ----------
function toggleCalc(force) {
  let c = $("#calcpanel");
  if (c && force !== true) { c.remove(); if (test) test.calcOpen = false; return; }
  if (c) { if (test) test.calcOpen = true; return; }
  if (test) test.calcOpen = true;
  c = document.createElement("div"); c.id = "calcpanel";
  c.innerHTML = `<div class="calchead"><b>Calculator</b><span><a href="https://www.desmos.com/calculator" target="_blank" rel="noopener">open in tab</a> <button id="calcx">✕</button></span></div><iframe src="https://www.desmos.com/calculator" title="Desmos graphing calculator"></iframe>`;
  document.body.appendChild(c);
  $("#calcx").onclick = () => toggleCalc();
  dragPanel(c, c.querySelector(".calchead"));
}
function dragPanel(el, handle) {
  let sx, sy, ox, oy;
  handle.onpointerdown = (e) => { if (e.target.tagName === "BUTTON" || e.target.tagName === "A") return; sx = e.clientX; sy = e.clientY; const r = el.getBoundingClientRect(); ox = r.left; oy = r.top; handle.setPointerCapture(e.pointerId); };
  handle.onpointermove = (e) => { if (sx == null) return; el.style.left = ox + e.clientX - sx + "px"; el.style.top = oy + e.clientY - sy + "px"; el.style.right = "auto"; };
  handle.onpointerup = () => (sx = null);
}
function refSheet() {
  popup(refSheetHTML());
  $("#pop .modal-in").classList.add("ref");
}

boot();
