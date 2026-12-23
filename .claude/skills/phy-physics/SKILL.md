---
name: phy-physics
description: Check escape thresholds, energy units and the shared browser and worker physics.
disable-model-invocation: true
---

From the repository root run node .claude/skills/phy-physics/check.mjs. Inspect src/mission/physics.js, src/mission/escape.ts and lab/build.cjs. Fix reproduced errors with minimal changes and add a permanent regression to tests/mission.mjs. Do not edit generated workers directly.

A rounded square root squared can push a nominally zero specific energy below zero. Handle exact equality at the computed positive threshold without accepting the immediately smaller representable speed. Keep the drag model separate. Use specific energy in MJ/kg and total energy in MJ. Preserve the negative potential term.

After physics edits run npm run build:lab, npm run test:mission and the check again. Compare worker and page results on the same inputs. Document any untested worker path.

Work in the active checkout. Check git status first, preserve concurrent edits, and use local fixtures. Stay within the requested scope. Do not deploy, push, change billing or touch live Firebase. Report changed paths, actual checks, failures and untested behaviour.
