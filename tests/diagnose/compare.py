"""Phi Diagnose: compares ways of choosing the teaching step on the sealed set, after training only on train.json.
python tests/diagnose/compare.py docs/evidence-2026-12-23/diagnose/gemma-sealed.json [e5.json]
Every prediction is limited to the steps the run allows, as in the product."""
import json, pathlib, pickle, sys, time
import numpy as np
from scipy.sparse import hstack, csr_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.metrics import f1_score, confusion_matrix
from sklearn.model_selection import GroupKFold

here = pathlib.Path(__file__).parent
ACTIONS = ["energy", "objective", "interval", "stopping", "cost", "clarify"]
FINDINGS = ["first-success", "wrong-way", "wrong-speed", "returns-failing-speed", "stops-early", "slow-search", "no-search", "never-stops", "name", "python-error"]
train = json.loads((here / "train.json").read_text(encoding="utf8"))["rows"]
sealed = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf8"))["rows"]
e5 = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf8")) if len(sys.argv) > 2 else None

def evidence(rows):
    return csr_matrix(np.array([[1.0 if r["finding"] == f else 0.0 for f in FINDINGS] for r in rows]))

class Text:
    """TF-IDF of words and of letter groups, so misspellings, Banglish and Bengali share pieces."""
    def __init__(self, use_evidence, kind):
        self.words = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)
        self.chars = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True, min_df=2)
        self.use_evidence, self.kind = use_evidence, kind
    def features(self, rows, fit=False):
        texts = [r["text"].lower() for r in rows]
        parts = [self.words.fit_transform(texts) if fit else self.words.transform(texts), self.chars.fit_transform(texts) if fit else self.chars.transform(texts)]
        if self.use_evidence:
            parts.append(evidence(rows) * 2.0)
        return hstack(parts).tocsr()
    def fit(self, rows):
        x = self.features(rows, fit=True)
        self.model = LogisticRegression(C=10, max_iter=3000) if self.kind == "lr" else LinearSVC(C=1.0)
        self.model.fit(x, [r["label"] for r in rows])
        return self
    def scores(self, rows):
        x = self.features(rows)
        s = self.model.predict_proba(x) if self.kind == "lr" else self.model.decision_function(x)
        return [{c: float(v) for c, v in zip(self.model.classes_, row)} for row in s]

def pick(score, allowed):
    best = max(allowed, key=lambda a: score.get(a, -1e9))
    if score.get(best, None) is None:
        return "clarify"
    return best

def confidence(score, allowed):
    total = sum(score.get(a, 0) for a in allowed) or 1
    return max(score.get(a, 0) for a in allowed) / total

def allowed_of(r):
    return r.get("allowed") or ALLOWED[r["finding"]]

ALLOWED = {r["finding"]: r["allowed"] for r in sealed}

def report(name, predicted, rows, ms=None, size=None):
    truth = [r["expect"] for r in rows]
    acc = float(np.mean([p == t for p, t in zip(predicted, truth)]))
    macro = f1_score(truth, predicted, labels=ACTIONS, average="macro", zero_division=0)
    per_class = dict(zip(ACTIONS, [round(v, 3) for v in f1_score(truth, predicted, labels=ACTIONS, average=None, zero_division=0)]))
    per_lang = {}
    for lang in ("en", "bn", "banglish"):
        idx = [i for i, r in enumerate(rows) if r["lang"] == lang]
        per_lang[lang] = f"{sum(predicted[i] == truth[i] for i in idx)}/{len(idx)}"
    pairs = {}
    for i, r in enumerate(rows):
        pairs.setdefault(r["pair"], []).append(predicted[i] == truth[i])
    pair_right = sum(all(v) for v in pairs.values())
    return {"method": name, "accuracy": round(acc, 3), "right": f"{sum(p == t for p, t in zip(predicted, truth))}/{len(truth)}", "macroF1": round(macro, 3), "pairs": f"{pair_right}/{len(pairs)}", "perLanguage": per_lang, "perStep": per_class,
            "confusion": {"labels": ACTIONS, "rows_truth_cols_predicted": confusion_matrix(truth, predicted, labels=ACTIONS).tolist()}, "msPerItem": ms, "size": size}

