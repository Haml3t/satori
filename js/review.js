// Session review (Results): shared by the student's Results screens (app.js) and the tutor's view of a student
// (parent.js). Pure HTML builders over a stored session `ses` = {kind, total, right, route, scale, snapshot: rows},
// row = {item, a: {choice, spr, conf, ms, paper...}, ok, shown, req, mistake, module}.
//   overviewHTML(ses)  score, confident errors, score if those had been right, a grid of every question + a list
//   detailHTML(ses, k) one question: right/wrong, answers, skill/difficulty/topic tags, steps, explanation
// Callers add their own extras (ink, step fix, report button) through the `extra` hook and wire the clicks.
import { SKILLS, DOMAINS, DIFF_NAME } from "./taxonomy.js";
import { templates, make } from "./gens/index.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pct = (x) => (x == null ? "–" : Math.round(x * 100) + "%");
const LETTERS = "ABCD";
export const CONF_LABEL = { sure: "Sure", educated: "Educated guess", weak: "Weak guess" };
const FMT = { mcq: "Multiple choice", spr: "Student-produced response (type the answer)" };

// Same rough scale as app.js finish(): raw share mapped to 200-800 (harder route) or 200-650 (easier route).
export function scaleOf(raw, total, route) {
  if (!total) return null;
  const top = route === "hard" ? 800 : 650;
  return Math.round((200 + (raw / total) * (top - 200)) / 10) * 10;
}

const answeredRow = (r) => r.a?.choice != null || String(r.a?.spr ?? "").trim() !== "" || !!r.a?.paper;
export const isConfErr = (r) => r.a?.conf === "sure" && !r.ok && answeredRow(r);

// Score as taken, confident errors, and the score if every confident error had been right.
export function sessionStats(ses) {
  const rows = ses.snapshot || [], total = rows.length || ses.total || 0;
  const right = ses.snapshot ? rows.filter((r) => r.ok).length : ses.right ?? 0;
  const ce = rows.filter(isConfErr).length;
  const guesses = rows.filter((r) => r.a?.conf !== "sure" && answeredRow(r));
  const blank = rows.filter((r) => !answeredRow(r)).length;
  const adaptive = !!ses.route;
  const active = rows.reduce((x, r) => x + (r.a?.ms || 0), 0), paper = ses.kind === "paper" || rows.some((r) => r.a?.paper);
  return { active: paper ? 0 : active, wall: paper ? 0 : Math.max(0, (ses.end || 0) - (ses.start || 0)), total, right, ce, ifRight: right + ce, blank, guesses: guesses.length, guessRight: guesses.filter((r) => r.ok).length,
    scale: adaptive ? ses.scale ?? scaleOf(right, total, ses.route) : null, scaleIf: adaptive ? scaleOf(right + ce, total, ses.route) : null };
}

// "Needs review" = wrong (incl. blank) or guessed. Review marks: opts.marks = Set of checked question indexes.
export const needsReview = (r) => !r.ok || r.a?.conf !== "sure";
export const wgList = (ses) => (ses.snapshot || []).map((r, k) => (needsReview(r) ? k : -1)).filter((k) => k >= 0);

