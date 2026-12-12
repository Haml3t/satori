// Variant batch 4, Algebra (H.*): official variants with no template yet + SPR/figure forms of covered ones
// (fidelity/variants-exact.md, private). Pattern study only: official items were read for their structure;
// no College Board wording, numbers or ids are reused.
// Imported by the skill files (one import + one spread each): H.lin1.js -> H4_LIN1, H.linf.js -> H4_LINF,
// H.lin2.js -> H4_LIN2, H.sys.js -> H4_SYS, H.ineq.js -> H4_INEQ.
import { fr, ftex, fstr, lin, lin2, coef, m, num, money, gcd } from "./lib.js";
import { tmcq, nmcq } from "./Q.svg.js";
import { plane, win } from "./graph.js";
import { svg, fit, poly, text, polyLabels } from "./geo.js";
import { sprOf, sprAccept, xyCols, xyTable, retry } from "./gaps4-lib.js";
import { romanMcq, romanList } from "./roman.js";

const sgn = (x) => (x < 0 ? `- ${-x}` : `+ ${x}`);
const ftx = (n, d = 1) => ftex(fr(n, d));
// slope-intercept TeX with a fraction slope: y = (p/q)x + b
function slopeInt(p, q, b, y = "y") {
  const f = fr(p, q);
  const mx = f[1] === 1 ? coef(f[0]) : `${f[0] < 0 ? "-" : ""}\\frac{${Math.abs(f[0])}}{${f[1]}}x`;
  return `${y} = ${mx}${b ? ` ${sgn(b)}` : ""}`;
}
const nice = (v) => Number.isFinite(v) && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;

/* --------------------------- linear-model contexts (decreasing and increasing) --------------------------- */
// f(x) = b + dir*k*x. Sentences say what the start, the rate, a point and (decreasing only) the zero mean.
const LC = [
  { dir: -1, fv: "V", what: "the volume, in gallons, of water left in a tank", xw: "minutes after the tank started draining", b: [240, 900], k: [4, 30], st: 10,
    start: (b) => `The tank held ${b} gallons of water when it started draining.`, rate: (k) => `The tank lost ${k} gallons of water each minute.`,
    at: (x, y) => `The tank held ${y} gallons of water ${x} minutes after it started draining.`, zero: (x) => `The tank was empty ${x} minutes after it started draining.`,
    rateQ: "how many gallons of water does the tank lose each minute", startQ: "how many gallons of water were in the tank when it started draining", xu: "minutes", yu: "gallons" },
  { dir: -1, fv: "B", what: "the remaining balance, in dollars, on a loan", xw: "months after the first payment was made", b: [1200, 6000], k: [50, 400], st: 50,
    start: (b) => `The balance was ${b} dollars when the first payment was made.`, rate: (k) => `The balance went down by ${k} dollars each month.`,
    at: (x, y) => `The balance was ${y} dollars ${x} months after the first payment.`, zero: (x) => `The loan was paid off ${x} months after the first payment.`,
    rateQ: "by how many dollars does the balance go down each month", startQ: "what was the balance, in dollars, when the first payment was made", xu: "months", yu: "dollars" },
  { dir: -1, fv: "P", what: "the number of pages a student still has to read in a novel", xw: "days after the student started reading", b: [180, 600], k: [6, 40], st: 2,
    start: (b) => `The student had ${b} pages to read when she started.`, rate: (k) => `The student reads ${k} pages each day.`,
    at: (x, y) => `The student still had ${y} pages to read ${x} days after she started.`, zero: (x) => `The student finished the novel ${x} days after she started.`,
    rateQ: "how many pages does the student read each day", startQ: "how many pages did the student have to read when she started", xu: "days", yu: "pages" },
  { dir: -1, fv: "C", what: "the number of free samples a store still has to hand out", xw: "hours after the store opened", b: [120, 480], k: [6, 30], st: 2,
    start: (b) => `The store had ${b} free samples when it opened.`, rate: (k) => `The store hands out ${k} free samples each hour.`,
    at: (x, y) => `The store still had ${y} free samples ${x} hours after it opened.`, zero: (x) => `The store ran out of free samples ${x} hours after it opened.`,
    rateQ: "how many free samples does the store hand out each hour", startQ: "how many free samples did the store have when it opened", xu: "hours", yu: "samples" },
  { dir: -1, fv: "A", what: "the altitude, in feet, of a small plane as it descends", xw: "minutes after it began its descent", b: [3000, 9000], k: [200, 900], st: 100,
    start: (b) => `The plane was at ${b} feet when it began its descent.`, rate: (k) => `The plane descends ${k} feet each minute.`,
    at: (x, y) => `The plane was at ${y} feet ${x} minutes after it began its descent.`, zero: (x) => `The plane reached the ground ${x} minutes after it began its descent.`,
    rateQ: "how many feet does the plane descend each minute", startQ: "at what altitude, in feet, did the plane begin its descent", xu: "minutes", yu: "feet" },
  { dir: 1, fv: "H", what: "the height, in centimeters, of a plant", xw: "weeks after it was measured for the first time", b: [8, 60], k: [2, 9], st: 1,
    start: (b) => `The plant was ${b} centimeters tall when it was first measured.`, rate: (k) => `The plant grows ${k} centimeters each week.`,
    at: (x, y) => `The plant was ${y} centimeters tall ${x} weeks after it was first measured.`, zero: null,
    rateQ: "how many centimeters does the plant grow each week", startQ: "how tall, in centimeters, was the plant when it was first measured", xu: "weeks", yu: "centimeters" },
  { dir: 1, fv: "S", what: "the amount, in dollars, in a savings account", xw: "weeks after the account was opened", b: [40, 600], k: [5, 45], st: 5,
    start: (b) => `The account held ${b} dollars when it was opened.`, rate: (k) => `${k} dollars are added to the account each week.`,
    at: (x, y) => `The account held ${y} dollars ${x} weeks after it was opened.`, zero: null,
    rateQ: "how many dollars are added to the account each week", startQ: "how many dollars were in the account when it was opened", xu: "weeks", yu: "dollars" },
  { dir: 1, fv: "D", what: "the total distance, in miles, a cyclist has ridden on a trip", xw: "hours after she left a rest stop", b: [12, 90], k: [8, 18], st: 2,
    start: (b) => `The cyclist had ridden ${b} miles when she left the rest stop.`, rate: (k) => `The cyclist rides ${k} miles each hour.`,
    at: (x, y) => `The cyclist had ridden ${y} miles in total ${x} hours after she left the rest stop.`, zero: null,
    rateQ: "how many miles does the cyclist ride each hour", startQ: "how many miles had the cyclist ridden when she left the rest stop", xu: "hours", yu: "miles" },
  { dir: 1, fv: "T", what: "the temperature, in degrees Fahrenheit, of an oven as it heats up", xw: "minutes after it was turned on", b: [65, 80], k: [12, 35], st: 1,
    start: (b) => `The oven was at ${b} degrees Fahrenheit when it was turned on.`, rate: (k) => `The oven's temperature rises ${k} degrees Fahrenheit each minute.`,
    at: (x, y) => `The oven was at ${y} degrees Fahrenheit ${x} minutes after it was turned on.`, zero: null,
    rateQ: "by how many degrees Fahrenheit does the temperature rise each minute", startQ: "what was the oven's temperature, in degrees Fahrenheit, when it was turned on", xu: "minutes", yu: "degrees" },
];
// pick a context and numbers; for decreasing ones the start is a multiple of the rate (whole-number zero)
function lc(r, onlyDec = false) {
  const C = r.pick(onlyDec ? LC.filter((c) => c.dir < 0) : LC);
  const k = r.int(C.k[0], C.k[1]);
  let b;
  if (C.dir < 0) { const n = r.int(Math.max(4, Math.ceil(C.b[0] / k)), Math.max(5, Math.floor(C.b[1] / k))); b = n * k; }
  else b = Math.round(r.int(C.b[0], C.b[1]) / C.st) * C.st || C.st;
  return { C, k, b, f: (x) => b + C.dir * k * x, eq: C.dir < 0 ? `${b} - ${k}x` : `${b} + ${k}x`, eqR: C.dir < 0 ? `-${k}x + ${b}` : `${k}x + ${b}` };
}

