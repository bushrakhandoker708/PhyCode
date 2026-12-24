"""Leakage audit of every Phi Diagnose set. python tests/diagnose/audit.py [e5 embeddings.json]
Looks for the same or nearly the same sentence: exact, normalised (case, punctuation, spaces, Bengali digits), letter similarity, and meaning
(multilingual E5, when a file is given). Changes nothing. Writes docs/evidence-2026-12-24/diagnose/leakage.json."""
import collections, hashlib, json, pathlib, re, sys, unicodedata
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
here = pathlib.Path(__file__).parent
sys.stdout.reconfigure(encoding="utf8")
NEAR, MEANING = 0.75, 0.95
def load(name):
    d = json.loads((here / f"{name}.json").read_text(encoding="utf8"))
    rows = [s for p in d["pairs"] for s in (dict(p["a"], finding=p["finding"]), dict(p["b"], finding=p["finding"]))] if "pairs" in d else d["rows"]
    return [dict(r, label=r.get("label", r.get("expect")), group=r.get("group", r.get("idea"))) for r in rows]
def norm(t):
    t = unicodedata.normalize("NFKC", t).lower().translate({ord(c): str(i) for i, c in enumerate("০১২৩৪৫৬৭৮৯")})
    return " ".join(re.sub(r"[^\w\u0980-\u09ff\s.=+*/^<>-]|[.](?!\d)|।", " ", t).split())
names = ["train3", "dev3", "benchmark", "benchmark2", "benchmark3", "uncertainty-dev", "uncertainty-test", "sealed"]
sets = {n: load(n) for n in names}
emb = json.loads(pathlib.Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else None
chars = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True).fit([norm(r["text"]) for s in sets.values() for r in s])
vec = {n: chars.transform([norm(r["text"]) for r in s]) for n, s in sets.items()}
out = {"thresholds": {"letters": NEAR, "meaning": MEANING}, "sets": {}, "againstTraining": {}, "insideTraining": {}}
for n, s in sets.items():
    count = lambda k: dict(collections.Counter(str(r.get(k, "?")) for r in s))
    out["sets"][n] = {"rows": len(s), "unique": len({norm(r["text"]) for r in s}), "groups": len({r["group"] for r in s if r["group"] is not None}) or None, "language": count("lang"), "label": count("label"),
        "human": 0, "sha256": hashlib.sha256((here / f"{n}.json").read_bytes()).hexdigest()}
train = sets["train3"]
exact, normal = {r["text"] for r in train}, {norm(r["text"]) for r in train}
review = []
for n in names[1:]:
    s, sim = sets[n], (vec[n] @ vec["train3"].T).toarray()
    best, at = sim.max(1), sim.argmax(1)
    res = {"exact": sum(r["text"] in exact for r in s), "normalised": sum(norm(r["text"]) in normal for r in s), "nearLetters": int((best >= NEAR).sum()), "medianClosestLetters": round(float(np.median(best)), 3)}
    if emb:
        m = np.array(emb[n]) @ np.array(emb["train3"]).T
        res |= {"nearMeaning": int((m.max(1) >= MEANING).sum()), "medianClosestMeaning": round(float(np.median(m.max(1))), 3)}
    else: m = None
    out["againstTraining"][n] = res
    for i, r in enumerate(s):
        j = int(at[i]); k = int(m[i].argmax()) if m is not None else j
        if best[i] >= NEAR or (m is not None and m[i, k] >= MEANING):
            t = train[j] if best[i] >= NEAR else train[k]
            review.append({"set": n, "text": r["text"], "label": r["label"], "training": t["text"], "trainingLabel": t["label"], "letters": round(float(best[i]), 2), "meaning": round(float(m[i, k]), 3) if m is not None else None})
# Near copies between two training groups would leak across cross-validation folds.
sim = (vec["train3"] @ vec["train3"].T).toarray()
pairs = [(i, j) for i, j in zip(*np.where(np.triu(sim, 1) >= NEAR)) if train[i]["group"] != train[j]["group"]]
out["insideTraining"] = {"nearPairsAcrossGroups": len(pairs), "withDifferentLabel": sum(train[i]["label"] != train[j]["label"] for i, j in pairs), "examples": [[train[i]["text"], train[j]["text"], train[i]["label"], train[j]["label"], round(float(sim[i, j]), 2)] for i, j in pairs[:40]]}
openings = collections.Counter(" ".join(norm(r["text"]).split()[:2]) for r in train if r["lang"] == "en")
out["insideTraining"]["commonEnglishOpenings"] = openings.most_common(8)
out["review"] = review
(here.parents[1] / "docs/evidence-2026-12-24/diagnose/leakage.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
print(json.dumps({k: v for k, v in out.items() if k in ("againstTraining",)}, indent=0)); print({k: v for k, v in out["insideTraining"].items() if k != "examples"}); print({n: (v["rows"], v["unique"], v["groups"]) for n, v in out["sets"].items()})
for r in review[:60]: print(r["set"], "|", r["text"], "|", r["training"], "|", r["label"], r["trainingLabel"], r["letters"], r["meaning"])
