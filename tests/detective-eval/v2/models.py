"""Compares small models on train.txt only, with whole problems left out, then trains the best one for the frozen test.
Right programs are not in it: the physics already tells right from wrong. python models.py <features.json> <chosen.pkl>"""
import json, pickle, sys, warnings
import numpy as np
from sklearn.ensemble import ExtraTreesClassifier, HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.model_selection import LeaveOneGroupOut
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC
warnings.filterwarnings("error", category=UserWarning)
d = json.load(open(sys.argv[1], encoding="utf8")); rows = [r for r in d["rows"] if r["label"] != "ok"]
y = np.array([r["label"] for r in rows]); g = np.array([r["id"] for r in rows])
X = {"run": np.array([r["run"] for r in rows], float), "code": np.array([r["text"] for r in rows], float)}; X["both"] = np.hstack([X["run"], X["code"]])
M = {"logistic regression": lambda: make_pipeline(StandardScaler(), LogisticRegression(C=0.3, max_iter=5000, class_weight="balanced")),
     "linear SVM": lambda: make_pipeline(StandardScaler(), LinearSVC(C=0.03, max_iter=50000, class_weight="balanced")),
     "random forest": lambda: RandomForestClassifier(400, min_samples_leaf=2, class_weight="balanced", random_state=0, n_jobs=4),
     "extra trees": lambda: ExtraTreesClassifier(400, min_samples_leaf=2, class_weight="balanced", random_state=0, n_jobs=4),
     "gradient boosting": lambda: HistGradientBoostingClassifier(max_iter=120, learning_rate=0.08, min_samples_leaf=8, class_weight="balanced", random_state=0)}
print(len(rows), "wrong programs,", len(set(g)), "problems; each problem is left out once"); print("| Model | Reads | Right | Macro F1 | Worst problem |\n|---|---|---|---|---|")
best = None
for name, make in M.items():
    for reads, Z in X.items():
        p = np.empty(len(y), object)
        for tr, te in LeaveOneGroupOut().split(Z, y, g): p[te] = make().fit(Z[tr], y[tr]).predict(Z[te])
        f = f1_score(y, p, average="macro"); worst = min((np.mean(p[g == k] == y[g == k]), k) for k in set(g))
        print(f"| {name} | {reads} | {np.mean(p == y):.2f} | {f:.2f} | {worst[0]:.2f} ({worst[1]}) |")
        if name != "linear SVM" and (best is None or f > best[0]): best = (f, name, reads)  # the engine needs shares, and an SVM margin is not one
print("chosen by macro F1 among models that give shares:", best[1], "on", best[2])
pickle.dump({"name": best[1], "reads": best[2], "models": {(n, r): m().fit(Z, y) for n, m in M.items() for r, Z in X.items()}}, open(sys.argv[2], "wb"))
