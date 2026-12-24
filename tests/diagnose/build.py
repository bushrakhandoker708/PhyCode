"""Turns tests/diagnose/train/*.txt into train.json. One line is one group of the same idea in English, Bengali and Banglish.
Groups are never split between folds, so a translation never helps to score its own original.
python tests/diagnose/build.py      writes train.json, the 600 examples of model v1
python tests/diagnose/build.py 2    adds train-v2/*.txt and writes train2.json
python tests/diagnose/build.py 3    adds train-v3/*.txt too and writes train3.json"""
import json, pathlib, sys
THREE = "3" in sys.argv[1:]
TWO = THREE or "2" in sys.argv[1:]
here = pathlib.Path(__file__).parent
rows, groups = [], 0
for path in sorted((here / "train").glob("*.txt")) + (sorted((here / "train-v2").glob("*.txt")) if TWO else []) + (sorted((here / "train-v3").glob("*.txt")) if THREE else []):
    label = path.stem
    for line in path.read_text(encoding="utf8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        finding, *texts = [part.strip() for part in line.split(" | ")]
        assert len(texts) == 3, line
        for text, lang in zip(texts, ("en", "bn", "banglish")):
            if text:
                rows.append({"group": f"{label}-{groups}", "finding": finding, "text": text, "label": label, "lang": lang, "source": "synthetic, written by the developer with AI help (Claude), " + ("23" if path.parent.name == "train" else "24") + " Dec 2026"})
        groups += 1
(here / ("train3.json" if THREE else "train2.json" if TWO else "train.json")).write_text(json.dumps({"about": "Training examples for Phi Diagnose. All synthetic: written by the developer with AI help, not by students. Never present them as real student words.", "rows": rows}, ensure_ascii=False, indent=0) + "\n", encoding="utf8")
counts = {}
for row in rows:
    counts[row["label"]] = counts.get(row["label"], 0) + 1
print(len(rows), "examples in", groups, "groups", counts)
