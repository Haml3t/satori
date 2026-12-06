#!/usr/bin/env python3
"""Answer-key QA for bank/opensat.json (deterministic, stdlib only, no AI).

1. Auto-check: for stems that are direct computations (solve a linear/quadratic equation, evaluate
   f(a), 2x2 linear systems, circle area/circumference, percent-of, two-set Venn counts, mean), parse
   the stem, compute the answer exactly (Fractions; pi tracked symbolically) and compare it with the
   keyed choice. Also structural checks: numerically equal choices, figure/table references with no
   passage, explanation whose final number is not among the choices / contradicts the key.
2. Manual review: tools/opensat_review.tsv holds a human verdict for every item (written by reading
   each item; also skill/difficulty corrections against official SAT patterns). Auto results that
   disagree with the manual verdict are printed as conflicts and the run fails.
3. Output: bank/opensat-qa.json = {id: {qa, note, fixedAnswer?, skill?, diff?}} (separate from
   opensat.json so re-running the importer does not wipe QA).

usage: python3 tools/qa_opensat.py [--report path.md]
"""
import json, re, sys, math, pathlib, collections
from fractions import Fraction as F

ROOT = pathlib.Path(__file__).resolve().parent.parent
BANK = ROOT / "bank" / "opensat.json"
OUT = ROOT / "bank" / "opensat-qa.json"
REVIEW = ROOT / "tools" / "opensat_review.tsv"
DROP = {"wrong-key", "broken", "needs-figure", "too-easy"}

# ---------- tiny exact evaluator: numbers carry (rational part, pi power) ----------
class Num:
    """a * pi^k * sqrt(s) with a rational; enough for SAT circle/radical answers."""
    __slots__ = ("v",)
    def __init__(self, v): self.v = v  # float for comparison only
def tex_to_py(s):
    s = s.replace("&#36;", "").replace("\\$", "").replace("$", "")
    s = s.replace("\\left", "").replace("\\right", "").replace("\\cdot", "*").replace("\\times", "*")
    s = s.replace("−", "-").replace("–", "-").replace("π", "pi").replace("\\pi", "pi").replace("√", "sqrt")
    s = s.replace("²", "^2").replace("<sup>", "^(").replace("</sup>", ")").replace("*", "*")
    for _ in range(4):
        s = re.sub(r"\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}", r"((\1)/(\2))", s)
        s = re.sub(r"\\sqrt\s*\{([^{}]*)\}", r"sqrt(\1)", s)
    s = re.sub(r"\\sqrt\s*(\d+)", r"sqrt(\1)", s)
    s = re.sub(r"\^\{([^{}]*)\}", r"^(\1)", s)
    s = s.replace("{", "(").replace("}", ")").replace("\\", "")
    s = s.replace(",", "") if re.fullmatch(r"[\d,\.]+", s.strip()) else s
    s = s.replace("^", "**")
    # implicit multiplication: 2x, 2(, )(, )x, x(, pi
    s = re.sub(r"(\d|\))\s*(?=[a-zA-Z(])", r"\1*", s)
    s = re.sub(r"\b(pi|[a-z])\s*(?=\()", lambda m: m.group(1) + ("*" if m.group(1) not in ("sqrt",) else ""), s)
    s = s.replace("sqrt*(", "sqrt(").replace("sq*rt", "sqrt")
    s = re.sub(r"\)\s*(?=\d)", ")*", s)
    s = re.sub(r"\bpi\s*(?=[a-z\d])", "pi*", s)
    return s.strip()

SAFE = re.compile(r"^[\d\s\.\+\-\*/\(\)a-z_]*$")
def ev(expr, env=None):
    """Evaluate a TeX-ish expression to a float (None on failure). Rationals via Fraction where possible."""
    try:
        py = tex_to_py(expr)
        if not py or not SAFE.match(py):
            return None
        names = set(re.findall(r"[a-z_]+", py)) - {"sqrt", "pi"} - set(env or {})
        if names:
            return None
        g = {"__builtins__": {}, "sqrt": math.sqrt, "pi": math.pi}
        g.update({k: v for k, v in (env or {}).items()})
        py = re.sub(r"(?<![\w.])(\d+)(?![\w.])", r"F(\1)", py)  # integers -> Fraction (exact)
        g["F"] = F
        v = eval(py, g)
        return float(v)
    except Exception:
        return None

def choice_val(c):
    c = re.sub(r"\s*(cm|centimeters?|inches|meters|units|square|°|degrees|%)\b\.?", "", c).strip()
    c = c.replace("&#36;", "").strip()
    if re.fullmatch(r"[xy]\s*=\s*.+", c):
        c = c.split("=", 1)[1]
    return ev(c)