/* ======================================== H.A (H.lin1) ======================================== */
const NUMW = ["", "", "twice", "three times", "four times", "five times", "six times", "seven times", "eight times", "nine times"];
export const H4_LIN1 = [
sprOf("H.lin1.expr-value", "H.lin1.expr-value-spr", { diffs: ["E", "M"], tags: ["expression-value"] }),
{
  id: "H.lin1.verbal", skill: "H.lin1", fmt: "mcq", diffs: ["E", "M"], tags: ["choose-equation", "verbal"],
  gen(r, d) {
    const v = r.pick(["x", "n", "k", "w"]);
    if (d === "M" && r.next() < 0.6) {           // consecutive integers
      const odd = r.next() < 0.5, kind = odd ? "odd" : r.pick(["even", ""]), step = kind ? 2 : 1, cnt = r.int(3, 4);
      const x0 = kind === "odd" ? 2 * r.int(3, 40) + 1 : kind === "even" ? 2 * r.int(3, 40) : r.int(5, 80);
      const tot = cnt * x0 + step * (cnt * (cnt - 1)) / 2;
      const terms = (s) => Array.from({ length: cnt }, (_, i) => (i ? `(${v} + ${s * i})` : v)).join(" + ");
      const right = `${cnt}${v} + ${step * (cnt * (cnt - 1)) / 2} = ${tot}`;
      const w = [
        [`${terms(step)} = ${tot}`.replace(/./, (c) => c), "keeps the sum unsimplified (also correct)"],
        [`${cnt}${v} + ${(cnt * (cnt - 1)) / 2 * (3 - step)} = ${tot}`, step === 2 ? "used consecutive integers (+1) instead of +2" : "used steps of 2 instead of 1"],
        [`${cnt}${v} = ${tot}`, "left out the amounts added to the later integers"],
        [`${cnt}${v} + ${step * cnt} = ${tot}`, `added ${step} once for every integer`],
        [`${v} + ${step * (cnt - 1)} = ${tot}`, "wrote only the largest integer"],
        [`${cnt}${v} - ${step * (cnt * (cnt - 1)) / 2} = ${tot}`, "subtracted the steps instead of adding them"],
      ].slice(1);
      const desc = `${["", "", "", "three", "four"][cnt]} consecutive ${kind ? kind + " " : ""}integers`;
      return { stem: `The sum of ${desc} is ${tot}. If ${m(v)} is the least of these integers, which equation represents this situation?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])),
        expl: `The integers are ${Array.from({ length: cnt }, (_, i) => m(i ? `${v} + ${step * i}` : v)).join(", ")}. Their sum is ${m(right.split(" = ")[0])}, so ${m(right)}.`,
        steps: ["Write each integer in terms of the least one", "Add them and set the sum equal to the total"], value: m(right) };
    }
    const a = r.int(2, 9), b = r.int(2, 19), x = r.int(2, 15), more = r.next() < 0.6;
    const c = more ? a * x + b : a * x - b;
    const timesW = r.next() < 0.5 && a <= 9 && a >= 2 ? NUMW[a] : `${a} times`;
    const phrase = more ? `${b} more than ${timesW} a number ${m(v)}` : `${b} less than ${timesW} a number ${m(v)}`;
    const right = more ? `${a}${v} + ${b} = ${c}` : `${a}${v} - ${b} = ${c}`;
    const w = [
      [more ? `${b}${v} + ${a} = ${c}` : `${b}${v} - ${a} = ${c}`, "swapped the multiplier and the amount added"],
      [`(${b})(${a})${v} = ${c}`, "multiplied the two numbers instead of adding"],
      [more ? `${a}(${v} + ${b}) = ${c}` : `${a}(${v} - ${b}) = ${c}`, "added before multiplying"],
      [more ? `${a}${v} - ${b} = ${c}` : `${a}${v} + ${b} = ${c}`, more ? "read 'more than' as subtraction" : "read 'less than' as addition"],
      [more ? `${b} - ${a}${v} = ${c}` : `${b} - ${a}${v} = ${c}`, "reversed the order of the subtraction"],
    ];
    return { stem: `${phrase.charAt(0).toUpperCase() + phrase.slice(1)} is equal to ${c}. Which equation represents this situation?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])),
      expl: `"${timesW} a number ${v}" is ${m(`${a}${v}`)}; ${more ? `${b} more than that is ${m(`${a}${v} + ${b}`)}` : `${b} less than that is ${m(`${a}${v} - ${b}`)}`}. Setting it equal to ${c} gives ${m(right)}.`,
      steps: ["Translate the product first", "Then add or subtract the other amount", "Set equal to the total"], value: m(right) };
  },
},
{
  id: "H.lin1.tiered", skill: "H.lin1", fmt: "mcq", diffs: ["M"], tags: ["choose-equation", "context", "piecewise-rate"],
  gen(r) {
    const C = r.pick([["rent a moving truck", "hours"], ["rent a party tent", "days"], ["park in a downtown garage", "hours"], ["rent a kayak", "hours"], ["use a storage unit", "months"], ["rent a pressure washer", "days"]]);
    const k = r.int(2, 5), F = r.int(4, 40) * 5, p = r.int(3, 20) * 5, t = r.int(k + 2, k + 9), T = F + p * (t - k), v = r.pick(["t", "h", "n"]);
    if (F === p) return this.gen(r);
    const right = `${F} + ${p}(${v} - ${k}) = ${T}`;
    const w = [
      [`${F}(${v} - ${k}) + ${p}${v} = ${T}`, "attached the flat fee to the extra time"],
      [`${F} + ${p}${v} = ${T}`, "charged the extra rate for every unit, including the first ones"],
      [`${F} + ${p}(${k}${v}) = ${T}`, "multiplied the time by the included amount"],
      [`${F}(${k}${v}) + ${p}${v} = ${T}`, "multiplied the flat fee by the time"],
      [`${F} + ${p}(${v} + ${k}) = ${T}`, "added the included time instead of subtracting it"],
      [`${F}${v} + ${p}(${v} - ${k}) = ${T}`, "treated the flat fee as a per-unit rate"],
    ];
    // LHS = A*v + B for each distractor: drop ones whose solution matches the key's or an earlier distractor's (equivalent equations)
    const AB = [[F + p, -F * k], [p, F], [p * k, F], [F * k + p, 0], [p, F + p * k], [F + p, -p * k]], seen = [t];
    const w2 = w.filter((_, i) => { const s = (T - AB[i][1]) / AB[i][0]; if (seen.some((z) => Math.abs(z - s) < 1e-9)) return false; seen.push(s); return true; });
    if (w2.length < 3) return this.gen(r);
    w.length = 0; w.push(...w2);
    return { stem: `It costs ${money(F)} to ${C[0]} for the first ${k} ${C[1]}, plus ${money(p)} for each additional ${C[1].slice(0, -1)} after the first ${k}. The total cost to ${C[0]} for ${m(v)} ${C[1]}, where ${m(`${v} > ${k}`)}, was ${money(T)}. Which equation represents this situation?`,
      ...tmcq(m(right), w.map(([s, y]) => [m(s), y])),
      expl: `Only the ${C[1]} after the first ${k} cost extra: there are ${m(`${v} - ${k}`)} of them, costing ${m(`${p}(${v} - ${k})`)}. Add the flat ${money(F)}: ${m(right)}.`,
      steps: ["Count only the units past the included ones", "Add the flat fee once"], value: m(right) };
  },
},
{
  id: "H.lin1.expr-context", skill: "H.lin1", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["choose-expression", "context"],
  gen(r, d) {
    const v = r.pick(["x", "n", "w", "c"]);
    if (d === "E") {
      const it = r.pick([["pound of apples", "pounds of apples"], ["yard of fabric", "yards of fabric"], ["liter of juice", "liters of juice"], ["ticket", "tickets"], ["notebook", "notebooks"]]), p = r.int(2, 12);
      const w = [[`${p} + ${v}`, "added instead of multiplied"], [`\\frac{${p}}{${v}}`, "divided the price by the amount"], [`\\frac{${v}}{${p}}`, "divided the amount by the price"], [`${p + 1}${v}`, "slip: one too many"], [`${v} - ${p}`, "subtracted"]];
      return { stem: `One ${it[0]} costs ${money(p)}. At this rate, how many dollars will ${m(v)} ${it[1]} cost?`,
        ...tmcq(m(`${p}${v}`), w.map(([s, y]) => [m(s), y])), expl: `Each one costs ${p} dollars, so ${m(v)} of them cost ${m(`${p}${v}`)} dollars.`,
        steps: ["Cost = price per unit times number of units"], value: m(`${p}${v}`) };
    }
    if (d === "M") {
      const k = r.int(2, 15), shape = r.pick(["rectangular garden", "rectangular rug", "rectangular patio", "rectangular poster"]), longer = r.next() < 0.7;
      const right = longer ? `4${v} + ${2 * k}` : `4${v} - ${2 * k}`;
      const w = [[longer ? `2${v} + ${k}` : `2${v} - ${k}`, "added the length and width once (half the perimeter)"], [longer ? `${v}^2 + ${k}${v}` : `${v}^2 - ${k}${v}`, "found the area instead of the perimeter"],
        [longer ? `4${v} + ${k}` : `4${v} - ${k}`, "added the extra length only once"], [longer ? `${v}^2 + ${k}` : `${v}^2 - ${k}`, "multiplied the width by itself"], [`4${v}`, "forgot the difference between length and width"]];
      return { stem: `The width of a ${shape} is ${m(v)} feet. Its length is ${k} feet ${longer ? "more" : "less"} than its width. Which expression gives the perimeter, in feet, of the ${shape.split(" ")[1]} in terms of ${m(v)}?`,
        ...tmcq(m(right), w.map(([s, y]) => [m(s), y])), expl: `Length ${m(longer ? `${v} + ${k}` : `${v} - ${k}`)}; perimeter ${m(`2${v} + 2(${longer ? `${v} + ${k}` : `${v} - ${k}`})`)} = ${m(right)}.`,
        steps: ["Write the length in terms of the width", "Perimeter = 2(length) + 2(width)"], value: m(right) };
    }
    const N = r.int(5, 14), a = r.int(4, 12), b = r.int(2, a - 2);
    const C = r.pick([["tables at a banquet", "large centerpiece", "small centerpiece", "flowers"], ["booths at a craft fair", "large display", "small display", "lights"], ["shelves in a store", "tall shelf kit", "short shelf kit", "screws"], ["stations in a workshop", "type A kit", "type B kit", "batteries"]]);
    const right = `${a - b}${v} + ${b * N}`.replace(/^1(?=[a-z])/, "");
    const w = [[`${a}${v} + ${b}`, "added the second amount only once"], [`${a + b}${v}`, "used both amounts for every unit"], [`${a - b}${v}`.replace(/^1(?=[a-z])/, "") + "", "dropped the constant from the remaining units"], [`${a * N}${v} + ${b * N}`, "multiplied the first rate by the total too"], [`${a + b}${v} + ${b * N}`, "added the two rates instead of subtracting"], [`${a}${v} + ${b * N}`, "forgot to remove the x units from the second group"]];
    return { stem: `There are ${N} ${C[0]}. Each one gets either a ${C[1]}, which needs ${a} ${C[3]}, or a ${C[2]}, which needs ${b} ${C[3]}. If ${m(v)} of them get a ${C[1]} and the rest get a ${C[2]}, which expression gives the total number of ${C[3]} needed?`,
      ...tmcq(m(right), w.map(([s, y]) => [m(s), y])), expl: `${m(v)} units need ${m(`${a}${v}`)}; the other ${m(`${N} - ${v}`)} need ${m(`${b}(${N} - ${v})`)}. Total ${m(`${a}${v} + ${b * N} - ${b}${v}`)} = ${m(right)}.`,
      steps: ["Write the second group as total minus x", "Multiply each group by its amount and combine like terms"], value: m(right) };
  },
},
{
  id: "H.lin1.three-group", skill: "H.lin1", fmt: "mcq", diffs: ["H"], tags: ["choose-equation", "context", "count"],
  gen(r) {
    const C = r.pick([["a bakery bakes", "small", "medium", "large", "loaves of bread", "loaves"], ["a workshop builds", "2-shelf", "3-shelf", "5-shelf", "bookcases", "bookcases"], ["a garden center sells", "4-inch", "6-inch", "10-inch", "flowerpots", "pots"], ["a print shop prints", "5-page", "8-page", "12-page", "booklets", "booklets"]]);
    const k = r.int(2, 6), c3 = r.int(5, 30), n = r.int(3, 15), T = (k + 1) * n + c3;
    const [s1, s2, s3] = r.shuffle([C[1], C[2], C[3]]);
    const nums = (s) => +s.match(/\d+/)?.[0] || 0;
    const right = `${k + 1}n + ${c3} = ${T}`;
    const w = [[`${k}n + ${c3} = ${T}`, "left out the group counted by n itself"], [nums(s1) ? `${nums(s1)}(${k}n) + ${nums(s2)}n + ${nums(s3)}(${c3}) = ${T}` : `${k}n + n + ${c3}n = ${T}`, nums(s1) ? "multiplied by the sizes, which measure items, not counts" : "multiplied the fixed count by n"],
      [`${k}n + n + ${k}(${c3}) = ${T}`, "multiplied the fixed count too"], [`(${k} + 1)n = ${T}`, "left out the fixed group"], [`${k}n + ${c3}n = ${T}`, "multiplied the fixed count by n"], [`n + ${k} + ${c3} = ${T}`, `added ${k} instead of multiplying by it`]];
    return { stem: `On one day, ${C[0]} ${T} ${C[4]} in three sizes: ${s1}, ${s2}, and ${s3}. The number of ${s1} ${C[5]} is ${k} times the number ${m("n")} of ${s2} ${C[5]}, and the number of ${s3} ${C[5]} is ${c3}. Which equation represents this situation?`,
      ...tmcq(m(right), w.map(([s, y]) => [m(s), y])), expl: `Counts: ${m(`${k}n`)} + ${m("n")} + ${m(c3)} = ${T}, so ${m(right)}. The sizes describe the items; they are not counts.`,
      steps: ["Write each group's count in terms of n", "Add the counts and set equal to the total"], value: m(right) };
  },
},
{
  id: "H.lin1.equal-fracs", skill: "H.lin1", fmt: "mcq", diffs: ["H"], tags: ["structure", "expression-value"],
  gen(r) {
    const a = r.nonzero(-25, 25), [p, q] = r.sample([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13], 2).sort((x, y) => x - y), x = -a;   // (x + a)/p = (x + a)/q -> x + a = 0
    const e = lin(1, a);
    const mode = r.int(0, 2);
    if (mode < 2) {
      const ask = mode === 0 ? lin(1, -a) : lin(2, a), val = mode === 0 ? -2 * a : x * 2 + a;
      const w = [[0, "gave the value of the grouped expression itself"], [x, "gave x instead of the expression"], [-a + (mode ? 0 : -a) === val ? a : a, "used the constant with the wrong sign"], [q - p, "subtracted the denominators"], [p * q, "multiplied the denominators"], [-val, "sign error"]];
      return { stem: `If ${m(`\\frac{${e}}{${p}} = \\frac{${e}}{${q}}`)}, what is the value of ${m(ask)}?`, ...nmcq(val, w), value: val,
        expl: `Multiply both sides by ${p * q}: ${m(`${q}(${e}) = ${p}(${e})`)}, so ${m(`${q - p}(${e}) = 0`)} and ${m(`${e} = 0`)}. Then ${m(`x = ${x}`)} and ${m(`${ask} = ${val}`)}.`,
        steps: ["Clear the denominators", "Two different multiples of the same expression are equal only when it is 0", "Substitute"] };
    }
    const right = `${-r.int(1, 3)} \\text{ and } ${r.int(1, 3)}`;
    const lo = r.int(2, 6);
    const w = [[`${lo} \\text{ and } ${lo + r.int(2, 5)}`, `assumed ${e} is positive`], [`${-lo - 4} \\text{ and } ${-lo}`, `assumed ${e} is negative`], [`${p} \\text{ and } ${q}`, "used the denominators as bounds"], [`${q} \\text{ and } ${q + p}`, "added the denominators"]];
    return { stem: `If ${m(`\\frac{${e}}{${p}} = \\frac{${e}}{${q}}`)}, the value of ${m(e)} is between which of the following pairs of values?`,
      ...tmcq(m(right), w.map(([s, y]) => [m(s), y])),
      expl: `Multiply by ${p * q}: ${m(`${q}(${e}) = ${p}(${e})`)}, so ${m(`${q - p}(${e}) = 0`)} and ${m(`${e} = 0`)}, which lies between ${m(right)}.`,
      steps: ["Clear the denominators", "Conclude the expression equals 0", "Pick the interval containing 0"], value: m(right) };
  },
},
{
  id: "H.lin1.const-must", skill: "H.lin1", fmt: "mcq", diffs: ["H"], tags: ["no-solution", "parameters"],
  gen(r) {
    if (r.next() < 0.5) {   // x(r - c) + p = q x + s : exactly one solution -> r != c + q
      const c = r.int(2, 15), q = r.int(3, 25), p = r.int(1, 30), s = r.int(1, 40), bad = c + q;
      const opts = [bad - c - 1 > 0 ? c : c + 1, q, Math.max(1, c - 1), bad + 3, bad - q > 0 ? bad - q + 1 : 2, c + q - 1].filter((v) => v !== bad && v > 0);
      const w = [...new Set(opts)].map((v, i) => [v, ["confused r with the constant inside", "used the other coefficient alone", "gave a value that still gives one solution", "gave a value that still gives one solution", "subtracted instead of adding", "off by one"][i] || "a value that still gives one solution"]);
      return { stem: `${m(`x(r - ${c}) + ${p} = ${q}x + ${s}`)}<br>In the given equation, ${m("r")} is a positive integer. If the equation has exactly one solution, which of the following CANNOT be the value of ${m("r")}?`,
        ...nmcq(bad, w), value: bad,
        expl: `Exactly one solution needs different ${m("x")}-coefficients: ${m(`r - ${c} \\ne ${q}`)}, so ${m(`r \\ne ${bad}`)}. (When ${m(`r = ${bad}`)} the ${m("x")}-terms cancel and ${m(`${p} = ${s}`)} ${p === s ? "is always true" : "is false"}.)`,
        steps: ["One solution means the x-coefficients differ", "Solve r - c = q for the excluded value"] };
    }
    // a x + b = k(x + j), no solutions: k = a and kj != b (j != b/a). The key was "I and III only" in every item:
    // now 3 statements drawn from true and false pools (1-3 true), in random order.
    const a = r.int(2, 12), b = r.int(2, 15), f = ftex(fr(b, a));
    if (b % a === 0) return this.gen(r);   // keep b/a a fraction so "j = b" and "j = b/a" differ clearly
    const T = [[m(`k = ${a}`), "missed that the x-coefficients must be equal"], [m(`j \\ne ${f}`), "missed that the constants must differ"], [m(`kj \\ne ${b}`), "missed that the constants must differ"]];
    const F = [[m(`j = ${b}`), "matched the constants term by term"], [m(`k = ${b}`), "matched k to the constant term"], [m(`j = ${f}`), "made the constants equal (that gives infinitely many solutions)"], [m(`k \\ne ${a}`), "reversed the coefficient condition"], [m("j > 0"), "assumed j is positive"]];
    const nT = r.int(1, 3), pick = [...r.sample(T, nT).map((x) => [...x, true]), ...r.sample(F, 3 - nT).map((x) => [...x, false])];
    const st = r.sample(pick, 3), truth = st.map((x) => x[2]);
    const R = romanMcq(truth, st.map(([, why, t]) => (t ? ["-", why] : [why, "-"])));
    return { stem: `The equation ${m(`${a}x + ${b} = k(x + j)`)}, where ${m("k")} and ${m("j")} are constants, has no solutions. Which of the following must be true?${romanList(st.map((x) => x[0]))}`,
      ...R, expl: `${m("k(x + j) = kx + kj")}. No solutions means equal ${m("x")}-coefficients, ${m(`k = ${a}`)}, and different constants, ${m(`kj \\ne ${b}`)}, that is ${m(`j \\ne ${f}`)}. Any other value of ${m("j")}, positive or negative, works.`,
      steps: ["Distribute the right side", "Match x-coefficients, require different constants"] };
  },
},
{
  id: "H.lin1.polygon-fig", skill: "H.lin1", fmt: "mcq", diffs: ["E"], tags: ["choose-equation", "figure", "perimeter"],
  gen(r) {
    const n = r.int(3, 8), names = { 3: "equilateral triangle", 4: "square", 5: "regular pentagon", 6: "regular hexagon", 7: "regular heptagon", 8: "regular octagon" }, s = r.int(3, 20), P = n * s, v = r.pick(["s", "n", "x"]);
    const pts = Array.from({ length: n }, (_, i) => [Math.cos(Math.PI / 2 + (2 * Math.PI * i) / n + (n === 4 ? Math.PI / 4 : 0)), Math.sin(Math.PI / 2 + (2 * Math.PI * i) / n + (n === 4 ? Math.PI / 4 : 0))]);
    const Q = fit(pts, 240, 200, 36);
    const fig = svg(poly(Q) + polyLabels(Q, Array.from({ length: n }, (_, i) => [i, v])), 240, 200);
    const unit = r.pick(["inches", "feet", "centimeters", "meters"]);
    const w = [[`${P} = \\frac{${v}}{${n}}`, "divided instead of multiplied"], [`${P} = ${v} + ${n}`, "added the number of sides"], [`${P} = ${v} - ${n}`, "subtracted the number of sides"], [`${P} = ${n + 1}${v}`, "counted one side too many"], [`${n} = ${P}${v}`, "swapped the total and the count"]];
    return { passage: fig, stem: `The perimeter of the ${names[n]} shown is ${P} ${unit}, and each side has length ${m(v)} ${unit}. Which equation represents this situation?`,
      ...tmcq(m(`${P} = ${n}${v}`), w.map(([t, y]) => [m(t), y])), expl: `The figure has ${n} equal sides of length ${m(v)}, so the perimeter is ${m(`${n}${v}`)}: ${m(`${P} = ${n}${v}`)}.`,
      steps: ["Count the sides", "Perimeter = number of sides times side length"], value: m(`${P} = ${n}${v}`) };
  },
},
];

