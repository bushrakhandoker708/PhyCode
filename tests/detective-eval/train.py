"""Chooses and trains the small model on train.txt only. frozen.txt is not read here.
python tests/detective-eval/train.py <train.json> <model.json>"""
import json, sys, collections
import numpy as np
from scipy.sparse import csr_matrix, hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.metrics import f1_score
data = json.load(open(sys.argv[1], encoding="utf8"))
rows = [r for r in data["rows"]]
y = np.array([r["label"] for r in rows]); X = np.array([r["x"] for r in rows], float)
problems = np.array([r["id"] for r in rows]); styles = np.array([r["group"] for r in rows])
TOKEN = r"\*\*|//|<=|>=|==|[A-Za-z_]+|\d+\.?\d*|[-+*/()<>]"
def vec(): return TfidfVectorizer(token_pattern=TOKEN, ngram_range=(1, 3), sublinear_tf=True, lowercase=False)
code = [r["code"] for r in rows]
def fit(kind, idx, C):
    parts, v = [], None
    if kind != "numbers": v = vec(); parts.append(v.fit_transform([code[i] for i in idx]))
    if kind != "code": parts.append(csr_matrix(X[idx]))
    m = LinearSVC(C=C, class_weight="balanced", max_iter=20000).fit(hstack(parts).tocsr(), y[idx])
    return v, m
def scores(v, m, kind, idx):
    parts = []
    if kind != "numbers": parts.append(v.transform([code[i] for i in idx]))
    if kind != "code": parts.append(csr_matrix(X[idx]))
    return m.classes_, m.decision_function(hstack(parts).tocsr())
def left_out(kind, C, groups):
    best, gap = np.empty(len(y), object), np.zeros(len(y))
    for g in sorted(set(groups)):
        tr, te = np.where(groups != g)[0], np.where(groups == g)[0]
        c, s = scores(*fit(kind, tr, C), kind, te)
        order = np.argsort(-s, 1); best[te] = c[order[:, 0]]; gap[te] = s[np.arange(len(te)), order[:, 0]] - s[np.arange(len(te)), order[:, 1]]
    return best, gap
print("| model reads | C | whole problem left out: right, macro F1 | style left out: right |")
table = {}
for kind in ["code", "numbers", "both"]:
    for C in [0.1, 1, 10]:
        b, g = left_out(kind, C, problems); s, _ = left_out(kind, C, styles)
        table[kind, C] = (np.mean(b == y), f1_score(y, b, average="macro"), np.mean(s == y))
        print(f"| {kind} | {C} | {table[kind, C][0]:.3f}, {table[kind, C][1]:.3f} | {table[kind, C][2]:.3f} |")
out = {}
for kind in ["code", "numbers", "both"]:
    C = max([0.1, 1, 10], key=lambda c: table[kind, c][1])
    b, g = left_out(kind, C, problems)
    # The smallest gap from which at least 85% of the answers on a left-out problem are right; at least 40 answers must remain.
    limit = next((float(t) for t in np.unique(np.quantile(g, np.linspace(0, .95, 60))) if (g >= t).sum() >= 40 and np.mean(b[g >= t] == y[g >= t]) >= .85), None)
    found = limit is not None
    if not found: limit = max((float(t) for t in np.quantile(g, np.linspace(0, .9, 40))), key=lambda t: np.mean(b[g >= t] == y[g >= t]))
    keep = g >= limit
    print(f"{kind}: C {C}, asks below a gap of {limit:.3f}; on left-out problems it then answers {keep.mean():.2f} and is right in {np.mean(b[keep] == y[keep]):.2f}" + ("" if found else " (85% was never reached; this is the best limit)"))
    v, m = fit(kind, np.arange(len(y)), C)
    out[kind] = dict(C=C, limit=limit, classes=list(m.classes_), coef=m.coef_.round(5).tolist(), intercept=m.intercept_.round(5).tolist(), terms=[t for t, _ in sorted(v.vocabulary_.items(), key=lambda kv: kv[1])] if v else [], idf=v.idf_.round(6).tolist() if v else [])
json.dump(dict(names=data["names"], models=out), open(sys.argv[2], "w", encoding="utf8"))
