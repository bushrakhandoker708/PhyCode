"""Phi Diagnose: trains the classifier that ships in the browser, exports it, and writes the numbers the browser must match.

One command, run from the repository root:
    python tests/diagnose/export.py

It trains only on tests/diagnose/train.json (synthetic). Every choice (text only or text + run evidence, the "not sure" margin)
is made by grouped cross-validation on that training set. The sealed set (tests/diagnose/sealed.json) is scored once at the end
and is never used to choose anything. Real people's explanations (tests/diagnose/real/) are never read here.

Writes:
    public/models/phi-diagnose-v<version>.json   the model: vocabularies, idf, weights, class order, allowed steps, metadata
    tests/diagnose/parity.json                    Python's scores for the sealed set and hard inputs, for tests/diagnose-parity.mjs
"""
import hashlib, json, pathlib, sys, datetime
import numpy as np
import sklearn
from scipy.sparse import hstack, csr_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.model_selection import GroupKFold

VERSION = 3 if "3" in sys.argv[1:] else 2 if "2" in sys.argv[1:] else 1
TRAIN = {1: "train.json", 2: "train2.json", 3: "train3.json"}[VERSION]
root = pathlib.Path(__file__).resolve().parents[2]
here = root / "tests" / "diagnose"
ACTIONS = ["energy", "objective", "interval", "stopping", "cost", "clarify"]
FINDINGS = ["first-success", "wrong-way", "wrong-speed", "returns-failing-speed", "stops-early", "slow-search", "no-search", "never-stops", "name", "python-error"]
# The same list as ALLOWED in src/mission/mentor.ts. tests/diagnose-parity.mjs checks that they are equal.
ALLOWED = {
    "first-success": ["objective", "energy", "interval", "clarify"],
    "wrong-way": ["interval", "energy", "objective", "clarify"],
    "wrong-speed": ["interval", "stopping", "energy", "clarify"],
    "returns-failing-speed": ["stopping", "interval", "energy", "clarify"],
    "stops-early": ["stopping", "interval", "objective", "clarify"],
    "slow-search": ["cost", "energy", "clarify"],
    "no-search": ["cost", "interval", "objective", "energy", "clarify"],
    "never-stops": ["interval", "stopping", "clarify"],
    "name": ["clarify", "interval"],
    "python-error": ["clarify", "interval", "stopping"],
}
EVIDENCE_WEIGHT = 2.0

train_raw = (here / TRAIN).read_bytes()
train = json.loads(train_raw)["rows"]
sealed_pairs = json.loads((here / "sealed.json").read_text(encoding="utf8"))["pairs"]
sealed = [dict(side[1], finding=pair["finding"], pair=i) for i, pair in enumerate(sealed_pairs) for side in (("a", pair["a"]), ("b", pair["b"]))]
assert (len(train) == 600 or VERSION > 1) and len(sealed) == 80, (len(train), len(sealed))


class Model:
    """TF-IDF of words (1 and 2) and of letter groups inside words (2 to 5), and optionally which finding the run produced."""

    def __init__(self, evidence):
        self.words = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)
        self.chars = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True, min_df=2)
        self.evidence = evidence

    def features(self, rows, fit=False):
        texts = [r["text"].lower() for r in rows]
        parts = [self.words.fit_transform(texts) if fit else self.words.transform(texts), self.chars.fit_transform(texts) if fit else self.chars.transform(texts)]
        if self.evidence:
            parts.append(csr_matrix(np.array([[EVIDENCE_WEIGHT if r["finding"] == f else 0.0 for f in FINDINGS] for r in rows])))
        return hstack(parts).tocsr()

    def fit(self, rows):
        self.svm = LinearSVC(C=1.0).fit(self.features(rows, fit=True), [r["label"] for r in rows])
        return self

    def scores(self, rows):
        return self.svm.decision_function(self.features(rows))


def choose(score_row, classes, allowed, margin):
    """The best allowed step. When the best two allowed steps are closer than the margin, Phi asks instead of guessing."""
    ranked = sorted(allowed, key=lambda a: -score_row[classes.index(a)])
    gap = score_row[classes.index(ranked[0])] - score_row[classes.index(ranked[1])] if len(ranked) > 1 else float("inf")
    return ("clarify" if gap < margin and "clarify" in allowed else ranked[0]), gap


# 1. Cross-validation on the training set only: grouped, so a translation never scores its own original.
groups = [r["group"] for r in train]
labels = [r["label"] for r in train]
cv = {}
for evidence in (False, True):
    out = [None] * len(train)
    for fit_i, test_i in GroupKFold(n_splits=5).split(train, labels, groups):
        m = Model(evidence).fit([train[i] for i in fit_i])
        s = m.scores([train[i] for i in test_i])
        for i, row in zip(test_i, s):
            out[i] = (list(row), list(m.svm.classes_))
    cv[evidence] = out