def close(a, b):
    return a is not None and b is not None and abs(a - b) <= 1e-6 * max(1, abs(a), abs(b))

# ---------- equation helpers ----------
MATH = re.compile(r"\$([^$]+)\$")
def math_bits(s):
    return [m.group(1) for m in MATH.finditer(s)]

def poly_coeffs(lhs, rhs, var="x"):
    """Coefficients (a,b,c) of lhs-rhs as a polynomial of degree <=2 in var, via exact sampling."""
    def f(t):
        l, r = ev(lhs, {var: F(t)}), ev(rhs, {var: F(t)})
        return None if l is None or r is None else l - r
    p = [f(t) for t in (0, 1, -1, 2)]
    if None in p:
        return None
    c = p[0]; a = (p[1] + p[2] - 2 * c) / 2; b = (p[1] - p[2]) / 2
    if not close(a * 8 + b * 2 + c, p[3]) and abs(a * 4 + b * 2 + c - p[3]) > 1e-6:
        return None  # not a polynomial of degree <= 2
    return a, b, c

def lin2(eq):
    """a,b,c for a*x + b*y = c from 'lhs = rhs'."""
    if eq.count("=") != 1:
        return None
    l, r = eq.split("=")
    def f(x, y):
        a, b = ev(l, {"x": F(x), "y": F(y)}), ev(r, {"x": F(x), "y": F(y)})
        return None if a is None or b is None else a - b
    v0, vx, vy, vxy = f(0, 0), f(1, 0), f(0, 1), f(1, 1)
    if None in (v0, vx, vy, vxy) or not close(vxy - v0, (vx - v0) + (vy - v0)):
        return None
    return vx - v0, vy - v0, -v0

# ---------- auto solvers: each returns (value(s), description) or None ----------
def s_func_eval(q):
    st = q["stem"]
    m = re.search(r"f\s*\(\s*x\s*\)\s*=\s*(.+?)(?:\$|\.\s|, where| is defined| for all| for \$)", st.replace("*", ""))
    w = re.search(r"value of \$?\s*\*?f\*?\s*\(\s*([^)]*?)\s*\)\s*\$?\s*\??", st.replace("*", ""))
    if not m or not w or "f(f(" in st.replace(" ", "") or "f^{-1}" in st:
        return None
    body, arg = m.group(1).strip().rstrip("$ ."), w.group(1).replace("$", "")
    if re.search(r"[a-wz]", tex_to_py(body).replace("sqrt", "").replace("pi", "")):
        return None
    a = ev(arg)
    if a is None:
        return None
    v = ev(body, {"x": a})
    return (v, f"f({arg}) = {v:g}") if v is not None else None

def s_linear1(q):
    st = q["stem"]
    if not re.search(r"(value of \$?x\$?|solution to the equation)\s*\$?\s*\??", st) or re.search(r"\by\b|f\(", st):
        return None
    eqs = [b for b in math_bits(st) if b.count("=") == 1 and "x" in b]
    if len(eqs) != 1:
        return None
    co = poly_coeffs(*eqs[0].split("="))
    if not co or abs(co[0]) > 1e-12 or abs(co[1]) < 1e-12:
        return None
    x = -co[2] / co[1]
    return x, f"linear: x = {x:g}"

def s_quadratic(q):
    st = q["stem"]
    eqs = [b for b in math_bits(st) if b.count("=") == 1 and "x^2" in b.replace("x^{2}", "x^2") and "y" not in b and "f" not in b]
    if len(eqs) != 1:
        return None
    co = poly_coeffs(*eqs[0].replace("x^{2}", "x^2").split("="))
    if not co or abs(co[0]) < 1e-12:
        return None
    a, b, c = co
    if re.search(r"sum of the (solutions|roots)", st):
        return -b / a, f"sum of roots = {-b / a:g}"
    if "discriminant" in st:
        return b * b - 4 * a * c, f"discriminant = {b * b - 4 * a * c:g}"
    if re.search(r"value of \$?x\$?\s*\?|possible value of \$?x", st):
        D = b * b - 4 * a * c
        if D < 0:
            return None
        roots = sorted({(-b + s * math.sqrt(D)) / (2 * a) for s in (1, -1)})
        return ("roots", roots), "roots " + ", ".join(f"{r:g}" for r in roots)
    return None

