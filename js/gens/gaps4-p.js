// Variant batch 4, Advanced Math (P.*): official variants with no template yet + SPR/figure forms of covered ones
// (fidelity/variants-exact.md, private). Pattern study only: official items were read for their structure;
// no College Board wording, numbers or ids are reused.
// Imported by the skill files (one import + one spread each): P.eqx.js -> P4_EQX, P.nle.js -> P4_NLE, P.nlf.js -> P4_NLF.
import { fr, ftex, fstr, lin, coef, m, num, money, gcd } from "./lib.js";
import { poly, fac, pmul } from "./alg.js";
import { tmcq, nmcq } from "./Q.svg.js";
import { plane, win } from "./graph.js";
import { ctxGraph } from "./gaps3-hp.js";
import { romanMcq, romanList } from "./roman.js";
import { sprOf, sprAccept, xyCols, xyTable, retry } from "./gaps4-lib.js";

const sgn = (x) => (x < 0 ? `- ${-x}` : `+ ${x}`);
const nice = (v) => Number.isFinite(v) && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;
const ex = (f) => (f[1] === 1 ? `${f[0]}` : `\\frac{${f[0]}}{${f[1]}}`);   // exponent TeX (no minus handling needed: positive)
const rt = (n, inner) => (n === 2 ? `\\sqrt{${inner}}` : `\\sqrt[${n}]{${inner}}`);
const pw = (b, e) => (e === 1 ? b : `${b}^{${e}}`);
// vertex form a(x - h)^2 + k as TeX
const vform = (a, h, k, v = "x") => `${a === 1 ? "" : a === -1 ? "-" : a}(${lin(1, -h, v)})^{2}${k ? ` ${sgn(k)}` : ""}`;