MARGINS = [round(x * 0.05, 2) for x in range(0, 21)]
def cv_accuracy(evidence, margin):
    right = 0
    for r, (row, classes) in zip(train, cv[evidence]):
        right += choose(row, classes, ALLOWED[r["finding"]], margin)[0] == r["label"]
    return right / len(train)

table = {f"{'text+run' if e else 'text'}@{m}": round(cv_accuracy(e, m), 4) for e in (False, True) for m in MARGINS}
best_text = max(MARGINS, key=lambda m: (cv_accuracy(False, m), -m))
best_run = max(MARGINS, key=lambda m: (cv_accuracy(True, m), -m))
# Text + run evidence only if it is better in cross-validation; on a tie the simpler text-only model ships.
evidence = cv_accuracy(True, best_run) > cv_accuracy(False, best_text)
margin = best_run if evidence else best_text
print("cross-validation (training set only):", {"text": (best_text, cv_accuracy(False, best_text)), "text+run": (best_run, cv_accuracy(True, best_run))}, "ships:", "text+run" if evidence else "text", "margin", margin)

# 2. The shipped model, trained on all 600.
model = Model(evidence).fit(train)
classes = list(model.svm.classes_)

def vocab(v):
    terms = [None] * len(v.vocabulary_)
    for term, i in v.vocabulary_.items():
        terms[i] = term
    return {"terms": terms, "idf": [float(x) for x in v.idf_]}

coef = model.svm.coef_
exported = {
    "name": "Phi Diagnose",
    "version": VERSION,
    "kind": "TF-IDF (words 1-2, letters in words 2-5) + linear SVM, scikit-learn " + sklearn.__version__,
    "trained": datetime.date.today().isoformat(),
    "training": {"file": f"tests/diagnose/{TRAIN}", "rows": len(train), "sha256": hashlib.sha256(train_raw).hexdigest(), "synthetic": True},
    "evidence": evidence,
    "evidenceWeight": EVIDENCE_WEIGHT,
    "findings": FINDINGS,
    "margin": margin,
    "classes": classes,
    "allowed": ALLOWED,
    "words": vocab(model.words),
    "chars": vocab(model.chars),
    "coef": [[float(x) for x in row] for row in coef],
    "intercept": [float(x) for x in model.svm.intercept_],
    "crossValidation": table,
}

# 3. The sealed set, once, after every choice above was made.
def score(rows, margin):
    s = model.scores(rows)
    picks = [choose(list(row), classes, ALLOWED[r["finding"]], margin)[0] for row, r in zip(s, rows)]
    right = sum(p == r["expect"] for p, r in zip(picks, rows))
    pairs = {}
    for p, r in zip(picks, rows):
        pairs.setdefault(r["pair"], []).append(p == r["expect"])
    return right, sum(map(all, pairs.values()))

exported["sealed"] = {
    "note": "Scored once after training; never used to choose. Same author as the training data, so probably too high.",
    "withMargin": dict(zip(("right", "pairs"), score(sealed, margin))),
    "withoutMargin": dict(zip(("right", "pairs"), score(sealed, 0.0))),
    "of": len(sealed),
}
print("sealed set:", exported["sealed"])

models = root / "public" / "models"
models.mkdir(parents=True, exist_ok=True)
path = models / f"phi-diagnose-v{VERSION}.json"
path.write_text(json.dumps(exported, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
print("wrote", path.relative_to(root), path.stat().st_size, "bytes")

# 4. What the browser must reproduce: scores, not only labels, for the sealed set and inputs that are easy to get wrong.
HARD = ["", "   ", "\t\n", "😀🚀 idk", "I RETURNED LOW", "Ｒｏｃｋｅｔ ｈｅａｖｙ", "café naïve", "İstanbul rocket", "low  =  mid\t\tbecause", "ভর বেশি হলে বেশি গতি লাগে",
        "আমি low ফেরত দিয়েছি কারণ লুপ শেষ", "amar rocket bhari tai beshi speed lage", "x" * 400, "a", "!!!", "12.5 km/s escapes", "gravity always pulls it back, however fast"]
hard = [{"text": t, "finding": f} for t in HARD for f in ("returns-failing-speed", "first-success")]
cases = [{"text": r["text"], "finding": r["finding"], "expect": r.get("expect")} for r in sealed] + hard
s = model.scores(cases)
parity = {
    "model": path.name,
    "cases": [dict(c, scores=[float(x) for x in row], pick=choose(list(row), classes, ALLOWED[c["finding"]], margin)[0]) for c, row in zip(cases, s)],
}
(here / ("parity.json" if VERSION == 1 else f"parity{VERSION}.json")).write_text(json.dumps(parity, ensure_ascii=False, indent=0), encoding="utf8")
print("wrote the parity file", len(cases), "cases")
