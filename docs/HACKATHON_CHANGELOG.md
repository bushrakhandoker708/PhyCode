# Hackathon changelog

Separates prior work from event work. Event entries are added only after 20 Dec 2026 17:00 UK, each with its git commit hash.

## Pre-event (prior work — disclose)
- Orbit Lab "Guided" (`public/gravity.html`, SHA-256 `74ba83c0…ab30`): prediction, Skulpt Python execution, numerical sweep, Verlet orbit, twins comparison, random forest, rule-based tutor, optional on-device LLM, Escape, AI audit, Lab book, one transfer question.
- Next.js platform: Firebase auth, DSA articles, Judge0 workspace.
- 19 Dec 2026 — research brief and audit harness (`docs/pre-event-evidence/`); this session's read-only audit, reruns and planning docs (BASELINE, ARCHITECTURE, IMPLEMENTATION_PLAN, RESEARCH). **No application code changed.**
- 19 Dec 2026, later: bug fixes to the Next.js platform only (list in BASELINE.md). Lab files unchanged.
- 19 Dec 2026, recovery pass: sign-in, registration, reset, DSA loading, routes, articles, workspace and Judge0 errors repaired (`BUG_AUDIT.md`). The lab got a link back to PhyCode, progress that survives a refresh, and a tab icon. Its physics, checks and tutor are unchanged. `public/gravity.html` therefore no longer matches the frozen hash, which stays in commit `610a95a`. No competition features.
- 19 Dec 2026, visual consistency: every page and the lab share one font (DM Sans), one dark palette, one button style and one lesson frame. The lab lost its cream theme and the Fraunces font. Its physics, checks and tutor are unchanged. No competition features.
- 19 Dec 2026, security upkeep: package upgrades (Next.js 15), a fresh install that works, one corrected lab error message, two extra regression checks, and the plan in `VERIFY_BUILD_SPEC.md`. No competition features.
- 19 Dec 2026, protection: guest run limits that cannot be avoided with a false address, a daily Judge0 ceiling, proposed Firestore rules with attack tests (not deployed), and a frozen copy of the 200-case benchmark in `docs/pre-event-evidence/boundary-200`. No competition features.
- 19 Dec 2026, redesign: the owner chose the look from a sunflower photo. The site now uses its colours (shaded plaster, petal gold, leaf green), a generated plaster texture, and a sunflower drawn by code from the golden angle. The photo itself is not in the project. Headings use Fraunces, text DM Sans. New home and welcome pages, and separate pages for login, registration, password reset, logged out, profile (editable name) and errors. At the owner's request the lab uses the same look, so its cream theme is gone again. The lab's physics, checks and tutor are unchanged. No competition features.
- 19 Dec 2026, Botanical Academia: the owner's full brief for the same photo, replacing the version above. New artwork made from code in Blender (`art/`), so the photo itself is still not in the project. New mark (a seed spiral that becomes an orbit), Cormorant Garamond for headings and IBM Plex Mono for code and numbers, new colours and textures, a golden-angle demonstration on the opening page, a syllabus-style roadmap, an editor theme, a biography and interests on the profile, and the lab in the same look. The two profile fields need the rules in `firestore.rules` to be published again; until then the live site refuses to save them. The lab's physics, checks and tutor are unchanged. Made with AI assistance. No competition features.
- 19 Dec 2026, second design pass on the owner's notes: names of 2 to 50 characters fit without a lonely last letter, pages are up to 1440 px wide, and the home page shows the next problem, real progress, lab missions saved in this browser and starred problems. The orbit picture is now Saturn to scale, with a satellite on a Kepler path that the reader launches (`src/lib/saturn.ts`). New account menu, smaller email notice, and search and filters on the problem list. Richer olive light with less grain. The lab itself only changed its background. Made with AI assistance. No competition features.

## Event (20–27 Dec 2026)
_None yet._

## AI-assisted development disclosure
Planning docs and audit reruns on 19 Dec were produced with Claude (Anthropic) as a coding assistant, directed and reviewed by the author. The same applies to event work; record it per commit.
