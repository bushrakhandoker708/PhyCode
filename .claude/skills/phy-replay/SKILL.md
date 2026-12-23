---
name: phy-replay
description: Synchronise recorded student Python calls with the search interval, graph and space view.
disable-model-invocation: true
---

Trace runMission through the worker and src/components/Mission/DualVisualiser.tsx. Use the existing recorded state index and calls count as the shared cursor. Each new recorded call controls a launch. Stepping over an unrelated Python line must not restart it. Derive the energy graph and marker from the same planet and recorded speed. Keep the algorithm graph and scene readable on mobile via switchable panels with preserved state.

Test no calls, repeated speeds, 10.5 then 15.25 km/s on Earth, reverse seeking, reset, truncated traces, changing source after a run and a correct linear scan. Use a deliberately wrong return-low solution to verify the hint and the repaired return-high solution to verify success. Compare the student's actual count with 11 midpoint checks for [1,20] at tolerance 0.01. Label reference runs. Never fabricate variable names, infer complexity from one sample or fail an otherwise valid solution for efficiency alone. Keep interpreter limits and transfer independence intact.

Add regression checks for the recorded source, current probe, search bounds and displayed outcome. Run npm run test:mission and the relevant browser tests.

Work in the active checkout. Check git status first, preserve concurrent edits, and use local fixtures. Stay within the requested scope. Do not deploy, push, change billing or touch live Firebase. Report changed paths, actual checks, failures and untested behaviour.
