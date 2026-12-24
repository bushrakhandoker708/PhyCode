"""Which method generalises best? Nested, grouped cross-validation on the training set only (train3.json). No benchmark is read here.

    node --no-warnings --experimental-strip-types tests/diagnose/keywords.mjs > keywords.json
    python tests/diagnose/research.py keywords.json [e5 embeddings.json]

- A group is one idea in English, Bengali and Banglish. Groups with nearly the same sentence are joined first, so no copy crosses a fold.
- Outer: 5 folds, 3 seeds. Inner: 3 folds inside the outer training part choose the settings and fit the calibration.
- Vocabulary, idf, weights and calibration are fitted inside the training part of each fold only.
Writes docs/evidence-2026-12-24/diagnose/research.json."""
import collections, json, pathlib, sys, time, warnings
import numpy as np
import sklearn
from joblib import Parallel, delayed
from scipy.sparse import csr_matrix, hstack
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.svm import LinearSVC
warnings.filterwarnings("ignore")
here = pathlib.Path(__file__).parent
STEPS = ["clarify", "cost", "energy", "interval", "objective", "stopping"]
shipped = json.loads((here.parents[1] / "public/models/phi-diagnose-v3.json").read_text(encoding="utf8"))
FINDINGS, ALLOWED = shipped["findings"], shipped["allowed"]
rows = json.loads((here / "train3.json").read_text(encoding="utf8"))["rows"]
keywords = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf8"))
E5 = np.array(json.loads(pathlib.Path(sys.argv[2]).read_text())["train3"]) if len(sys.argv) > 2 else None
text = [r["text"].lower() for r in rows]
y = np.array([r["label"] for r in rows])
lang = np.array([r["lang"] for r in rows])
finding = np.array([r["finding"] for r in rows])
run = np.array([[float(r["finding"] == f) for f in FINDINGS] for r in rows])
mask = np.array([[s in ALLOWED[r["finding"]] for s in STEPS] for r in rows])

def joined_groups():
    names = {g: i for i, g in enumerate(dict.fromkeys(r["group"] for r in rows))}
    parent = list(range(len(names)))
    def top(a):
        while parent[a] != a: a = parent[a]
        return a
    v = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True).fit_transform(text)
    for i, j in zip(*np.where(np.triu((v @ v.T).toarray(), 1) >= 0.75)):
        parent[top(names[rows[i]["group"]])] = top(names[rows[j]["group"]])
    return np.array([top(names[r["group"]]) for r in rows]), len(names)
groups, before = joined_groups()

# The usual word pattern cuts Bengali words at their vowel signs. This one keeps them whole, and keeps "=" and "<" as words.
WHOLE = r"[\w\u0980-\u09ff]{2,}|[=<>+*/-]"
class Text:
    def __init__(self, words=True, chars=(2, 5), whole=False, evidence=0.0, model="svm", C=1.0, min_df=2, weight=None):
        self.__dict__.update(words=words, chars=chars, whole=whole, evidence=evidence, model=model, C=C, min_df=min_df, weight=weight)
    def x(self, idx, fit=False):
        t = [text[i] for i in idx]
        if fit:
            self.v = ([TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, **({"token_pattern": WHOLE} if self.whole else {}))] if self.words else []) + \
                     ([TfidfVectorizer(analyzer="char_wb", ngram_range=self.chars, sublinear_tf=True, min_df=self.min_df)] if self.chars else [])
            for v in self.v: v.fit(t)
        parts = [v.transform(t) for v in self.v]
        return hstack(parts + ([csr_matrix(run[idx] * self.evidence)] if self.evidence else [])).tocsr()
class Meaning(Text):
    def x(self, idx, fit=False):
        return np.hstack([E5[idx] * 4, run[idx] * self.evidence]) if self.evidence else E5[idx] * 4
def estimator(c):
    return LogisticRegression(C=c.C, max_iter=2000, class_weight=c.weight) if c.model == "lr" else LinearSVC(C=c.C, class_weight=c.weight)
def split(idx, k, seed):
    return [(idx[a], idx[b]) for a, b in StratifiedGroupKFold(k, shuffle=True, random_state=seed).split(idx, y[idx], groups[idx])]
def limited(p, idx):
    """Only the steps that the run allows, summing to one again."""
    p = np.where(mask[idx], p, 0)
    return p / np.maximum(p.sum(1, keepdims=True), 1e-9)
def raw(c, tr, te):
    x = c.x(tr, fit=True)
    m = estimator(c).fit(x, y[tr])
    s = m.predict_proba(c.x(te)) if c.model == "lr" else m.decision_function(c.x(te))
    assert list(m.classes_) == STEPS
    return np.where(mask[te], s, -1e9), m.score(x, y[tr])