/* ======================================== H.B (H.linf) ======================================== */
function ctxInput(r, d) {
  const L = lc(r, d === "E" ? false : r.next() < 0.5), { C, k, b } = L;
  const x = r.int(2, C.dir < 0 ? Math.max(3, b / k - 1) : 20), y = L.f(x);
  const fv = C.fv;
  const stem = `The function ${m(`${fv}(x) = ${L.eqR}`)} gives ${C.what} ${m("x")} ${C.xw}. For what value of ${m("x")} is ${m(`${fv}(x) = ${y}`)}?`;
  return { L, x, y, stem, expl: `Set ${m(`${L.eqR} = ${y}`)}. Then ${m(`${C.dir < 0 ? "-" : ""}${k}x = ${y - b}`)}, so ${m(`x = ${x}`)}.`,
    w: [[(y - b) / k * C.dir * -1, "sign error when isolating x"], [(y + b) / k, "added the constant instead of subtracting"], [L.f(y) > -1e9 ? null : null, ""], [y, "gave the output, not the input"], [b + C.dir * k * y, "substituted the output for x"], [y / k, "ignored the starting value"], [x + 1, "slip: off by one"]] };
}
export const H4_LINF = [
sprOf("H.linf.evaluate", "H.linf.evaluate-spr", { diffs: ["E"], tags: ["evaluate"] }),
sprOf("H.linf.context", "H.linf.context-spr", { diffs: ["E"], tags: ["context", "evaluate"] }),
{
  id: "H.linf.ctx-input", skill: "H.linf", fmt: "mcq", diffs: ["E", "H"], tags: ["context", "input-for-output"],
  gen(r, d) {
    if (d === "H") {   // conversion-type model with a shifted input: y = a(x - h)/q + c
      const q = r.pick([2, 4, 5]), a = r.pick([3, 7, 9].filter((v) => gcd(v, q) === 1)), h = r.int(10, 60) * 5, c = r.int(5, 40), t = r.int(2, 30) * q, x = h + t, y = (a * t) / q + c;
      const U = r.pick([["a reading, in units, on an old pressure gauge", "the matching reading on a new gauge"], ["a sensor's raw output", "the calibrated value"], ["a temperature on a lab's custom scale", "the same temperature on a second scale"], ["a dial setting on a machine", "the machine's output rate"]]);
      const w = [[(q * (y - c)) / a, "forgot to add back the shift"], [(q * (y + c)) / a + h, "added the constant instead of subtracting"], [(a * (y - c)) / q + h, "multiplied by the reciprocal of the factor"], [y, "gave the output, not the input"], [h + y - c, "ignored the factor"], [(q * y) / a + h, "forgot to subtract the constant"], [(q * (y - c)) / a - h, "subtracted the shift"]].filter(([v]) => nice(v));
      return { stem: `The equation ${m(`y = \\frac{${a}(x - ${h})}{${q}} + ${c}`)} relates ${U[0]}, ${m("x")}, to ${U[1]}, ${m("y")}, for ${m(`x > ${h}`)}. If ${m(`y = ${y}`)}, what is the value of ${m("x")}?`,
        ...nmcq(x, w), value: x, expl: `${m(`${y} - ${c} = \\frac{${a}(x - ${h})}{${q}}`)}, so ${m(`x - ${h} = ${(q * (y - c)) / a}`)} and ${m(`x = ${x}`)}.`,
        steps: ["Undo the constant", "Undo the factor", "Undo the shift"] };
    }
    const Q = ctxInput(r, d);
    const cand = Q.w.filter((c) => c[0] != null && c[1] && nice(c[0]));   // no rounded repeating decimals (2.7917)
    return { stem: Q.stem, ...nmcq(Q.x, cand), value: Q.x, expl: Q.expl, steps: ["Set the function equal to the given output", "Solve for x"] };
  },
},
{
  id: "H.linf.ctx-input-spr", skill: "H.linf", fmt: "spr", diffs: ["E", "M"], tags: ["context", "input-for-output"],
  gen(r, d) {
    if (d === "M") {   // fundraiser profit p(x) = a x - c
      const a = r.int(2, 12), c = r.int(4, 40) * 10, n = r.int(30, 400), P = a * n - c;
      const S = r.pick([["a club", "school mugs"], ["a band", "T-shirts"], ["a team", "raffle tickets"], ["a student group", "plant kits"]]);
      return { stem: `${S[0].charAt(0).toUpperCase() + S[0].slice(1)} is selling ${S[1]} to raise money. The function ${m(`p(x) = ${a}x - ${c}`)} gives the profit, in dollars, from selling ${m("x")} ${S[1]}. How many ${S[1]} must be sold for a profit of ${money(P)}?`,
        accepted: [String(n)], value: n, expl: `${m(`${a}x - ${c} = ${P}`)}, so ${m(`${a}x = ${P + c}`)} and ${m(`x = ${n}`)}.`, steps: ["Set p(x) equal to the profit", "Solve for x"] };
    }
    const Q = ctxInput(r, d);
    return { stem: Q.stem, accepted: [String(Q.x)], value: Q.x, expl: Q.expl, steps: ["Set the function equal to the given output", "Solve for x"] };
  },
},
{
  id: "H.linf.ctx-structure", skill: "H.linf", fmt: "mcq", diffs: ["M"], tags: ["context", "interpret", "structure"],
  gen(r) {
    const mode = r.int(0, 2);
    if (mode === 2) {   // perimeter of rectangle with fixed width: f(x) = 2x + 2w
      const wd = r.int(4, 90), u = r.pick(["inches", "centimeters", "feet", "meters"]);
      const w = [[2, "gave the coefficient of x"], [2 * wd, "gave the constant term"], [4 * wd, "doubled the constant"], [wd * 2 + 2, "added the coefficient"], [wd / 2, "halved the width"]];
      return { stem: `${m(`f(x) = 2x + ${2 * wd}`)}<br>The function ${m("f")} gives the perimeter, in ${u}, of a rectangle that has a length of ${m("x")} ${u} and a fixed width. What is the width, in ${u}, of the rectangle?`,
        ...nmcq(wd, w), value: wd, expl: `Perimeter ${m(`= 2x + 2w`)}, so ${m(`2w = ${2 * wd}`)} and ${m(`w = ${wd}`)}.`, steps: ["Match f to 2(length) + 2(width)", "Solve for the width"] };
    }
    const L = lc(r, r.next() < 0.7), { C, k, b } = L, fv = C.fv;
    const askRate = mode === 0;
    const val = askRate ? k : b;
    const w = askRate ? [[b, "gave the starting amount"], [b / k, "divided the start by the rate"], [b - k, "subtracted the rate from the start"], [C.dir * -k, "kept the sign of the coefficient"], [k * 2, "slip: doubled"]].filter(([v]) => nice(v)) : [[k, "gave the rate"], [b - k, "gave the value after one unit"], [b + k, "added one unit"], [b / k, "divided the start by the rate"], [-b, "sign error"], [2 * b, "doubled the starting amount"]].filter(([v]) => nice(v));
    return { stem: `${m(`${fv}(x) = ${L.eq}`)}<br>The function ${m(fv)} models ${C.what} ${m("x")} ${C.xw}. According to the model, ${askRate ? C.rateQ : C.startQ}?`,
      ...nmcq(val, w), value: val, expl: askRate ? `The coefficient of ${m("x")} is the change per unit of ${m("x")}: ${C.dir < 0 ? "a decrease" : "an increase"} of ${k} each unit.` : `At ${m("x = 0")} the model gives ${m(`${fv}(0) = ${b}`)}, the starting value.`,
      steps: [askRate ? "The coefficient of x is the change per unit" : "Evaluate at x = 0"] };
  },
},
{
  id: "H.linf.ctx-meaning", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"], tags: ["context", "interpret", "intercept"],
  gen(r, d) {
    const L = lc(r, d === "M"), { C, k, b } = L, fv = C.fv, z = b / k;
    const which = d === "M" ? "x" : r.pick(["y", "slope"]);
    const s = { start: C.start(b), rate: C.rate(k), zero: C.zero ? C.zero(z) : null, swapZ: C.zero ? C.zero(k) : null,
      rateB: C.rate(b), startK: C.start(k), at1: C.at(2, b + 2 * C.dir * k) };
    const right = which === "x" ? s.zero : which === "y" ? s.start : s.rate;
    const pool = [[s.start, "described the y-intercept"], [s.rate, "described the slope"], [s.zero, "described the x-intercept"], [s.rateB, "used the constant as the rate"], [s.startK, "used the rate as the starting amount"], [s.swapZ, "used the rate as the x-intercept"], [s.at1, "described the value after two units"]]
      .filter(([t]) => t && t !== right);
    const ask = which === "x" ? `the ${m("x")}-coordinate of the ${m("x")}-intercept of the graph of ${m(`y = ${fv}(x)`)}` : which === "y" ? `the ${m("y")}-intercept of the graph of ${m(`y = ${fv}(x)`)}` : `the slope of the graph of ${m(`y = ${fv}(x)`)}`;
    return { stem: `The function ${m(`${fv}(x) = ${L.eq}`)} models ${C.what} ${m("x")} ${C.xw}. Which statement is the best interpretation of ${ask} in this context?`,
      ...tmcq(right, pool), expl: which === "x" ? `The ${m("x")}-intercept is where ${m(`${fv}(x) = 0`)}: ${m(`${b} - ${k}x = 0`)} gives ${m(`x = ${z}`)}, the time when the amount reaches 0.` : which === "y" ? `At ${m("x = 0")}, ${m(`${fv}(0) = ${b}`)}: the starting amount.` : `The slope ${m(C.dir * k)} is the change per unit of ${m("x")}.`,
      steps: ["Decide what x and the output measure", "Read the intercept/slope in those units"], value: right };
  },
},
{
  id: "H.linf.ctx-statement", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"], tags: ["context", "interpret", "function-notation"],
  gen(r, d) {
    const L = lc(r, d === "M"), { C, k, b } = L, fv = C.fv;
    const zero = d === "M" && C.zero && r.next() < 0.5;
    const x = zero ? b / k : r.int(2, C.dir < 0 ? Math.max(3, Math.floor(b / k) - 1) : 12), y = L.f(x);
    if (x === y) return this.gen(r, d);
    const right = zero ? C.zero(x) : C.at(x, y);
    const pool = [[C.at(y, x), "swapped input and output"], [C.zero ? C.zero(y) : null, "read the output as a time"], [C.rate(x), "read the input as the rate"], [C.start(y), "treated the output as the starting amount"], [C.at(x, b), "used the starting amount as the output"], [C.at(x + 1, y), "off by one unit"]]
      .filter(([t]) => t && t !== right);
    return { stem: `${m(`${fv}(x) = ${L.eq}`)}<br>The function ${m(fv)} gives ${C.what} ${m("x")} ${C.xw}. Which statement is the best interpretation of ${m(`${fv}(${x}) = ${y}`)} in this context?`,
      ...tmcq(right, pool), expl: `${m(`${fv}(${x}) = ${y}`)} means the input ${m(`x = ${x}`)} gives the output ${y}: ${right}`, steps: ["Input = x (time), output = f(x) (amount)"], value: right };
  },
},
{
  id: "H.linf.shift-int", skill: "H.linf", fmt: "mcq", diffs: ["M", "H"], tags: ["transformation", "intercept", "composition"],
  gen(r, d) {
    if (d === "M") {
      const k = r.int(2, 6), a = r.int(2, 15), b = r.nonzero(-20, 20), c = r.nonzero(-12, 12), val = k * b - c, fn = r.pick(["g", "f", "h"]);
      const w = [[b - c, "forgot to multiply the constant by the outside factor"], [k * b, "ignored the shift"], [k * b + c, "shifted the wrong way"], [b, "used the constant inside the parentheses"], [-c, "kept only the shift"], [k * (b - c), "shifted before multiplying"], [k * a - c, "used the x-coefficient as the intercept"], [a + b - c, "ignored the outside factor"]];
      return { stem: `${m(`${fn}(x) = ${k}(${lin(a, b)})`)}<br>What is the ${m("y")}-coordinate of the ${m("y")}-intercept of the graph of ${m(`y = ${fn}(x) ${sgn(-c)}`)} in the ${m("xy")}-plane?`,
        ...nmcq(val, w), value: val, expl: `${m(`${fn}(0) = ${k}(${b}) = ${k * b}`)}, so the new graph meets the ${m("y")}-axis at ${m(`${k * b} ${sgn(-c)} = ${val}`)}.`, steps: ["Evaluate g(0)", "Apply the vertical shift"] };
    }
    if (r.next() < 0.5) {   // h = f + g, x-intercept
      const q = r.pick([2, 3, 4, 5]), p1 = r.int(1, q - 1), p2 = q - p1 + q * r.int(0, 1);   // slopes p1/q + p2/q
      const sl = fr(p1 + p2, q), x0 = r.nonzero(-12, 12), cTot = -(sl[0] * x0) / sl[1];
      if (!Number.isInteger(cTot)) return this.gen(r, d);
      const c1 = r.nonzero(-30, 30), c2 = cTot - c1;
      if (c2 === 0) return this.gen(r, d);
      const w = [[-x0, "sign error"], [cTot, "gave the y-intercept"], [-cTot, "gave the y-intercept with the sign changed"], [-c1 * q / p1, "used f's intercept only"], [-c2 * q / p2, "used g's intercept only"], [-cTot * q / (p1 + p2) * q, "added the slopes' numerators only"]].filter(([v]) => nice(v));
      return { stem: `The functions ${m("f")} and ${m("g")} are defined by ${m(`f(x) = ${ftex(fr(p1, q)).replace(/^1$/, "")}x ${sgn(c1)}`)} and ${m(`g(x) = ${ftex(fr(p2, q))}x ${sgn(c2)}`)}. If ${m(`h(x) = f(x) + g(x)`)}, what is the ${m("x")}-coordinate of the ${m("x")}-intercept of the graph of ${m("y = h(x)")}?`,
        ...nmcq(x0, w), value: x0, expl: `${m(`h(x) = ${ftex(sl).replace(/^1$/, "").replace(/^-1$/, "-")}x ${sgn(cTot)}`)}. Setting ${m("h(x) = 0")} gives ${m(`x = ${x0}`)}.`, steps: ["Add the functions term by term", "Set h(x) = 0 and solve"] };
    }
    const s1 = r.nonzero(-6, 6), c = r.int(-8, 8), p5 = r.int(1, 9);
    const pc = r.nonzero(-20, 20), pAt = pc + s1 * (p5 - c);   // p(c) = pc, p(p5) = pAt, slope s1
    const s2 = r.nonzero(-9, 9), tc = r.nonzero(-20, 20), q6 = r.int(1, 9), tAt = tc + s2 * (q6 - c);
    if (c === p5 || c === q6 || s1 === s2) return this.gen(r, d);
    // integer traps only: a rounded repeating decimal (7.2222) is never an SAT choice
    const w = [[s1, "gave the slope of p"], [(tAt - tc) / (q6 - p5 || 1), "used the wrong run"], [-s2, "sign error"], [(tAt - tc) / q6, "assumed c = 0"], [tAt - tc, "forgot to divide by the run"], [q6 + c ? (tAt - tc) / (q6 + c) : 0.5, "subtracted c with the wrong sign"], [-s1, "negated the slope of p"]].filter(([v]) => Number.isInteger(v) && v !== s2);
    if (new Set(w.map(([v]) => v)).size < 3) return this.gen(r, d);
    return { stem: `For the linear function ${m("p")}, ${m(`p(c) = ${pc}`)}, where ${m("c")} is a constant, ${m(`p(${p5}) = ${pAt}`)}, and the slope of the graph of ${m("y = p(x)")} is ${m(s1)}. For the linear function ${m("t")}, ${m(`t(c) = ${tc}`)} and ${m(`t(${q6}) = ${tAt}`)}. What is the slope of the graph of ${m("y = t(x)")}?`,
      ...nmcq(s2, w), value: s2, expl: `From ${m("p")}: ${m(`\\frac{${pAt} - (${pc})}{${p5} - c} = ${s1}`)} gives ${m(`c = ${c}`)}. Then the slope of ${m("t")} is ${m(`\\frac{${tAt} - (${tc})}{${q6} - (${c})} = ${s2}`)}.`, steps: ["Use p to find c", "Use the two points of t to find its slope"] };
  },
},
{
  id: "H.linf.info-value", skill: "H.linf", fmt: "spr", diffs: ["M"], tags: ["slope", "intercept", "two-points"],
  gen(r) {
    if (r.next() < 0.5) {
      const b = r.int(-30, 40), mm = r.nonzero(-12, 12), x1 = r.int(0, 2), ask = r.pick(["m", "b"]);
      const val = ask === "m" ? mm : b;
      return { stem: `The function ${m("f")} is defined by ${m("f(x) = mx + b")}, where ${m("m")} and ${m("b")} are constants. If ${m(`f(${x1}) = ${mm * x1 + b}`)} and ${m(`f(${x1 + 1}) = ${mm * (x1 + 1) + b}`)}, what is the value of ${m(ask)}?`,
        accepted: [String(val)], value: val, expl: `The slope is ${m(`(${mm * (x1 + 1) + b}) - (${mm * x1 + b}) = ${mm}`)}; then ${m(`b = (${mm * x1 + b}) - (${mm})(${x1}) = ${b}`)}.`, steps: ["Slope = change in f over change in x", "Substitute one point to find b"] };
    }
    const mm = r.nonzero(-9, 9), x1 = r.int(2, 12), dx = r.int(1, 3), y1 = r.int(-20, 30), b = y1 - mm * x1, l = r.pick(["k", "p", "q"]);
    return { stem: `In the ${m("xy")}-plane, line ${m(l)} passes through the points ${m(`(${x1}, ${y1})`)} and ${m(`(${x1 + dx}, ${y1 + mm * dx})`)} and is defined by ${m("y = mx + b")}. What is the value of ${m("b")}?`,
      accepted: [String(b)], value: b, expl: `Slope ${m(`\\frac{${mm * dx}}{${dx}} = ${mm}`)}. Then ${m(`b = (${y1}) - (${mm})(${x1}) = ${b}`)}.`, steps: ["Find the slope", "Substitute a point to find b"] };
  },
},
{
  id: "H.linf.model-const", skill: "H.linf", fmt: "spr", diffs: ["M", "H"], tags: ["context", "model-create"],
  gen(r, d) {
    if (d === "M") {
      const L = lc(r), { C, k, b } = L, ask = r.pick(["a", "b"]);
      const val = ask === "a" ? b : C.dir * k;
      return { stem: `${C.start(b)} ${C.rate(k)} A model for ${C.what} ${m("x")} ${C.xw} has the form ${m("f(x) = a + bx")}, where ${m("a")} and ${m("b")} are constants. What is the value of ${m(ask)}?`,
        accepted: [String(val)], value: val, expl: `${m("a")} is the value at ${m("x = 0")} (${b}); ${m("b")} is the change per unit (${C.dir * k}).`, steps: ["a = starting value", "b = rate, with its sign"] };
    }
    const q = r.pick([2, 3, 4, 5, 6, 8]), x1 = r.int(100, 900) * 5, y1 = r.int(20, 400), t = r.int(5, 60) * q, x2 = x1 + t, y2 = y1 + t / q;
    const U = r.pick([["a delivery van's predicted fuel cost, in dollars,", "miles driven"], ["a machine's predicted output, in units,", "minutes of run time"], ["a crop's predicted height, in millimeters,", "hours of light"]]);
    return { stem: `The linear function ${m("f")} gives ${U[0]} for ${U[1]} ${m("x")}. According to the function, the predicted value is ${y1} when ${m(`x = ${num(x1)}`)} and ${y2} when ${m(`x = ${num(x2)}`)}. The equation ${m(`f(x) = \\frac{1}{${q}}(x - a) + ${y1}`)} defines ${m("f")}, where ${m("a")} is a constant. What is the value of ${m("a")}?`,
      accepted: [String(x1)], value: x1, expl: `The slope is ${m(`\\frac{${y2} - ${y1}}{${x2} - ${x1}} = \\frac{1}{${q}}`)}, and ${m(`f(a) = ${y1}`)}, so ${m("a")} is the ${m("x")}-value where the output is ${y1}: ${m(`a = ${x1}`)}.`, steps: ["Notice f(a) equals the constant term", "Match it to the given point"] };
  },
},
{
  id: "H.linf.shift-table", skill: "H.linf", fmt: "mcq", diffs: ["H"], tags: ["table", "transformation"],
  gen(r) {
    const q = r.pick([1, 2, 3, 4, 5]), p = r.nonzero(-6, 6) * (q === 1 ? 1 : 1), b = r.int(-20, 20), c = r.nonzero(-15, 15);
    if (gcd(Math.abs(p), q) !== 1) return this.gen(r);
    const xs = [0, 1, 2].map((i) => -q * r.int(3, 5) + i * q).map((x) => fr(x, 1));
    const x0 = r.int(-6, 2);
    const xv = [x0, x0 + 1, x0 + 2].map((i) => fr(i, q));   // x values spaced 1/q so outputs step by p/q*... keep integers: f(x) = (p*q? )
    const slope = fr(p * q, 1);        // slope p*q makes f(i/q) = p*i + b integer
    const fx = xv.map((x) => slope[0] * x[0] / x[1] + b);
    const hb = b + c;
    const right = `h(x) = ${lin(slope[0], hb)}`;
    const w = [[`h(x) = ${lin(slope[0], b - c)}`, "shifted in the wrong direction"], [`h(x) = ${lin(slope[0], b)}`, "found f instead of h"], [`h(x) = ${lin(slope[0], c)}`, "used the shift as the intercept"], [`h(x) = ${lin(slope[0] + c, b)}`, "added the shift to the slope"], [`h(x) = ${lin(-slope[0], hb)}`, "slope sign error"], [`h(x) = ${lin(fr(1, slope[0])[1] === 1 ? 1 : 1, hb)}`, "used slope 1"]].filter(([t]) => t !== right);
    const tbl = xyCols(xv.map(ftex), fx, "x", "f(x)");
    return { passage: tbl, stem: `For the linear function ${m("f")}, the table shows three values of ${m("x")} and their corresponding values of ${m("f(x)")}. If ${m(`h(x) = f(x) ${sgn(c)}`)}, which equation defines ${m("h")}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), expl: `Slope ${m(`\\frac{${fx[1] - fx[0]}}{${ftex(fr(1, q))}} = ${slope[0]}`)}; ${m(`f(x) = ${lin(slope[0], b)}`)}. Adding ${c} to every output: ${m(right)}.`,
      steps: ["Find the slope from two rows", "Find f's intercept", "Shift the intercept"], value: m(right) };
  },
},
{
  id: "H.linf.table-pick", skill: "H.linf", fmt: "mcq", diffs: ["E", "M"], tags: ["table", "evaluate"],
  gen(r, d) {
    const a = r.nonzero(-9, 12), b = r.int(-15, 20), f = r.pick(["f", "g", "h"]), st = d === "E" ? 1 : r.int(2, 4), x0 = d === "E" ? 0 : r.int(-2, 1) * st;
    const xs = [x0, x0 + st, x0 + 2 * st], ys = xs.map((x) => a * x + b);
    const tb = (yv, xv = xs) => xyCols(xv, yv, "x", `${f}(x)`);
    const right = tb(ys);
    const w = [[tb(xs.map((x) => b * x + a)), "swapped slope and intercept"], [tb(xs.map((x) => a * x - b)), "sign error on the constant"], [tb(xs.map((x) => a * (x + b))), "multiplied before adding"], [tb([ys[0], ys[0] + a, ys[0] + 2 * a]), `stepped by the slope even though x steps by ${st}`], [tb(xs.map((x) => -a * x + b)), "slope sign error"], [tb(ys.slice().reverse()), "listed the outputs in reverse"]].filter(([t]) => t !== right);
    return { stem: `${m(`${f}(x) = ${lin(a, b)}`)}<br>Which table gives three values of ${m("x")} and their corresponding values of ${m(`${f}(x)`)}?`,
      ...tmcq(right, w), expl: `Substitute each ${m("x")}: ${xs.map((x, i) => m(`${f}(${x}) = ${ys[i]}`)).join(", ")}.`, steps: ["Substitute each x into the rule", "Check every row"], value: right };
  },
},
{
  id: "H.linf.choose-easy", skill: "H.linf", fmt: "mcq", diffs: ["E"], tags: ["model-create", "context"],
  gen(r) {
    const C = r.pick([["A taxi ride costs", "plus", "per mile", "miles", "c"], ["A plumber charges", "for the visit plus", "per hour of work", "hours", "p"], ["A gym charges a joining fee of", "plus", "per month", "months", "g"], ["A printing shop charges a setup fee of", "plus", "per poster", "posters", "s"]]);
    const fee = r.int(2, 60), rate = r.int(2, 40);
    if (fee === rate) return this.gen(r);
    const fv = C[4], v = "x";
    const right = `${fv}(x) = ${rate}x + ${fee}`;
    const w = [[`${fv}(x) = ${fee}x + ${rate}`, "swapped the fee and the rate"], [`${fv}(x) = ${rate + fee}x`, "applied the fee to every unit"], [`${fv}(x) = ${rate}x - ${fee}`, "subtracted the fee"], [`${fv}(x) = ${rate}(x + ${fee})`, "added the fee before multiplying"], [`${fv}(x) = ${rate}x`, "left out the fee"]];
    return { stem: `${C[0]} ${money(fee)} ${C[1]} ${money(rate)} ${C[2]}. Which function gives the total cost ${m(`${fv}(x)`)}, in dollars, for ${m(v)} ${C[3]}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), expl: `The rate multiplies ${m("x")}; the one-time fee is added once: ${m(right)}.`, steps: ["Rate times units", "Add the fixed fee"], value: m(right) };
  },
},
sprOf("H.linf.shift-int", "H.linf.shift-int-spr", { diffs: ["M", "H"], tags: ["transformation", "intercept"] }),
];