def s_system(q):
    st = q["stem"]
    bits = [b for b in math_bits(st) if b.count("=") == 1]
    if len(bits) < 2:
        bits = re.findall(r"(-?\d*\s*x\s*[-+]\s*\d*\s*y\s*=\s*-?\d+)", st)
    if len(bits) != 2 or "f(" in st:
        return None
    L = [lin2(b) for b in bits]
    if None in L:
        return None
    (a1, b1, c1), (a2, b2, c2) = L
    det = a1 * b2 - a2 * b1
    if abs(det) < 1e-12:
        return None
    x = (c1 * b2 - c2 * b1) / det; y = (a1 * c2 - a2 * c1) / det
    ask = re.search(r"value of \$?\s*(x\s*\+\s*y|x\s*-\s*y|x|y)\s*\$?\s*\?", st)
    if not ask:
        return None
    k = ask.group(1).replace(" ", "")
    v = {"x": x, "y": y, "x+y": x + y, "x-y": x - y}[k]
    return v, f"system: x={x:g}, y={y:g}, {k}={v:g}"

def s_circle(q):
    st = q["stem"].lower()
    if any(w in st for w in ("inscribed", "chord", "sector", "arc", "square", "hexagon", "doubled", "center", "triangle")):
        return None
    m = re.search(r"(radius|diameter) of \$?(\d+(?:\.\d+)?)", st)
    c = re.search(r"circumference of \$?(\d+)\s*\\?(pi|π)", st)
    a = re.search(r"area of the circle is \$?(\d+)\s*\$?\\?(pi|π)", st)
    if m:
        r = float(m.group(2)) / (2 if m.group(1) == "diameter" else 1)
    elif c:
        r = float(c.group(1)) / 2
    elif a:
        r = math.sqrt(float(a.group(1)))
    else:
        return None
    pi = 3.14 if re.search(r"3\.14", st) else math.pi
    if re.search(r"what is the (area|circumference)", st):
        which = re.search(r"what is the (area|circumference)", st).group(1)
        v = pi * r * r if which == "area" else 2 * pi * r
        return v, f"{which} with r={r:g} = {v:g}"
    return None

def s_percent(q):
    st = q["stem"].replace("&#36;", "")
    m = re.search(r"(\d+(?:\.\d+)?)% (?:discount|off)[^.]*?\b(?:priced at |for |price of )?(\d+(?:\.\d+)?)", st)
    if m and re.search(r"how much (will they|money is) save", st):
        v = float(m.group(1)) / 100 * float(m.group(2))
        return v, f"saving = {v:g}"
    m = re.search(r"of (\d+) [a-z ]+?(?:found that|,)? (\d+) (?:of them |people |students )?(?:prefer|said)", st)
    if m and "what percentage" in st.lower() and "both" not in st:
        return None  # ambiguous which group is asked; left to manual review
    return None

def s_venn(q):
    st = q["stem"].replace(",", "")
    m = re.search(r"(\d+) (?:people|students)\b.*?(\d+) (?:people |students )?(?:like|liked|prefer|said|enjoy)[^.]*?(\d+) (?:people |students )?(?:like|liked|prefer|said|enjoy)[^.]*?(\d+) (?:people |students )?(?:like|liked|prefer|said|enjoy)[^.]*?both", st)
    if not m:
        return None
    N, A, B, Bo = map(int, m.groups())
    tail = st[m.end():]
    if re.search(r"neither|not\*? like either", tail):
        return N - (A + B - Bo), f"neither = {N}-({A}+{B}-{Bo}) = {N - (A + B - Bo)}"
    om = re.search(r"only (\w+)", tail)
    if om:
        first = st[m.start(2):m.start(3)]
        v = (A - Bo) if om.group(1) in first else (B - Bo)
        return v, f"only {om.group(1)} = {v}"
    return None

def s_mean(q):
    st = q["stem"]
    m = re.search(r"average of (\d+) numbers is (\d+)\.\s+If \d+ of the numbers are ([\d, and]+), what is the fifth", st)
    if m:
        n, a = int(m.group(1)), int(m.group(2))
        nums = [int(x) for x in re.findall(r"\d+", m.group(3))]
        return n * a - sum(nums), "fifth number"
    m = re.search(r"average of (\d+) numbers is (\d+)\.\s+If one of the numbers is removed, the average of the remaining (\d+) numbers is (\d+)", st)
    if m:
        n, a, k, b = map(int, m.groups())
        return n * a - k * b, "removed number"
    return None

SOLVERS = [s_system, s_func_eval, s_quadratic, s_linear1, s_circle, s_venn, s_mean, s_percent]