/* ======================================== P.A (P.eqx) ======================================== */
export const P4_EQX = [
{
  id: "P.eqx.rad-exp", skill: "P.eqx", fmt: "spr", diffs: ["H"], tags: ["rational-exponent", "radical"],
  gen(r) {
    const v = r.pick(["x", "w", "y"]);
    if (r.next() < 0.5) {   // root[p](v^s) / root[q](v^t) = v^{a/b}
      const p = r.pick([2, 3, 4, 5]), q = r.pick([2, 3, 4, 5, 6].filter((z) => z !== p)), s = r.int(3, 11), t = r.int(1, 9);
      const e = fr(s * q - t * p, p * q);
      if (e[0] <= 0 || gcd(s, p) === p || !sprAccept(e[0] / e[1])) return this.gen(r);
      return { stem: `If ${m(`\\frac{${rt(p, pw(v, s))}}{${rt(q, pw(v, t))}} = ${v}^{\\frac{a}{b}}`)} for all positive values of ${m(v)}, where ${m("a")} and ${m("b")} are positive integers, what is the value of ${m("\\frac{a}{b}")}?`,
        accepted: sprAccept(e[0] / e[1]), value: e[0] / e[1], expl: `${m(`${rt(p, pw(v, s))} = ${v}^{${ex(fr(s, p))}}`)} and ${m(`${rt(q, pw(v, t))} = ${v}^{${ex(fr(t, q))}}`)}. Dividing subtracts exponents: ${m(`${ex(fr(s, p))} - ${ex(fr(t, q))} = ${ex(e)}`)}.`,
        steps: ["Rewrite each root as a fractional exponent", "Subtract exponents when dividing"] };
    }
    // root[p](k u) * (root[q](k u))^c = (k u)^{N x}
    const k = r.int(2, 90), p = r.pick([2, 3, 4, 5]), q = r.pick([3, 4, 5, 6, 7].filter((z) => z !== p)), c = r.int(2, 5), N = r.pick([6, 10, 12, 15, 20, 30, 60]);
    const e = fr(q + c * p, p * q), x = fr(e[0], e[1] * N);
    if (!sprAccept(x[0] / x[1])) return this.gen(r);
    const u = `${k}n`;
    return { stem: `${m(`${rt(p, u)}\\left(${rt(q, u)}\\right)^{${c}}`)}<br>For what value of ${m("x")} is the given expression equivalent to ${m(`(${u})^{${N}x}`)}, where ${m("n > 1")}?`,
      accepted: sprAccept(x[0] / x[1]), value: x[0] / x[1], expl: `The expression is ${m(`(${u})^{\\frac{1}{${p}}}(${u})^{\\frac{${c}}{${q}}} = (${u})^{${ex(e)}}`)}. So ${m(`${N}x = ${ex(e)}`)} and ${m(`x = ${ftex(x)}`)}.`,
      steps: ["Rewrite roots as fractional exponents", "Add exponents of the same base", "Match exponents and solve"] };
  },
},
{
  id: "P.eqx.rad-exp-mcq", skill: "P.eqx", fmt: "mcq", diffs: ["M", "H"], tags: ["rational-exponent", "radical"],
  gen(r, d) {
    const v = r.pick(["x", "a", "y"]), p = r.pick([3, 4, 5]), s = r.int(2, 9);
    if (gcd(s, p) !== 1) return this.gen(r, d);
    if (d === "M") {
      const right = `${v}^{\\frac{${s}}{${p}}}`;
      const w = [[`${v}^{\\frac{${p}}{${s}}}`, "flipped the fraction"], [`${v}^{${s * p}}`, "multiplied the index and the power"], [`${v}^{${s + p}}`, "added the index and the power"], [`${v}^{${s - p}}`, "subtracted the index"], [`${v}^{\\frac{1}{${s * p}}}`, "took both as roots"]].filter(([t]) => !/\{-|\{0\}|\{1\}$/.test(t));
      return { stem: `Which expression is equivalent to ${m(rt(p, pw(v, s)))}, where ${m(`${v} > 0`)}?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
        expl: `The ${p === 3 ? "cube" : p === 4 ? "fourth" : "fifth"} root is the ${m(`\\frac{1}{${p}}`)} power: ${m(`(${pw(v, s)})^{\\frac{1}{${p}}} = ${right}`)}.`, steps: ["A root index becomes the denominator of the exponent"] };
    }
    const q = r.pick([2, 3].filter((z) => z !== p)), t = r.int(1, 5), k = r.int(2, 9);
    const e = fr(s * q - p * t * q + 0, p * q);   // v^{s/p} / v^{t}  -> exponent s/p - t
    const e2 = fr(s - p * t, p);
    if (e2[0] <= 0) return this.gen(r, d);
    const right = `\\frac{${v}^{${ex(e2)}}}{${k}}`;
    const w = [[`\\frac{${v}^{${ex(fr(s + p * t, p))}}}{${k}}`, "added the exponents when dividing"], [`${k}${v}^{${ex(e2)}}`, "moved the constant to the numerator"], [`\\frac{${v}^{${ex(fr(s, p * t))}}}{${k}}`, "divided the exponents"], [`\\frac{${v}^{${ex(fr(p, s))}}}{${k}}`, "flipped the root exponent"]];
    return { stem: `Which expression is equivalent to ${m(`\\frac{${rt(p, pw(v, s))}}{${k}${pw(v, t)}}`)} for all positive values of ${m(v)}?`, ...tmcq(m(right), w.map(([tt, y]) => [m(tt), y])), value: m(right),
      expl: `${m(`${rt(p, pw(v, s))} = ${v}^{${ex(fr(s, p))}}`)}; dividing by ${m(pw(v, t))} subtracts ${t}: ${m(`${ex(fr(s, p))} - ${t} = ${ex(e2)}`)}.`, steps: ["Rewrite the root as a fractional exponent", "Subtract exponents"] };
  },
},
{
  id: "P.eqx.quotient", skill: "P.eqx", fmt: "mcq", diffs: ["M", "H"], tags: ["rational-expression", "division"],
  gen(r, d) {
    const c = r.nonzero(-9, 12);
    if (d === "M") {
      const a = r.int(2, 9), b = r.nonzero(-15, 15), R = b + a * c;
      if (!R) return this.gen(r, d);
      const fx = (A, Rr) => `${A} ${Rr < 0 ? "-" : "+"} \\frac{${Math.abs(Rr)}}{${lin(1, -c)}}`;
      const right = fx(a, R);
      const w = [[fx(a, b), "kept the original constant as the remainder"], [fx(a, b - a * c), "subtracted a times c instead of adding"], [fx(a, -R), "sign error on the remainder"], [fx(1, R), "dropped the leading coefficient"], [fx(a, R + a), "slip in the remainder"]].filter(([t]) => t !== right);
      return { stem: `Which expression is equivalent to ${m(`\\frac{${lin(a, b)}}{${lin(1, -c)}}`)}, where ${m(`x ${c > 0 ? ">" : "<"} ${c}`)}?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
        expl: `${m(`${lin(a, b)} = ${a}(${lin(1, -c)}) ${sgn(R)}`)}, so the fraction is ${m(right)}.`, steps: ["Write the numerator as a multiple of the denominator plus a remainder", "Split the fraction"] };
    }
    const p = r.nonzero(-8, 8), q = r.nonzero(-20, 20);   // (x^2 + p x + q) / (x - c) = x + (p + c) + (q + c(p + c))/(x - c)
    const A = p + c, R = q + c * A;
    if (!R) return this.gen(r, d);
    const fx = (B, Rr) => `${lin(1, B)} ${Rr < 0 ? "-" : "+"} \\frac{${Math.abs(Rr)}}{${lin(1, -c)}}`;
    const right = fx(A, R);
    const w = [[fx(p - c, q - c * (p - c)), "divided by x + c instead of x - c"], [fx(A, q), "kept the constant term as the remainder"], [fx(p, R), "forgot to add c to the linear coefficient"], [fx(A, -R), "sign error on the remainder"], [fx(p - c, q + c * (p - c)), "subtracted c in the first step"]].filter(([t]) => t !== right);
    return { stem: `Which of the following is equivalent to ${m(`\\frac{${poly([1, p, q])}}{${lin(1, -c)}}`)} for ${m(`x \\ne ${c}`)}?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
      expl: `Divide: ${m(`${poly([1, p, q])} = (${lin(1, -c)})(${lin(1, A)}) ${sgn(R)}`)}, so the quotient is ${m(lin(1, A))} with remainder ${R}.`, steps: ["Divide the polynomial by x - c", "Write quotient + remainder over the divisor"] };
  },
},
];

/* ======================================== P.B (P.nle) ======================================== */
export const P4_NLE = [
{
  id: "P.nle.sqroot", skill: "P.nle", fmt: "mcq", diffs: ["E"], tags: ["quadratic", "square-root"],
  gen(r) {
    const v = r.pick(["x", "k", "t", "z"]), s = r.int(2, 15), mode = r.int(0, 3);
    if (mode === 0) {   // (v + a)^2 = s^2 -> possible value
      const a = r.nonzero(-12, 12), roots = [s - a, -s - a], ans = r.pick(roots);
      const w = [[s + a, "added instead of subtracting the shift"], [-s + a, "sign error on the shift"], [s * s - a, "forgot to take the square root"], [ans === roots[0] ? -roots[0] : -roots[1], "took the opposite of a solution"], [s, "ignored the shift"]].filter(([x]) => !roots.includes(x));
      return { stem: `If ${m(`(${lin(1, a, v)})^{2} = ${s * s}`)}, which of the following is a possible value of ${m(v)}?`, ...nmcq(ans, w), value: ans,
        expl: `${m(`${lin(1, a, v)} = ${s}`)} or ${m(`${lin(1, a, v)} = ${-s}`)}, so ${m(`${v} = ${roots[0]}`)} or ${m(`${v} = ${roots[1]}`)}.`, steps: ["Take the square root of both sides (both signs)", "Undo the shift"] };
    }
    if (mode === 1) {   // a v^2 - c = d
      const a = r.int(2, 9), c = r.int(2, 60), D = a * s * s - c;
      const w = [[(D + c) / a, "forgot to take the square root"], [Math.sqrt(D) % 1 === 0 ? Math.sqrt(D) : D, "did not move the constant first"], [-s, "gave the negative solution"], [(D - c) / a, "subtracted the constant instead of adding"], [s * a, "multiplied by the coefficient"]].filter(([x]) => Number.isInteger(x));
      return { stem: `${m(`${a}${v}^{2} - ${c} = ${D}`)}<br>What is the positive solution to the given equation?`, ...nmcq(s, w), value: s,
        expl: `${m(`${a}${v}^{2} = ${D + c}`)}, ${m(`${v}^{2} = ${s * s}`)}, so the positive solution is ${s}.`, steps: ["Isolate the squared term", "Take the positive square root"] };
    }
    if (mode === 2) {   // v^2 / k = c
      const k = r.pick([4, 9, 16, 25, 36]), c = r.pick([4, 9, 16, 25, 36, 49]), val = Math.sqrt(k * c);
      const w = [[k * c, "forgot to take the square root"], [Math.sqrt(c), "ignored the denominator"], [c / k, "divided instead of multiplying"], [Math.sqrt(c) + Math.sqrt(k), "added the square roots"], [k + c, "added instead of multiplying"], [c - k, "subtracted"]].filter(([x]) => nice(x) && x > 0);   // 16/36 is not 0.4444
      return { stem: `${m(`\\frac{${v}^{2}}{${k}} = ${c}`)}<br>What is a solution to the given equation?`, ...nmcq(val, w), value: val,
        expl: `${m(`${v}^{2} = ${k * c}`)}, so ${m(`${v} = \\pm ${val}`)}; ${val} is a solution.`, steps: ["Multiply both sides by the denominator", "Take the square root"] };
    }
    const c = r.int(5, 100);
    const w = [[s * s, "forgot to take the square root"], [s * s + c, "added instead of subtracting"], [Math.round(Math.sqrt(s * s + 2 * c)), "slip"], [s * 2, "doubled instead of taking the square root"]].filter(([x]) => x !== s);
    return { stem: `${m(`${v}^{2} + ${c} = ${s * s + c}`)}<br>What is the positive solution to the given equation?`, ...nmcq(s, w), value: s,
      expl: `${m(`${v}^{2} = ${s * s}`)}, so ${m(`${v} = ${s}`)}.`, steps: ["Isolate the squared term", "Take the positive square root"] };
  },
},
{
  id: "P.nle.sqroot-spr", skill: "P.nle", fmt: "spr", diffs: ["E", "M"], tags: ["quadratic", "square-root"],
  gen(r, d) {
    const v = r.pick(["x", "d", "w", "p"]), s = r.int(2, d === "E" ? 12 : 40);
    if (d === "M" && r.next() < 0.5) {
      const c = r.int(2, 30);
      return { stem: `${m(`(${lin(1, -s, v)})(${lin(1, s, v)}) - ${c} = ${-c}`)}<br>What is a positive solution to the given equation?`, accepted: [String(s)], value: s,
        expl: `Add ${c}: ${m(`(${lin(1, -s, v)})(${lin(1, s, v)}) = 0`)}, so ${m(`${v} = ${s}`)} or ${m(`${v} = ${-s}`)}.`, steps: ["Undo the constant", "Use the zero product property"] };
    }
    const k = r.int(2, 60), neg = r.next() < 0.5;
    return { stem: `${m(`${k}${v}^{2} = ${k}(${s * s})`)}<br>What is the ${neg ? "negative" : "positive"} solution to the given equation?`, accepted: [String(neg ? -s : s)], value: neg ? -s : s,
      expl: `Divide by ${k}: ${m(`${v}^{2} = ${s * s}`)}, so ${m(`${v} = \\pm ${s}`)}.`, steps: ["Divide both sides by the coefficient", "Take both square roots and pick the one asked for"] };
  },
},
{
  id: "P.nle.quad-m", skill: "P.nle", fmt: "mcq", diffs: ["M"], tags: ["quadratic", "solve"],
  gen(r) {
    const a = r.int(2, 9), p = r.int(1, 12), q = r.int(1, 9) * (r.next() < 0.5 ? 1 : -1);
    if (gcd(Math.abs(q), a) !== 1 || q === 0) return this.gen(r);
    // (a x + q)(x - p) = 0  -> roots p and -q/a ; positive root p (other root -q/a, make it negative or fractional)
    const cs = pmul([a, q], [1, -p]);
    const other = fr(-q, a);
    if (other[0] / other[1] > 0) return this.gen(r);
    const w = [[ftex(fr(q, a)), "sign error on the other root"], [`${-p}`, "sign error"], [`${a * p}`, "multiplied by the leading coefficient"], [ftex(fr(p, a)), "divided the root by the leading coefficient"], [ftex(other), "gave the negative solution"]];
    const neg = r.next() < 0.3;
    const lhs = neg ? poly(cs.slice(0, 2).map((x) => -x)) : poly(cs.slice(0, 2).concat([0])).replace(/ \+ 0$/, "");
    const eq = neg ? `${poly([-cs[0], -cs[1], 0])} = ${cs[2]}` : `${poly(cs)} = 0`;
    return { stem: `${m(eq.replace(/ \+ 0 =| - 0 =/, " ="))}<br>What is the positive solution to the given equation?`, ...tmcq(m(String(p)), w.filter(([t]) => t !== String(p)).map(([t, y]) => [m(t), y])), value: m(String(p)),
      expl: `Factor: ${m(`${fac(a, q)}(${lin(1, -p)}) = 0`)}. The solutions are ${m(String(p))} and ${m(ftex(other))}; the positive one is ${p}.`, steps: ["Write the equation as = 0", "Factor (or use the quadratic formula)", "Pick the positive root"] };
  },
},
{
  id: "P.nle.sumprod-h", skill: "P.nle", fmt: "spr", diffs: ["H"], tags: ["quadratic", "sum-of-roots"],
  gen(r) {
    const mode = r.int(0, 2);
    if (mode === 0) {   // c(x + a) = k (x - b)(x + a): solutions -a and b + c/k
      const k = r.int(2, 9), c = k * r.int(1, 4), a = r.nonzero(-12, 12), b = r.int(2, 25);
      const sum = -a + b + c / k;
      return { stem: `${m(`${c}(${lin(1, a)}) = ${k}(${lin(1, -b)})(${lin(1, a)})`)}<br>What is the sum of the solutions to the given equation?`, accepted: [String(sum)], value: sum,
        expl: `Move everything to one side: ${m(`(${lin(1, a)})[${k}(${lin(1, -b)}) - ${c}] = 0`)}. So ${m(`x = ${-a}`)} or ${m(`x = ${b + c / k}`)}; the sum is ${sum}. (Dividing by ${m(lin(1, a))} would lose a solution.)`,
        steps: ["Do not divide by the shared factor", "Factor it out and set each factor to 0", "Add the solutions"] };
    }
    if (mode === 1) {   // x(x + p) - c = k x(x - q) -> (k-1) x^2 - (kq + p) x + c = 0
      const k = r.int(2, 5), p = r.int(1, 9), q = r.int(2, 9), c = r.int(10, 80);
      const A = k - 1, B = -(k * q + p), sum = fr(-B, A);
      if (!sprAccept(sum[0] / sum[1])) return this.gen(r);
      return { stem: `${m(`x(${lin(1, p)}) - ${c} = ${k}x(${lin(1, -q)})`)}<br>What is the sum of the solutions to the given equation?`, accepted: sprAccept(sum[0] / sum[1]), value: sum[0] / sum[1],
        expl: `Expand and collect: ${m(`${poly([A, B, c])} = 0`)}. The sum of the solutions is ${m(`-\\frac{b}{a} = ${ftex(sum)}`)}.`, steps: ["Expand both sides", "Collect into ax^2 + bx + c = 0", "Sum = -b/a"] };
    }
    const a = r.int(2, 9) * r.pick([1, 4, 9]), rr = r.pick(["r", "a", "p"]), ss = r.pick(["s", "b", "q"]);   // a x^2 - (a r + s) x + r s = 0 -> roots r and s/a; product = r s / a = r s t, t = 1/a
    const t = fr(1, a);
    return { stem: `${m(`${a}x^{2} - (${a}${rr} + ${ss})x + ${rr}${ss} = 0`)}<br>In the given equation, ${m(rr)} and ${m(ss)} are positive constants. The product of the solutions is ${m(`${rr}${ss}t`)}, where ${m("t")} is a constant. What is the value of ${m("t")}?`,
      accepted: sprAccept(t[0] / t[1]), value: t[0] / t[1], expl: `The product of the solutions is ${m(`\\frac{c}{a} = \\frac{${rr}${ss}}{${a}}`)}, so ${m(`t = ${ftex(t)}`)}.`, steps: ["Product of roots = c/a", "Match to rst"] };
  },
},
{
  id: "P.nle.subst", skill: "P.nle", fmt: "mcq", diffs: ["E", "M"], tags: ["system", "substitution"],
  gen(r, d) {
    const mode = d === "M" ? 0 : r.int(1, 3);
    if (mode === 0) {   // x = a, y = (b - x)^2 -> xy
      const a = r.int(2, 9), b = a + r.int(2, 12), y = (b - a) ** 2, val = a * y;
      const w = [[y, "gave y, not xy"], [a * (b - a), "forgot to square"], [a * b * b, "substituted after squaring b"], [(b - a) * a * 2, "doubled instead of squaring"], [a * (b * b - a * a), "squared each term separately"]];
      return { stem: `${m(`\\begin{aligned} x &= ${a} \\\\ y &= (${b} - x)^{2} \\end{aligned}`)}<br>A solution to the given system of equations is ${m("(x, y)")}. What is the value of ${m("xy")}?`, ...nmcq(val, w), value: val,
        expl: `${m(`y = (${b} - ${a})^{2} = ${y}`)}, so ${m(`xy = ${a}(${y}) = ${val}`)}.`, steps: ["Substitute x", "Multiply"] };
    }
    if (mode === 1) {   // x = s^2, y = sqrt(x) + c
      const s = r.int(3, 12), c = r.int(2, 20), y = s + c;
      const w = [[s * s + c, "forgot the square root"], [s, "forgot to add the constant"], [Math.sqrt(s * s + c) % 1 === 0 ? Math.sqrt(s * s + c) : s * s, "added before taking the root"], [c * s, "multiplied by the constant"], [y + s, "added the root twice"]];
      return { stem: `${m(`\\begin{aligned} x &= ${s * s} \\\\ y &= \\sqrt{x} + ${c} \\end{aligned}`)}<br>The graphs of the given equations intersect at the point ${m("(x, y)")} in the ${m("xy")}-plane. What is the value of ${m("y")}?`, ...nmcq(y, w), value: y,
        expl: `${m(`y = \\sqrt{${s * s}} + ${c} = ${s} + ${c} = ${y}`)}.`, steps: ["Substitute x into the second equation"] };
    }
    if (mode === 2) {   // y = x^2 + bx + c, x + k = n
      const x0 = r.nonzero(-6, 8), k = r.int(2, 12), b = r.nonzero(-9, 9), c = r.int(-20, 40), y = x0 * x0 + b * x0 + c;
      const w = [[x0, "gave x, not y"], [x0 + k, "used the right side of the linear equation as x"], [(x0 + k) ** 2 + b * (x0 + k) + c, "substituted the wrong value"], [x0 * x0 + c, "dropped the linear term"], [-x0 * x0 + b * x0 + c, "sign error on the squared term"]];
      return { stem: `${m(`\\begin{aligned} y &= ${poly([1, b, c])} \\\\ x + ${k} &= ${x0 + k} \\end{aligned}`)}<br>The solution to the given system of equations is ${m("(x, y)")}. What is the value of ${m("y")}?`, ...nmcq(y, w), value: y,
        expl: `${m(`x = ${x0}`)}; then ${m(`y = (${x0})^{2} ${sgn(b)}(${x0}) ${sgn(c)} = ${y}`)}.`, steps: ["Solve the linear equation for x", "Substitute into the quadratic"] };
    }
    const s = r.int(3, 12), c = r.int(2, 40), Y = s * s - c;   // y = Y, y = x^2 - c -> x = +-s
    const ans = r.next() < 0.5 ? s : -s;
    const w = [[ftex(fr(Y, c)), "divided instead of taking a root"], [`${Y}`, "gave y"], [`${Y + c}`, "forgot to take the square root"], [`${c}`, "gave the constant"], [`${s + c}`, "added the constant after the root"]];
    return { stem: `${m(`\\begin{aligned} y &= ${Y} \\\\ y &= x^{2} - ${c} \\end{aligned}`)}<br>The graphs of the given equations intersect at the point ${m("(x, y)")}. What is a possible value of ${m("x")}?`, ...tmcq(m(String(ans)), w.filter(([t]) => t !== String(ans) && t !== String(-ans)).map(([t, y]) => [m(t), y])), value: m(String(ans)),
      expl: `${m(`x^{2} - ${c} = ${Y}`)}, ${m(`x^{2} = ${s * s}`)}, so ${m(`x = \\pm ${s}`)}.`, steps: ["Set the right sides equal", "Isolate x^2 and take square roots"] };
  },
},
{
  id: "P.nle.discriminant-spr", skill: "P.nle", fmt: "spr", diffs: ["H"], tags: ["discriminant"],
  gen(r) {
    const v = r.pick(["x", "x", "t", "n"]), mode = r.int(0, 2);
    if (mode === 0) {   // a v^2 + b v + k = 0, one solution: k = b^2 / 4a
      const a = r.int(1, 9) * r.pick([1, 1, -1]), b = r.int(2, 30) * (r.next() < 0.5 ? -1 : 1); const k = (b * b) / (4 * a);
      const acc = sprAccept(k); if (!acc) return this.gen(r);
      return { stem: `${m(`${coef(a, v + "^{2}")} ${b < 0 ? "-" : "+"} ${Math.abs(b)}${v} + k = 0`)}<br>In the given equation, ${m("k")} is a constant. The equation has exactly one real solution. What is the value of ${m("k")}?`,
        accepted: acc, value: k, expl: `One real solution means the discriminant is 0: ${m(`(${b})^{2} - 4(${a})k = 0`)}, so ${m(`k = ${ftex(fr(b * b, 4 * a))}`)}.`, steps: ["Exactly one solution: discriminant = 0", "Solve for k"] };
    }
    if (mode === 1) {   // k v^2 + b v + c = 0, one solution: k = b^2 / 4c
      const c = r.int(1, 12) * (r.next() < 0.5 ? -1 : 1), b = r.int(2, 24) * (r.next() < 0.5 ? -1 : 1); const k = (b * b) / (4 * c);
      const acc = sprAccept(k); if (!acc) return this.gen(r);
      return { stem: `The equation ${m(`k${v}^{2} ${b < 0 ? "-" : "+"} ${Math.abs(b)}${v} ${c < 0 ? "-" : "+"} ${Math.abs(c)} = 0`)}, where ${m("k")} is a nonzero constant, has exactly one real solution. What is the value of ${m("k")}?`,
        accepted: acc, value: k, expl: `Set the discriminant to 0: ${m(`(${b})^{2} - 4k(${c}) = 0`)}, so ${m(`k = ${ftex(fr(b * b, 4 * c))}`)}.`, steps: ["Exactly one solution: discriminant = 0", "Solve for k"] };
    }
    // v^2 + b v + c = 0 with b = -k... : positive b making one solution, c = a*s^2 style
    const a = r.pick([1, 1, 2, 3, 4, 5]), s = r.int(1, 12), c = a * s * s, b = 2 * a * s;   // b^2 = 4ac
    if (b > 99) return this.gen(r);
    return { stem: `In the equation ${m(`${coef(a, v + "^{2}")} + b${v} + ${c} = 0`)}, ${m("b")} is a positive constant. If the equation has exactly one real solution, what is the value of ${m("b")}?`,
      accepted: [String(b)], value: b, expl: `${m(`b^{2} - 4(${a})(${c}) = 0`)} gives ${m(`b^{2} = ${b * b}`)}, and ${m("b > 0")}, so ${m(`b = ${b}`)}.`, steps: ["Exactly one solution: discriminant = 0", "Take the positive square root"] };
  },
},
sprOf("P.nle.system", "P.nle.system-spr", { diffs: ["M", "H"], tags: ["system"] }),
{
  id: "P.nle.radical-spr", skill: "P.nle", fmt: "spr", diffs: ["M", "H"], tags: ["radical"],
  gen(r, d) {
    const v = r.pick(["x", "x", "w", "t"]);
    if (d === "M") {   // p*sqrt(v + c) = q, or sqrt(a v - c) = q
      const q = r.int(2, 12), a = r.int(1, 6), c = r.int(1, 40) * (r.next() < 0.5 ? -1 : 1), p = r.pick([1, 1, 2, 3]);
      if (q % p) return this.gen(r, d);
      const in2 = (q / p) ** 2, x = (in2 + c) / a;   // a v - c = in2
      const acc = sprAccept(x); if (!acc || x <= 0) return this.gen(r, d);
      const L = `${p === 1 ? "" : p}\\sqrt{${coef(a, v)} ${c < 0 ? "+" : "-"} ${Math.abs(c)}}`;
      return { stem: `What value of ${m(v)} satisfies the equation ${m(`${L} = ${q}`)}?`, accepted: acc, value: x,
        expl: `${p === 1 ? "" : `Divide by ${p}: ${m(`\\sqrt{${coef(a, v)} ${c < 0 ? "+" : "-"} ${Math.abs(c)}} = ${q / p}`)}. `}Square: ${m(`${coef(a, v)} ${c < 0 ? "+" : "-"} ${Math.abs(c)} = ${in2}`)}, so ${m(`${v} = ${ftex(fr(in2 + c, a))}`)}. Check: it works.`,
        steps: ["Isolate the radical", "Square both sides", "Solve and check"] };
    }
    // sqrt(v + c) = v - e: roots of (v-e)^2 = v + c; keep the valid one (v >= e), the other is extraneous
    const s = r.int(2, 14), e = r.int(-6, s - 1), c = (s - e) ** 2 - s, o = 2 * e + 1 - s;   // other root o of v^2 - (2e+1)v + e^2 - c
    if (o >= e || o === s || Math.abs(c) > 99 || c === 0) return this.gen(r, d);
    const R = `${lin(1, -e, v)}`;
    const ask = r.next() < 0.5;
    return { stem: ask ? `What is the solution to the equation ${m(`\\sqrt{${lin(1, c, v)}} = ${R}`)}?` : `If ${m(`\\sqrt{${lin(1, c, v)}} = ${R}`)}, what is the value of ${m(v)}?`, accepted: [String(s)], value: s,
      expl: `Square: ${m(`${lin(1, c, v)} = (${R})^{2}`)}, which gives ${m(`${v} = ${s}`)} or ${m(`${v} = ${o}`)}. At ${m(`${v} = ${o}`)} the right side ${m(`${o - e}`)} is negative, so it is extraneous. The solution is ${s}.`,
      steps: ["Square both sides", "Solve the quadratic", "Reject the extraneous root"] };
  },
},
{
  id: "P.nle.literal-ctx", skill: "P.nle", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["literal-equation", "formula", "context"],
  gen(r, d) {
    if (d === "E") {
      const F = r.pick([["A", "l", "w", "The area of a rectangle is found with", "area", "length", "width"], ["C", "n", "p", "The total cost of a group of tickets is found with", "total cost", "number of tickets", "price per ticket"], ["V", "B", "h", "The volume of a prism is found with", "volume", "area of the base", "height"], ["E", "P", "t", "The energy used by an appliance is found with", "energy used", "power", "time"], ["R", "P", "Q", "The total revenue from a product is found with", "revenue", "price per unit", "number of units sold"], ["D", "S", "T", "The distance a car travels is found with", "distance", "average speed", "time"], ["W", "F", "d", "The work done by a constant force is found with", "work", "force", "distance moved"], ["M", "D", "V", "The mass of an object is found with", "mass", "density", "volume"]]);
      const [A, B, C] = F, solveB = r.next() < 0.5, x = solveB ? B : C, o = solveB ? C : B;
      const right = `${x} = \\frac{${A}}{${o}}`;
      const w = [[`${x} = \\frac{${o}}{${A}}`, "inverted the fraction"], [`${x} = ${A}${o}`, "multiplied instead of dividing"], [`${x} = ${A} - ${o}`, "subtracted instead of dividing"], [`${x} = ${A} + ${o}`, "added"]];
      return { stem: `${F[3]} ${m(`${A} = ${B}${C}`)}, where ${m(A)} is the ${F[4]}, ${m(B)} is the ${F[5]}, and ${m(C)} is the ${F[6]}. Which equation gives ${m(x)} in terms of ${m(A)} and ${m(o)}?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Divide both sides by ${m(o)}: ${m(right)}.`, steps: ["Undo the multiplication by dividing"] };
    }
    if (d === "M") {
      const rate = r.pick([["0.01", 100], ["0.02", 50], ["0.05", 20], ["0.04", 25], ["0.1", 10]]), base = r.int(2, 9) * 10000;
      const C = r.pick([["the property tax", "T", "the value of a property", "P"], ["a fee", "F", "the amount of a purchase", "A"], ["the bonus", "B", "a salesperson's total sales", "S"]]);
      const [, Y, , X] = C, k = rate[1];
      const right = `${X} = ${k}${Y} + ${num(base)}`;
      const w = [[`${X} = ${k}${Y} - ${num(base)}`, "subtracted the threshold instead of adding"], [`${X} = ${k}${Y} + ${num(base / k)}`, "divided the threshold by the factor"], [`${X} = ${k}${Y} - ${num(base / k)}`, "divided the threshold and subtracted"], [`${X} = ${rate[0]}${Y} + ${num(base)}`, "multiplied by the rate instead of dividing"]];
      return { stem: `${m(`${Y} = ${rate[0]}(${X} - ${num(base)})`)}<br>In a certain town, ${C[0]} ${m(Y)}, in dollars, is found with the formula above, where ${m(X)} is ${C[2]}, in dollars. Which equation gives ${m(X)} in terms of ${m(Y)}?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Divide by ${rate[0]} (multiply by ${k}): ${m(`${k}${Y} = ${X} - ${num(base)}`)}; add ${num(base)}.`, steps: ["Divide by the rate", "Add the threshold"] };
    }
    // H: generated formulas (2 forms x 3 targets x letter choices); a fixed formula gave only 2 distinct items
    const [y, a, b, c] = r.sample(["a", "b", "c", "d", "h", "k", "m", "n", "p", "q", "r", "t", "w"], 4), form = r.int(0, 1), tgt = r.int(0, 2);
    const F = (n, dd) => `\\frac{${n}}{${dd}}`;
    let eq, x, right, w, how;
    if (form === 0) {   // y^2 = ab / c
      eq = `${y}^{2} = ${F(a + b, c)}`;
      if (tgt === 2) { x = c; right = F(a + b, `${y}^{2}`); w = [[F(`${y}^{2}`, a + b), "inverted the fraction"], [`${a}${b}${y}^{2}`, "multiplied instead of dividing"], [F(a + b, y), "forgot the square"], [F(a, `${b}${y}^{2}`), "moved the wrong factor"]]; how = `Multiply both sides by ${m(c)}, then divide by ${m(`${y}^{2}`)}`; }
      else { x = tgt ? b : a; const o = tgt ? a : b; right = F(`${c}${y}^{2}`, o); w = [[F(`${o}${y}^{2}`, c), `swapped ${c} and ${o}`], [F(`${c}${y}`, o), "forgot the square"], [F(c, `${o}${y}^{2}`), "inverted part of the fraction"], [F(`${y}^{2}`, `${o}${c}`), `divided by ${c} instead of multiplying`], [`${c}${o}${y}^{2}`, `multiplied by ${o} instead of dividing`]]; how = `Multiply both sides by ${m(c)}, then divide by ${m(o)}`; }
    } else {            // y = a b^2 / c
      eq = `${y} = ${F(`${a}${b}^{2}`, c)}`;
      if (tgt === 1) { x = b; right = `\\sqrt{${F(c + y, a)}}`; w = [[F(c + y, a), "forgot the square root"], [`\\sqrt{${F(a, c + y)}}`, "inverted the fraction"], [`\\sqrt{${F(a + y, c)}}`, `swapped ${a} and ${c}`], [F(`\\sqrt{${c}${y}}`, a), `took the root of the numerator only`]]; how = `Multiply by ${m(c)}, divide by ${m(a)}, then take the positive square root`; }
      else if (tgt === 2) { x = c; right = F(`${a}${b}^{2}`, y); w = [[F(y, `${a}${b}^{2}`), "inverted the fraction"], [`${a}${b}^{2}${y}`, "multiplied instead of dividing"], [F(a + b, y), "dropped the square"], [F(`${a}^{2}${b}`, y), "squared the wrong letter"]]; how = `Multiply both sides by ${m(c)}, then divide by ${m(y)}`; }
      else { x = a; right = F(c + y, `${b}^{2}`); w = [[F(`${b}^{2}`, c + y), "inverted the fraction"], [F(c + y, b), "dropped the square"], [`${c}${y}${b}^{2}`, `multiplied by ${b} squared instead of dividing`], [F(y, `${c}${b}^{2}`), `divided by ${c} instead of multiplying`]]; how = `Multiply both sides by ${m(c)}, then divide by ${m(`${b}^{2}`)}`; }
    }
    const others = [y, a, b, c].filter((t) => t !== x);
    return { stem: `${m(eq)}<br>The given equation relates the positive numbers ${m(y)}, ${m(a)}, ${m(b)}, and ${m(c)}. Which equation correctly expresses ${m(x)} in terms of ${m(others[0])}, ${m(others[1])}, and ${m(others[2])}?`,
      ...tmcq(m(`${x} = ${right}`), w.map(([t, why]) => [m(`${x} = ${t}`), why])), value: m(`${x} = ${right}`), expl: `${how}: ${m(`${x} = ${right}`)}.`, steps: ["Clear the fraction", "Isolate the variable (undo a square with a positive square root)"] };
  },
},
{
  id: "P.nle.sys-pair", skill: "P.nle", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["system", "ordered-pair"],
  gen(r, d) {
    const P = (x, y) => `(${x}, ${y})`;
    if (d === "E") {   // y = a x + c, y = a x^2 + c -> (0, c) and (1, a + c)
      const a = r.int(2, 9), c = r.int(1, 20), x2 = r.int(2, 9);
      const right = P(0, c);
      const w = [[P(0, 0), "assumed the origin"], [P(x2, a * x2 + c), "a point on the line only"], [P(x2, a * x2 * x2 + c), "a point on the parabola only"], [P(c, 0), "swapped coordinates"], [P(1, a), "dropped the constant"]];
      return { stem: `${m(`\\begin{aligned} y &= ${lin(a, c)} \\\\ y &= ${poly([a, 0, c])} \\end{aligned}`)}<br>Which ordered pair ${m("(x, y)")} is a solution to the given system of equations?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right),
        expl: `Set equal: ${m(`${a}x^{2} = ${a}x`)}, so ${m("x = 0")} or ${m("x = 1")}. ${m(right)} works (so does ${m(P(1, a + c))}, which is not a choice).`, steps: ["Set the expressions for y equal", "Solve for x, then find y"] };
    }
    if (d === "M") {   // y = x^2 - c, y = k -> (+-s, k)
      const s = r.int(2, 9), c = r.int(1, 30), k = s * s - c;
      const right = `${m(P(s, k))} and ${m(P(-s, k))}`;
      const w = [[`${m(P(s, k + 1))} and ${m(P(-s, k + 1))}`, "slip in y"], [`${m(P(k, s))} and ${m(P(k, -s))}`, "swapped coordinates"], [`${m(P(`\\sqrt{${k}}`, k))} and ${m(P(`-\\sqrt{${k}}`, k))}`, "forgot to add the constant"], [`${m(P(s * s, k))} and ${m(P(-s * s, k))}`, "forgot the square root"]];
      return { stem: `${m(`\\begin{aligned} y &= x^{2} - ${c} \\\\ y &= ${k} \\end{aligned}`)}<br>When the given equations are graphed in the ${m("xy")}-plane, what are the coordinates of the points where the graphs intersect?`, ...tmcq(right, w), value: right,
        expl: `${m(`x^{2} - ${c} = ${k}`)}, ${m(`x^{2} = ${s * s}`)}, ${m(`x = \\pm ${s}`)}; both points have ${m(`y = ${k}`)}.`, steps: ["Substitute y", "Solve for both x-values"] };
    }
    // x - y = a, x + y = x^2 - b: y = x - a, x^2 - 2x - (b - a) = 0, x = 1 +- sqrt(n) with b = n + a - 1.
    // Either root can be the key (was 15 distinct items: a 1..3, n 5 values, always the + root).
    const n = r.pick([2, 3, 5, 6, 7, 10, 11, 13]), a = r.int(1, 5), sg = r.pick([1, -1]), b = n + a - 1;
    const rt = (k, sgn) => `${sgn > 0 ? "+" : "-"} \\sqrt{${k}}`;
    const X = (k, sgn) => `1 ${rt(k, sgn)}`, Y = (k, sgn) => (a === 1 ? `${sgn > 0 ? "" : "-"}\\sqrt{${k}}` : `${1 - a} ${rt(k, sgn)}`);
    const x = X(n, sg), y = Y(n, sg);
    const right = m(`(${x}, ${y})`);
    const w = [[m(`(${sg > 0 ? "" : "-"}\\sqrt{${n}}, ${sg > 0 ? "-" : ""}\\sqrt{${n}})`), "assumed y = -x"], [m(`(${X(n + 1, sg)}, ${Y(n + 1, sg)})`), "slip in the constant under the root"],
      [m(`(${sg > 0 ? "" : "-"}\\sqrt{${n}}, ${Y(n, sg)})`), "forgot the 1 from completing the square"], [m(`(${X(n, -sg)}, ${y})`), "mixed the two solutions"], [m(`(${x}, ${a === 1 ? `${sg > 0 ? "-" : ""}\\sqrt{${n}}` : `${a - 1} ${rt(n, sg)}`})`), "sign error finding y"]].filter(([t]) => t !== right);
    return { stem: `${m(`\\begin{aligned} x - y &= ${a} \\\\ x + y &= x^{2} - ${b} \\end{aligned}`)}<br>Which ordered pair is a solution to the given system of equations?`, ...tmcq(right, w), value: right,
      expl: `${m(`y = x - ${a}`)}. Then ${m(`2x - ${a} = x^{2} - ${b}`)}, so ${m(`x^{2} - 2x - ${b - a} = 0`)} and ${m(`x = 1 \\pm \\sqrt{${n}}`)}; with ${m(`x = ${x}`)}, ${m(`y = ${y}`)}.`, steps: ["Solve the linear equation for y", "Substitute and complete the square", "Find y"] };
  },
},
{
  id: "P.nle.sys-count", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["system", "number-of-solutions"],
  gen(r, d) {
    const CH = ["Zero", "Exactly one", "Exactly two", "Infinitely many"];
    if (d === "M") {   // y = a(x - h)^2 + k with y = c
      const a = r.nonzero(-4, 4), h = r.int(-20, 20), k = r.int(-20, 30), kind = r.int(0, 2);
      const c = kind === 1 ? k : a > 0 ? (kind === 0 ? k - r.int(1, 9) : k + r.int(1, 9)) : (kind === 0 ? k + r.int(1, 9) : k - r.int(1, 9));
      const nsol = kind === 1 ? 1 : kind === 0 ? 0 : 2;
      const right = CH[[0, 1, 2][nsol]];
      return { stem: `${m(`\\begin{aligned} y &= ${c} \\\\ y &= ${vform(a, h, k)} \\end{aligned}`)}<br>If the given equations are graphed in the ${m("xy")}-plane, at how many points do the graphs intersect?`,
        ...tmcq(right, CH.filter((t) => t !== right).map((t) => [t, t === "Infinitely many" ? "a horizontal line and a parabola can't coincide" : "compared the line with the vertex the wrong way"])), value: right,
        expl: `The parabola opens ${a > 0 ? "up" : "down"} with vertex ${m(`(${h}, ${k})`)}, so its ${a > 0 ? "least" : "greatest"} ${m("y")}-value is ${k}. The line ${m(`y = ${c}`)} is ${c === k ? "at the vertex: one point" : (a > 0) === (c > k) ? "inside the range: two points" : "outside the range: no points"}.`,
        steps: ["Find the vertex", "Compare the horizontal line with the vertex's y-value"] };
    }
    const want = r.int(0, 2);   // number of solutions, chosen first so the key is not mostly "2"
    let b, c, mm, k, D, nsol;
    for (let i = 0; i < 400; i++) {   // y = x^2 + b x + c, y = mm x + k  -> x^2 + (b - mm)x + (c - k) = 0
      b = r.nonzero(-6, 6); c = r.int(-12, 12); mm = r.nonzero(-6, 6); k = r.int(-15, 15);
      D = (b - mm) ** 2 - 4 * (c - k); nsol = D > 0 ? 2 : D === 0 ? 1 : 0;
      if (nsol === want) break;
    }
    const right = ["There are no solutions.", "There is exactly 1 solution.", "There are exactly 2 solutions."][nsol];
    const all = ["There are no solutions.", "There is exactly 1 solution.", "There are exactly 2 solutions.", "There are exactly 4 solutions.", "There are infinitely many solutions."];
    return { stem: `${m(`\\begin{aligned} y &= ${poly([1, b, c])} \\\\ y ${mm > 0 ? "-" : "+"} ${coef(Math.abs(mm))}${k ? " " + sgn(-k) : ""} &= 0 \\end{aligned}`)}<br>How many solutions does the given system of equations have?`,
      ...tmcq(right, all.filter((t) => t !== right).map((t) => [t, /4/.test(t) ? "added the degrees of the equations" : /infinitely/.test(t) ? "a line and a parabola can't coincide" : "sign error in the discriminant"])), value: right,
      expl: `Substitute: ${m(`${poly([1, b - mm, c - k])} = 0`)}. Discriminant ${m(`${b - mm < 0 ? `(${b - mm})` : b - mm}^{2} - 4(${c - k}) = ${D}`)}, so ${nsol} solution${nsol === 1 ? "" : "s"}.`, steps: ["Solve the second equation for y and substitute", "Use the discriminant"] };
  },
},
{
  id: "P.nle.sys-param", skill: "P.nle", fmt: "spr", diffs: ["H"], tags: ["system", "parameter"],
  gen(r) {
    if (r.next() < 0.5) {   // y = a x^2 + b x meets y = x at (0,0) and (t,t): a t + b = 1 -> t = (1 - b)/a
      const a = r.int(2, 9), b = r.nonzero(-20, 0) - 0, t = fr(1 - b, a);
      if (!sprAccept(t[0] / t[1])) return this.gen(r);
      return { stem: `In the ${m("xy")}-plane, the graph of ${m(`y = ${poly([a, b, 0])}`)} intersects the graph of ${m("y = x")} at the points ${m("(0, 0)")} and ${m("(t, t)")}. What is the value of ${m("t")}?`,
        accepted: sprAccept(t[0] / t[1]), value: t[0] / t[1], expl: `${m(`${poly([a, b, 0])} = x`)} gives ${m(`x(${a}x ${sgn(b - 1)}) = 0`)}, so ${m(`t = ${ftex(t)}`)}.`, steps: ["Set the equations equal", "Factor out x", "Solve the remaining factor"] };
    }
    const c = r.int(1, 30), x1 = r.int(-6, 4), x2 = x1 + r.int(1, 8), slope = x1 + x2;   // y = x^2 - c, chord slope = x1 + x2
    return { stem: `In the ${m("xy")}-plane, the graph of ${m(`y = x^{2} - ${c}`)} intersects line ${m("p")} at the points ${m(`(${x1}, a)`)} and ${m(`(${x2}, b)`)}, where ${m("a")} and ${m("b")} are constants. What is the slope of line ${m("p")}?`,
      accepted: [String(slope)], value: slope, expl: `${m(`a = ${x1 * x1 - c}`)}, ${m(`b = ${x2 * x2 - c}`)}; slope ${m(`\\frac{${x2 * x2 - c} - (${x1 * x1 - c})}{${x2} - (${x1})} = ${slope}`)}.`, steps: ["Find a and b from the parabola", "Slope = change in y over change in x"] };
  },
},
{
  id: "P.nle.sys-product", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["system", "expression-value"],
  gen(r, d) {
    if (d === "M") {   // x^2 = k x + y, y = -k x + c^2 -> x^2 = c^2 -> x = +-c
      const k = r.int(2, 9), c = r.int(2, 8), pick = r.next() < 0.5 ? c : -c, y = -k * pick + c * c, val = pick * y;
      const other = -pick, valO = other * (-k * other + c * c);
      const w = [[c * c, "gave x squared"], [y, "gave y"], [k * c, "multiplied k and x"], [c * c * c, "used x times x squared"], [val + c, "slip"]].filter(([v]) => v !== valO);
      return { stem: `${m(`\\begin{aligned} x^{2} &= ${k}x + y \\\\ y &= ${-k}x + ${c * c} \\end{aligned}`)}<br>A solution to the given system of equations is ${m("(x, y)")}. Which of the following is a possible value of ${m("xy")}?`, ...nmcq(val, w), value: val,
        expl: `Substitute ${m("y")}: ${m(`x^{2} = ${c * c}`)}, so ${m(`x = \\pm ${c}`)}. With ${m(`x = ${pick}`)}, ${m(`y = ${y}`)} and ${m(`xy = ${val}`)} (the other solution gives ${valO}).`, steps: ["Substitute y into the first equation", "Solve for x, then compute xy"] };
    }
    const p = r.int(1, 6), q = r.int(-6, 6);   // y = (x + p)^2, x + y + q = 0 -> x^2 + (2p + 1)x + p^2 + q = 0 ; y1 + y2 = -(x1 + x2) - 2q = (2p + 1) - 2q
    const B = 2 * p + 1, C = p * p + q, D = B * B - 4 * C;
    if (D <= 0) return this.gen(r, d);
    const val = B - 2 * q;
    const w = [[-B, "gave the sum of the x-values"], [B, "gave minus the sum of the x-values"], [-B - 2 * q, "sign error"], [C, "gave the product of the x-values"], [val + 2, "slip"]];
    return { stem: `${m(`\\begin{aligned} y &= ${poly([1, 2 * p, p * p])} \\\\ x + y ${sgn(q)} &= 0 \\end{aligned}`.replace(" + 0 &", " &"))}<br>If ${m("(x_1, y_1)")} and ${m("(x_2, y_2)")} are the two solutions to the given system, what is the value of ${m("y_1 + y_2")}?`, ...nmcq(val, w), value: val,
      expl: `${m(`y = -x ${sgn(-q)}`)}. Substituting: ${m(`${poly([1, B, C])} = 0`)}, so ${m(`x_1 + x_2 = ${-B}`)}. Then ${m(`y_1 + y_2 = -(x_1 + x_2) ${sgn(-2 * q)} = ${val}`)}.`, steps: ["Write y from the linear equation", "Sum of roots of the resulting quadratic", "Convert to the sum of y-values"] };
  },
},
{
  id: "P.nle.root-combo", skill: "P.nle", fmt: "spr", diffs: ["H"], tags: ["quadratic", "roots", "structure"],
  gen(r) {
    const a = r.int(2, 6), b = r.int(2, 8), D1 = r.pick([2, 3, 5, 6, 7]), k = r.pick([2, 3]);
    // x^2 + 2a x + (a^2 - D1): roots -a +- sqrt(D1);  x^2 + 2b x + (b^2 - k^2 D1): roots -b +- k sqrt(D1)
    const c1 = a * a - D1, c2 = b * b - k * k * D1, S = 2 * (a + b), c = (a + b) ** 2 - (k - 1) ** 2 * D1;
    if (!sprAccept(c)) return this.gen(r);
    return { stem: `The solutions to ${m(`${poly([1, 2 * a, c1])} = 0`)} are ${m("r")} and ${m("s")}, where ${m("r < s")}. The solutions to ${m(`${poly([1, 2 * b, c2])} = 0`)} are ${m("t")} and ${m("u")}, where ${m("t < u")}. The solutions to ${m(`x^{2} + ${S}x + c = 0`)}, where ${m("c")} is a constant, are ${m("r + u")} and ${m("s + t")}. What is the value of ${m("c")}?`,
      accepted: [String(c)], value: c, expl: `${m(`r, s = ${-a} \\mp \\sqrt{${D1}}`)} and ${m(`t, u = ${-b} \\mp ${k}\\sqrt{${D1}}`)}. Then ${m(`r + u = ${-(a + b)} + ${k - 1 === 1 ? "" : k - 1}\\sqrt{${D1}}`)} and ${m(`s + t = ${-(a + b)} - ${k - 1 === 1 ? "" : k - 1}\\sqrt{${D1}}`)}; ${m("c")} is their product, ${m(`${(a + b) ** 2} - ${(k - 1) ** 2 * D1} = ${c}`)}.`,
      steps: ["Solve each quadratic (complete the square)", "Form r + u and s + t", "c = product of the new roots"] };
  },
},
{
  id: "P.nle.sys-graph-count", skill: "P.nle", fmt: "mcq", diffs: ["M", "H"], tags: ["system", "graph", "number-of-solutions"],
  gen(r, d) {
    const a = r.pick([-1, 1]), h = r.int(-3, 3), k = a > 0 ? r.int(-6, -1) : r.int(1, 6);
    const par = (x) => a * (x - h) ** 2 + k;
    const lines = [];
    const nl = d === "H" ? 2 : 1;
    for (let i = 0; i < nl; i++) lines.push([r.nonzero(-3, 3), r.int(-5, 5)]);
    // count solutions satisfying all equations: M -> parabola & line; H -> parabola & two lines (common points of all three)
    const roots = (mm, b) => { const A = a, B = -2 * a * h - mm, C = a * h * h + k - b, D = B * B - 4 * A * C; if (D < 0) return []; if (D === 0) return [-B / (2 * A)]; return [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)]; };
    let n;
    if (d === "M") {
      const want = r.pick([0, 1, 2, 2]);
      if (want === 1) { const x0 = h + r.nonzero(-2, 2), s = 2 * a * (x0 - h); lines[0] = [s, par(x0) - s * x0]; }
      n = roots(...lines[0]).length;
      if (n !== want) return this.gen(r, d);
      const [mm, b] = lines[0], gap = (x) => a * (par(x) - (mm * x + b));   // keep a clear miss or clear crossings, so the count is readable
      if (n === 0 && Math.min(...Array.from({ length: 41 }, (_, i) => gap(h - 5 + i / 4))) < 1) return this.gen(r, d);
    }
    else {   // make the two lines cross at a point on the parabola half the time
      const x0 = h + r.int(-2, 2), y0 = par(x0);
      if (r.next() < 0.5) { lines[0][1] = y0 - lines[0][0] * x0; let m2 = r.nonzero(-3, 3); if (m2 === lines[0][0]) m2 = -m2 || 2; lines[1] = [m2, y0 - m2 * x0]; }
      const [m1, b1] = lines[0], [m2, b2] = lines[1];
      if (m1 === m2) return this.gen(r, d);
      const xi = (b2 - b1) / (m1 - m2), yi = m1 * xi + b1;
      n = Math.abs(par(xi) - yi) < 1e-9 ? 1 : 0;
      if (n === 0 && (Math.abs(par(xi) - yi) < 1.5 || !Number.isInteger(xi) || !Number.isInteger(yi))) return this.gen(r, d);
    }
    const pts = [[h, k]];
    for (const [mm, b] of lines) pts.push([0, b], [2, b + 2 * mm]);
    const w0 = win(pts, { pad: 2, min: 12 });
    if (w0.xmax - w0.xmin > 20 || w0.ymax - w0.ymin > 20) return this.gen(r, d);
    const fig = plane({ ...w0, xstep: 1, ystep: 1, curves: [{ f: par }, ...lines.map(([mm, b]) => ({ f: (x) => mm * x + b }))] });
    const right = String(n);
    const w = ["0", "1", "2", "3", "4"].filter((t) => t !== right).map((t) => [t, d === "H" ? "counted intersections of only two of the graphs" : "miscounted the intersection points"]);
    return { passage: fig, stem: d === "M" ? `A system of equations consists of a quadratic equation and a linear equation. The graphs of the equations are shown in the ${m("xy")}-plane. How many solutions does the system have?`
      : `The graphs of a quadratic equation and two linear equations are shown in the ${m("xy")}-plane. How many solutions ${m("(x, y)")} does the system of all three equations have?`,
      ...tmcq(right, w), value: right, expl: d === "M" ? `The line meets the parabola at ${n} point${n === 1 ? "" : "s"}.` : `A solution must lie on all three graphs. ${n ? "The two lines cross at a point on the parabola: 1 solution." : "The two lines cross at a point that is not on the parabola: no point is on all three graphs."}`,
      steps: d === "M" ? ["Count the points where the graphs meet"] : ["A solution must be on every graph", "Check where the lines cross"] };
  },
},
];