export const answerText = (r) => {
  const it = r.item;
  if (r.a?.paper && it.fmt === "mcq" && r.a.choice != null) return LETTERS[r.a.choice];
  if (r.a?.paper && it.fmt !== "mcq" && r.a.spr) return r.a.spr;
  if (r.a?.paper) return "on paper";
  return it.fmt === "mcq" ? (r.a?.choice != null ? LETTERS[r.a.choice] : "—") : (r.a?.spr || "—");
};
export const keyText = (it) => (it.fmt === "mcq" ? LETTERS[it.answer] : (it.accepted || [String(it.value ?? "")]).join(" or "));
// Solid border = marked Sure, dashed = guessed (css/app.css "Session review"); wrong + Sure is a solid red fill.
const cellClass = (r) => (!answeredRow(r) ? "blank" : !r.ok ? (r.a.conf === "sure" ? "wrong" : "gwrong") : r.a.conf !== "sure" ? "guess" : "right");
const mins = (ms) => { if (!ms || ms < 0) return "–"; const m = Math.round(ms / 60000); return m < 1 ? "<1 min" : m < 90 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const num = (ses, k) => (ses.offset || 0) + k + 1;

export function statsHTML(ses, { they = false } = {}) {
  const s = sessionStats(ses), you = they ? "they" : "you";
  return `<section class="stats">
      <div class="stat big"><b>${s.right}/${s.total}</b><span>score · ${pct(s.total ? s.right / s.total : null)}${s.scale ? ` · est. ${s.scale}` : ""}${ses.route ? `<br><em>module 2: ${ses.route === "hard" ? "harder" : "easier"}</em>` : ""}</span></div>
      <div class="stat ${s.ce ? "warn" : ""}"><b>${s.ce}</b><span>confident errors<br><em>wrong when ${you} said Sure</em></span></div>
      <div class="stat ifce"><b>${s.ifRight}/${s.total}</b><span>if those ${s.ce} were right · ${pct(s.total ? s.ifRight / s.total : null)}${s.scaleIf ? ` · est. ${s.scaleIf}` : ""}<br><em>${s.ce ? `+${s.ce} just from checking the ones ${you} were sure of` : "no confident errors: nothing lost to overconfidence"}</em></span></div>
      <div class="stat"><b>${s.guessRight}/${s.guesses}</b><span>guesses right${s.blank ? `<br><em>${s.blank} left blank</em>` : ""}</span></div>
      ${s.active || s.wall ? `<div class="stat"><b>${mins(s.active || s.wall)}</b><span>total time${s.active ? ` on questions<br><em>${s.total ? `${Math.round(s.active / s.total / 1000)} s per question` : ""}${s.wall && s.wall - s.active > 120000 ? ` · ${mins(s.wall)} start to finish` : ""}</em>` : ""}</span></div>` : ""}
    </section>
    ${ses.route ? `<p class="small muted">Score estimates are rough (not College Board's scoring tables). The "if" estimate keeps the same module 2 route.</p>` : ""}`;
}

// Grid of every question (grouped by module for adaptive tests) + a clickable list. Cells/rows carry data-q = index.
export function overviewHTML(ses, { marks = new Set() } = {}) {
  const wg = wgList(ses), left = wg.filter((k) => !marks.has(k)).length;
  return `<section class="rover">
    ${wg.length ? `<p class="wgbar"><button class="btn primary" id="rwg">Review wrong and guessed answers (${wg.length})</button>
      <span class="small muted">${marks.size} of ${(ses.snapshot || []).length} questions marked reviewed${left < wg.length ? ` · ${left} wrong/guessed still to review` : ""}</span></p>` : `<p class="small muted">Nothing wrong or guessed in this set.</p>`}
    <h3>All questions <span class="small muted">tap one to see it</span></h3>
    ${gridHTML(ses, -1, { marks })}
    <div class="rlist">${listHTML(ses, marks)}</div>
  </section>`;
}
// Legend + grid of every question (by module). cur = index of the question on screen (highlighted), or -1.
export function gridHTML(ses, cur = -1, { marks = new Set(), only = null } = {}) {
  const rows = ses.snapshot || [];
  const mods = [...new Set(rows.map((r) => r.module || 1))];
  const grid = (filter) => `<div class="pgrid rgrid">${rows.map((r, k) => filter(r) ? `<button class="pcell ${cellClass(r)}${k === cur ? " sel" : ""}${marks.has(k) ? " rv" : ""}${only && !only.includes(k) ? " dim" : ""}" data-q="${k}" title="${esc(SKILLS[r.item.skill]?.name || "")}"><b>${num(ses, k)}</b><span>${!answeredRow(r) ? "—" : r.ok ? "✓" : "✗"}${isConfErr(r) ? " ⚠" : r.a.conf !== "sure" ? ` ${r.a.conf === "weak" ? "W" : "E"}` : ""}</span></button>` : "").join("")}</div>`;
  return `<div class="legend rlegend"><span><i class="pcell right"></i>right</span><span><i class="pcell guess"></i>right, guessed</span><span><i class="pcell gwrong"></i>wrong, guessed</span><span><i class="pcell wrong"></i>wrong, said Sure ⚠</span><span><i class="pcell blank"></i>left blank</span><span><i class="pcell rv"></i>reviewed</span><span class="small muted">solid border = Sure · dashed = guess</span></div>
    ${mods.length > 1 ? mods.map((m) => `<h4>Module ${m}</h4>${grid((r) => (r.module || 1) === m)}`).join("") : grid(() => true)}`;
}
function listHTML(ses, marks = new Set()) {
  const rows = ses.snapshot || [];
  return `${rows.map((r, k) => `<button class="rrow ${r.ok ? "ok" : "no"} ${isConfErr(r) ? "confERR" : !r.ok && answeredRow(r) ? "gw" : ""}" data-q="${k}">
      <span class="n">${num(ses, k)}</span><span class="mark">${r.ok ? "✓" : "✗"}</span><span class="sk">${esc(SKILLS[r.item.skill]?.name || r.item.skill)} · ${DIFF_NAME[r.item.diff] || ""}</span>
      <span class="cf">${answeredRow(r) ? CONF_LABEL[r.a.conf] || "" : "blank"}${isConfErr(r) ? " ⚠" : ""}</span><span class="tm">${r.a?.ms ? Math.round(r.a.ms / 1000) + "s" : ""}</span><span class="go">${marks.has(k) ? '<b class="rvtick" title="reviewed">✔</b>' : "›"}</span></button>`).join("")}`;
}

// ---------- step-by-step solution ----------
// Source, best first: item.work = [[step, worked line], ...] from the generator; else the same item rebuilt from its
// template + seed with today's generator (only if the rebuilt stem matches what the student saw, so a changed template
// never shows a mismatched solution); else the explanation split into sentences, paired with the step names when the
// counts match. Steps are revealed one at a time (Show next step / Show all) so a retry isn't spoiled.
function splitSentences(s) {
  const out = []; let cur = "", math = false;
  for (let i = 0; i < (s || "").length; i++) {
    const ch = s[i]; cur += ch;
    if (ch === "$" && s[i - 1] !== "\\") math = !math;
    // sentence end: "." or ";" outside math, then a space and a capital letter or math (decimals have no space after)
    if (!math && (ch === "." || ch === ";") && /\s/.test(s[i + 1] || "") && /^\s+[A-Z$\\]/.test(s.slice(i + 1))) { if (cur.trim()) out.push(cur.trim()); cur = ""; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
export function workOf(it) {
  if (Array.isArray(it.work) && it.work.length) return { lines: it.work.map((w) => (Array.isArray(w) ? { step: w[0], line: w[1] } : { step: null, line: w })), src: "work" };
  if (it.tpl && it.seed != null) {
    try {
      const t = templates().find((x) => x.id === it.tpl);
      if (t) { const re = make(t, it.diff, it.seed); if (re.stem === it.stem && Array.isArray(re.work) && re.work.length) return workOf({ work: re.work }); }
    } catch { /* template changed or missing: fall back */ }
  }
  const sents = splitSentences(it.expl || ""), steps = it.steps || [];
  if (steps.length && steps.length === sents.length) return { lines: sents.map((line, i) => ({ step: steps[i], line })), src: "paired" };
  return { lines: sents.map((line) => ({ step: null, line })), plan: steps.length ? steps : null, src: "expl" };
}
function solutionHTML(it) {
  const w = workOf(it); if (!w.lines.length) return "";
  return `<details class="rexpl"><summary><b>Step-by-step solution</b> <span class="small muted">(tap to show)</span></summary>
    ${w.plan ? `<p class="small"><b>Plan:</b> ${w.plan.map((s, i) => `${i + 1}. ${s}`).join(" · ")}</p>` : ""}
    <ol class="wsteps">${w.lines.map((l, i) => `<li class="${i ? "hid" : ""}">${l.step ? `<b class="wstep">${l.step}</b><br>` : ""}<span class="wline">${l.line}</span></li>`).join("")}</ol>
    ${w.lines.length > 1 ? `<p class="wbtns"><button class="btn tiny" data-wnext>Show next step</button> <button class="btn tiny" data-wall>Show all steps</button></p>` : ""}</details>`;
}
function wireSolution(root) {
  const lis = () => [...root.querySelectorAll(".wsteps li.hid")];
  const sync = () => { if (!lis().length) root.querySelector(".wbtns")?.remove(); };
  root.querySelector("[data-wnext]")?.addEventListener("click", () => { lis()[0]?.classList.remove("hid"); sync(); });
  root.querySelector("[data-wall]")?.addEventListener("click", () => { lis().forEach((l) => l.classList.remove("hid")); sync(); });
}

// One question. extra(r, k) -> extra HTML for the caller (ink canvas, step fix, report button).
// opts: marks (Set, this viewer's reviewed checks), only (array of indexes when stepping through wrong/guessed only),
// otherMark (text shown when the other side marked it, e.g. "AJ marked this reviewed").
// more = {on, note} shows the "More of this later" toggle (js/moreof.js): on = this viewer's flag on the question's
// problem type; note = who else flagged it. Items served because of a flag carry it.more (tag "more of this").
const MORE_HINT = "Flags this problem type (same kind of question, new numbers) to come back in later Recommended sets and Mixed reviews. It stops after 3 answers in a row that are right and marked Sure.";
export const moreLabel = (on) => (on ? "✓ More of this later (tap to undo)" : "+ More of this later");
function moreHTML(more) {
  if (!more) return "";
  return `<p class="rmore"><button class="btn tiny morebtn ${more.on ? "on" : ""}" id="rmore" aria-pressed="${more.on ? "true" : "false"}">${moreLabel(more.on)}</button>
    <span class="small muted" id="rmorenote">${esc(more.note || "")}</span><br><span class="small muted">${MORE_HINT}</span></p>`;
}
export function setMore(root, on) {
  const b = root.querySelector("#rmore"); if (!b) return;
  b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = moreLabel(on);
}
export function detailHTML(ses, k, { extra = () => "", marks = new Set(), only = null, otherMark = "", more = null } = {}) {
  const rows = ses.snapshot || [], r = rows[k], it = r.item, n = rows.length;
  const seq = only || rows.map((_, i) => i), pos = seq.indexOf(k);
  const prev = pos > 0 ? seq[pos - 1] : only ? -1 : k - 1, next = pos >= 0 && pos < seq.length - 1 ? seq[pos + 1] : only ? -1 : (k < n - 1 ? k + 1 : -1);
  const sk = SKILLS[it.skill], dom = DOMAINS[sk?.domain || it.domain];
  const status = !answeredRow(r) ? "✗ Left blank" : r.ok ? "✓ Correct" : "✗ Wrong";
  return `<section class="rdetail">
    <div class="rnav"><button class="btn" data-qnav="${prev}" ${prev >= 0 ? "" : "disabled"}>‹ Previous</button>
      <button class="btn" id="rall">All questions</button>
      <span class="rpos">Question <b>${num(ses, k)}</b> of ${(ses.offset || 0) + n}${r.module && rows.some((x) => (x.module || 1) > 1) ? ` · module ${r.module}` : ""}${only ? `<br><span class="small">wrong/guessed ${pos >= 0 ? pos + 1 : "–"} of ${only.length}</span>` : ""}</span>
      <button class="btn primary" data-qnav="${next}" ${next >= 0 ? "" : "disabled"}>Next ›</button></div>
    <p class="rvrow"><label class="rvbox ${marks.has(k) ? "on" : ""}"><input type="checkbox" id="rvchk" ${marks.has(k) ? "checked" : ""}> Reviewed</label>
      ${otherMark ? `<span class="small muted">${esc(otherMark)}</span>` : ""}
      <button class="btn tiny" id="rcalc" title="Desmos graphing calculator (stays open as you move between questions)">⊞ Desmos calculator</button>
      ${only ? `<button class="btn tiny" id="rwgoff">Show all questions</button>` : wgList(ses).length ? `<button class="btn tiny" id="rwgon">Only wrong and guessed</button>` : ""}</p>
    ${moreHTML(more)}
    <details class="rjump" open><summary>All questions <span class="small muted">tap one to jump</span></summary>${gridHTML(ses, k, { marks, only })}</details>
    <div class="fb ${r.ok ? "ok" : "no"}"><b>${status}</b> · Your answer: <b>${esc(answerText(r))}</b> · Correct: <b>${esc(keyText(it))}</b>
      · ${answeredRow(r) ? esc(CONF_LABEL[r.a.conf] || "") : "no confidence mark"}${isConfErr(r) ? ` <span class="cetag">⚠ confident error</span>` : ""}${it.more ? ` <span class="tag moretag" title="This question came from a 'More of this later' flag">more of this</span>` : ""}${r.a?.ms ? ` · ${Math.round(r.a.ms / 1000)} s` : ""}
      ${r.mistake ? `<br>Likely mistake: <b>${esc(r.mistake)}</b>` : ""}</div>
    <div class="rskills"><b>Skills this question uses</b>
      <dl><dt>Domain</dt><dd>${esc(dom?.name || "")}</dd>
      <dt>Skill</dt><dd>${esc(sk?.name || it.skill)} <span class="small muted">(College Board skill)</span></dd>
      <dt>Difficulty</dt><dd>${esc(DIFF_NAME[it.diff] || it.diff || "")}</dd>
      <dt>Format</dt><dd>${esc(FMT[it.fmt] || it.fmt || "")}</dd>
      ${it.tags?.length ? `<dt>Topics</dt><dd>${it.tags.map((t) => `<span class="tag">${esc(String(t).replace(/-/g, " "))}</span>`).join(" ")}</dd>` : ""}
      ${it.steps?.length ? `<dt>Steps</dt><dd><ol class="rsteps">${it.steps.map((s) => `<li>${s}</li>`).join("")}</ol>${r.req && !r.a?.paper ? `<span class="small muted">Scratch pad showed ${r.shown ?? 0} of ${r.req} steps.</span>` : ""}</dd>` : ""}</dl></div>
    <div class="rq">${it.passage ? `<div class="passage">${it.passage}</div>` : ""}<div class="stem">${it.stem}</div>
      ${it.fmt === "mcq" ? `<ol class="rch" type="A">${it.choices.map((c, j) => `<li class="${j === it.answer ? "right" : j === r.a?.choice ? "wrong" : ""}">${c}${j === r.a?.choice ? ` <span class="small"><b>← ${r.a?.paper ? "answer on paper" : "your answer"}</b></span>` : ""}${it.mistakes?.[j] && j !== it.answer ? ` <span class="why">(trap: ${esc(it.mistakes[j])})</span>` : ""}</li>`).join("")}</ol>` : ""}</div>
    ${r.a?.paper ? "" : `<div class="rscratch"><b>Scratch work</b>${r.a?.text ? `<pre class="typed">${esc(r.a.text)}</pre>` : ""}
      <div class="inkwrap"><canvas class="ink" id="rink" hidden></canvas></div><p class="small muted" id="rinkmsg">${r.a?.mode === "type" && r.a?.text ? "" : "Loading…"}</p></div>`}
    <details class="rtry" open><summary><b>Work it again</b> <span class="small muted">a scratch pad for trying again or working through it with your tutor</span></summary>
      <div class="sp-host rtry-pad" id="rtrypad"></div><p class="small muted" id="rtrynote"></p></details>
    ${solutionHTML(it)}
    ${extra(r, k)}
    <div class="rnav bottom"><button class="btn" data-qnav="${prev}" ${prev >= 0 ? "" : "disabled"}>‹ Previous</button><button class="btn primary" data-qnav="${next}" ${next >= 0 ? "" : "disabled"}>Next ›</button></div>
  </section>`;
}

// "Work it again" pad on a detail page (createScratch from js/scratch.js). opts: load() -> saved {mode, strokes, text}
// or null; save(state) on every real change (student); note = text under the pad. Without load/save the pad is
// kept per question in memory only (tutor's own marks).
const tryPads = new Map();
export async function mountTry(root, createScratch, ses, k, { load = null, save = null, note = "" } = {}) {
  const host = root.querySelector("#rtrypad"); if (!host) return;
  const key = `${ses.id}:${k}`;
  let saved = load ? await load().catch(() => null) : null;
  if (!root.contains(host)) return; // moved to another question meanwhile
  let ready = false, last = "";
  const sig = (s) => JSON.stringify([s.mode, s.strokes || null, s.text || ""]);
  const pad = createScratch(host, { onChange: (s) => {
    if (!ready) return;
    const g = sig(s); if (g === last) return; last = g;
    tryPads.set(key, s); save?.(s);
  } });
  const start = tryPads.get(key) || saved || { mode: "ink" };
  pad.load(start, 0); last = sig(pad.state()); ready = true;
  const n = root.querySelector("#rtrynote"); if (n) n.textContent = note;
}

// Fill the Scratch work box of a detail page: ink from this device or the server (I = js/ink.js).
export async function showInk(root, I, ses, k, opts = {}) {
  const cv = root.querySelector("#rink"), msg = root.querySelector("#rinkmsg"); if (!cv) return;
  const r = ses.snapshot[k], strokes = await I.load(ses.id, k, opts);
  if (!root.contains(cv)) return; // moved on
  if (strokes?.length && I.draw(cv, strokes)) { msg.textContent = ""; return; }
  msg.textContent = r.a?.text ? "" : r.a?.lines ? "The handwriting for this question isn't uploaded yet (it uploads the next time the student opens SATori on the device they used)." : "No scratch-pad writing for this question.";
}

// Wire clicks inside `root`: onOpen(k) for grid cells/list rows, onNav(k) for Previous/Next, onAll() for All questions.
// Desmos graphing calculator in a floating, draggable panel (same panel and CSS as the question runner's
// Calculator tool, #calcpanel). It stays open, with its graphs, while moving between review questions.
export function toggleDesmos(force) {
  let c = document.getElementById("calcpanel");
  if (c && force !== true) { c.remove(); return; }
  if (c) return;
  c = document.createElement("div"); c.id = "calcpanel";
  c.innerHTML = `<div class="calchead"><b>Desmos calculator</b><span><a href="https://www.desmos.com/calculator" target="_blank" rel="noopener">open in tab</a> <button id="calcx">✕</button></span></div><iframe src="https://www.desmos.com/calculator" title="Desmos graphing calculator"></iframe>`;
  document.body.appendChild(c);
  c.querySelector("#calcx").onclick = () => c.remove();
  const h = c.querySelector(".calchead"); let sx = null, sy, ox, oy;
  h.onpointerdown = (e) => { if (e.target.tagName === "BUTTON" || e.target.tagName === "A") return; sx = e.clientX; sy = e.clientY; const b = c.getBoundingClientRect(); ox = b.left; oy = b.top; h.setPointerCapture(e.pointerId); };
  h.onpointermove = (e) => { if (sx == null) return; c.style.left = ox + e.clientX - sx + "px"; c.style.top = oy + e.clientY - sy + "px"; c.style.right = "auto"; };
  h.onpointerup = () => (sx = null);
}

// onWG(on) = start/stop "wrong and guessed only"; onMark(checked) = Reviewed checkbox; onMore(on) = "More of this
// later" toggle (the button flips at once; call setMore(root, !on) to undo it if saving fails).
export function wire(root, { onOpen, onNav, onAll, onWG, onMark, onMore }) {
  const mb = root.querySelector("#rmore");
  if (mb) mb.onclick = () => { const on = !mb.classList.contains("on"); setMore(root, on); onMore?.(on); };
  root.querySelectorAll("[data-q]").forEach((b) => b.onclick = (e) => { e.preventDefault(); onOpen?.(+b.dataset.q); });
  root.querySelectorAll("[data-qnav]").forEach((b) => b.onclick = () => { if (+b.dataset.qnav >= 0) onNav?.(+b.dataset.qnav); });
  root.querySelector("#rall")?.addEventListener("click", () => onAll?.());
  root.querySelector("#rcalc")?.addEventListener("click", () => toggleDesmos());
  wireSolution(root);
  root.querySelector("#rwg")?.addEventListener("click", () => onWG?.(true));
  root.querySelector("#rwgon")?.addEventListener("click", () => onWG?.(true));
  root.querySelector("#rwgoff")?.addEventListener("click", () => onWG?.(false));
  const c = root.querySelector("#rvchk");
  if (c) c.onchange = () => { c.closest(".rvbox")?.classList.toggle("on", c.checked); onMark?.(c.checked); };
}
