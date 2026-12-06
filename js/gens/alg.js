// Polynomial / exponent helpers for Advanced Math templates.
// poly([a, b, c], "x") -> "3x^{2} - 5x + 2" (highest degree first, tidy signs, skips zeros)
export function poly(cs, v = "x") {
  const n = cs.length - 1, out = [];
  cs.forEach((c, i) => {
    const d = n - i;
    if (c === 0) return;
    const mag = Math.abs(c);
    const coefTxt = d === 0 ? `${mag}` : mag === 1 ? "" : `${mag}`;
    const varTxt = d === 0 ? "" : d === 1 ? v : `${v}^{${d}}`;
    const sign = c < 0 ? "-" : "+";
    out.push(out.length ? `${sign} ${coefTxt}${varTxt}` : `${c < 0 ? "-" : ""}${coefTxt}${varTxt}`);
  });
  return out.length ? out.join(" ") : "0";
}
// (ax + b) as TeX factor with parentheses: fac(1,-3) -> "(x - 3)", fac(2,5) -> "(2x + 5)"
export function fac(a, b, v = "x") {
  const av = a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`;
  return b === 0 ? av : `(${av} ${b < 0 ? "-" : "+"} ${Math.abs(b)})`;
}
// multiply polynomials given as coefficient arrays (highest first)
export function pmul(p, q) {
  const r = Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => { r[i + j] += a * b; }));
  return r;
}
export const padd = (p, q) => {
  const n = Math.max(p.length, q.length), P = [...Array(n - p.length).fill(0), ...p], Q = [...Array(n - q.length).fill(0), ...q];
  return P.map((x, i) => x + Q[i]);
};
// signed term "+ 5" / "- 5" for building expressions
export const sg = (x) => (x < 0 ? `- ${-x}` : `+ ${x}`);