/* ======================================== H.C (H.lin2) ======================================== */
const ITEMS2 = [
  ["sweaters", "shirts", "a clothing order", "costs", "dollars"], ["adult tickets", "child tickets", "a school play", "earned", "dollars"],
  ["large boxes", "small boxes", "a shipment", "weighs", "pounds"], ["bags of soil", "bags of compost", "a garden order", "weighs", "pounds"],
  ["hardcover books", "paperback books", "a library donation", "is worth", "dollars"], ["long songs", "short songs", "a playlist", "lasts", "minutes"],
];
export const H4_LIN2 = [
{
  id: "H.lin2.ctx-solve", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M"], tags: ["context", "substitute"],
  gen(r, d) {
    const I = r.pick(ITEMS2), a = r.int(d === "E" ? 5 : 12, d === "E" ? 40 : 95), b = r.int(d === "E" ? 3 : 7, d === "E" ? 25 : 60), x = r.int(2, 14), y = r.int(2, 14);
    if (a === b || x === y) return this.gen(r, d);   // x === y would make the key equal the given count
    const T = a * x + b * y, askX = r.next() < 0.5;
    const given = askX ? y : x, ans = askX ? x : y;
    const w = [[askX ? (T - a * y) / b : (T - b * x) / a, "substituted into the wrong term"], [askX ? (T - y) / a : (T - x) / b, "subtracted the count instead of its cost"], [askX ? T / a : T / b, "ignored the other term"], [askX ? (T - b * y) : T - a * x, "forgot to divide"], [given, "gave the known value"], [askX ? b * y : a * x, "gave the cost of the known items"], [askX ? (T + b * y) / a : (T + a * x) / b, "added the known cost instead of subtracting"]].filter(([v]) => Number.isFinite(v) && v > 0 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9);
    return { stem: `The equation ${m(`${a}x + ${b}y = ${T}`)} represents the number of ${I[0]}, ${m("x")}, and the number of ${I[1]}, ${m("y")}, in ${I[2]} that ${I[3]} a total of ${T} ${I[4]}. If there are ${given} ${askX ? I[1] : I[0]}, how many ${askX ? I[0] : I[1]} are there?`,
      ...nmcq(ans, w), value: ans, expl: `Substitute ${m(`${askX ? "y" : "x"} = ${given}`)}: ${m(askX ? `${a}x + ${b * y} = ${T}` : `${a * x} + ${b}y = ${T}`)}, so ${m(`${askX ? "x" : "y"} = ${ans}`)}.`,
      steps: ["Substitute the known count", "Solve for the other variable"] };
  },
},
{
  id: "H.lin2.ctx-solve-spr", skill: "H.lin2", fmt: "spr", diffs: ["E", "M"], tags: ["context", "substitute"],
  gen(r, d) {
    const I = r.pick(ITEMS2), a = r.int(d === "E" ? 5 : 12, d === "E" ? 40 : 95), b = r.int(d === "E" ? 3 : 7, d === "E" ? 25 : 60), x = r.int(2, 14), y = r.int(2, 14);
    if (a === b || x === y) return this.gen(r, d);   // x === y would make the key equal the given count
    const T = a * x + b * y, askX = r.next() < 0.5, given = askX ? y : x, ans = askX ? x : y;
    return { stem: `${m(`${a}x + ${b}y = ${T}`)}<br>The given equation relates the number of ${I[0]}, ${m("x")}, and the number of ${I[1]}, ${m("y")}, in ${I[2]} that ${I[3]} ${T} ${I[4]} in total. If there are ${given} ${askX ? I[1] : I[0]}, how many ${askX ? I[0] : I[1]} are there?`,
      accepted: [String(ans)], value: ans, expl: `Substitute ${given} and solve: ${m(`${askX ? "x" : "y"} = ${ans}`)}.`, steps: ["Substitute the known count", "Solve for the other variable"] };
  },
},
{
  id: "H.lin2.build-solve", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M"], tags: ["context", "build-equation"],
  gen(r, d) {
    if (d === "E") {
      if (r.next() < 0.5) {
        const parts = [r.int(10, 60), r.int(10, 60)], x = r.int(5, 80), T = parts[0] + parts[1] + x;
        const thing = r.pick([["grams of flour", "grams of sugar", "grams of oats", "a batter", "a total mass of", "grams"], ["milliliters of water", "milliliters of juice", "milliliters of syrup", "a drink", "a total volume of", "milliliters"], ["kilograms of sand", "kilograms of gravel", "kilograms of cement", "a concrete mix", "a total mass of", "kilograms"]]);
        return { stem: `A worker combines ${parts[0]} ${thing[0]}, ${parts[1]} ${thing[1]}, and ${m("x")} ${thing[2]} to make ${thing[3]} with ${thing[4]} ${T} ${thing[5]}. What is the value of ${m("x")}?`,
          ...nmcq(x, [[parts[0] + parts[1], "gave the sum of the known parts"], [T - parts[0], "subtracted only one part"], [T - parts[1], "subtracted only one part"], [T, "gave the total"], [T + parts[0] + parts[1], "added instead of subtracting"]]), value: x,
          expl: `${m(`${parts[0]} + ${parts[1]} + x = ${T}`)}, so ${m(`x = ${x}`)}.`, steps: ["Parts add up to the total", "Subtract the known parts"] };
      }
      const I = r.pick([["rabbit snails", "nerite snails"], ["roses", "tulips"], ["blue pens", "black pens"], ["bags of rice", "bags of beans"]]), a = r.int(3, 15), b = r.int(2, 12), x = r.int(2, 9), y = r.int(2, 9);
      if (a === b) return this.gen(r, d);
      const T = a * x + b * y;
      return { stem: `Mara spent ${money(T)} on ${I[0]} and ${I[1]}. Each of the ${I[0]} cost ${money(a)} and each of the ${I[1]} cost ${money(b)}. If she bought ${y} ${I[1]}, how many ${I[0]} did she buy?`,
        ...nmcq(x, [[(T - y) / a, "subtracted the count instead of the cost"], [T / a, "ignored the other item"], [(T - b * y), "forgot to divide by the price"], [(T - a * y) / b, "mixed up the prices"], [b * y, "gave the cost of the other item"], [(T + b * y) / a, "added the other cost instead of subtracting"]].filter(([v]) => v > 0 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9)), value: x,
        expl: `${m(`${a}x + ${b}(${y}) = ${T}`)}, so ${m(`${a}x = ${T - b * y}`)} and ${m(`x = ${x}`)}.`, steps: ["Write cost = price times count for each item", "Substitute the known count and solve"] };
    }
    const r1 = r.int(2, 9) * 25, r2 = r.int(2, 9) * 25, per = 30, h1 = r.int(1, 3), h2 = r.int(1, 6);
    if (r1 === r2) return this.gen(r, d);
    const T = 2 * r1 * h1 + 2 * r2 * h2;
    const A = r.pick([["swimming", "walking"], ["rowing", "jogging"], ["dancing", "cycling"]]);
    return { stem: `A fitness guide estimates that a person uses ${r1} calories for every ${per} minutes of ${A[0]} and ${r2} calories for every ${per} minutes of ${A[1]}. Someone has already spent ${h1} ${h1 === 1 ? "hour" : "hours"} ${A[0]}. Based on the guide, how many hours of ${A[1]} are needed to use a total of ${num(T)} calories from both activities?`,
      ...nmcq(h2, [[(T - r1 * h1) / (2 * r2), "used the half-hour rate for the first activity's hours"], [(T - 2 * r1 * h1) / r2, "treated the half-hour rate as hourly"], [T / (2 * r2), "ignored the time already spent"], [(T - 2 * r2 * h1) / (2 * r1), "swapped the activities"], [h2 * 2, "gave half-hours, not hours"], [(T - r1 * h1) / r2, "mixed hourly and half-hour rates"], [h2 + h1, "added the time already spent"]].filter(([v]) => v > 0 && Number.isFinite(v) && Math.abs(v * 4 - Math.round(v * 4)) < 1e-9), (v) => num(Math.round(v * 100) / 100)), value: h2,
      expl: `Per hour: ${2 * r1} and ${2 * r2} calories. ${m(`${2 * r1}(${h1}) + ${2 * r2}h = ${T}`)}, so ${m(`h = ${h2}`)}.`, steps: ["Convert each rate to calories per hour", "Write the total and solve for the hours"] };
  },
},
{
  id: "H.lin2.mixture", skill: "H.lin2", fmt: "spr", diffs: ["H"], tags: ["mixture", "percent"],
  gen(r) {
    const [p1, p3, p2] = r.sample([5, 10, 15, 20, 25, 30, 40, 50, 60], 3).sort((a, b) => a - b);   // p1 < p3 < p2: mix p1 and p2 to get p3
    const k1 = p3 - p1, k2 = p2 - p3, g = gcd(k1, k2), base = r.int(2, 12);
    const x = (k2 / g) * base, y = (k1 / g) * base;   // x of p1, y of p2
    if (x > 200 || y > 200) return this.gen(r);
    const askY = r.next() < 0.6, ans = askY ? y : x, given = askY ? x : y;
    if (r.next() < 0.5) return { stem: `${m(`${(p1 / 100).toFixed(2)}x + ${(p2 / 100).toFixed(2)}y = ${(p3 / 100).toFixed(2)}(x + y)`)}<br>The equation relates a volume ${m("x")}, in liters, of a ${p1}% salt solution and a volume ${m("y")}, in liters, of a ${p2}% salt solution that are combined to make a ${p3}% salt solution. According to the equation, how many liters of the ${askY ? p2 : p1}% solution should be combined with ${given} liters of the ${askY ? p1 : p2}% solution? (Assume the volumes add.)`,
      accepted: sprAccept(ans), value: ans, expl: `Substitute ${given} and solve: ${m(`${askY ? "y" : "x"} = ${ans}`)}.`, steps: ["Substitute the known volume", "Collect the unknown on one side"] };
    return { stem: `How many liters of a ${p2}% acid solution must be added to ${x} liters of a ${p1}% acid solution to make a ${p3}% acid solution? (Assume the volumes add.)`,
      accepted: sprAccept(y), value: y, expl: `Acid amounts: ${m(`${p1 / 100}(${x}) + ${p2 / 100}y = ${p3 / 100}(${x} + y)`)}, so ${m(`${(p2 - p3) / 100}y = ${((p3 - p1) * x) / 100}`)} and ${m(`y = ${y}`)}.`,
      steps: ["Write the amount of pure acid in each part", "Set equal to the acid in the mixture and solve"] };
  },
},
{
  id: "H.lin2.graph-eq", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["graph", "line-equation"],
  gen(r, d) {
    let p = r.nonzero(-4, 4), q = d === "E" ? 1 : r.pick([1, 2, 3, 4]); if (gcd(Math.abs(p), q) !== 1) q = 1;
    const b = r.int(-6, 6);
    const P1 = [0, b], P2 = [q * (b + p * 2 > 8 || b + p * 2 < -8 ? 1 : 2), b + p * (b + p * 2 > 8 || b + p * 2 < -8 ? 1 : 2)];
    const w0 = win([P1, P2, [-q * 2, b - 2 * p]], { pad: 1, min: 10 });
    const fig = plane({ ...w0, curves: [{ f: (x) => (p / q) * x + b }], pts: [] });
    if (d === "H") {   // graph of y = f(x) + c shown; find f
      const c = r.nonzero(-15, 15), fb = b - c;
      const right = `f(x) = ${slopeInt(p, q, fb, "").replace(/^ = /, "").replace(/^= /, "")}`;
      const mk = (bb, pp = p) => `f(x) = ${slopeInt(pp, q, bb, "").replace(/^ = /, "").replace(/^= /, "")}`;
      const w = [[mk(b + c), "shifted the wrong way"], [mk(b), "gave the equation of the graph itself"], [mk(-c), "used the shift as the intercept"], [mk(fb, -p), "slope sign error"], [mk(c), "used the shift with the wrong sign"]].filter(([t]) => t !== right);
      return { passage: fig, stem: `The graph of ${m(`y = f(x) ${sgn(c)}`)} is shown. Which equation defines the linear function ${m("f")}?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), expl: `The graph has slope ${m(ftx(p, q))} and ${m("y")}-intercept ${b}, so ${m(`f(x) ${sgn(c)} = ${slopeInt(p, q, b, "").replace(/^ = /, "").replace(/^= /, "")}`)}. Undo the shift (${c > 0 ? `subtract ${c}` : `add ${-c}`}): ${m(right)}.`,
        steps: ["Read slope and intercept of the graph", "Undo the shift"], value: m(right) };
    }
    const right = slopeInt(p, q, b);
    const w = [[slopeInt(-p, q, b), "slope sign error"], [slopeInt(q, p, b), "used run over rise"], [slopeInt(p, q, -b), "intercept sign error"], [slopeInt(b || 1, 1, p), "swapped slope and intercept"], [slopeInt(-q, p, b), "used the negative reciprocal"], [slopeInt(p, q, b + p), "read the intercept one unit off"]].filter(([t]) => t !== right);
    const ln = r.pick(["", "k", "p", "r", "\\ell"]);
    const stem = ln ? r.pick([`Line ${m(ln)} is shown in the ${m("xy")}-plane. Which equation defines line ${m(ln)}?`, `The graph of line ${m(ln)} is shown. What is an equation of line ${m(ln)}?`]) : r.pick([`Which equation represents the line shown in the ${m("xy")}-plane?`, `What is an equation of the line graphed in the ${m("xy")}-plane shown?`]);
    w.push([slopeInt(p, q, b - (b ? Math.sign(b) : 1) * r.int(1, 2)), "misread the y-intercept"], [slopeInt(2 * p, q, b), "counted the rise twice"]);
    return { passage: fig, stem, ...tmcq(m(right), w.filter(([t]) => t !== right).map(([t, y]) => [m(t), y])),
      expl: `The line crosses the ${m("y")}-axis at ${m(b)} and ${p < 0 ? "falls" : "rises"} ${Math.abs(p)} for every ${q} to the right, so ${m(right)}.`, steps: ["Read the y-intercept", "Count rise over run between two lattice points"], value: m(right) };
  },
},
{
  id: "H.lin2.graph-read", skill: "H.lin2", fmt: "mcq", diffs: ["E"], tags: ["graph", "intercept", "table"],
  gen(r) {
    const p = r.nonzero(-3, 3), b = r.nonzero(-6, 6);
    const w0 = win([[0, b], [2, b + 2 * p], [-2, b - 2 * p]], { pad: 1, min: 10 });
    const fig = plane({ ...w0, curves: [{ f: (x) => p * x + b }] });
    if (r.next() < 0.5) {
      const right = `(0, ${b})`;
      const xi = fr(-b, p);
      const w = [[`(${b}, 0)`, "swapped the coordinates"], [`(0, ${-b})`, "sign error"], [`(${ftex(xi)}, 0)`, "gave the x-intercept"], [`(0, 0)`, "chose the origin"], [`(0, ${p})`, "gave the slope"]].filter(([t]) => t !== right);
      return { passage: fig, stem: r.pick([`What is the ${m("y")}-intercept of the line graphed?`, `The line shown in the ${m("xy")}-plane crosses the ${m("y")}-axis at which point?`, `At what point does the graph shown intersect the ${m("y")}-axis?`]), ...tmcq(m(right), w.map(([t, y]) => [m(t), y])),
        expl: `The line crosses the ${m("y")}-axis at ${m(right)}.`, steps: ["Find where the line crosses the y-axis"], value: m(right) };
    }
    const xs = [0, 1, 2], ys = xs.map((x) => p * x + b);
    const right = xyCols(xs, ys);
    const w = [[xyCols(xs, xs.map((x) => -p * x + b)), "slope sign error"], [xyCols(xs, xs.map((x) => p * x - b)), "intercept sign error"], [xyCols(xs, [0, ys[1] - b, ys[2] - b]), "started at the origin"], [xyCols(xs, xs.map((x) => b * x + p)), "swapped slope and intercept"]].filter(([t]) => t !== right);
    return { passage: fig, stem: `The graph shows a linear relationship between ${m("x")} and ${m("y")}. Which table gives three values of ${m("x")} and their corresponding values of ${m("y")} for this relationship?`,
      ...tmcq(right, w), expl: `The line passes through ${m(`(0, ${b})`)}, ${m(`(1, ${ys[1]})`)} and ${m(`(2, ${ys[2]})`)}.`, steps: ["Read points on the line at x = 0, 1, 2"], value: right };
  },
},
{
  id: "H.lin2.eq-table", skill: "H.lin2", fmt: "mcq", diffs: ["E", "H"], tags: ["table", "equation"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(2, 80), b = r.int(1, 30), st = r.pick([1, 2, 5]), xs = [0, st, 2 * st];
      const right = xyCols(xs, xs.map((x) => a * x + b));
      const w = [[xyCols(xs, xs.map((x) => b * x + a)), "swapped the slope and the intercept"], [xyCols(xs, xs.map((x) => a * x)), "left out the constant"], [xyCols(xs, [b, b + a, b + 2 * a]), `stepped by ${a} although x steps by ${st}`], [xyCols(xs, xs.map((x) => a * x - b)), "subtracted the constant"]].filter(([t]) => t !== right);
      if (st === 1) w.push([xyCols(xs, xs.map((x) => (a + 1) * x + b)), "slip: wrong slope"]);
      return { stem: `${m(`y = ${lin(a, b)}`)}<br>Which table gives three values of ${m("x")} and their corresponding values of ${m("y")} for the given equation?`,
        ...tmcq(right, w), expl: `Substitute each ${m("x")}: ${xs.map((x) => m(`y = ${a * x + b}`)).join(", ")}.`, steps: ["Substitute each x", "Check every row"], value: right };
    }
    const A = r.int(2, 9), B = r.int(2, 9); if (gcd(A, B) !== 1) return this.gen(r, d);
    const k = r.int(1, 6), C = -A * B * k;      // A x - B y = C, x = 0 -> y = A k ; step x by B
    const xs = [0, B, 2 * B], ys = xs.map((x) => (A * x - C) / B);
    const right = xyTable(xs, ys);
    const w = [[xyTable(xs, ys.slice().reverse()), "outputs in reverse (negative slope)"], [xyTable(ys, xs), "swapped x and y"], [xyTable(ys, xs.slice().reverse()), "swapped x and y and reversed"], [xyTable(xs, ys.map((y) => -y)), "sign error"]];
    return { stem: `${m(`${A}x - ${B}y = ${C}`)}<br>For the given equation, which table gives three values of ${m("x")} and their corresponding values of ${m("y")}?`,
      ...tmcq(right, w), expl: `Solve for ${m("y")}: ${m(`y = ${ftx(A, B)}x + ${A * k}`)}. Then ${xs.map((x, i) => m(`(${x}, ${ys[i]})`)).join(", ")}.`, steps: ["Solve for y", "Substitute each x"], value: right };
  },
},
sprOf("H.lin2.slope-std", "H.lin2.slope-spr", { diffs: ["M", "H"], tags: ["slope"] }),
sprOf("H.lin2.point-on-line", "H.lin2.point-on-line-spr", { diffs: ["M", "H"], tags: ["point-on-line"] }),
sprOf("H.lin2.build-solve", "H.lin2.build-solve-spr", { diffs: ["E", "M"], tags: ["context", "build-equation"] }),
];

/* ======================================== H.D (H.sys) ======================================== */
function combo(r, d) {
  // Two equations whose sum or difference gives a multiple of the asked expression directly.
  for (let t = 0; t < 200; t++) {
    const x = r.int(-9, 12), y = r.int(-9, 12);
    if (d === "M") {   // a1 x + b1 y = c1, a2 x + b2 y = c2, (a1+a2, b1+b2) = k(p, q): ask p x + q y
      const p = r.int(1, 4), q = r.int(1, 4) * r.pick([1, -1]), k = r.int(2, 5);
      const a1 = r.int(1, k * p - 1), b1 = r.nonzero(-9, 9), a2 = k * p - a1, b2 = k * q - b1;
      if (!b2 || a1 * b2 === a2 * b1 || a1 === a2) continue;
      const sub = r.next() < 0.4;        // use difference instead
      const A2 = sub ? -a2 : a2, B2 = sub ? -b2 : b2;
      return { eqs: [[a1, b1, a1 * x + b1 * y], [A2, B2, A2 * x + B2 * y]], ask: lin2(p, q).replace(/^1x/, "x"), val: p * x + q * y, k, op: sub ? "Subtract the second equation from the first" : "Add the equations", x, y,
        w: [[k * (p * x + q * y), "stopped at the sum of the equations"], [x + y, "gave x + y"], [p * x - q * y, "sign error on y"], [(a1 * x + b1 * y) - (a2 * x + b2 * y), "subtracted instead of added"], [x, "gave x"], [y, "gave y"]] };
    }
    // H: grouped forms (x/2 + c(y - h) = s; x/3 - c(y - h) = t)
    const p = r.pick([2, 3, 4, 5]), q = r.pick([3, 5, 6, 7, 9].filter((v) => v !== p)), c = r.int(2, 9), h = r.int(-12, 12);
    const X = p * q * r.int(1, 6), Y = r.int(-8, 8) + h;
    const s1 = X / p + c * (Y - h), s2 = X / q - c * (Y - h);
    const askK = r.pick([2, 3, 6, 9].filter((v) => v !== p && v !== q));
    const val = askK * X;
    if (Math.abs(val) > 99999) continue;
    return { eqs: null, tex: [`\\frac{x}{${p}} + ${c}(${lin(1, -h, "y")}) = ${s1}`, `\\frac{x}{${q}} - ${c}(${lin(1, -h, "y")}) = ${s2}`], ask: `${askK}x`, val, x: X, y: Y,
      op: "Add the equations so the grouped y-terms cancel", w: [[X, "gave x, not the multiple asked for"], [s1 + s2, "added the right sides and stopped"], [askK * (s1 + s2), "multiplied the sum of the right sides"], [askK * Y, "used y"], [-val, "sign error"], [Y, "gave y"]] };
  }
  return null;
}
export const H4_SYS = [
sprOf("H.sys.solve", "H.sys.solve-spr", { diffs: ["E", "M"], tags: ["system"] }),
{
  id: "H.sys.combo", skill: "H.sys", fmt: "mcq", diffs: ["M", "H"], tags: ["system", "structure", "expression-value"],
  gen(r, d) {
    const Q = combo(r, d); if (!Q) return this.gen(r, d);
    const tx = Q.eqs ? Q.eqs.map(([a, b, c]) => `${lin2(a, b)} = ${c}`.replace(/^1x/, "x").replace(/^-1x/, "-x").replace(/([+-] )1y/, "$1y")) : Q.tex;
    return { stem: `${m(`\\begin{aligned} ${tx.join(" \\\\ ")} \\end{aligned}`)}<br>The solution to the given system of equations is ${m("(x, y)")}. What is the value of ${m(Q.ask)}?`,
      ...nmcq(Q.val, Q.w), value: Q.val, expl: `${Q.op}: this gives a multiple of ${m(Q.ask)} directly, so ${m(`${Q.ask} = ${Q.val}`)}. (Solving fully: ${m(`x = ${Q.x}`)}, ${m(`y = ${Q.y}`)}.)`,
      steps: ["Look for a sum or difference of the equations that matches the expression", "Divide by the common factor"] };
  },
},
{
  id: "H.sys.combo-spr", skill: "H.sys", fmt: "spr", diffs: ["M", "H"], tags: ["system", "structure", "expression-value"],
  gen(r, d) {
    const Q = combo(r, d); if (!Q || !sprAccept(Q.val)) return this.gen(r, d);
    const tx = Q.eqs ? Q.eqs.map(([a, b, c]) => `${lin2(a, b)} = ${c}`.replace(/^1x/, "x").replace(/^-1x/, "-x").replace(/([+-] )1y/, "$1y")) : Q.tex;
    return { stem: `${m(`\\begin{aligned} ${tx.join(" \\\\ ")} \\end{aligned}`)}<br>If ${m("(x, y)")} is the solution to the system of equations shown, what is the value of ${m(Q.ask)}?`,
      accepted: sprAccept(Q.val), value: Q.val, expl: `${Q.op}; then ${m(`${Q.ask} = ${Q.val}`)}.`, steps: ["Combine the equations to isolate the expression", "Divide by the common factor"] };
  },
},
{
  id: "H.sys.which-none", skill: "H.sys", fmt: "mcq", diffs: ["M", "H"], tags: ["system", "no-solution"],
  gen(r, d) {
    const sys = (e1, e2) => m(`\\begin{aligned} ${e1} \\\\ ${e2} \\end{aligned}`);
    if (d === "M") {
      const a = r.int(2, 18), b = r.int(-9, 9), b2 = b + r.nonzero(-12, 12), c = r.int(2, 9);
      const right = sys(`y = ${lin(a, b)}`, `y = ${lin(a, b2)}`);
      const w = [[sys(`y = ${lin(a, b)}`, `y = ${lin(a + 1, b)}`), "different slopes: one solution"], [sys(`y = ${lin(a, b)}`, `y = ${lin(a, b)}`.replace("y =", "2y =").replace(/= (.*)$/, (_, e) => `= ${lin(2 * a, 2 * b)}`)), "same line: infinitely many solutions"],
        [sys(`x = ${c}`, `y = ${c + 2}`), "a vertical and a horizontal line always meet"], [sys(`y = ${c}`, `y = ${lin(c, c)}`), "a horizontal line meets any line with nonzero slope"], [sys(`y = ${lin(a, b)}`, `y = ${lin(-a, b2)}`), "opposite slopes still intersect"]];
      return { stem: r.pick([`Which of the following systems of linear equations has no solution?`, `For which system of equations is there no ordered pair ${m("(x, y)")} that satisfies both equations?`, `The graphs of which system of linear equations never intersect in the ${m("xy")}-plane?`]), ...tmcq(right, w), value: right,
        expl: `Two lines have no common point when they are parallel and distinct: same slope (${a}), different ${m("y")}-intercepts.`, steps: ["Compare slopes", "Same slope + different intercept = no solution"] };
    }
    const A = r.int(2, 7), B = r.int(2, 7), C = r.nonzero(-12, 12), k = r.pick([2, 3, -2, -3]);
    const right = sys(`${lin2(A, -B)} = ${C}`, `${lin2(k * A, -k * B)} = ${k * C + r.nonzero(-5, 5) * (Math.abs(k))}`);
    const w = [[sys(`${lin2(A, -B)} = ${C}`, `${lin2(k * A, -k * B)} = ${k * C}`), "same line: infinitely many solutions"], [sys(`${lin2(A, -B)} = ${C}`, `${lin2(B, A)} = ${C}`), "different slopes: one solution"],
      [sys(`${lin2(A, -B)} = ${C}`, `${lin2(-A, B)} = ${-C}`), "the same line written with opposite signs"], [sys(`${lin2(A, -B)} = ${C}`, `${lin2(k * A, k * B)} = ${C}`), "only one coefficient scaled: one solution"]];
    return { stem: r.pick([`Which system of linear equations has no solution?`, `Which of the following systems has no solution ${m("(x, y)")}?`, `For which system is there no ordered pair ${m("(x, y)")} that satisfies both equations?`]), ...tmcq(right, w), value: right,
      expl: `In the correct system the left side of the second equation is ${k} times the first, but the right side is not ${k} times ${C}: parallel, distinct lines.`, steps: ["Check whether one left side is a multiple of the other", "If so, compare the right sides with the same multiple"] };
  },
},
{
  id: "H.sys.graph-param", skill: "H.sys", fmt: "mcq", diffs: ["H"], tags: ["system", "graph", "parameters"],
  gen(r) {
    const p = r.nonzero(-4, 4), q = r.pick([1, 2, 3]); if (gcd(Math.abs(p), q) !== 1) return this.gen(r);
    const b = r.nonzero(-5, 5) * q;   // y-intercept multiple of q -> x-intercept? keep lattice: line through (0,b) slope p/q
    const fig = plane({ ...win([[0, b], [q * 2, b + 2 * p], [-q * 2, b - 2 * p]], { pad: 1, min: 10 }), curves: [{ f: (x) => (p / q) * x + b }] });
    // line: p x - q y = -q b. k: s x + T y = t
    const T = r.pick([12, 18, 24, 30, 36, 48, 60]) * (r.next() < 0.5 ? 1 : -1), mult = -T / q, s = p * mult;     // s x + T y matches p x - q y times mult
    const none = r.next() < 0.5;
    if (none) {
      const w = [[-s, "slope sign error"], [p, "used the slope's numerator"], [T * p, "multiplied by the wrong coefficient"], [s / 2, "slip"], [-T / q * q, "copied the y-coefficient"]];
      return { passage: fig, stem: `The graph of line ${m("h")} is shown in the ${m("xy")}-plane. Line ${m("k")} (not shown) is defined by ${m(`sx ${sgn(T).replace(/(\d+)/, "$1y")} = t`)}, where ${m("s")} and ${m("t")} are constants. The system formed by lines ${m("h")} and ${m("k")} has no solution. Which of the following could be the value of ${m("s")}?`,
        ...nmcq(s, w), value: s, expl: `Line ${m("h")} has slope ${m(ftx(p, q))}. Line ${m("k")} has slope ${m(T < 0 ? `\\frac{s}{${-T}}` : `-\\frac{s}{${T}}`)}. No solution needs equal slopes: ${m(`${T < 0 ? `\\frac{s}{${-T}}` : `-\\frac{s}{${T}}`} = ${ftx(p, q)}`)}, so ${m(`s = ${s}`)} (with ${m("t")} chosen so the lines differ).`,
        steps: ["Read the slope of h", "Set the slopes equal and solve for s"] };
    }
    const tt = mult * -q * b;    // same line: s x + T y = t with t = mult * (-q b)
    const w = [[-tt, "sign error"], [b * T, "used the intercept times the y-coefficient with the wrong sign"], [s, "gave the x-coefficient"], [tt / 2, "slip"], [b, "gave the intercept"]].filter(([v]) => v !== tt);
    return { passage: fig, stem: `The graph of line ${m("h")} is shown. Line ${m("k")} is defined by ${m(`${s}x ${sgn(T).replace(/(\d+)/, "$1y")} = t`)}, where ${m("t")} is a constant. If the system formed by lines ${m("h")} and ${m("k")} has infinitely many solutions, what is the value of ${m("t")}?`,
      ...nmcq(tt, w), value: tt, expl: `Infinitely many solutions means ${m("k")} is the same line. The point ${m(`(0, ${b})`)} is on ${m("h")}, so ${m(`(${s})(0) + (${T})(${b}) = t`)} and ${m(`t = ${tt}`)}.`,
      steps: ["Same line means every point of h satisfies k", "Substitute the y-intercept of h"] };
  },
},
{
  id: "H.sys.verbal", skill: "H.sys", fmt: "mcq", diffs: ["M"], tags: ["system", "choose-system", "verbal"],
  gen(r) {
    const a = r.int(2, 15), k = r.int(2, 4), c = r.int(2, 12), more = r.next() < 0.5;
    const kw = ["", "", "twice", "three times", "four times"][k];
    const sys = (e1, e2) => m(`\\begin{aligned} ${e1} \\\\ ${e2} \\end{aligned}`);
    const e1 = `x + ${a} = ${k}y`, e2 = more ? `y = x + ${c}` : `y = x - ${c}`;
    const right = sys(e1, e2);
    const w = [[sys(`${k}(x + ${a}) = y`, e2), "applied the multiple to the wrong side"], [sys(e1, more ? `y = ${c} - x` : `y = ${c} - x`), "reversed the subtraction"], [sys(`${k}(x + ${a}) = y`, more ? `y = ${c} - x` : `y = ${c} - x`), "both relationships reversed"], [sys(e1, more ? `x = y + ${c}` : `x = y - ${c}`), "swapped which number is larger"], [sys(`x + ${a} = y + ${k}`, e2), `added ${k} instead of multiplying`]];
    return { stem: `The sum of a number ${m("x")} and ${a} is ${kw} as large as a number ${m("y")}. The number ${m("y")} is ${c} ${more ? "more" : "less"} than ${m("x")}. Which system of equations represents this situation?`,
      ...tmcq(right, w), value: right, expl: `"${kw} as large as y" is ${m(`${k}y`)}, so ${m(e1)}; "${c} ${more ? "more" : "less"} than x" is ${m(e2.slice(4))}.`, steps: ["Translate each sentence", "Check which side the multiple belongs on"] };
  },
},
{
  id: "H.sys.alloy", skill: "H.sys", fmt: "mcq", diffs: ["H"], tags: ["system", "mixture", "percent"],
  gen(r) {
    const [p1, p, p2] = r.sample([10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90], 3).sort((a, b) => a - b);
    const tot = r.pick([20, 40, 50, 60, 80, 100, 120]);
    const m2 = (tot * (p - p1)) / (p2 - p1), m1 = tot - m2;
    if (!Number.isInteger(m2 * 10) || m1 <= 0) return this.gen(r);
    const metal = r.pick(["copper", "nickel", "zinc", "tin"]);
    const ask = r.pick(["metal2", "mass2", "mass1"]);
    const val = ask === "metal2" ? (m2 * p2) / 100 : ask === "mass2" ? m2 : m1;
    if (!Number.isInteger(val * 10)) return this.gen(r);
    const f1 = (v) => v.toFixed(1);
    const w = [[(m1 * p1) / 100, "gave the metal in the first piece"], [m2, "gave the mass of the piece, not the metal"], [(tot * p) / 100, "gave the metal in the whole sample"], [m1, "mixed up the pieces"], [(m2 * p) / 100, "used the overall percent"], [(m1 * p2) / 100, "applied the second percent to the first piece"], [(tot * p2) / 100, "applied the second percent to the whole sample"], [tot / 2, "assumed equal pieces"]].filter(([v]) => Number.isInteger(v * 10));
    const askTxt = ask === "metal2" ? `What was the mass, in grams, of the ${metal} in the second piece?` : ask === "mass2" ? "What was the mass, in grams, of the second piece?" : "What was the mass, in grams, of the first piece?";
    return { stem: `${tot === 80 ? "An" : "A"} ${f1(tot)}-gram sample of an alloy is ${f1(p)}% ${metal} by mass. It was made by melting together two pieces of other alloys: the first piece was ${f1(p1)}% ${metal} by mass and the second was ${f1(p2)}% ${metal} by mass. ${askTxt}`,
      ...nmcq(val, w, f1), value: val, expl: `Let ${m("a")} and ${m("b")} be the masses: ${m(`a + b = ${tot}`)} and ${m(`${p1 / 100}a + ${p2 / 100}b = ${(tot * p) / 100}`)}. So ${m(`b = ${m2}`)}, ${m(`a = ${m1}`)}; ${ask === "metal2" ? `${metal} in the second piece ${m(`= ${p2 / 100}(${m2}) = ${f1(val)}`)}` : `answer ${f1(val)}`}.`,
      steps: ["Write a total-mass equation and a metal-mass equation", "Solve the system", "Answer the question asked"] };
  },
},
];

/* ======================================== H.E (H.ineq) ======================================== */
const BUY2 = [["notebooks", "pens", "n", "p"], ["bags of chips", "bottles of juice", "c", "j"], ["containers", "rolls of tape", "c", "t"], ["plants", "pots", "p", "q"], ["bus tickets", "train tickets", "b", "t"]];
export const H4_INEQ = [
{
  id: "H.ineq.table-choice", skill: "H.ineq", fmt: "mcq", diffs: ["M", "H"], tags: ["inequality", "table", "solutions"],
  gen(r, d) {
    const a = r.int(2, d === "H" ? 15 : 9), b = r.int(-20, 12), gt = r.next() < 0.6, xs = [r.int(1, 3), r.int(4, 6), r.int(7, 9)];
    const ok = (x, y) => (gt ? y > a * x + b : y < a * x + b);
    const line = xs.map((x) => a * x + b);
    const good = line.map((y) => y + (gt ? r.int(1, 5) : -r.int(1, 5)));
    const tables = [good];
    // wrong tables: one row on the boundary or the wrong side
    for (let i = 0; i < 6 && tables.length < 6; i++) {
      const t = good.slice(), j = i % 3;
      t[j] = i < 3 ? line[j] : line[j] + (gt ? -r.int(1, 5) : r.int(1, 5));
      if (!tables.some((u) => u.join() === t.join())) tables.push(t);
    }
    const right = xyCols(xs, tables[0]);
    const w = tables.slice(1).map((t, i) => [xyCols(xs, t), t.some((y, j) => y === line[j]) ? "a row sits on the boundary line (strict inequality)" : "one row is on the wrong side of the line"]);
    return { stem: `${m(`y ${gt ? ">" : "<"} ${lin(a, b)}`)}<br>For which of the following tables are all the values of ${m("x")} and their corresponding values of ${m("y")} solutions to the given inequality?`,
      ...tmcq(right, w), value: right, expl: `Check every row: the boundary values are ${xs.map((x, i) => m(`${a}(${x}) ${sgn(b)} = ${line[i]}`)).join(", ")}; every ${m("y")} must be ${gt ? "greater" : "less"} than these, strictly.`,
      steps: ["Compute the boundary value for each x", "Every row must satisfy the strict inequality"] };
  },
},
{
  id: "H.ineq.two-var", skill: "H.ineq", fmt: "mcq", diffs: ["E", "M"], tags: ["inequality", "create", "context"],
  gen(r, d) {
    if (d === "E" && r.next() < 0.4) {
      const n = r.int(8, 40), I = r.pick([["A repair service can visit at most", "places per day", "houses", "shops", "h", "s"], ["A ferry can carry at most", "vehicles per trip", "cars", "trucks", "c", "t"], ["A bakery can bake at most", "items per hour", "loaves", "pies", "l", "p"]]);
      const right = `${I[4]} + ${I[5]} \\le ${n}`;
      const w = [[`${I[4]} + ${I[5]} \\ge ${n}`, "reversed 'at most'"], [`${I[4]} - ${I[5]} \\le ${n}`, "subtracted the counts"], [`${I[4]} - ${I[5]} \\ge ${n}`, "subtracted and reversed"], [`${I[4]}${I[5]} \\le ${n}`, "multiplied the counts"]];
      return { stem: `${I[0]} ${n} ${I[1]}. Which inequality represents this situation, where ${m(I[4])} is the number of ${I[2]} and ${m(I[5])} is the number of ${I[3]}?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])),
        value: m(right), expl: `The total ${m(`${I[4]} + ${I[5]}`)} can be at most ${n}: ${m(right)}.`, steps: ["Add the two counts", "'At most' means less than or equal to"] };
    }
    const B = r.pick(BUY2), p1 = r.int(105, 480) / 100, p2 = r.int(105, 480) / 100, M = r.int(10, 60), atLeast = d === "M" && r.next() < 0.5;
    if (Math.abs(p1 - p2) < 0.1) return this.gen(r, d);
    const f = (x) => x.toFixed(2), op = atLeast ? "\\ge" : "\\le", nop = atLeast ? "\\le" : "\\ge";
    const right = `${f(p1)}${B[2]} + ${f(p2)}${B[3]} ${op} ${M}`;
    const w = [[`${f(p1)}${B[2]} + ${f(p2)}${B[3]} ${nop} ${M}`, "reversed the inequality"], [`${f(p2)}${B[2]} + ${f(p1)}${B[3]} ${op} ${M}`, "swapped the prices"], [`${f(p2)}${B[2]} + ${f(p1)}${B[3]} ${nop} ${M}`, "swapped prices and reversed"], [`${f(p1 + p2)}(${B[2]} + ${B[3]}) ${op} ${M}`, "charged both prices for every item"]];
    const want = atLeast ? `wants to spend at least ${money(M)} to get a store reward` : `has ${money(M)} to spend`;
    return { stem: `Ana is buying ${B[0]} and ${B[1]}. Each of the ${B[0]} costs ${money(p1)} and each of the ${B[1]} costs ${money(p2)}. She ${want}. Which inequality represents the possible numbers of ${B[0]}, ${m(B[2])}, and ${B[1]}, ${m(B[3])}, she can buy?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Total cost ${m(`${f(p1)}${B[2]} + ${f(p2)}${B[3]}`)} must be ${atLeast ? "at least" : "at most"} ${M}: ${m(right)}.`, steps: ["Price times count for each item", atLeast ? "'At least' is greater than or equal to" : "Spending cannot exceed the budget"] };
  },
},
{
  id: "H.ineq.point-sys", skill: "H.ineq", fmt: "mcq", diffs: ["E", "M"], tags: ["inequality", "system", "point"],
  gen(r, d) {
    if (d === "E") {
      const x = r.nonzero(-12, 12), y = r.nonzero(-12, 12);
      const sys = (sx, sy) => m(`\\begin{aligned} x ${sx} 0 \\\\ y ${sy} 0 \\end{aligned}`);
      const right = sys(x > 0 ? ">" : "<", y > 0 ? ">" : "<");
      const w = [[">", ">"], [">", "<"], ["<", ">"], ["<", "<"]].map(([a, b]) => [sys(a, b), "checked the sign of one coordinate wrong"]).filter(([t]) => t !== right);
      return { stem: `The point ${m(`(${x}, ${y})`)} in the ${m("xy")}-plane is a solution to which of the following systems of inequalities?`, ...tmcq(right, w), value: right,
        expl: `${m(`x = ${x}`)} is ${x > 0 ? "positive" : "negative"} and ${m(`y = ${y}`)} is ${y > 0 ? "positive" : "negative"}.`, steps: ["Check the sign of each coordinate"] };
    }
    const lo = r.int(2, 20), a = r.int(2, 6), c = r.int(10, 40), Y = lo + r.int(10, 40);
    // y > lo and a x + y < c with y = Y  ->  x < (c - Y)/a
    const bound = (c - Y) / a;
    const okv = Math.floor(bound - 1e-9) - r.int(0, 4);
    const w = [[Math.ceil(bound + 1e-9) + r.int(0, 3), "reversed the inequality when solving"], [-okv, "sign error"], [Math.abs(okv) + 2 + Math.ceil(Math.abs(bound)), "ignored the second inequality"], [Math.round(Math.abs(bound)) + 5, "used the first inequality only"], [Math.ceil((c + Y) / a), "added y instead of subtracting"], [Math.ceil(Math.abs(bound)) + 1, "dropped the negative sign"]].filter(([v]) => !(a * v + Y < c));
    return { stem: `${m(`\\begin{aligned} y &> ${lo} \\\\ ${a}x + y &< ${c} \\end{aligned}`)}<br>The point ${m(`(x, ${Y})`)} is a solution to the system of inequalities in the ${m("xy")}-plane. Which of the following could be the value of ${m("x")}?`,
      ...nmcq(okv, w), value: okv, expl: `${m(`${Y} > ${lo}`)} holds. Then ${m(`${a}x + ${Y} < ${c}`)} gives ${m(`x < ${ftex(fr(c - Y, a))}`)}; only ${okv} works.`, steps: ["Substitute y", "Solve the remaining inequality for x"] };
  },
},
{
  id: "H.ineq.difference", skill: "H.ineq", fmt: "mcq", diffs: ["E"], tags: ["inequality", "context"],
  gen(r) {
    const C = r.pick([
      ["An essay for a contest can have no more than", "words", "already has", "what is the greatest number of additional words that can be added", false],
      ["To earn a badge, a volunteer needs at least", "hours of service", "has already served", "what is the least number of additional hours needed", true],
      ["A pilot needs at least", "hours of flight time for a license", "has logged", "what is the least number of additional hours of flight time needed", true],
      ["A data plan allows at most", "megabytes each month", "has already used", "what is the greatest number of additional megabytes that can be used this month", false],
      ["A fundraiser needs at least", "dollars in donations", "has collected", "what is the least amount of additional money, in dollars, needed", true]]);
    const G = r.int(40, 9000), H0 = r.int(Math.floor(G * 0.2), Math.floor(G * 0.95)), val = G - H0;
    return { stem: `${C[0]} ${num(G)} ${C[1]}. If ${C[4] ? "the person" : "the user"} ${C[2]} ${num(H0)}, ${C[3]}?`.replace("If the person has logged", "If a pilot has logged").replace("If the person has already served", "If a volunteer has already served").replace("If the person has collected", "If the fundraiser has collected").replace("If the user already has", "If an essay already has").replace("If the user has already used", "If a customer has already used"),
      ...nmcq(val, [[H0, "gave the amount already done"], [G, "gave the goal"], [G + H0, "added instead of subtracting"], [val + 1, "added one for 'at least'"], [val - 1, "subtracted one for 'at most'"]], (v) => num(v)), value: val,
      expl: `${m(`${H0} + x ${C[4] ? "\\ge" : "\\le"} ${G}`)}, so ${m(`x ${C[4] ? "\\ge" : "\\le"} ${val}`)}.`, steps: ["Write current + additional against the limit", "Subtract"] };
  },
},
{
  id: "H.ineq.graph-point", skill: "H.ineq", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["inequality", "graph"],
  gen(r, d) {
    if (d === "H") {   // horizontal boundary y = -c dashed, shaded above; inequality r y < k -> r negative
      const c = r.int(2, 6) * (r.next() < 0.5 ? 1 : -1), k = r.int(2, 12) * c, rr = -k / c;   // r*y < k, r<0 -> y > k/r = -c? choose: boundary y = k/rr
      const yb = k / rr, above = rr < 0;
      const fig = plane({ ...win([[0, yb], [3, yb], [-3, yb]], { pad: 2, min: 10 }), curves: [{ f: () => yb, dash: true }], shade: [{ f: () => yb, side: above ? "above" : "below" }] });
      const w = [[-rr, "assumed dividing keeps the direction"], [yb, "gave the boundary value"], [-yb, "used the boundary with the wrong sign"], [k, "gave the constant"], [rr * 2, "slip"]];
      return { passage: fig, stem: `The shaded region shown represents the solutions to the inequality ${m(`ry < ${k}`)}, where ${m("r")} is a constant. What is the value of ${m("r")}?`,
        ...nmcq(rr, w), value: rr, expl: `The boundary is ${m(`y = ${yb}`)} and the shading is ${above ? "above" : "below"} it, so the solutions are ${m(`y ${above ? ">" : "<"} ${yb}`)}. From ${m(`ry < ${k}`)}, dividing by ${m("r")} must give ${m(`y ${above ? ">" : "<"} ${k}/r`)}, ${above ? "which flips the sign, so r is negative" : "so r is positive"}: ${m(`\\frac{${k}}{r} = ${yb}`)} gives ${m(`r = ${rr}`)}.`,
        steps: ["Read the boundary and the shaded side", "Match k/r to the boundary and the direction to the sign of r"] };
    }
    const p = r.nonzero(-4, 4), b = r.int(-5, 5), above = r.next() < 0.5, dash = r.next() < 0.5;
    const f = (x) => p * x + b, wn = win([[0, b], [2, f(2)], [-2, f(-2)]], { pad: 1, min: 12 });
    const fig = plane({ ...wn, curves: [{ f, dash }], shade: [{ f, side: above ? "above" : "below" }] });
    const ins = (x, y) => (above ? y > f(x) : y < f(x));
    const cands = [];
    for (let i = 0; i < 80 && cands.length < 12; i++) { const x = r.int(wn.xmin + 1, wn.xmax - 1), y = r.int(wn.ymin + 1, wn.ymax - 1); if (y !== f(x)) cands.push([x, y]); }
    const good = cands.filter(([x, y]) => ins(x, y) && Math.abs(y - f(x)) >= 2), bad = cands.filter(([x, y]) => !ins(x, y) && Math.abs(y - f(x)) >= 1);
    if (!good.length || bad.length < 3) return this.gen(r, d);
    const g = good[0], right = `(${g[0]}, ${g[1]})`;
    const w = bad.map(([x, y]) => [`(${x}, ${y})`, "a point on the unshaded side"]);
    if (dash && d === "M") { for (let x = wn.xmin + 1; x < wn.xmax; x++) if (Number.isInteger(f(x)) && f(x) > wn.ymin && f(x) < wn.ymax) { w.unshift([`(${x}, ${f(x)})`, "a point on the dashed boundary is not a solution"]); break; } }
    return { passage: fig, stem: r.pick([`The shaded region shown represents the solutions to an inequality. Which ordered pair ${m("(x, y)")} is a solution to this inequality?`, `The solutions to an inequality are shown by the shaded region${dash ? " (the dashed line is not included)" : " and its boundary line"}. Which point is a solution to the inequality?`, `Which of the following points ${m("(x, y)")} satisfies the inequality whose solutions are shaded in the ${m("xy")}-plane shown?`]),
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Plot each point: only ${m(right)} lies in the shaded region${dash ? " (points on the dashed line are not included)" : ""}.`, steps: ["Locate each point on the grid", "Keep the one inside the shaded region"] };
  },
},
{
  id: "H.ineq.range-total", skill: "H.ineq", fmt: "mcq", diffs: ["E", "M"], tags: ["inequality", "range", "context"],
  gen(r, d) {
    if (d === "E" && r.next() < 0.5) {
      const C = r.pick([["A normal body temperature for an adult is between", "degrees Fahrenheit", "temperature", 970, 985], ["A healthy body temperature for a pet rabbit is between", "degrees Fahrenheit", "temperature", 1010, 1025], ["A pool's water is considered comfortable between", "degrees Fahrenheit", "water temperature", 780, 800], ["A greenhouse is kept between", "degrees Celsius", "temperature reading", 210, 230]]);
      const lo = r.int(C[3], C[4]) / 10, hi = lo + r.int(8, 20) / 10;
      const inside = +(lo + r.int(1, Math.round((hi - lo) * 10) - 1) / 10).toFixed(1);
      const w = [[+(lo - r.int(1, 9) / 10).toFixed(1), "just below the range"], [+(hi + r.int(1, 9) / 10).toFixed(1), "just above the range"], [+(lo - 1 - r.int(0, 9) / 10).toFixed(1), "below the range"], [+(hi + 1 + r.int(0, 9) / 10).toFixed(1), "above the range"]];
      return { stem: `${C[0]} ${lo.toFixed(1)} and ${hi.toFixed(1)} ${C[1]}, inclusive. Which of the following ${C[2]}s is in this range?`, ...nmcq(inside, w, (v) => v.toFixed(1)), value: inside,
        expl: `Only ${inside.toFixed(1)} lies between ${lo.toFixed(1)} and ${hi.toFixed(1)}.`, steps: ["Compare each choice with both bounds"] };
    }
    const lo = r.int(10, 60), hi = lo + r.int(3, 15), n = r.int(3, 8);
    const C = r.pick([["Each tray of cookies holds", "cookies", "trays"], ["Each crate holds", "apples", "crates"], ["Each box of tiles contains", "tiles", "boxes"], ["Each bundle has", "sheets of paper", "bundles"]]);
    const ok = r.int(n * lo + 1, n * hi - 1);
    const w = [[n * lo - r.int(1, n * 2), "below the least possible total"], [n * hi + r.int(1, n * 2), "above the greatest possible total"], [lo + hi, "added the bounds"], [n * lo - n * 3 - 1, "used too small a total"], [n * hi + n * 3 + 1, "used too large a total"]];
    return { stem: `${C[0]} at least ${lo} ${C[1]} but no more than ${hi}. Which of the following could be the total number of ${C[1]} in ${n} ${C[2]}?`, ...nmcq(ok, w), value: ok,
      expl: `The total is between ${m(`${n}(${lo}) = ${n * lo}`)} and ${m(`${n}(${hi}) = ${n * hi}`)}; only ${ok} fits.`, steps: ["Multiply both bounds by the number of containers", "Pick the total inside the range"] };
  },
},
{
  id: "H.ineq.verbal", skill: "H.ineq", fmt: "mcq", diffs: ["M", "H"], tags: ["inequality", "create", "verbal"],
  gen(r, d) {
    if (d === "M") {
      const a = r.int(2, 9), b = r.int(2, 20), minW = r.next() < 0.5, v = r.pick(["n", "k", "t"]);
      const op = minW ? "\\ge" : "\\le", nop = minW ? "\\le" : "\\ge";
      const right = `x ${op} ${a}${v} - ${b}`;
      const w = [[`x ${nop} ${a}${v} - ${b}`, `read 'the ${minW ? "minimum" : "maximum"}' as the wrong direction`], [`x ${op} ${b} - ${a}${v}`, "reversed the subtraction"], [`x ${nop} ${b} - ${a}${v}`, "reversed both"], [`x ${op} ${a}(${v} - ${b})`, "subtracted before multiplying"]];
      return { stem: `The ${minW ? "least" : "greatest"} possible value of ${m("x")} is ${b} less than ${a} times a number ${m(v)}. Which inequality gives the possible values of ${m("x")}?`, ...tmcq(m(right), w.map(([t, y]) => [m(t), y])),
        value: m(right), expl: `"${b} less than ${a} times ${v}" is ${m(`${a}${v} - ${b}`)}. ${minW ? "Least value means x is at least that" : "Greatest value means x is at most that"}: ${m(right)}.`, steps: ["Translate the expression", "Least possible = at least; greatest possible = at most"] };
    }
    const k = r.int(3, 15), c = r.int(5, 40);
    const right = `${k}(x + 6) \\le x + (x + 4) - ${c}`;
    const w = [[`${k}(x + 4) \\le x + (x + 3) - ${c}`, "used consecutive integers instead of consecutive odd integers"], [`${k}(x + 6) \\ge ${c} - (x + (x + 4))`, "reversed the direction and the subtraction"], [`${k}(x + 6) \\le ${c} - (x + (x + 4))`, "reversed the subtraction"], [`${k}(x + 8) \\le x + (x + 4) - ${c}`, "counted the fourth integer as x + 8"], [`${k}(x + 6) \\le x + (x + 2) - ${c}`, "used the second integer instead of the third"]];
    return { stem: `In a list of four consecutive odd integers ordered from least to greatest, the first integer is ${m("x")}. The product of ${k} and the fourth integer is at most ${c} less than the sum of the first and third integers. Which inequality represents this situation?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `The integers are ${m("x, x + 2, x + 4, x + 6")}. "${c} less than the sum of the first and third" is ${m(`x + (x + 4) - ${c}`)}; "at most" is ${m("\\le")}.`,
      steps: ["Name the four odd integers", "Translate 'at most ... less than'"] };
  },
},
{
  id: "H.ineq.plans", skill: "H.ineq", fmt: "mcq", diffs: ["M"], tags: ["inequality", "compare", "context"],
  gen(r) {
    const fA = r.int(10, 60), rA = r.int(6, 20), dr = r.int(1, 4), fB = fA - dr * r.int(2, 9), rB = rA + dr;   // B cheaper fee, higher rate
    if (fB <= 0) return this.gen(r);
    const x0 = (fA - fB) / (rB - rA);
    const names = r.sample(["Ari", "Bea", "Cyrus", "Dana", "Eli", "Femi"], 2), more = r.next() < 0.5, job = r.pick(["cleaning job", "landscaping project", "moving job", "painting project"]);
    const ch = (lo, hi) => (hi == null ? `x > ${lo}` : lo == null ? `x < ${hi}` : `${lo} \\le x \\le ${hi}`);
    const right = more ? ch(x0, null) : ch(null, x0);
    const w = [[more ? ch(null, x0) : ch(x0, null), "reversed which charge is lower"], [ch(x0 - 1, x0), "used the break-even hours as a range"], [ch(x0, x0 + 1), "used the break-even hours as a range"], [more ? ch(fA - fB, null) : ch(null, fA - fB), "used the fee difference as the hours"], [more ? ch(null, fA - fB) : ch(fA - fB, null), "used the fee difference and reversed"]];
    return { stem: `For a ${job}, ${names[0]} charges a ${money(fA)} equipment fee plus ${money(rA)} per hour, and ${names[1]} charges a ${money(fB)} equipment fee plus ${money(rB)} per hour. If ${m("x")} is the number of hours worked, for which values of ${m("x")} does ${names[1]} charge ${more ? "more" : "less"} than ${names[0]}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${m(`${fB} + ${rB}x ${more ? ">" : "<"} ${fA} + ${rA}x`)} gives ${m(`${rB - rA}x ${more ? ">" : "<"} ${fA - fB}`)}, so ${m(right)}.`, steps: ["Write both totals", "Solve the inequality"] };
  },
},
{
  id: "H.ineq.plans-spr", skill: "H.ineq", fmt: "spr", diffs: ["H"], tags: ["inequality", "compare", "context"],
  gen(r) {
    const P = r.int(40, 160), prices = [r.int(1, 3) + 0.5, r.int(2, 4) + 0.5].sort((a, b) => a - b), pmax = prices[1] + 1, n = Math.floor(P / pmax) + 1;
    return { stem: `A ferry company sells a monthly pass for ${money(P)} that covers unlimited trips. A single trip ticket costs ${money(prices[0])}, ${money(prices[1])}, or ${money(pmax)}, depending on the route. What is the least number of trips in a month for which the pass could cost less than buying single tickets?`,
      accepted: [String(n)], value: n, expl: `The pass can beat single tickets soonest when every trip uses the most expensive ticket: ${m(`${pmax}t > ${P}`)} gives ${m(`t > ${Number.isInteger(P / pmax) ? P / pmax : `\\frac{${P}}{${pmax}} \\approx ${(P / pmax).toFixed(2)}`}`)}, so the least whole number is ${n}.`, steps: ["Use the most expensive ticket (the pass wins soonest)", "Solve and round up to a whole trip"] };
  },
},
{
  id: "H.ineq.derived-mcq", skill: "H.ineq", fmt: "mcq", diffs: ["M", "H"], tags: ["inequality", "range", "context"],
  gen(r, d) {
    if (d === "M") {
      const lo = r.pick([6, 7.5, 8, 9, 10, 12]), hi = lo + r.pick([1.5, 2, 3, 4]), L = lo * hi * r.int(2, 6);
      const nlo = L / hi, nhi = L / lo;
      if (!Number.isInteger(nlo) || !Number.isInteger(nhi)) return this.gen(r, d);
      const ch = (a, b) => `${a} \\le n \\le ${b}`;
      const right = ch(nlo, nhi);
      const w = [[ch(lo, hi), "gave the widths, not the counts"], [ch(nlo, L), "used the total length as the upper bound"], [ch(nhi, L), "used the wrong bound"], [ch(Math.round(L / hi / 2), nhi), "halved one bound"]];
      return { stem: `Each booth at a market must be at least ${lo} feet wide and no more than ${hi} feet wide. The organizers want to place ${m("n")} booths side by side along one wall that is ${L} feet long, using the whole wall. Which of the following describes all possible values of ${m("n")}?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `Widest booths give the fewest: ${m(`${L} / ${hi} = ${nlo}`)}; narrowest give the most: ${m(`${L} / ${lo} = ${nhi}`)}.`, steps: ["Divide the length by each width bound", "The larger width gives the smaller count"] };
    }
    // 12 distinct stems in 300 seeds before: widen rate, multiples and the earner
    const pct = r.pick([4, 5, 6, 8, 10, 12, 15, 20, 25]), a = r.int(2, 4), b = a + r.int(1, 2), pc = pct / 100;
    const [who, pr] = r.pick([["A sales agent", "her"], ["A real estate agent", "his"], ["A car salesperson", "her"], ["An insurance broker", "his"], ["A furniture salesperson", "their"]]);
    const ch = (u, v) => `\\frac{${u}}{${pc}}x \\le s \\le \\frac{${v}}{${pc}}x`;
    const right = ch(a - 1, b - 1);
    const w = [[`${coef(a - 1)} \\le s \\le ${b - 1}x`, "forgot to divide by the commission rate"], [ch(a, b), "did not subtract the base salary"], [`${a}x \\le s \\le ${b}x`, "used the multiples directly"], [ch(a + 1, b + 1), "added the base salary instead of subtracting"]];
    return { stem: `${who} earns a base salary of ${m("x")} dollars per year plus a commission of ${pct}% of ${pr} total sales. ${pr[0].toUpperCase() + pr.slice(1)} goal this year is total earnings of at least ${a} times and at most ${b} times ${pr} base salary. Which inequality gives all possible values of ${pr} total sales ${m("s")}, in dollars, that meet this goal?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${m(`${a}x \\le x + ${pc}s \\le ${b}x`)}. Subtract ${m("x")}: ${m(`${coef(a - 1)} \\le ${pc}s \\le ${b - 1}x`)}; divide by ${pc}.`, steps: ["Write earnings = base + commission", "Subtract the base, then divide by the rate"] };
  },
},
];

// re-roll on collapsed trap pools
for (const A of [H4_LIN1, H4_LINF, H4_LIN2, H4_SYS, H4_INEQ]) A.forEach((t, i) => { A[i] = retry(t); });