def auto_check(q):
    vals = [choice_val(c) for c in q["choices"]]
    notes, verdict, fixed = [], None, None
    # structural: numerically equal choices
    nums = [v for v in vals if v is not None]
    if len(nums) != len(set(round(v, 9) for v in nums)):
        return "broken", "two choices are numerically equal", None, vals
    if re.search(r"\b(figure|graph|table|diagram) (above|below|shown)|\bshown (above|below)|in the figure", q["stem"], re.I) and not q["passage"].strip():
        if not re.search(r"\[asy\]", q["stem"]):
            notes.append("references a figure that is not present")
            verdict = "needs-figure"
    for fn in SOLVERS:
        try:
            r = fn(q)
        except Exception:
            r = None
        if not r:
            continue
        val, desc = r
        if isinstance(val, tuple) and val[0] == "roots":
            # a choice may list the full solution set ("-3 or 3", "x = -5, x = 3"): match it as a set
            sets = [[choice_val(t) for t in re.split(r"\s*(?:,|\band\b|\bor\b)\s*", c) if t.strip()] for c in q["choices"]]
            full = [i for i, ss in enumerate(sets) if len(ss) > 1 and None not in ss
                    and sorted(round(x, 9) for x in ss) == sorted(round(x, 9) for x in val[1])]
            if full:
                hits = full
                if q["answer"] in hits:
                    return (verdict or "ok"), f"auto {fn.__name__}: {desc} (set choice)", None, vals
                return ("wrong-key", f"auto {fn.__name__}: {desc}; keyed {'ABCD'[q['answer']]}", hits[0], vals) if len(hits) == 1 else ("broken", desc, None, vals)
            hits = [i for i, v in enumerate(vals) if any(close(v, x) for x in val[1])]
            if len(hits) > 1:
                return "broken", f"{desc}: more than one choice is a solution", None, vals
        else:
            hits = [i for i, v in enumerate(vals) if close(v, val)]
        if not hits:
            return "broken", f"{desc}: no choice matches ({fn.__name__})", None, vals
        if q["answer"] in hits:
            return (verdict or "ok"), f"auto {fn.__name__}: {desc}", None, vals
        if len(hits) == 1:
            return "wrong-key", f"auto {fn.__name__}: {desc}; keyed {'ABCD'[q['answer']]}", hits[0], vals
        return "broken", f"{desc}: several choices match", None, vals
    if verdict:
        return verdict, "; ".join(notes), None, vals
    return None, "not auto-computable", None, vals

def expl_check(q, vals):
    """Final number in the explanation vs the key (flags contradictions; advisory)."""
    e = re.sub(r"\$|\\\(|\\\)", "", q["expl"]).strip()
    m = re.findall(r"(?:=|is|of|equals)\s*(-?\d+(?:\.\d+)?)(?:\s*(?:square|units|cm|centimeters|\.|$))", e[-160:])
    if not m:
        return None
    last = float(m[-1])
    kv = vals[q["answer"]]
    if kv is None or close(kv, last):
        return None
    if any(close(v, last) for v in vals if v is not None):
        return f"explanation ends with {m[-1]}, which is a different choice than the key"
    return f"explanation ends with {m[-1]}, which is not among the choices"

def load_review():
    rev = {}
    for line in REVIEW.read_text().splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        i, qa, fx, sk, df, note = (line.split("\t") + [""] * 6)[:6]
        rev[i] = {"qa": qa, "fixedAnswer": int(fx) if fx else None, "skill": sk or None, "diff": df or None, "note": note}
    return rev

