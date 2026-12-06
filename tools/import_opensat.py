#!/usr/bin/env python3
"""Import OpenSAT math questions into the satori bank format, with rule-based skill tags.

  public  = AI-written items (ids like random_id_*)       -> bank/opensat.json (public repo)
  private = items whose ids look like College Board ids    -> ../satori-private/bank/opensat-cb.json

Skill tagging is plain keyword/regex rules inside each domain (no AI). Items no rule matches
get skill "<domain>.?" and are listed for manual tagging.
"""
import json, re, sys, collections, hashlib, pathlib

SRC = sys.argv[1] if len(sys.argv) > 1 else "opensat.json"
ROOT = pathlib.Path(__file__).resolve().parent.parent
PRIV = ROOT.parent / "satori-private" / "bank"

DOM = {"Algebra": "H", "Advanced Math": "P",
       "Problem-Solving and Data Analysis": "Q", "Geometry and Trigonometry": "S"}
DIFF = {"Easy": "E", "Medium": "M", "Hard": "H"}

# Ordered rules per domain: first match wins. Patterns run on lowercased stem+passage.
RULES = {
 "H": [
  ("H.ineq", r"inequalit|[<>≤≥]|\\le|\\ge|\\lt|\\gt|at least|at most|no more than|no less than|maximum number|minimum number"),
  ("H.sys",  r"system|\\begin\{cases\}|solution \(x, ?y\)|\(x, ?y\) is (a|the) solution|intersect|both equations|two equations"),
  ("H.linf", r"f\(|g\(|h\(|p\(|function|slope|y-intercept|x-intercept|graph of (the )?line|line in the xy-plane"),
  ("H.lin2", r"\by\b.*\bx\b|\bx\b.*\by\b|xy-plane|ax ?\+ ?by"),
  ("H.lin1", r"."),
 ],
 "P": [
  ("P.eqx",  r"equivalent|expand|factor|simplif|rewritten|which of the following is equal|\(.*\)\(.*\)|expression"),
  ("P.nle",  r"solution|solve|root|zero(s)? of|value of x|values of x|intersect|system|discriminant|=\s*0"),
  ("P.nlf",  r"."),
 ],
 "Q": [
  ("Q.stat", r"experiment|random(ly)? assign|observational|survey.*conclu|causal|cause|appropriate conclusion|generaliz"),
  ("Q.inf",  r"margin of error|confidence|sample of|estimate.*population|population.*estimate"),
  ("Q.prob", r"probabilit|chance|at random|randomly (selected|chosen)|likely"),
  ("Q.two",  r"scatterplot|line of best fit|best fit|model|regression|predict|exponential|linear (model|relationship)"),
  ("Q.one",  r"mean|median|mode|average|standard deviation|range|data set|dot plot|histogram|box ?plot|outlier"),
  ("Q.pct",  r"percent|%"),
  ("Q.rat",  r"."),
 ],
 "S": [
  ("S.trig", r"\\sin|\\cos|\\tan|sin|cos|tan|right triangle|hypotenuse|pythag|radian|30.?60.?90|45.?45"),
  ("S.circ", r"circle|radius|radii|diameter|arc|sector|circumference|chord|tangent"),
  ("S.av",   r"area|volume|surface|cube|cylinder|sphere|cone|prism|pyramid|rectangle|square|perimeter"),
  ("S.lat",  r"."),
 ],
}

CB_ID = re.compile(r"^[0-9a-f]{8}$")

TEXRE = re.compile(r"\\[a-zA-Z]+|\^|_\{")
def clean(s):
    if s is None or s == "null": return ""
    s = str(s).strip()
    s = s.replace("\\$", "&#36;")                              # escaped prose dollar
    s = re.sub(r"\$&#36;([a-zA-Z])\$", r"$\1$", s)             # "$\$m$" was a variable, not money
    s = re.sub(r"\$&#36;([\d.,]+)\$?", r"&#36;\1", s)          # "$&#36;60$" -> money
    # bare money "$20 per", "$7.00" (a $ + number followed by a word, punctuation or end) -> entity
    s = re.sub(r"\$(\d[\d,]*(?:\.\d+)?)(?=\s+[a-zA-Z]|[.,;:)?!]\s|[.,;:)?!]?\s*$)", r"&#36;\1", s)
    s = s.replace("*\\pi*", "\\pi")
    s = s.replace("\\(", "$").replace("\\)", "$")            # \( x \) -> $ x $
    return s

def mathify(s):
    """Raw TeX with no delimiters (e.g. '5\\pi', 'x^2') -> wrap the whole thing in $...$ (choices)."""
    if s and "$" not in s and TEXRE.search(s) and len(s) < 80: return "$" + s + "$"
    return s

