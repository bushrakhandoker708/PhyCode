"""Logistic regression on multilingual E5 small embeddings (Xenova/multilingual-e5-small, 8-bit ONNX, made with transformers.js).
python tests/diagnose/e5.py <embeddings.json> <gemma-sealed.json> <out.json>"""
import json, pathlib, sys
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
here = pathlib.Path(__file__).parent
FINDINGS = ["first-success", "wrong-way", "wrong-speed", "returns-failing-speed", "stops-early", "slow-search", "no-search", "never-stops", "name", "python-error"]
emb = json.loads(pathlib.Path(sys.argv[1]).read_text())
train = json.loads((here / "train.json").read_text(encoding="utf8"))["rows"]
sealed = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf8"))["rows"]
ALLOWED = {r["finding"]: r["allowed"] for r in sealed}
ALLOWED.update({"name": ["clarify", "interval"]})
def x(vectors, rows):
    return np.hstack([np.array(vectors), np.array([[1.0 if r["finding"] == f else 0.0 for f in FINDINGS] for r in rows])])
def pick(model, row, allowed):
    p = dict(zip(model.classes_, model.predict_proba(row.reshape(1, -1))[0]))
    return max(allowed, key=lambda a: p.get(a, -1))
xt, yt = x(emb["train"], train), [r["label"] for r in train]
right = 0
for tr, te in GroupKFold(5).split(xt, groups=[r["group"] for r in train]):
    m = LogisticRegression(C=10, max_iter=3000).fit(xt[tr], [yt[i] for i in tr])
    right += sum(pick(m, xt[i], ALLOWED.get(train[i]["finding"], ["clarify"])) == yt[i] for i in te)
m = LogisticRegression(C=10, max_iter=3000).fit(xt, yt)
xs = x(emb["sealed"], sealed)
pred = [pick(m, xs[i], r["allowed"]) for i, r in enumerate(sealed)]
pathlib.Path(sys.argv[3]).write_text(json.dumps({"method": "multilingual E5 small (8-bit) + logistic regression, text + evidence", "predicted": pred, "cv": round(right / len(train), 3), "msPerItem": round(emb["ms"], 1), "size": "about 118 MB model"}))