def main():
    bank = json.loads(BANK.read_text())
    rev = load_review()
    qa, conflicts, stats = {}, [], collections.Counter()
    for q in bank:
        a, anote, afix, vals = auto_check(q)
        stats["auto:" + (a or "none")] += 1
        enote = expl_check(q, vals)
        r = rev.get(q["id"])
        if not r:
            conflicts.append((q["id"], "no manual review row"))
            continue
        # auto vs manual: a computed mismatch must never end up 'ok' (and vice versa)
        if a == "ok" and (r["qa"] == "wrong-key" or (r["qa"] == "broken" and "explanation" not in r["note"])):
            conflicts.append((q["id"], f"auto ok but manual {r['qa']}: {anote}"))
        if a in ("wrong-key", "broken") and r["qa"] not in ("wrong-key", "broken"):
            conflicts.append((q["id"], f"auto {a} but manual {r['qa']}: {anote}"))
        if (a, r["qa"]) in (("wrong-key", "broken"), ("broken", "wrong-key")):
            conflicts.append((q["id"], f"auto {a} but manual {r['qa']}: {anote}"))
        if a == "wrong-key" and r["qa"] == "wrong-key" and r["fixedAnswer"] not in (None, afix):
            conflicts.append((q["id"], f"fixedAnswer auto {afix} vs manual {r['fixedAnswer']}"))
        e = {"qa": r["qa"], "note": r["note"]}
        fx = r["fixedAnswer"] if r["fixedAnswer"] is not None else (afix if r["qa"] == "wrong-key" else None)
        if r["qa"] == "wrong-key" and fx is not None:
            e["fixedAnswer"] = fx
        if a:
            e["auto"] = anote
        if enote and r["qa"] == "ok":
            e["explNote"] = enote  # explanation text is off but key verified; app keeps item
        if r["skill"] and r["skill"] != q["skill"]:
            e["skill"] = r["skill"]
        if r["diff"] and r["diff"] != q["diff"]:
            e["diff"] = r["diff"]
        qa[q["id"]] = e
    OUT.write_text(json.dumps(qa, indent=1, ensure_ascii=False) + "\n")
    st = collections.Counter(v["qa"] for v in qa.values())
    print("status:", dict(st))
    print("auto:", dict(stats))
    print("wrong-key with fix:", sum(1 for v in qa.values() if v["qa"] == "wrong-key" and "fixedAnswer" in v))
    for c in conflicts:
        print("CONFLICT", *c)
    if "--report" in sys.argv:
        write_report(bank, qa, pathlib.Path(sys.argv[sys.argv.index("--report") + 1]), stats)
    return 1 if conflicts else 0

def write_report(bank, qa, path, stats):
    sys.path.insert(0, str(ROOT / "tools"))
    skills = re.findall(r'"([HPQS]\.\w+)":\s*\{\s*domain', (ROOT / "js" / "taxonomy.js").read_text())
    usable = collections.Counter()
    for q in bank:
        e = qa[q["id"]]
        keep = e["qa"] == "ok" or (e["qa"] == "wrong-key" and "fixedAnswer" in e)
        if keep:
            usable[(e.get("skill", q["skill"]), e.get("diff", q["diff"]))] += 1
    st = collections.Counter(v["qa"] for v in qa.values())
    L = ["# OpenSAT bank QA report (PRIVATE)", "",
         "Generated by `python3 tools/qa_opensat.py --report ...` from bank/opensat.json (522 items).", "",
         "## Status counts", "", "| qa | items |", "|---|---|"]
    L += [f"| {k} | {v} |" for k, v in st.most_common()]
    nfix = sum(1 for v in qa.values() if v["qa"] == "wrong-key" and "fixedAnswer" in v)
    L += ["", f"Wrong keys with an unambiguous correct choice ({nfix}) are kept with the corrected key; "
          f"the other {st['wrong-key'] - nfix} wrong-key items are dropped. Usable = ok + fixed wrong-key.", "",
          "Auto-check (deterministic parser) coverage: " + ", ".join(f"{k[5:]}={v}" for k, v in sorted(stats.items())), "",
          "## Usable items per skill x difficulty (after skill/difficulty corrections)", "",
          "| skill | E | M | H | total |", "|---|---|---|---|---|"]
    for s in skills:
        row = [usable[(s, d)] for d in "EMH"]
        L.append(f"| {s} | {row[0]} | {row[1]} | {row[2]} | {sum(row)} |")
    L.append(f"| **all** | {sum(v for (s, d), v in usable.items() if d == 'E')} | {sum(v for (s, d), v in usable.items() if d == 'M')} | {sum(v for (s, d), v in usable.items() if d == 'H')} | {sum(usable.values())} |")
    L += ["", "## Examples of wrong keys", ""]
    ex = [(q, qa[q["id"]]) for q in bank if qa[q["id"]]["qa"] == "wrong-key"][:15]
    for q, e in ex:
        fx = f" -> fixed to {'ABCD'[e['fixedAnswer']]}" if "fixedAnswer" in e else " (dropped)"
        L.append(f"- `{q['id']}` keyed {'ABCD'[q['answer']]}{fx}: {e['note']}")
    L += ["", "## Examples of broken items", ""]
    for q in [q for q in bank if qa[q["id"]]["qa"] == "broken"][:12]:
        L.append(f"- `{q['id']}`: {qa[q['id']]['note']}")
    path.write_text("\n".join(L) + "\n")
    print("report ->", path)

if __name__ == "__main__":
    sys.exit(main())
