// Linear equations in two variables. Survey patterns: substitute one value (E); interpret a coefficient
// in ax+by=c context; slope of ax+by=c; parallel/perpendicular slope (M/H); equation from a table.
import { fr, ftex, fstr, lin, lin2, coef, m, distract, mcq, num, money } from "./lib.js";
import more from "./H.lin2.more.js";
import { H_LIN2 } from "./gaps3-hp.js";

export default [
{
  id: "H.lin2.substitute", skill: "H.lin2", fmt: "spr", diffs: ["E", "M"], tags: ["word-problem"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(2, 6), b = r.int(2, 6), x = r.int(3, 15), y = r.int(3, 15), c = a * x + b * y;
      return { stem: `The equation ${m(`${c} = ${a}p + ${b}q`)} gives the relationship between the values ${m("p")} and ${m("q")}. If ${m(`p = ${x}`)}, what is the value of ${m("q")}?`,
        accepted: [String(y)], value: y, expl: `${m(`${c} = ${a * x} + ${b}q`)}, so ${m(`${b}q = ${c - a * x}`)} and ${m(`q = ${y}`)}.`,
        steps: ["Substitute the known value", "Isolate the other variable"] };
    }
    const k = r.int(3, 9), g = r.int(20, 90), bl = r.int(20, 90), T = k * (g + bl);
    return { stem: `The equation ${m(`${k}g + ${k}b = ${num(T)}`)} represents the number of green tiles, ${m("g")}, and blue tiles, ${m("b")}, an artist needs for a project. The artist needs ${bl} blue tiles. How many green tiles does the artist need?`.replace(num(T), num(T)),
      accepted: [String(g)], value: g, expl: `Divide by ${k}: ${m(`g + b = ${g + bl}`)}. With ${m(`b = ${bl}`)}, ${m(`g = ${g}`)}.`,
      steps: [`Divide both sides by ${k}`, "Substitute and solve"] };
  },
},
{
  id: "H.lin2.slope-std", skill: "H.lin2", fmt: "mcq", diffs: ["M", "H"], tags: ["slope", "standard-form", "parallel-perpendicular"],
  gen(r, d) {
    let a = r.nonzero(-9, 12), b = r.nonzero(-9, 9); while (Math.abs(a) === Math.abs(b)) b = r.nonzero(-9, 9);
    const c = r.nonzero(-20, 20);
    // H (half the time): (1/p)x + (1/q)y - c = 0, slope = -q/p  (official Hard style)
    const fracForm = d === "H" && r.next() < 0.5;
    if (fracForm) { const p = r.pick([2, 3, 4, 5, 6, 7]); let q = r.pick([2, 3, 4, 5, 7, 9]); if (q === p) q = p + 1; a = q; b = p; }
    const sl = fr(-a, b);                       // slope of ax + by = c
    const rel = d === "H" ? r.pick(["perpendicular", "parallel"]) : r.pick(["", "parallel"]);
    const ans = rel === "perpendicular" ? fr(-sl[1], sl[0]) : sl;
    const cands = [[fr(a, b), "forgot the negative sign when solving for y"], [fr(-b, a), "flipped the fraction"], [fr(b, a), "flipped and lost the sign"],
      [sl, "gave the original line's slope"], [fr(-sl[0], sl[1]), "negated without flipping"], [fr(c, b), "used the y-intercept instead of the slope"],
      [fr(-c, a), "used the x-intercept"], [fr(a), "read the x-coefficient as the slope"], [fr(-a), "read -A as the slope without dividing by B"]];
    if (fracForm) cands.push([fr(-b, a), "took the reciprocal of the fraction coefficients"], [fr(1, b), "used the x-coefficient as the slope"]);
    const wrong = distract(ans, cands, fstr);
    const L = r.pick(["r", "p", "h", "k"]), M = r.pick(["s", "j", "t"]);
    const eqTex = fracForm ? `\\frac{1}{${b}}x + \\frac{1}{${a}}y - ${Math.abs(c) * 5} = 0` : `${lin2(a, b)} = ${c}`;
    const stem = rel
      ? `Line ${m(L)} is defined by ${m(eqTex)}. Line ${m(M)} is ${rel} to line ${m(L)} in the ${m("xy")}-plane. What is the slope of line ${m(M)}?`
      : `What is the slope of the graph of ${m(eqTex)} in the ${m("xy")}-plane?`;
    return { stem, ...mcq(m(ftex(ans)), wrong.map(([v, w]) => [m(ftex(v)), w])),
      expl: `Solve for y: ${m(`y = ${ftex(sl)}x + \\ldots`)}, slope ${m(ftex(sl))}.` + (rel === "perpendicular" ? ` Perpendicular slope is the negative reciprocal: ${m(ftex(ans))}.` : rel ? " Parallel lines have equal slopes." : ""),
      steps: ["Solve for y (or use slope = -A/B)", ...(rel === "perpendicular" ? ["Take the negative reciprocal"] : rel ? ["Parallel: same slope"] : [])], value: fstr(ans).includes("/") ? ans[0] / ans[1] : ans[0] };
  },
},
{
  id: "H.lin2.interpret", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M"], tags: ["interpretation", "word-problem"],
  gen(r) {
    const S = r.pick([
      { ctx: "A total of {T} paper straws were used to build triangles and rectangles, with no shared sides.", x: "triangles", y: "rectangles", a: 3, b: 4, what: "straws used for each rectangle" },
      { ctx: "A store sells notebooks for \u0024{a} each and pens for \u0024{b} each. One customer spent \u0024{T}.", x: "notebooks", y: "pens", a: r.int(4, 9), b: r.int(2, 3), what: "price, in dollars, of each pen" },
      { ctx: "A food truck earned \u0024{T} selling drinks for \u0024{a} each and salads for \u0024{b} each.", x: "drinks", y: "salads", a: r.int(2, 4), b: r.int(7, 12), what: "price, in dollars, of each salad" },
    ]);
    const x = r.int(10, 60), y = r.int(10, 60), T = S.a * x + S.b * y;
    const ctx = S.ctx.replace(/\u0024\{T\}/g, money(T)).replace(/\u0024\{a\}/g, money(S.a)).replace(/\u0024\{b\}/g, money(S.b)).replace("{T}", num(T));
    const right = `The ${S.what}`;
    const ws = [[`The number of ${S.y}`, "confused a coefficient with a variable"], [`The total number of ${S.x} and ${S.y}`, "read the coefficient as a count"], [`The ${S.what.replace(/each \w+$/, "each " + S.x.replace(/s$/, ""))}`, "matched the coefficient to the wrong variable"],
      [`The total for all of the ${S.y}`, "read the per-item amount as the total"], [`The number of ${S.x}`, "matched the coefficient to the other variable's count"], [`The difference between the amounts for one of the ${S.y} and one of the ${S.x}`, "compared the two coefficients"]];
    return { stem: `${ctx} The equation ${m(`${S.a}x + ${S.b}y = ${num(T)}`)} represents this situation, where ${m("x")} is the number of ${S.x} and ${m("y")} is the number of ${S.y}. What is the best interpretation of ${m(String(S.b))} in this context?`,
      ...mcq(right, ws), expl: `${S.b} multiplies ${m("y")}, the number of ${S.y}, so it is the amount per one of the ${S.y}: the ${S.what}.`,
      steps: ["Match each term to its variable", "Read the coefficient as 'per one'"], value: right };
  },
},
{
  id: "H.lin2.point-on-line", skill: "H.lin2", fmt: "mcq", diffs: ["M", "H"], tags: ["parallel", "point-on-line", "table"],
  gen(r, d) {
    if (d === "M") {
      // line through the origin parallel to y = kx + b passes through (h, d): d = k h
      const k = r.nonzero(-9, 20), b = r.nonzero(-9, 9), h = r.int(2, 9), v = k * h;
      const wrong = distract(v, [[k * h + b, "kept the other line's intercept"], [k + h, "added instead of multiplying"], [h / k, "divided"], [-v, "sign error"], [b * h, "used the intercept as the slope"], [-h / k, "used the perpendicular slope"], [h * k - b, "subtracted the other line's intercept"], [k, "gave the slope instead of the y-value"], [k * (h + 1), "substituted the wrong x"], [v + 1, "arithmetic slip"]].filter(([x]) => Number.isInteger(x)));
      return { stem: `In the ${m("xy")}-plane, line ${m("s")} passes through the point ${m("(0, 0)")} and is parallel to the line represented by the equation ${m(`y = ${lin(k, b)}`)}. If line ${m("s")} also passes through the point ${m(`(${h}, d)`)}, what is the value of ${m("d")}?`,
        ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])), expl: `Parallel means slope ${k}; through the origin means ${m(`y = ${coef(k)}`)}. So ${m(`d = ${k}(${h}) = ${v}`)}.`,
        steps: ["Parallel lines share the slope", "Write the line through the origin", "Substitute x"], value: v };
    }
    // H: two table points (x1, y1), (x2, y2); line passes through (1/n, a)
    const n = r.pick([2, 3, 4, 5, 7]), k = n * r.nonzero(-4, 6), b = r.nonzero(-12, 12);
    const x1 = r.int(-20, -2), x2 = r.int(3, 12), y1 = k * x1 + b, y2 = k * x2 + b, v = k / n + b;
    const tbl = `<table class="data"><tr><th>${m("x")}</th><th>${m("y")}</th></tr><tr><td>${m(x1)}</td><td>${m(y1)}</td></tr><tr><td>${m(x2)}</td><td>${m(y2)}</td></tr></table>`;
    const wrong = distract(v, [[k * n + b, "multiplied by n instead of dividing"], [k / n, "forgot the intercept"], [b, "used the intercept only"], [k + b, "substituted x = 1"], [-v, "sign error"], [b - k / n, "slope sign error"], [y1 + k / n, "started from the first table value instead of the intercept"], [n + b, "substituted n instead of 1/n"], [v + k, "arithmetic slip"]].filter(([x]) => Number.isInteger(x)));
    return { passage: tbl, stem: `The table shows two values of ${m("x")} and their corresponding values of ${m("y")}. In the ${m("xy")}-plane, the graph of the linear equation representing this relationship passes through the point ${m(`(\\frac{1}{${n}}, a)`)}. What is the value of ${m("a")}?`,
      ...mcq(m(v), wrong.map(([u, w]) => [m(u), w])),
      expl: `Slope ${m(`= \\frac{${y2} - (${y1})}{${x2} - (${x1})} = ${k}`)}; intercept ${m(`b = ${y2} - (${k})(${x2}) = ${b}`)}. Then ${m(`a = ${k}(\\frac{1}{${n}}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${v}`)}.`,
      steps: ["Compute the slope from the two rows", "Find the y-intercept", `Substitute x = 1/${n}`], value: v };
  },
},
{
  id: "H.lin2.table", skill: "H.lin2", fmt: "mcq", diffs: ["E", "M"], tags: ["table", "equation-of-line"],
  gen(r, d) {
    const a = r.nonzero(-7, 7), b = r.int(-10, 25), dx = d === "E" ? 1 : r.int(2, 4), x0 = d === "E" ? 0 : r.int(-3, 3);
    const xs = [x0, x0 + dx, x0 + 2 * dx], ys = xs.map((x) => a * x + b);
    const tbl = `<table class="data"><tr><th>${m("x")}</th><th>${m("y")}</th></tr>${xs.map((x, i) => `<tr><td>${m(x)}</td><td>${m(ys[i])}</td></tr>`).join("")}</table>`;
    const right = m(`y = ${lin(a, b)}`);
    const wrong = distract(right, [[m(`y = ${lin(-a, b)}`), "slope sign error"], [m(`y = ${lin(b, a)}`), "swapped slope and intercept"],
      [m(`y = ${lin(a * dx, b)}`), "used the change in y without dividing by the change in x"], [m(`y = ${lin(a, ys[0])}`), "used the first y as the intercept"], [m(`y = ${lin(a, b + a)}`), "intercept arithmetic"], [m(`y = ${lin(-a, -b)}`), "sign errors"], [m(`y = ${lin(a, -b)}`), "intercept sign error"], [m(`y = ${lin(a + 1, b)}`), "slope arithmetic"]]);
    return { passage: tbl, stem: `The table shows three values of ${m("x")} and their corresponding values of ${m("y")}. There is a linear relationship between ${m("x")} and ${m("y")}. Which equation represents this relationship?`,
      ...mcq(right, wrong), expl: `Slope ${m(`= \\frac{${ys[1]} - (${ys[0]})}{${dx}} = ${a}`)}. Then ${m(`b = ${ys[0]} - (${a})(${x0}) = ${b}`)}.`,
      steps: ["Compute the slope from two rows", "Find the intercept", "Write the equation"], value: right };
  },
},
...more,
...H_LIN2,
];
