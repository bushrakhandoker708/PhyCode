---
name: phy-finish
description: Run a focused PhyCode implementation pass across the Earth mission and prepare an evidence-based demo.
disable-model-invocation: true
---

Read the sibling SKILL.md files under .claude/skills/phy-* as local playbooks. Do the work in this session. Treat any user focus as the priority within this scope.

1. Inspect the current branch, package scripts and current route /mission/escape-from-earth. Check for local 3D changes. Record the actual initial journey before edits. Inspect docs/BUGS_23DEC.md if present. Reproduce open issues before claiming fixes.
2. Follow phy-physics first. Then apply phy-lesson, phy-flight and phy-replay to the same mission. Prioritise incorrect science, broken progress and missing evidence over polish. Reuse the current renderer and worker. Keep unrelated chapters and existing tests intact.
3. Run phy-diagnose if the local synthetic fixtures are available. Never import private participant files for this task. Use phy-demo to test the final journey. If a tool is unavailable continue the independent checks.
4. Deliver a concise before/after summary, a reproducible failing example for any remaining blocker and the simplest working demonstration path. A passing isolated test is not a full release check.

Work in the active checkout. Check git status first, preserve concurrent edits, and use local fixtures. Stay within the requested scope. Do not deploy, push, change billing or touch live Firebase. Report changed paths, actual checks, failures and untested behaviour.