def probabilities(c, tr, te, seed):
    """Sigmoid calibration fitted on out-of-fold scores of the training part. The vocabulary of each inner fold is its own."""
    oof, where = [], []
    for a, b in split(tr, 3, seed):
        x = c.x(a, fit=True); m = estimator(c).fit(x, y[a])
        oof.append(m.decision_function(c.x(b))); where.append(b)
    cal = LogisticRegression(C=1.0, max_iter=2000).fit(np.vstack(oof), y[np.concatenate(where)])
    x = c.x(tr, fit=True); m = estimator(c).fit(x, y[tr])
    return limited(cal.predict_proba(m.decision_function(c.x(te))), te)

GRID = [dict(C=C, chars=n) for C in (0.3, 1.0, 3.0) for n in ((2, 5), (3, 5), (2, 4))]
METHODS = {
    "M0 most common step": None, "M1 keywords": None, "M2 run evidence only": None,
    "M3 words only, SVM": (Text, dict(chars=None), [dict(C=C) for C in (0.3, 1.0, 3.0)]),
    "M4 words + letters, SVM (kind in use)": (Text, {}, GRID),
    "M4b the same, Bengali words kept whole": (Text, dict(whole=True), GRID),
    "M5 words + letters, logistic regression": (Text, dict(model="lr"), [dict(C=C, chars=n) for C in (3.0, 10.0, 30.0) for n in ((2, 5), (3, 5))]),
    "M7 text + run evidence, SVM": (Text, dict(whole=True), [dict(C=C, evidence=e) for C in (0.3, 1.0) for e in (0.5, 1.0, 2.0)]),
}
if E5 is not None:
    METHODS["M6 multilingual E5, logistic regression"] = (Meaning, dict(model="lr"), [dict(C=C) for C in (1.0, 3.0, 10.0)])
SEEDS = (11, 12, 13)

def job(name, seed, fold):
    tr, te = split(np.arange(len(rows)), 5, seed)[fold]
    if name.startswith("M0"): pick = np.where(mask[te, STEPS.index(collections.Counter(y[tr]).most_common(1)[0][0])], collections.Counter(y[tr]).most_common(1)[0][0], "clarify"); return name, seed, fold, te, pick, None, None, None
    if name.startswith("M1"): return name, seed, fold, te, np.array([keywords[i] for i in te]), None, None, None
    if name.startswith("M2"):
        usual = {f: collections.Counter(y[tr][finding[tr] == f]).most_common(1)[0][0] for f in FINDINGS}
        return name, seed, fold, te, np.array([usual[f] for f in finding[te]]), None, None, None
    kind, fixed, grid = METHODS[name]
    best = max(grid, key=lambda g: np.mean([np.mean(np.array(STEPS)[raw(kind(**fixed, **g), a, b)[0].argmax(1)] == y[b]) for a, b in split(tr, 3, seed)])) if len(grid) > 1 else grid[0]
    c = kind(**fixed, **best)
    s, fitted = raw(c, tr, te)
    p = probabilities(c, tr, te, seed)
    return name, seed, fold, te, np.array(STEPS)[s.argmax(1)], p, str(best), fitted

def ece(conf, right, bins=10):
    b = np.minimum((conf * bins).astype(int), bins - 1)
    table = [[int((b == i).sum()), round(float(conf[b == i].mean()), 3), round(float(right[b == i].mean()), 3)] for i in range(bins) if (b == i).any()]
    return round(sum(n * abs(c - r) for n, c, r in table) / len(conf), 4), table
def curve(p, te):
    """Phi teaches only when the likeliest step is a teaching step. The surest cases first."""
    pick, conf = p.argmax(1), p.max(1)
    teach = np.where(pick != 0)[0]; order = teach[np.argsort(-conf[teach])]
    right = np.cumsum(np.array(STEPS)[pick[order]] == y[te][order])
    return {f"{int(q*100)}%": round(float(right[int(q * len(te)) - 1] / int(q * len(te))), 3) for q in (0.3, 0.4, 0.5, 0.6, 0.65, 0.7) if int(q * len(te)) <= len(order)}
def summary(picks, te):
    right = picks == y[te]
    return dict(accuracy=right.mean(), macroF1=f1_score(y[te], picks, average="macro", labels=STEPS, zero_division=0), wrongTeaching=((picks != "clarify") & ~right).mean(),
                **{l: right[lang[te] == l].mean() for l in ("en", "bn", "banglish")})

start = time.time()
done = Parallel(n_jobs=8)(delayed(job)(n, s, f) for n in METHODS for s in SEEDS for f in range(5))
by = collections.defaultdict(list)
for d in done: by[d[0]].append(d)
if E5 is not None: # M8: the mean of two calibrated methods, nothing to choose.
    a, b = by["M4b the same, Bengali words kept whole"], by["M6 multilingual E5, logistic regression"]
    by["M8 mean of M4b and M6, calibrated"] = [("M8", u[1], u[2], u[3], np.array(STEPS)[((u[5] + v[5]) / 2).argmax(1)], (u[5] + v[5]) / 2, None, None) for u, v in zip(a, b)]