# Development only: grouped cross-validation on the training set, so a translation never helps its own original.
def cv(make):
    folds = GroupKFold(n_splits=5)
    right = 0
    groups = [r["group"] for r in train]
    for tr, te in folds.split(train, groups=groups):
        m = make().fit([train[i] for i in tr])
        sc = m.scores([train[i] for i in te])
        right += sum(pick(s, ALLOWED_TRAIN[train[i]["finding"]]) == train[i]["label"] for s, i in zip(sc, te))
    return round(right / len(train), 3)

from importlib import util
sys.path.insert(0, str(here))
ALLOWED_TRAIN = {
  "first-success": ["objective", "energy", "interval", "clarify"], "wrong-way": ["interval", "energy", "objective", "clarify"], "wrong-speed": ["interval", "stopping", "energy", "clarify"],
  "returns-failing-speed": ["stopping", "interval", "energy", "clarify"], "stops-early": ["stopping", "interval", "objective", "clarify"], "slow-search": ["cost", "energy", "clarify"],
  "no-search": ["cost", "interval", "objective", "energy", "clarify"], "never-stops": ["interval", "stopping", "clarify"], "name": ["clarify", "interval"], "python-error": ["clarify", "interval", "stopping"],
}
for f, a in ALLOWED.items():
    assert ALLOWED_TRAIN[f] == a, f

results, development = [], {}
results.append(report("word matching (current product without a model)", [r["lexical"] for r in sealed], sealed))
# Evidence only: the most common step for that finding in the training set.
common = {}
for f in FINDINGS:
    labels = [r["label"] for r in train if r["finding"] == f]
    common[f] = max(set(labels), key=labels.count) if labels else "clarify"
results.append(report("run evidence only (most common step for the finding)", [common[r["finding"]] for r in sealed], sealed))

models = {}
for name, make in [("TF-IDF + logistic regression, text only", lambda: Text(False, "lr")), ("TF-IDF + logistic regression, text + evidence", lambda: Text(True, "lr")), ("TF-IDF + linear SVM, text + evidence", lambda: Text(True, "svm"))]:
    development[name] = cv(make)
    m = make().fit(train)
    t0 = time.perf_counter()
    sc = m.scores(sealed)
    ms = round((time.perf_counter() - t0) * 1000 / len(sealed), 3)
    size = len(pickle.dumps(m))
    models[name] = (m, sc)
    results.append(report(name, [pick(s, allowed_of(r)) for s, r in zip(sc, sealed)], sealed, ms, f"{size // 1024} KB pickled"))

if e5:
    results.append(report(e5["method"], e5["predicted"], sealed, e5.get("msPerItem"), e5.get("size")))
    development[e5["method"]] = e5.get("cv")

gemma = [r["model"] or "clarify" for r in sealed]
times = sorted(r["ms"] for r in sealed)
results.append(report("Gemma 4 E4B on this computer (step only, JSON schema)", gemma, sealed, times[len(times) // 2], "6.1 GB"))
# Classifier + Gemma: the classifier decides when it is sure (threshold 0.6, fixed before the run), Gemma otherwise.
lr, sc = models["TF-IDF + logistic regression, text + evidence"]
mixed = [pick(s, allowed_of(r)) if confidence(s, allowed_of(r)) >= 0.6 else g for s, r, g in zip(sc, sealed, gemma)]
share = sum(confidence(s, allowed_of(r)) >= 0.6 for s, r in zip(sc, sealed)) / len(sealed)
results.append(report(f"classifier when sure (>= 0.6, {share:.0%} of items), Gemma otherwise", mixed, sealed))
invalid_words = sum(not r["replyOk"] for r in sealed)
out = {"date": time.strftime("%Y-%m-%d"), "sealed": f"tests/diagnose/sealed.json, {len(sealed)} explanations in {len(set(r['pair'] for r in sealed))} pairs, written by the developer with AI help",
       "training": f"tests/diagnose/train.json, {len(train)} synthetic examples in {len(set(r['group'] for r in train))} groups", "gemmaRepliesRejected": invalid_words,
       "developmentGroupedCV": development, "results": results}
print(json.dumps(out, ensure_ascii=False, indent=1))