/* ======================================== P.C (P.nlf) ======================================== */
const DECAY = [["the estimated value, in dollars, of a laptop", "months since it was bought", "Months since purchase", "Value (dollars)", "was bought"], ["the estimated value, in dollars, of a used bicycle", "years since it was bought", "Years since purchase", "Value (dollars)", "was bought"], ["the amount, in milligrams, of a medicine left in a patient's body", "hours since it was taken", "Hours since dose", "Amount (mg)", "was taken"]];
export const P4_NLF = [
{
  id: "P.nlf.intercepts-spr", skill: "P.nlf", fmt: "spr", diffs: ["M", "H"], tags: ["intercepts", "quadratic"],
  gen(r, d) {
    const f = r.pick(["f", "g", "h"]), a = d === "H" ? r.pick([1, 2, 3, -1, -2]) : 1, p = r.nonzero(-12, 12), q = r.nonzero(-12, 12);
    if (p === q) return this.gen(r, d);
    const cs = pmul([a], pmul([1, -p], [1, -q]));
    const mode = r.int(0, 2);
    const ask = mode === 0 ? "the sum of the x-coordinates of the x-intercepts" : mode === 1 ? "the y-coordinate of the y-intercept" : `the ${Math.max(p, q) > 0 && Math.min(p, q) < 0 ? "positive" : "greater"} x-coordinate of an x-intercept`;
    const val = mode === 0 ? p + q : mode === 1 ? cs[2] : Math.max(p, q);
    if (!sprAccept(val)) return this.gen(r, d);
    return { stem: `The function ${m(f)} is defined by ${m(`${f}(x) = ${poly(cs)}`)}. In the ${m("xy")}-plane, what is ${ask.replace("x-coordinates", `${m("x")}-coordinates`).replace("x-intercepts", `${m("x")}-intercepts`).replace("y-coordinate of the y-intercept", `${m("y")}-coordinate of the ${m("y")}-intercept`).replace("x-coordinate of an x-intercept", `${m("x")}-coordinate of an ${m("x")}-intercept`)} of the graph of ${m(`y = ${f}(x)`)}?`,
      accepted: [String(val)], value: val, expl: `${m(`${f}(x) = ${a === 1 ? "" : a === -1 ? "-" : a}(${lin(1, -p)})(${lin(1, -q)})`)}: ${m("x")}-intercepts at ${p} and ${q}; ${m("y")}-intercept ${m(`${f}(0) = ${cs[2]}`)}.`, steps: ["Factor", "Read the intercepts"] };
  },
},
{
  id: "P.nlf.form-roman", skill: "P.nlf", fmt: "mcq", diffs: ["H"], tags: ["equivalent-forms", "features"],
  gen(r) {
    const mode = r.int(0, 1);
    if (mode === 0) {   // exponential decay forms for x >= 0: the maximum is the value at x = 0
      const b = r.pick([0.2, 0.4, 0.5, 0.8]), c = r.pick([0.25, 0.5, 0.64, 0.16]), rd2 = (x) => Math.round(x * 100) / 100;
      // shown: A(b)^x displays its maximum A; hidden: A(c)(b)^x + k or A(b)^x + k does not show A*c + k / A + k as one constant
      const shown = (fn) => { const A = r.int(10, 70); return { tex: `${fn}(x) = ${A}(${b})^{x}`, max: A, ok: true, why: `the maximum of ${fn} is ${fn}(0) = ${A}, its coefficient` }; };
      const hidden = (fn) => {
        const A = r.int(10, 60), k = r.int(1, 9);
        if (r.next() < 0.5) return { tex: `${fn}(x) = ${A}(${c})(${b})^{x} + ${k}`, max: rd2(A * c + k), ok: false, why: `the maximum of ${fn} is ${A}(${c}) + ${k}, which no single constant shows` };
        return { tex: `${fn}(x) = ${A}(${b})^{x} + ${k}`, max: A + k, ok: false, why: `the maximum of ${fn} is ${A} + ${k}, a sum that no single constant shows` };
      };
      const kind = r.int(0, 3);   // 0: I only, 1: II only, 2: neither, 3: I and II
      const S1 = kind === 0 || kind === 3 ? shown("f") : hidden("f"), S2 = kind === 1 || kind === 3 ? shown("g") : hidden("g");
      const truth = [S1.ok, S2.ok];
      const stem = `The functions ${m("f")} and ${m("g")} are defined for ${m("x \\ge 0")} as follows.${romanList([m(S1.tex), m(S2.tex)])}<br>Which of the given equations displays, as a constant or coefficient, the maximum value of the function it defines?`;
      return { stem, ...romanMcq(truth, [S1, S2].map((S) => (S.ok ? ["-", S.why] : [S.why, "-"]))),
        expl: `Both functions decrease, so each maximum is at ${m("x = 0")}: ${m(`f(0) = ${S1.max}`)} ${S1.ok ? "is shown" : "is not shown as a single constant"} in I, and ${m(`g(0) = ${S2.max}`)} ${S2.ok ? "is shown" : "is not shown as a single constant"} in II.`, steps: ["Find where each function is largest (x = 0 for decay)", "Check whether that value appears as a constant"] };
    }
    const h = r.nonzero(-6, 6), k = r.nonzero(-9, 9), a = r.int(1, 5);
    const I = `f(x) = ${a === 1 ? "" : a}(${lin(1, -h)})^{2} ${sgn(k)}`, cs = [a, -2 * a * h, a * h * h + k], II = `g(x) = ${poly(cs)}`;
    const ask = r.pick(["min", "yint"]);
    const truth = ask === "min" ? [true, false] : [false, true];
    const stem = `Two quadratic functions are defined below.${romanList([m(I), m(II)])}<br>Which of the equations displays, as a constant or coefficient, the ${ask === "min" ? "minimum value of the function it defines" : `${m("y")}-coordinate of the ${m("y")}-intercept of the graph of the function it defines`}?`;
    return { stem, ...romanMcq(truth, ask === "min" ? [["-", `vertex form shows the minimum ${k}`], [`the minimum is ${k}, which does not appear in standard form`, "-"]] : [[`f(0) = ${a * h * h + k}, not shown as a constant`, "-"], ["-", `standard form shows f(0) = ${cs[2]} as the constant term`]]),
      expl: ask === "min" ? `Vertex form ${m(I)} shows the minimum ${k}; the standard form's constants (${cs.join(", ")}) do not.` : `In standard form the constant term ${cs[2]} is ${m("g(0)")}; vertex form shows ${h} and ${k}, not ${a * h * h + k}.`,
      steps: ["Know which feature each form shows", "Check each equation"] };
  },
},
{
  id: "P.nlf.exp-period", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["exponential", "percent", "structure"],
  gen(r, d) {
    const p = r.pick([2, 3, 4, 5, 6, 8]), P0 = r.int(100, 900), yr = r.int(2000, 2015);
    const months = r.pick([3, 4, 6, 8, 9, 18, 24]), per = fr(12, months);    // exponent (12/months) t
    const expTex = per[1] === 1 ? `${per[0]}t` : `\\frac{${per[0]}}{${per[1]}}t`;
    if (d === "M" || r.next() < 0.5) {
      const w = [[12, "assumed the rate applies once a year"], [per[0] / per[1], "gave the number of increases per year"], [12 * per[0] / per[1], "multiplied instead of dividing"], [months * 2, "slip"], [p, "used the percent"], [12 / p, "divided 12 by the percent"]].filter(([v]) => nice(v) && v !== months);
      return { stem: `${m(`P(t) = ${P0}(1.${String(p).padStart(2, "0")})^{${expTex}}`)}<br>The function ${m("P")} models the population, in thousands, of a town ${m("t")} years after ${yr}. According to the model, the population increases by ${p}% every ${m("n")} months. What is the value of ${m("n")}?`,
        ...nmcq(months, w), value: months, expl: `The factor ${m(`1.${String(p).padStart(2, "0")}`)} applies each time the exponent grows by 1, that is every ${m(`\\frac{1}{${expTex.replace("t", "")}}`)} year = ${months} months.`, steps: ["The growth factor applies once per unit of the exponent", "Convert that time to months"] };
    }
    const nv = (n, q) => (Number.isInteger((n / q) * 100) ? String(n / q) : ftex(fr(n, q)));   // exact: 10/3, never 3.3333
    const w = [[`1.${String(p).padStart(2, "0")}`, "gave the growth factor"], [nv(p * per[1], per[0]), "divided the percent by the number of periods"], [nv(p * per[0], per[1]), "multiplied the percent by the periods per year"], [`${months}`, "gave the time period"]];
    return { stem: `${m(`P(t) = ${P0}(1.${String(p).padStart(2, "0")})^{${expTex}}`)}<br>The function ${m("P")} models the population, in thousands, of a town ${m("t")} years after ${yr}. According to the model, the population increases by ${m("n")}% every ${months} months. What is the value of ${m("n")}?`,
      ...tmcq(m(String(p)), w.filter(([t]) => t !== String(p)).map(([t, y]) => [m(t), y])), value: m(String(p)), expl: `Every ${months} months the exponent grows by 1, multiplying by ${m(`1.${String(p).padStart(2, "0")}`)}: an increase of ${p}%.`, steps: ["Find the time for the exponent to grow by 1", "Read the percent from the factor"] };
  },
},
{
  id: "P.nlf.zeros", skill: "P.nlf", fmt: "mcq", diffs: ["M"], tags: ["polynomial", "zeros", "factors"],
  gen(r) {
    const zs = r.sample([-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9], 3), f = r.pick(["f", "p", "g"]);
    const z = r.pick(zs), right = lin(1, -z);
    const w = zs.filter((t) => t !== z).map((t) => [lin(1, t), "took the sign of a zero as the sign in the factor"]).concat([[lin(1, z), "took the sign of a zero as the sign in the factor"], [lin(1, -(zs[0] + zs[1])), "added two zeros"]]).filter(([t]) => !zs.some((s) => t === lin(1, -s)));
    return { stem: `For the polynomial function ${m(f)}, the graph of ${m(`y = ${f}(x)`)} in the ${m("xy")}-plane passes through the points ${zs.slice(0, -1).map((t) => m(`(${t}, 0)`)).join(", ")}, and ${m(`(${zs[2]}, 0)`)}. Which of the following must be a factor of ${m(`${f}(x)`)}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${m(`${f}(${z}) = 0`)}, so ${m(right)} is a factor (a zero ${m("c")} gives the factor ${m("x - c")}).`, steps: ["Each x-intercept c gives a factor x - c"] };
  },
},
{
  id: "P.nlf.zeros-spr", skill: "P.nlf", fmt: "spr", diffs: ["H"], tags: ["polynomial", "zeros"],
  gen(r) {
    const a = r.int(1, 9), b = r.int(1, 9), c = r.int(2, 12);   // g(x) = x(x - a)(x + b)^2 ; g(c - w) = 0 -> c - w in {0, a, -b} -> w in {c, c - a, c + b}
    const sum = c + (c - a) + (c + b);
    return { stem: `The function ${m("g")} is defined by ${m(`g(x) = x(${lin(1, -a)})(${lin(1, b)})^{2}`)}. The value of ${m(`g(${c} - w)`)} is 0, where ${m("w")} is a constant. What is the sum of all possible values of ${m("w")}?`,
      accepted: [String(sum)], value: sum, expl: `${m(`${c} - w`)} must be a zero of ${m("g")}: 0, ${a}, or ${-b}. So ${m("w")} is ${c}, ${c - a}, or ${c + b}; the sum is ${sum}.`, steps: ["List the zeros of g (count a repeated zero once)", "Solve c - w = each zero", "Add the values of w"] };
  },
},
{
  id: "P.nlf.param-true", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["parameters", "reasoning"],
  gen(r, d) {
    if (d === "M") {
      const f = r.pick(["f", "g", "h"]), c = r.pick(["c", "k", "b"]), mode = r.int(0, 1);
      if (mode === 0) return { stem: `In the ${m("xy")}-plane, the ${m("y")}-coordinate of the ${m("y")}-intercept of the graph of the function ${m(f)} is ${m(c)}. Which of the following must be equal to ${m(c)}?`,
        ...tmcq(m(`${f}(0)`), [[m(`${f}(1)`), "used x = 1"], [m(`${f}(${c})`), "evaluated at c"], [m(`-${f}(0)`), "sign error"], [m(`${f}(-1)`), "used x = -1"]]), value: m(`${f}(0)`), expl: `The ${m("y")}-intercept is where ${m("x = 0")}, so ${m(`${c} = ${f}(0)`)}.`, steps: ["The y-intercept is the output at x = 0"] };
      return { stem: `In the ${m("xy")}-plane, the graph of the function ${m(f)} crosses the ${m("x")}-axis at ${m(`(${c}, 0)`)}. Which of the following must be true?`,
        ...tmcq(m(`${f}(${c}) = 0`), [[m(`${f}(0) = ${c}`), "swapped input and output"], [m(`${f}(0) = 0`), "used the origin"], [m(`${f}(${c}) = ${c}`), "set the output equal to the input"], [m(`${f}(-${c}) = 0`), "sign error"]]), value: m(`${f}(${c}) = 0`), expl: `An ${m("x")}-intercept at ${m(c)} means the output is 0 there.`, steps: ["An x-intercept has output 0"] };
    }
    // f(x) = a x^2 + 4x + c opens up, vertex (h, k) with k < 0, f(p) = f(q) -> h = (p+q)/2 -> a = -4/(2h)
    const p = r.int(-12, -2), q = r.int(1, 8), h = (p + q) / 2;
    if (h >= 0 || !Number.isInteger(2 * h)) return this.gen(r, d);
    const B = r.pick([2, 4, 6]), a = -B / (2 * h);
    const s1 = `c < 0`, s2 = `a \\ge 1`;
    const truth = [false, a >= 1];
    // c < 0 is not forced: k = c - B^2/(4a) < 0 holds for c < B^2/(4a), which allows positive c
    return { stem: `${m(`f(x) = ax^{2} + ${B}x + c`)}<br>In the given quadratic function, ${m("a")} and ${m("c")} are constants. The graph of ${m("y = f(x)")} is a parabola that opens upward and has its vertex at ${m("(h, k)")}, where ${m("k < 0")}. If ${m(`f(${p}) = f(${q})`)}, which of the following must be true?${romanList([m(s1), m(s2)])}`,
      ...romanMcq(truth, [[`c can be positive: k = c - ${B * B}/(4a) < 0 only needs c < ${fstr(fr(B * B * 1000, Math.round(4 * a * 1000)))}`, "-"], [a >= 1 ? "-" : `a = ${fstr(fr(B, -2 * h))} < 1`, a >= 1 ? `a = ${fstr(fr(B, -2 * h))}, which is at least 1` : "-"]]),
      expl: `Equal outputs at ${p} and ${q} put the vertex at ${m(`h = ${h}`)}. Then ${m(`-\\frac{${B}}{2a} = ${h}`)}, so ${m(`a = ${ftex(fr(B, -2 * h))}`)}. ${m("k = c - \\frac{" + B * B + "}{4a}")} is negative for some positive ${m("c")}, so I need not hold.`,
      steps: ["Use symmetry to find h", "Solve for a", "Test whether c must be negative"] };
  },
},
{
  id: "P.nlf.exp-table", skill: "P.nlf", fmt: "mcq", diffs: ["M"], tags: ["exponential", "table", "model"],
  gen(r) {
    const P0 = r.int(300, 950), rate = r.pick([0.002, 0.003, 0.004, 0.005, 0.006, 0.008]), v = r.pick(["A", "d", "n", "s"]), who = r.pick(["Rosa", "Kenji", "Amara", "Luis", "Priya"]);
    const vals = [0, 1, 2].map((t) => (P0 * (1 + rate) ** t).toFixed(2));
    const rs = String(rate);
    const tbl = `<table class="data"><tr><th>Time (years)</th><th>Total amount (dollars)</th></tr>${vals.map((x, t) => `<tr><td>${t}</td><td>${x}</td></tr>`).join("")}</table>`;
    const right = `${v} = ${P0}(1 + ${rs})^{t}`;
    const w = [[`${v} = (1 + ${P0})^{t}`, "used the starting amount as the rate"], [`${v} = (1 + ${rs})^{t}`, "left out the starting amount"], [`${v} = ${rs}(1 + ${P0})^{t}`, "swapped the rate and the starting amount"], [`${v} = ${P0}(${rs})^{t}`, "used the rate alone as the factor"], [`${v} = ${P0}(1 + ${rs})t`, "multiplied instead of using an exponent"]];
    return { passage: tbl, stem: `${who} opened a savings account. The table shows the exponential relationship between the time ${m("t")}, in years, since the account was opened and the total amount ${m(v)}, in dollars, in the account. If no other deposits or withdrawals were made, which equation best represents the relationship?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Start ${P0}; each year the amount is multiplied by ${m(`\\frac{${vals[1]}}{${vals[0]}} = ${1 + rate}`)}, so ${m(right)}.`, steps: ["Read the starting amount at t = 0", "Divide consecutive amounts to get the factor"] };
  },
},
{
  id: "P.nlf.interp-graph", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M"], tags: ["graph", "interpret", "context"],
  gen(r, d) {
    if (d === "E") {   // decay curve: y-intercept meaning
      const C = r.pick(DECAY), y0 = r.int(2, 6) * 100, T = r.pick([12, 24, 36]), yT = r.int(1, 3) * 25;
      const k = Math.log(yT / y0) / T, fn = (x) => y0 * Math.exp(k * x);
      const fig = ctxGraph({ xmin: 0, xmax: T, ymin: 0, ymax: y0 + 100, xstep: T / 6, ystep: 50, xlab: T / 6, ylab: 100, xlabel: C[2], ylabel: C[3], fn, pts: [[0, y0]], read: { y: [y0] } });
      const noun = C[0].replace(/^the (estimated )?/, "");
      const unit = /dollars/.test(C[0]) ? "dollars" : "milligrams";
      const right = `The ${C[0].replace(/^the /, "").replace(/, in [a-z]+,/, "")} was ${y0} ${unit} when it ${C[4]}.`;
      const w = [[`The ${C[0].replace(/^the /, "").replace(/, in [a-z]+,/, "")} was ${y0} ${unit} ${T} ${C[1].split(" ")[0]} after it ${C[4]}.`, "matched the starting value to the last labeled time"], [`The ${C[0].replace(/^the /, "").replace(/, in [a-z]+,/, "")} decreased by ${y0} ${unit} over the first ${T} ${C[1].split(" ")[0]}.`, "read the intercept as a change"], [`The ${C[0].replace(/^the /, "").replace(/, in [a-z]+,/, "")} decreased by about ${y0 / 100}% each ${C[1].split(" ")[0].replace(/s$/, "")}.`, "read the intercept as a rate"], [`The ${C[0].replace(/^the /, "").replace(/, in [a-z]+,/, "")} was ${yT} ${unit} when it ${C[4]}.`, "used the value at the right end of the graph"]];
      return { passage: fig, stem: `The graph shown gives ${C[0]} as a function of the number of ${C[1]}. What is the best interpretation of the ${m("y")}-intercept of the graph in this context?`, ...tmcq(right, w), value: right,
        expl: `The ${m("y")}-intercept ${m(`(0, ${y0})`)} is the value at time 0, when it ${C[4]}.`, steps: ["The y-intercept is the output at time 0"] };
    }
    // projectile: x-intercept vs vertex
    const t1 = r.pick([1, 2, 3, 4]), tz = t1 * 2 + r.int(1, 3), H0 = r.int(2, 8) * 5;   // y = -a (x)(x - tz) + ... build with zero at tz
    const a = r.pick([1, 2, 4]) * 1, vx = tz / 2 + 0.0, fn = (x) => H0 + (-(H0) / (tz * tz)) * x * x + 0 * x;   // simple decreasing from top? keep downward parabola with vertex at x = 0? use y = H0 + b x - c x^2
    const b = r.int(2, 6), c = (H0 + b * tz) / (tz * tz), f2 = (x) => H0 + b * x - c * x * x, xv = b / (2 * c), yv = f2(xv);
    const fig = ctxGraph({ xmin: 0, xmax: tz + 1, ymin: 0, ymax: Math.ceil((yv + 5) / 5) * 5, xstep: 1, ystep: 5, xlab: 1, ylab: 5, xlabel: "Time (seconds)", ylabel: "Height (meters)", fn: (x) => (x <= tz ? f2(x) : NaN), pts: [[tz, 0]], read: { x: [tz] } });
    const [who, short] = r.pick([["A paper airplane thrown from a balcony", "The paper airplane"], ["A foam glider launched from a rooftop", "The glider"], ["A model rocket's parachute pack", "The pack"]]);   // slow descents: 5-11 s from 10-40 m
    const right = `${short} reaches the ground ${tz} seconds after it starts.`;
    const w = [[`The maximum height is reached ${tz} seconds after it starts.`, "confused the x-intercept with the vertex"], [`The starting height is ${tz} meters.`, "read the x-intercept as a height"], [`The maximum height is ${tz} meters.`, "read the time as a height"], [`${right.replace(String(tz), String(Math.round(xv * 10) / 10))}`, "read the time of the highest point"]];
    return { passage: fig, stem: `${who} moves through the air. The graph shows its height ${m("y")}, in meters, above the ground ${m("x")} seconds after it starts moving. What is the best interpretation of the ${m("x")}-intercept of the graph in this context?`,
      ...tmcq(right, w), value: right, expl: `At the ${m("x")}-intercept ${m(`(${tz}, 0)`)} the height is 0: it has come down, ${tz} seconds after it started.`, steps: ["x-intercept: height is 0", "Read the time"] };
  },
},
{
  id: "P.nlf.graph-coef", skill: "P.nlf", fmt: "spr", diffs: ["H"], tags: ["graph", "quadratic", "coefficients"],
  gen(r) {
    const a = r.pick([1, 2, 3, -1, -2]), h = r.nonzero(-3, 3), k = r.int(-8, 8);
    const b = -2 * a * h, c = a * h * h + k;
    const f = (x) => a * (x - h) ** 2 + k;
    const pts = [[h, k], [h - 1, f(h - 1)], [h + 1, f(h + 1)], [0, c]];
    const w0 = win(pts, { pad: 1, min: 10 });
    if (w0.ymax - w0.ymin > 22) return this.gen(r);
    const fig = plane({ ...w0, curves: [{ f }], pts: [[h, k]] });
    const ask = r.pick(["bc", "b + c", "c"]);
    const val = ask === "bc" ? b * c : ask === "b + c" ? b + c : c;
    if (!sprAccept(val) || (ask !== "c" && val === 0)) return this.gen(r);
    return { passage: fig, stem: `The graph of ${m(`y = ${a === 1 ? "" : a === -1 ? "-" : a}x^{2} + bx + c`)} is shown, where ${m("b")} and ${m("c")} are constants. What is the value of ${m(ask)}?`,
      accepted: [String(val)], value: val, expl: `The vertex is ${m(`(${h}, ${k})`)}, so ${m(`y = ${vform(a, h, k)} = ${poly([a, b, c])}`)}: ${ask === "c" ? `${m(`b = ${b}`)} and ${m(`c = ${c}`)}.` : `${m(`b = ${b}`)}, ${m(`c = ${c}`)}, and ${m(`${ask} = ${val}`)}.`}`,
      steps: ["Read the vertex from the graph", "Write vertex form with the given a", "Expand to find b and c"] };
  },
},
{
  id: "P.nlf.table-quad", skill: "P.nlf", fmt: "mcq", diffs: ["M"], tags: ["table", "quadratic", "equation"],
  gen(r) {
    const f = r.pick(["f", "g", "h"]);
    if (r.next() < 0.5) {   // x = -1, 0, 1
      const a = r.int(1, 9), b = r.nonzero(-9, 9), c = r.int(-20, 30);
      const ys = [-1, 0, 1].map((x) => a * x * x + b * x + c);
      const right = `${f}(x) = ${poly([a, b, c])}`;
      const w = [[`${f}(x) = ${poly([b, a, c])}`, "swapped a and b"], [`${f}(x) = ${poly([a + b, 0, c])}`.replace(" + 0x", ""), "combined the coefficients"], [`${f}(x) = ${poly([a, -b, c])}`, "sign error on b"], [`${f}(x) = ${poly([Math.abs(b) + a, b - a || 1, c])}`, "fit only one point"], [`${f}(x) = ${poly([2 * a, b, c])}`, "doubled a"]].filter(([t]) => t !== right);
      return { passage: xyCols([-1, 0, 1], ys, "x", `${f}(x)`), stem: `For the quadratic function ${m(f)}, the table shows three values of ${m("x")} and their corresponding values of ${m(`${f}(x)`)}. Which equation defines ${m(f)}?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${m(`${f}(0) = ${c}`)} gives ${m("c")}. ${m(`${f}(1) + ${f}(-1) = 2a + 2c`)} gives ${m(`a = ${a}`)}; ${m(`${f}(1) - ${f}(-1) = 2b`)} gives ${m(`b = ${b}`)}.`, steps: ["Use f(0) for c", "Add and subtract f(1) and f(-1)"] };
    }
    const p = r.int(5, 30), q = p + r.int(2, 8), k = r.nonzero(-12, 12), x3 = q + r.int(1, 4), y3 = (x3 - p) * (x3 - q) + k;
    const right = `${f}(x) = (${lin(1, -p)})(${lin(1, -q)}) ${sgn(k)}`;
    const w = [[`${f}(x) = (${lin(1, -p)})(${lin(1, -q)}) ${sgn(-k)}`, "sign error on the constant"], [`${f}(x) = (${lin(1, -p)})(${lin(1, -q)})`, "left out the constant"], [`${f}(x) = (${lin(1, p)})(${lin(1, q)}) ${sgn(k)}`, "took the signs of the x-values"], [`${f}(x) = (${lin(1, -k)})(${lin(1, -x3)}) ${sgn(y3)}`, "built factors from the wrong numbers"]];
    return { passage: xyTable([p, q, x3], [k, k, y3], "x", `${f}(x)`), stem: `For the quadratic function ${m(f)}, the table shows three values of ${m("x")} and their corresponding values of ${m(`${f}(x)`)}. Which equation defines ${m(f)}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${m(`${f}(${p}) = ${f}(${q}) = ${k}`)}, so ${m(`${f}(x) - (${k})`)} is 0 at ${p} and ${q}: ${m(right)}. Check: ${m(`${f}(${x3}) = ${y3}`)}.`, steps: ["Two equal outputs give a shifted factored form", "Check the third point"] };
  },
},
{
  id: "P.nlf.vertex-ctx", skill: "P.nlf", fmt: "mcq", diffs: ["M", "H"], tags: ["vertex", "interpret", "context"],
  gen(r, d) {
    if (d === "M") {
      const a = r.pick([16, 4.9, 5]), h = r.int(20, 90) / 10, k = r.int(50, 900);
      const thing = r.pick(["toy rocket", "launched ball", "water balloon"]);
      const right = `The ${thing} reaches an estimated maximum height of ${k} ${a === 16 ? "feet" : "meters"} ${h} seconds after it is launched.`;
      const u = a === 16 ? "feet" : "meters";
      const w = [[`The ${thing} reaches an estimated maximum height of ${k} ${u} ${a} seconds after it is launched.`, "used the coefficient as the time"], [`The ${thing} reaches an estimated maximum height of ${h} ${u} ${k} seconds after it is launched.`, "swapped height and time"], [`The ${thing} reaches an estimated maximum height of ${a} ${u} ${h} seconds after it is launched.`, "used the coefficient as the height"], [`The ${thing} is ${k} ${u} high when it is launched.`, "read the vertex as the starting point"]];
      return { stem: `The equation ${m(`y = -${a}(x - ${h})^{2} + ${k}`)} gives the estimated height ${m("y")}, in ${u}, of a ${thing} ${m("x")} seconds after it is launched. Which of the following is the best interpretation of the vertex of the graph of the equation in the ${m("xy")}-plane?`,
        ...tmcq(right, w), value: right, expl: `The vertex is ${m(`(${h}, ${k})`)}; the parabola opens down, so the height is greatest, ${k} ${u}, at ${h} seconds.`, steps: ["Read the vertex from vertex form", "Opens down: the vertex is a maximum"] };
    }
    const q = r.pick([4, 9, 16]), h = r.int(3, 9), k = r.int(2, 9), top = r.int(10, 14);
    if (h === k) return this.gen(r, d);
    const right = `The ball's minimum height was ${k} inches above the ground.`;
    const w = [[`The ball's minimum height was ${h} inches above the ground.`, "used the x-coordinate of the vertex as the height"], [`The ball's height was ${k} inches above the ground when it started moving.`, "read the vertex as the start"], [`The ball's height was ${h} inches above the ground when it started moving.`, "used h as a starting height"], [`The ball's maximum height was ${k} inches above the ground.`, "thought the vertex is a maximum"]];
    return { stem: `The function ${m(`f(x) = \\frac{1}{${q}}(x - ${h})^{2} + ${k}`)} gives a metal ball's height above the ground ${m("f(x)")}, in inches, ${m("x")} seconds after it started rolling along a curved track, where ${m(`0 \\le x \\le ${top}`)}. Which of the following is the best interpretation of the vertex of the graph of ${m("y = f(x)")} in the ${m("xy")}-plane?`,
      ...tmcq(right, w), value: right, expl: `The parabola opens up, so the vertex ${m(`(${h}, ${k})`)} is the lowest point: the minimum height, ${k} inches, at ${h} seconds.`, steps: ["Find the vertex", "Opens up: the vertex is a minimum", "The y-coordinate is the height"] };
  },
},
{
  id: "P.nlf.transform-graph", skill: "P.nlf", fmt: "mcq", diffs: ["H"], tags: ["transformation", "graph", "exponential"],
  gen(r) {
    // reflected or not, shift -5..9 (was 14 distinct items: always -b^x + k with k 3..9)
    const b = r.pick([2, 3]), up = r.next() < 0.5, k = r.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]), sg = up ? 1 : -1, y0 = sg + k;
    const f = (x) => sg * b ** x + k;
    const fig = plane({ xmin: -5, xmax: 5, ymin: up ? Math.min(-4, k - 3) : Math.min(-6, k - 6), ymax: up ? Math.max(8, k + 7) : Math.max(6, k + 4), curves: [{ f }], pts: [[0, y0]] });
    const term = (u) => `${u ? "" : "-"}${b}^{x}`, eqn = (u, c) => `f(x) = ${term(u)}${c ? ` ${sgn(c)}` : ""}`;
    const right = eqn(up, k);
    const w = [[eqn(up, y0), "used the y-intercept as the asymptote"], [eqn(!up, k), up ? "reflected the graph by mistake" : "missed the reflection"], [eqn(up, -k), "shifted the wrong way"], [eqn(up, k + 1), "misread the asymptote"], [eqn(!up, -k), "wrong sign on both"]].filter(([t]) => t !== right);
    return { passage: fig, stem: `The graph of ${m("y = f(x)")} is shown in the ${m("xy")}-plane, where ${m("f")} is an exponential function. As ${m("x")} decreases, the graph approaches a horizontal line. Which equation could define ${m("f")}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `The graph approaches ${m(`y = ${k}`)} on the left, and it ${up ? `increases (${m(`${b}^{x}`)} not reflected)` : `decreases (a reflected ${m(`${b}^{x}`)})`}. Its ${m("y")}-intercept is ${m(`${sg} + ${k < 0 ? `(${k})` : k} = ${y0}`)}, matching ${m(right)}.`, steps: ["Read the horizontal asymptote", "Rising or falling: reflected or not", "Check the y-intercept: f(0) = ±1 + k"] };
  },
},
{
  id: "P.nlf.intercept-ctx", skill: "P.nlf", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["intercept", "interpret", "context"],
  gen(r, d) {
    if (d === "H") {   // exponential decay: y-intercept vs minimum on interval
      const A = r.int(20, 90) * 100, b = r.pick([0.6, 0.65, 0.7, 0.75, 0.8]), n = r.int(4, 6), yr = r.int(1995, 2012), last = Math.round(A * b ** n);
      const right = `The estimated number of flyers mailed at the end of ${yr} was ${num(A)}.`;
      const w = [[`The estimated number of flyers mailed at the end of ${yr} was ${num(last)}.`, "used the value at the end of the interval"], [`The least estimated number of flyers mailed in a year during the ${n} years was ${num(A)}.`, "thought the starting value is a minimum"], [`The least estimated number of flyers mailed in a year during the ${n} years was ${num(last)}.`, "answered a different question (minimum)"], [`The number of flyers mailed decreased by ${num(A)} each year.`, "read the intercept as a rate"]];
      return { stem: `${m(`f(t) = ${num(A).replace(",", "{,}")}(${b})^{t}`)}<br>The function ${m("f")} models the number of flyers a store mailed at the end of each year, where ${m("t")} is the number of years since the end of ${yr}, for ${m(`0 \\le t \\le ${n}`)}. If ${m("y = f(t)")} is graphed in the ${m("ty")}-plane, which of the following is the best interpretation of the ${m("y")}-intercept of the graph in this context?`,
        ...tmcq(right, w), value: right, expl: `The ${m("y")}-intercept is ${m(`f(0) = ${num(A)}`)}, the number at ${m("t = 0")}, the end of ${yr}.`, steps: ["y-intercept = value at t = 0", "t = 0 is the end of the start year"] };
    }
    const mon = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October"], mi = r.int(0, 8), yr = r.int(2008, 2020);
    const a = r.pick([-1, -2]), q = r.pick([2, 4]), b = r.int(1, 4), c = r.int(10, 60), span = r.int(6, 10);
    const eq = d === "E" ? `y = ${a === -1 ? "-" : a}x^{2} + ${coef(b)} + ${c}` : `y = -\\frac{1}{${q}}x^{2} + ${coef(b)} + ${c}`;
    const what = r.pick([["scheduled deliveries", "the estimated number of scheduled deliveries"], ["active members", "the estimated number of active members of a club"], ["orders", "the estimated number of online orders"]]);
    const right = `At the end of ${mon[mi]} ${yr}, ${what[1]} was ${c}.`;
    const w = [[`At the end of ${mon[mi]} ${yr}, ${what[1]} was 0.`, "confused the y-intercept with an x-intercept"], [`At the end of ${mon[mi + 1]} ${yr}, ${what[1]} was ${c}.`, "counted one month too many"], [`At the end of ${mon[mi + 1]} ${yr}, ${what[1]} was 0.`, "both mistakes"], [`The greatest number of ${what[0]} was ${c}.`, "read the intercept as the maximum"]];
    return { stem: `${m(eq)}<br>The given equation models ${what[1]} ${m("y")} ${m("x")} months after the end of ${mon[mi]} ${yr}, where ${m(`0 \\le x \\le ${span}`)}. Which statement is the best interpretation of the ${m("y")}-intercept of the graph of this equation in the ${m("xy")}-plane?`,
      ...tmcq(right, w), value: right, expl: `At ${m("x = 0")} (the end of ${mon[mi]} ${yr}), ${m(`y = ${c}`)}.`, steps: ["y-intercept: x = 0", "Translate x = 0 into the date"] };
  },
},
];

for (const A of [P4_EQX, P4_NLE, P4_NLF]) A.forEach((t, i) => { A[i] = retry(t); });