def fixstem(s):
    """Stems: wrap bare TeX tokens like 10\\pi or \\sqrt{3} found outside $...$."""
    if not s or not TEXRE.search(s): return s
    parts = s.split("$")
    for i in range(0, len(parts), 2):   # outside math only
        parts[i] = re.sub(r"(-?[0-9.]*\\[a-zA-Z]+(\{[^}]*\})*[0-9.^{}a-z]*)", r"$\1$", parts[i])
    return "$".join(parts)

def norm(text):
    # strip markdown italics / html so "*f*( *x* )" reads as "f(x)" for the rules
    t = re.sub(r"<[^>]+>", " ", text).replace("*", "")
    t = re.sub(r"\s*\(\s*", "(", t); t = re.sub(r"\s*\)", ")", t)
    return t.lower()

def tag(dom, text):
    """Returns skill id. Content rules can override OpenSAT's domain label, which is often
    wrong in its AI-written items (quadratics labelled Algebra, systems labelled one-variable)."""
    t = norm(text)
    if dom in ("H", "P"):
        if re.search(r"x\^\{?2|x\^2|x²|<sup>2</sup>|squared|quadratic|\\frac\{1\}\{x|1/x", t):
            if re.search(r"equivalent|expand|factor|simplif|rewritten", t): return "P.eqx"
            return "P.nle" if re.search(r"solution|root|solve|value of x|values of x|= ?0", t) else "P.nlf"
        if dom == "H" and re.search(r"(=[^=]{1,40}) and ([^=]{1,40}=)|system|sum of two numbers|difference is", t) \
                and not re.search(r"inequalit|[<>≤≥]", t):
            return "H.sys"
    if dom == "P" and re.search(r"\b[a-z]\([a-z0-9]\) ?= ?-?\d", t) and re.search(r"value of [a-z]\b|values of [a-z]\b", t):
        return "P.nle"   # f(a) = 10, find a  -> solving, not evaluating
    for skill, pat in RULES[dom]:
        if re.search(pat, t): return skill
    return dom + ".?"

def topic_tags(text):
    t = text.lower(); tags = []
    if re.search(r"\$|\\frac|\^", text): tags.append("symbolic")
    if len(re.findall(r"[a-z]{4,}", t)) > 35: tags.append("word-problem")
    if re.search(r"xy-plane|graph", t): tags.append("graph")
    if re.search(r"table", t): tags.append("table")
    return tags

def main():
    data = json.load(open(SRC))["math"]
    pub, priv, seen = [], [], set()
    stats = collections.Counter(); untagged = []
    for q in data:
        qq = q["question"]; dom = DOM.get(q["domain"])
        if not dom: stats["bad-domain"] += 1; continue
        stem, para = clean(qq.get("question")), clean(qq.get("paragraph"))
        ch = qq.get("choices") or {}
        letters = [k for k in "ABCD" if k in ch]
        if len(letters) != 4 or qq.get("correct_answer") not in letters:
            stats["bad-choices"] += 1; continue
        choices = [mathify(clean(ch[k])) for k in letters]
        if len(set(choices)) < 4: stats["dup-choices"] += 1; continue
        key = hashlib.sha1((para + stem).encode()).hexdigest()[:12]
        if key in seen: stats["duplicate"] += 1; continue
        seen.add(key)
        text = para + " " + stem
        skill = tag(dom, text)
        if skill.endswith("?"): untagged.append(q["id"])
        cb = bool(CB_ID.match(q["id"]))
        item = {
            "id": ("cb-" if cb else "os-") + q["id"].replace("random_id_", "") + "-" + key[:4],
            "src": "opensat" + ("/collegeboard" if cb else ""),
            "srcId": q["id"],
            "license": "College Board (private study only)" if cb else "OpenSAT database (commercial use allowed)",
            "vis": "private" if cb else "public",
            "domain": dom, "skill": skill, "tags": topic_tags(text) + ["skill-autotagged"],
            "diff": DIFF.get(q.get("difficulty"), "M"),
            "fmt": "mcq", "passage": fixstem(para), "stem": fixstem(stem), "choices": choices,
            "answer": letters.index(qq["correct_answer"]),
            "expl": fixstem(clean(qq.get("explanation"))),
            "qa": "unreviewed",
        }
        (priv if cb else pub).append(item)
        stats["cb" if cb else "public"] += 1
    (ROOT / "bank").mkdir(exist_ok=True); PRIV.mkdir(parents=True, exist_ok=True)
    json.dump(pub, open(ROOT / "bank" / "opensat.json", "w"), indent=0, ensure_ascii=False)
    json.dump(priv, open(PRIV / "opensat-cb.json", "w"), indent=0, ensure_ascii=False)
    print("stats", dict(stats))
    for name, items in (("public", pub), ("private", priv)):
        c = collections.Counter(i["skill"] for i in items)
        print(name, len(items), sorted(c.items()))
    print("untagged", len(untagged))

if __name__ == "__main__":
    main()
