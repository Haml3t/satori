// Accessibility settings (device-level, localStorage): colorblind-friendly palette (satori.cb) and text size
// (satori.textsize). Applied as html data-cb / data-text, also by the inline script in index.html <head> (no flash).
// Shown in the student's Settings and on the supporter view.
const $ = (s, el = document) => el.querySelector(s);
export function apply() {
  const d = document.documentElement.dataset;
  if (localStorage.getItem("satori.cb")) d.cb = "1"; else delete d.cb;
  const ts = localStorage.getItem("satori.textsize") || "normal"; if (ts !== "normal") d.text = ts; else delete d.text;
}
// Extra time for timed sections (diagnostic, full section): College Board accommodations are 1.5x and 2x.
export const TIME = [["1", "Standard (35 min per module)"], ["1.5", "Time and a half (53 min)"], ["2", "Double time (70 min)"], ["0", "Untimed"]];
export const timeMult = () => { const v = localStorage.getItem("satori.timemult"); return v == null ? 1 : +v; };
export const moduleMs = () => { const t = timeMult(); return t ? Math.round(35 * t) * 60000 : 0; }; // 0 = no deadline
export const html = () => `<section class="setsec a11y" id="a11y"><h3>Accessibility</h3>
  <p><label class="chip"><input type="checkbox" id="cb" ${localStorage.getItem("satori.cb") ? "checked" : ""}> Colorblind-friendly colors</label></p>
  <p class="small muted">Right / wrong use blue and orange instead of green and red, and wrong answers marked Sure are striped, so nothing depends on telling red from green.</p>
  <p>Text size: ${[["normal", "Normal"], ["large", "Large"], ["xlarge", "Extra large"]].map(([v, l]) => `<label class="chip"><input type="radio" name="textsize" value="${v}" ${(localStorage.getItem("satori.textsize") || "normal") === v ? "checked" : ""}> ${l}</label>`).join(" ")}</p>
  <p>Extra time on the diagnostic and full math section:</p>
  <p>${TIME.map(([v, l]) => `<label class="chip"><input type="radio" name="timemult" value="${v}" ${String(timeMult()) === v ? "checked" : ""}> ${l}</label>`).join(" ")}</p>
  <p class="small muted">Use the setting that matches your College Board accommodation, so practice runs at your real test time. Practice sets are never timed.</p>
  <p class="small muted">Saved on this device. Animations follow your device's "reduce motion" setting.</p></section>`;
export function wire(root) {
  $("#cb", root).onchange = (e) => { e.target.checked ? localStorage.setItem("satori.cb", "1") : localStorage.removeItem("satori.cb"); apply(); };
  root.querySelectorAll("input[name=timemult]").forEach((x) => x.onchange = () => localStorage.setItem("satori.timemult", x.value));
  root.querySelectorAll("input[name=textsize]").forEach((x) => x.onchange = () => { localStorage.setItem("satori.textsize", x.value); apply(); });
}