right_of = {}
out = {"date": time.strftime("%Y-%m-%d"), "sklearn": sklearn.__version__, "training": "train3.json", "rows": len(rows), "groupsBefore": before, "groupsJoined": len(set(groups)), "outer": "5 folds x seeds " + str(SEEDS), "inner": "3 folds", "methods": {}}
for name, ds in by.items():
    parts = [summary(d[4], d[3]) for d in ds]
    res = {k: [round(float(np.mean([p[k] for p in parts])), 3), round(float(np.std([p[k] for p in parts], ddof=1)), 3)] for k in parts[0]}
    r = np.zeros((len(SEEDS), len(rows)));
    for d in ds: r[SEEDS.index(d[1]), d[3]] = d[4] == y[d[3]]
    right_of[name] = r.mean(0)
    res["byStep"] = {s: round(float(right_of[name][y == s].mean()), 3) for s in STEPS}
    if ds[0][5] is not None:
        p, te = np.vstack([d[5] for d in ds]), np.concatenate([d[3] for d in ds])
        hit = np.array(STEPS)[p.argmax(1)] == y[te]
        error, table = ece(p.max(1), hit)
        one = np.array([[s == t for s in STEPS] for t in y[te]], float)
        res |= {"brier": round(float(((p - one) ** 2).sum(1).mean()), 3), "logLoss": round(float(-np.log(np.clip((p * one).sum(1), 1e-6, 1)).mean()), 3), "calibrationError": error, "reliability": table, "rightWhenTeachingAtCoverage": curve(p, te)}
        if ds[0][6]: res["chosen"] = dict(collections.Counter(d[6] for d in ds).most_common(3)); res["trainingAccuracy"] = round(float(np.mean([d[7] for d in ds])), 3)
    out["methods"][name] = res
# Differences from the kind in use, drawing whole groups again.
rng = np.random.default_rng(5); ids = np.unique(groups); base = right_of["M4 words + letters, SVM (kind in use)"]
size = np.array([(groups == g).sum() for g in ids])
for name, r in right_of.items():
    diff = np.array([(r - base)[groups == g].sum() for g in ids]); take = rng.integers(0, len(ids), (4000, len(ids)))
    d = diff[take].sum(1) / size[take].sum(1)
    out["methods"][name]["minusM4"] = [round(float(x), 3) for x in (diff.sum() / size.sum(), *np.quantile(d, [0.025, 0.975]))]

# Harder kinds of "new" for the kind in use, with its shipped settings.
use = lambda: Text()
def held(test):
    te = np.where(test)[0]; tr = np.where(~test & ~np.isin(groups, groups[te]))[0]
    return None if len(set(y[tr])) < 6 else float(np.mean(np.array(STEPS)[raw(use(), tr, te)[0].argmax(1)] == y[te]))
out["unseenRunFinding"] = {f: round(v, 3) for f in FINDINGS if (v := held(finding == f)) is not None}
def language(l):
    vals = []
    for tr, te in split(np.arange(len(rows)), 5, 11):
        a, b = tr[lang[tr] != l], te[lang[te] == l]
        vals.append(np.mean(np.array(STEPS)[raw(use(), a, b)[0].argmax(1)] == y[b]))
    return round(float(np.mean(vals)), 3)
out["languageNeverTrained"] = {l: language(l) for l in ("en", "bn", "banglish")}
def learn(share, seed):
    res = []
    for tr, te in split(np.arange(len(rows)), 5, seed):
        g = np.unique(groups[tr]); keep = np.random.default_rng(seed).permutation(g)[: int(len(g) * share)]
        a = tr[np.isin(groups[tr], keep)]
        s, fitted = raw(use(), a, te); res.append((fitted, np.mean(np.array(STEPS)[s.argmax(1)] == y[te])))
    return np.mean(res, 0)
shares = (0.2, 0.4, 0.6, 0.8, 1.0)
curves = Parallel(n_jobs=8)(delayed(learn)(q, s) for q in shares for s in SEEDS)
out["learningCurve"] = [{"share": q, "training": round(float(np.mean([curves[i * 3 + k][0] for k in range(3)])), 3), "unseen": round(float(np.mean([curves[i * 3 + k][1] for k in range(3)])), 3)} for i, q in enumerate(shares)]
(here.parents[1] / "docs/evidence-2026-12-24/diagnose/research.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
print(f"{time.time() - start:.0f} s, groups {before} -> {len(set(groups))}")
for n, r in out["methods"].items(): print(n, {k: v for k, v in r.items() if k not in ("reliability", "byStep")}, r["byStep"])
print({k: out[k] for k in ("unseenRunFinding", "languageNeverTrained", "learningCurve")})
