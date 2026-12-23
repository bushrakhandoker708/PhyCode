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

def allowed_of(r):
    return r.get("allowed") or ALLOWED[r["finding"]]

ALLOWED = {r["finding"]: r["allowed"] for r in sealed}

import sklearn
np.random.seed(42)
truth=[r['expect'] for r in sealed]
print('Retrospective | sklearn',sklearn.__version__,len(train),len(sealed))
for combined in [False,True]:
    scores=Text(combined,'svm').fit(train).scores(sealed)
    for constrained in [False,True]:
        pred=[pick(sc,allowed_of(r) if constrained else ACTIONS) for sc,r in zip(scores,sealed)]
        pairs={}
        langs={}
        for r,a,b in zip(sealed,truth,pred):
            pairs.setdefault(r['pair'],[]).append(a==b)
            langs.setdefault(r['lang'],[]).append(a==b)
        print('text+run' if combined else 'text','filter',constrained,
              'right',sum(a==b for a,b in zip(pred,truth)), 'macro F1',
              round(f1_score(truth,pred,labels=ACTIONS,average='macro',zero_division=0),3),
              'complete pairs',sum(map(all,pairs.values())),
              {k:(sum(v),len(v)) for k,v in langs.items()})
