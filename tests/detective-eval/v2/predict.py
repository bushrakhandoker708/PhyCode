"""Shares of every trained model for a file of features. python predict.py <models.pkl> <features.json> <out.json>"""
import json, pickle, sys
import numpy as np
m = pickle.load(open(sys.argv[1], "rb")); d = json.load(open(sys.argv[2], encoding="utf8")); rows = d["rows"]
X = {"run": np.array([r["run"] for r in rows], float), "code": np.array([r["text"] for r in rows], float)}; X["both"] = np.hstack([X["run"], X["code"]])
out = {}
for (name, reads), model in m["models"].items():
    c = [str(k) for k in model.classes_]
    p = model.predict_proba(X[reads]) if hasattr(model, "predict_proba") else (lambda s: (s == s.max(1, keepdims=True)).astype(float))(model.decision_function(X[reads]))
    out[f"{name}, {reads}"] = [dict(zip(c, map(float, r))) for r in p]
json.dump({"chosen": f"{m['name']}, {m['reads']}", "shares": out}, open(sys.argv[3], "w"))
