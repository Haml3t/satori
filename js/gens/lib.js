// Small exact-arithmetic + formatting helpers shared by generator templates.
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

// Fraction as [n, d] reduced, d > 0
export function fr(n, d = 1) {
  if (d === 0) throw new Error("div by zero");
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return [n / g, d / g];
}
// safe fraction: null instead of throwing on zero denominator (for distractor candidates)
export const sfr = (n, d = 1) => (d === 0 ? null : fr(n, d));
export const fadd = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const fsub = (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const fmul = (a, b) => fr(a[0] * b[0], a[1] * b[1]);
export const fdiv = (a, b) => fr(a[0] * b[1], a[1] * b[0]);
export const fval = (a) => a[0] / a[1];
export const feq = (a, b) => a[0] === b[0] && a[1] === b[1];

// TeX for a fraction: -\frac{3}{4}, 5
export const ftex = (a) => (a[1] === 1 ? `${a[0]}` : `${a[0] < 0 ? "-" : ""}\\frac{${Math.abs(a[0])}}{${a[1]}}`);
// plain text for SPR answers: -3/4, 5
export const fstr = (a) => (a[1] === 1 ? `${a[0]}` : `${a[0]}/${a[1]}`);
export const m = (s) => `$${s}$`;

// Number with thousands separator, as the SAT prints it (1,440)
export const num = (x) => (Math.abs(x) >= 1000 && Number.isInteger(x) ? x.toLocaleString("en-US") : `${x}`);
// money for prose text (HTML entity, so KaTeX never sees a "$"); moneyTex inside math
export const money = (x) => `<span class="nomath">&#36;${Number.isInteger(x) ? num(x) : x.toFixed(2)}</span>`;
export const moneyTex = (x) => `\\$${Number.isInteger(x) ? num(x) : x.toFixed(2)}`;

// Linear expression ax + b as TeX, tidy signs/coefficients: lin(3,-5)="3x - 5", lin(1,0)="x", lin(-1,2)="-x + 2"
export function coef(a, v = "x") {
  if (a === 1) return v; if (a === -1) return `-${v}`; return `${a}${v}`;
}
export function lin(a, b, v = "x") {
  const parts = [];
  if (a !== 0) parts.push(coef(a, v));
  if (b !== 0 || !parts.length) parts.push(parts.length ? (b < 0 ? `- ${-b}` : `+ ${b}`) : `${b}`);
  return parts.join(" ");
}
// ax + by (with signs)
export function lin2(a, b, x = "x", y = "y") {
  const first = coef(a, x);
  const second = b < 0 ? `- ${coef(-b, y)}` : `+ ${coef(b, y)}`;
  return `${first} ${second}`;
}
// Fraction coefficient times variable: \frac{1}{3}x
export function fcoef(f, v = "x") {
  if (f[1] === 1) return coef(f[0], v);
  return `${f[0] < 0 ? "-" : ""}\\frac{${Math.abs(f[0])}}{${f[1]}}${v}`;
}

// Build distinct distractor list: candidates are [value, mistakeLabel]; returns up to n distinct
// from the right answer and each other (compare by key fn).
// Returns ALL distinct named-mistake candidates (n is ignored); the factory picks 3 per item.
export function distract(right, cands, n = 3, key = (v) => JSON.stringify(v)) {
  if (typeof n === "function") { key = n; }
  const seen = new Set([key(right)]), out = [];
  for (const [v, why] of cands) {
    if (v == null || (typeof v === "number" && !Number.isFinite(v))) continue;
    if (Array.isArray(v) && v.some((x) => x == null || !Number.isFinite(x))) continue;
    const k = key(v); if (seen.has(k)) continue;
    seen.add(k); out.push([v, why]);
  }
  return out;
}

// Assemble an MCQ: right answer at index 0 (factory shuffles), mistakes map wrong index -> label.
export function mcq(rightTex, wrong, extra = {}) {
  if (wrong.length < 3) throw new Error("need 3 distractors");
  return {
    choices: [rightTex, ...wrong.map((w) => w[0])],
    answer: 0,
    mistakes: Object.fromEntries(wrong.map((w, i) => [i + 1, w[1]])),
    ...extra,
  };
}
// "a"/"an" before a number read aloud: an 8%, an 11-foot, an 18, an 80
export const aN = (n) => (/^(8|11|18|8\d|8\d\d)$/.test(String(n)) ? "an" : "a");
