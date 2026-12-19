# Research → product decisions

Verification status: **V** = fetched and checked in this session (19 Dec). **B** = taken from the owner's pre-event brief (`docs/pre-event-evidence/PhyCode-Research-brief.md`), not re-fetched here. Re-verify **B** items before quoting them in the submission.

## Competition (V)
- Overview + rules: build/submit 20 Dec 12:00 ET → 27 Dec 12:00 ET (17:00 UK). Tracks incl. **AI + Education**. Five equally weighted criteria. Required: title, short description, track, **≤3 min video on a video site**, public repo + clear README, written description incl. *what was added if building on existing work*. Missing video or code ⇒ not judged.
- "Project must be mainly built during the hackathon." "Pre-existing projects are not eligible unless the submission clearly states what was added." Open to **current students**, teams 1–4. AI coding tools permitted; disclose.

## Prior winners (B)
| Project | Pattern | PhyCode decision |
|---|---|---|
| Prakira (1st) | Numbers computed in code; AI action layer; traceable evidence | Every number on screen links to an evidence record id |
| AquaPulse (2nd) | Uncertainty triggers follow-up | INSUFFICIENT EVIDENCE ⇒ propose next measurement, not a verdict |
| PayZen (3rd) | Distinct outcomes incl. insufficient evidence | Tri-state verdict |
| StudyMate (AI+Edu) | Stateful adaptive tutoring | Already done by others ⇒ differentiate: learner **checks the AI** with replayable experiments |

## Open source (B — licences to check before any reuse; currently ideas only, no code imported)
PhET Gravity & Orbits (prior art; don't claim first orbit sim) · futurecoder (prediction checkpoints, graded hints) · Hypothesis (shrink to the simplest failing example, but replay it) · pyBKT (log skill/attempt/assistance; no calibrated mastery without data).

## Papers (B)
| Source | Finding (as scoped by the paper) | Decision | Limitation |
|---|---|---|---|
| Crouch et al., Classroom demonstrations | Predicting before observing improved understanding | Mandatory prediction before every measurement; "unsure" allowed | Classroom demos, not software |
| Kestin et al. 2025 (PMID 40537565) | Purpose-built physics AI tutor outperformed in studied setting | Design the sequence into the tool, not a free chatbot | Doesn't validate PhyCode |
| Bastani et al. 2025 (PMID 40560616) | Assisted practice gains ≠ unaided performance | Hide tutor in assessment; store first attempts separately | HS maths |
| Messer et al. review (arXiv 2306.11722) | Feedback tools rely on I/O differences | Learner chooses input + predicts + explains | Review |
| Kumar et al. PMLR v257 | Code-guided test generation | Generate candidate probes from code structure, verify on both models | Java; adaptation |
| arXiv 2509.03269 | Hints ignore learner's actual request | Explicit "stuck on physics / Python / need another test" controls; track whether next action changes | Preprint |
| arXiv 2312.10055 | (not summarised in brief) | Read before citing | — |

## Own measured evidence (V, reproduced 19 Dec)
- Forest ≡ direct rule on both synthetic distributions (counts in BASELINE.md). ⇒ Do not market the forest as the intelligence. Evaluate whether *selection* (B vs C vs A) changes detection rate per probe.
- Fraction-boundary blind spot 0/60 ⇒ syntax-aware analysis is P0.

## What we will not claim
- Research validates PhyCode. Learning gains from <10 volunteers. Correctness proofs from sampling. Live LLM quality without a real-device run.
