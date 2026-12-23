---
name: phy-diagnose
description: Audit Phi teaching decisions and compare text-only and execution-aware SVMs using synthetic fixtures.
disable-model-invocation: true
---

Inspect tests/diagnose/compare.py and docs/evidence-2026-12-23/diagnose/REPORT.md. Preserve all original outputs. Use only the synthetic train.json and gemma-sealed.json. Check whether the actual app uses rules, local inference or a trained classifier. Label fallback accurately.

Run the sibling svm.py by copying it into a temporary directory beside a copy of the synthetic train.json, passing the path to the synthetic gemma-sealed.json as the sole argument. Use an isolated Python environment with scikit-learn, NumPy and SciPy. Verify 600 training and 80 evaluation rows before interpreting this historical comparison. Check for paraphrase or translation leakage. Report both constrained and unconstrained results. The allowed-action filter already encodes execution context. Compare macro F1, complete pairs, accuracy and language counts. Do not tune on this set.

Test one ambiguous explanation and two distinct explanations of the same faulty return. Show evidence for the selected hint and offer clarification on uncertainty. Keep label scoring separate from generated explanation scoring. Retain the existing production decision path unless independently validated and authorised. These retrospective scores do not measure real learning.

Work in the active checkout. Check git status first, preserve concurrent edits, and use local fixtures. Stay within the requested scope. Do not deploy, push, change billing or touch live Firebase. Report changed paths, actual checks, failures and untested behaviour.
