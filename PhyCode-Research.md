# PhyCode • A student who can challenge the tutor
**ForgeHacks December 2026 | Research and build brief | 19 December | Bushra Khandoker**

**Recommendation.** Keep Guided as a disclosed baseline. During the event build a distinct activity in which learners test an AI claim, discover why a plausible model fails, repair it and design a test for an unfamiliar model. Judge success by what the student can do without the tutor.

**Pitch.** “If an AI and a beautiful animation both tell you the answer looks right, what experiment would make you change your mind?”

## 1. What the baseline actually does

I checked the Guided HTML against its source build. SHA-256 is 74ba83c049f2269789e6b80a8a81659d53e1f19f603441f151e175cf8c82ab30. Existing features include prediction, Python execution, swept numerical checks, orbit replay, tutor hints, escape speed, curated AI audit, transfer question and local results export. These predate the event.

- **What is learned.** lab/train.py creates 180 examples for each of seven synthetic force-law families. A 21-tree forest takes five accelerations at radii 1, 1.5, 2, 3 and 4. lab/physics.js applies a vote threshold and a separate 12% fit gate. This identifies familiar output patterns. It has no observations of why a particular student wrote the function.
- **What is verified.** A numerical grid, random samples, additional points near source constants, refinement and multiple trajectories search for counterexamples. The solver and the classifier do different jobs. Correctness everywhere cannot follow from finite samples.
- **What is authored.** lab/extra.js uses measured values, authored guidance and character-based retrieval. Its line hint selects the first branch or return. A multi-branch function can make that line irrelevant. Generated responses require an installed browser model and opt-in. The tests simulate the integration. Do not advertise a live generative tutor without showing a real device run.
- **Where the current teaching breaks.** lab/flow.js shows the answer comparison immediately. The prediction is locked after the first run. lab/app.js then asks a multiple-choice distance question. Choosing a useful experiment, correcting an expression and explaining a model’s limits are different skills. The current quiz alone cannot establish all three.
- **Where judges may get lost.** The root README still introduces Physics Meets DSA. Lead with the new activity, no-login demo link and one worked example. Put the wider platform and prior work below them.

## 2. Independent checks of the actual build

### Does the forest add predictive value?

I compared the production classifier against a transparent rule. For each of the seven candidate laws, calculate the maximum relative discrepancy over the same five radii. Choose the smallest discrepancy if at most 12%, otherwise abstain. This baseline shares the production fit threshold. Each row uses 1,000 fresh deterministic pseudorandom draws per family. The target is the generating family, even when a perturbed example is ambiguous.

| Synthetic distribution | Production forest plus gate | Direct rule | Wrong labels |
|---|---:|---:|---:|
| Gain ±6%, exponent ±0.05 | 6,955 correct, 45 abstained | 6,955 correct, 45 abstained | 0 for both |
| Gain ±12%, exponent ±0.10 | 4,958 correct, 2,042 abstained | 4,958 correct, 2,042 abstained | 0 for both |

**Interpretation.** No advantage in these aggregate counts. The test favours the known families and does not establish general performance on student code. The right next question is whether AI helps choose a more useful question or hint than a fixed teaching strategy. Do not multiply the tree count just to look more technical.

### Can equivalent Python expressions change a verdict?

I created 60 deterministic narrow intervals, each 0.00003 wide. Every function returns zero inside its interval and 1/r² outside it. Each pair uses identical radius 1, seed and mathematical boundaries. The only difference is how the constants are written. I ran all 120 through the actual embedded Skulpt worker in Node as well as checking the physics module separately.

| Boundary spelling | Faults caught by full checker | Forest assigned inverse square with 21/21 votes |
|---|---:|---:|
| Decimal literals | 60/60 | 60/60 |
| Integer ratios | 0/60 | 60/60 |

**Reproduce.** With seed 0, use the conditions 1.20131 < r < 1.20134 and 120131/100000 < r < 120134/100000. Probe r = 1.201325. Both versions produce zero inside the interval, while the reference is approximately 0.693. The numeric-literal scanner sees useful endpoints in the first expression and no useful endpoints in the second. The five classifier samples miss both. The UI already qualifies a pass as sampled, which is appropriate. These are deliberately constructed cases, not a 100% failure rate on real student programs.

**Repair during the event.** Read constant comparisons from a Python syntax tree. Support finite arithmetic using a small allowlist and depth and magnitude limits. Never evaluate arbitrary source to extract constants. Probe the endpoint, either side and interval midpoint. For unsupported expressions display “Boundary not checked” and let the student propose a radius. Keep the same sampling budget for comparisons or explicitly report extra evaluations. Validate on new intervals, reversed comparisons, equivalent correct expressions, multi-branch functions and unrelated smooth laws. Freeze the evaluation cases before tuning.

**A stronger educational use.** Offer the original five-point model verdict as a deliberately limited claim. Let the student enter a test that could contradict it. Distinguish model agreement, actual measurement and the student's explanation in separate fields. Keep the improved verifier as the independent referee. Do not secretly leave a defect in the scored checker for dramatic effect.

## 3. October ForgeHacks evidence

The actual prize labels below come from each submission. Other gallery entries carried participation awards. A winner badge by itself is insufficient. Implementation statements are the teams’ reports. The judging panel’s private reasons and scores are unavailable.

| Verified project | What the team showed | What to borrow for PhyCode |
|---|---|---|
| [Prakira, first overall](https://devpost.com/software/prakira) | Hazard rules and numbers computed in code, an AI action layer, traceable supporting evidence. Its [repository](https://github.com/rofiperlungoding/prakira) describes a verifier accepting real values attached to the wrong days. | Keep each radius, unit and measurement bound to the same record. Render numerical claims from that record. Show one failure you caught and the fix. |
| [AquaPulse, second overall](https://devpost.com/software/aquapulse-tdjf6w) | Community observations, model screening, reviewer follow-up and tracking. | Give uncertainty an action. When tests disagree, ask for a new measurement instead of delivering a diagnosis. |
| [PayZen, third overall](https://devpost.com/software/payzen-i7q5es) | A verdict is tied to a source record, with distinct outcomes when evidence is insufficient. | Use “contradicted”, “consistent on tested cases” and “insufficient evidence”. Link each to a reproducible run. |
| [StudyMate, AI + Education](https://devpost.com/software/tmp-name-5ce9fo) | Stateful instruction, checkpoints and practice tailored to previous mistakes. Its [repository](https://github.com/bushramagdy3/StudyMate) documents source-level references and session recovery. | Make the simulation trace the source. Preserve the student’s question, try a different hint after failure and revisit the same skill in a new problem. |

**Competitive implication.** StudyMate already demonstrated adaptive tutoring. PhyCode’s opportunity is making the learner independently check the tutor, with a replayable physics experiment as evidence. These results suggest design patterns, not causal proof of how prizes are awarded.

## 4. Research translated into decisions

1. **Predict before observing.** [Crouch et al., Classroom Demonstrations](https://mazur.harvard.edu/publications/classroom-demonstrations-learning-tools-or-entertainment) found better conceptual understanding when students predicted before observing. Keep the initial prediction and ask for a second prediction before revealing the contrasting case. Allow “unsure” to distinguish guesses.
2. **Ask for the difference first.** [Schwartz and Bransford, A Time for Telling](https://www.wright.edu/sites/www.wright.edu/files/uploads/2017/Feb/event/Schwartz_Bransford_1998_TimeForTelling.pdf) studied contrasting examples followed by explanation. Ask “What changed between these two launches?” before showing the tutor’s causal explanation. Their studies concerned psychology material, so test this transfer locally.
3. **Target a real physics misconception.** [Kavanagh and Sneider, Learning about Gravity II](https://istardb.org/wp-content/uploads/tainacan-items/1018/19649/Kavanagh_Sneider_2006_Learning-about-Gravity-II-1.pdf) reviews student ideas including the absence of gravity in space. An optional extension asks what the satellite would do if gravity vanished. A straight tangent versus a curved trajectory is a useful contrast. Do not infer this belief from a syntax error.
4. **Build the teaching sequence into the tool.** [Kestin et al., 2025](https://pubmed.ncbi.nlm.nih.gov/40537565/) found benefits for a purpose-built physics tutor in its studied setting. Design one complete question, diagnostic prompt, feedback and independent check sequence. The paper does not validate PhyCode or every chatbot.
5. **Measure unaided performance.** [Bastani et al., 2025, including link to correction](https://pubmed.ncbi.nlm.nih.gov/40560616/) distinguished assisted practice success from later performance without AI. This was high-school mathematics. Disable hints in the final task and record first attempts before retries.
6. **Go beyond a test report.** [Systematic review of 121 programming feedback papers](https://arxiv.org/abs/2306.11722) describes common reliance on correctness and input/output differences. Require the student to choose an input, predict the outcome and explain why it is informative.
7. **Generate tests for the learner.** [Kumar et al., PMLR 2024](https://proceedings.mlr.press/v257/kumar24.html) studied code-guided test generation on Java submissions. For PhyCode, verify candidates against both implementations before ranking them for interpretability. This is an adaptation, not a reproduction of their study.
8. **Hints can miss the real question.** [Bridging Gaps Between Student and Expert Evaluations, preprint](https://arxiv.org/abs/2509.03269) describes mismatches involving ignored prior requests and learner concerns. Offer “I understand the physics”, “I’m stuck on Python” and “Show me another test”. Track whether the next action changes after a hint.

## 5. GitHub decisions beyond the winners

| Repository | Useful pattern | What to avoid |
|---|---|---|
| [PhET Gravity and Orbits](https://github.com/phetsims/gravity-and-orbits) | Treat an interactive orbit as existing prior art. Show the added value of executable code and falsification. | Claiming the first orbit simulator or copying artwork. |
| [futurecoder](https://github.com/alexmojaki/futurecoder) | Prediction checkpoints, gradual hints and automatic checks. | A long beginner course during a one-week event. |
| [Hypothesis](https://github.com/HypothesisWorks/hypothesis) | Make a failing example simpler. Prefer an understandable radius such as 2 when it still exposes the failure. | Presenting a rounded number that no longer triggers a narrow fault. Replay the displayed value before showing it. |
| [pyBKT](https://github.com/CAHLR/pyBKT) | Log ordered skill attempts, correctness and assistance for later analysis. | Claiming calibrated knowledge probabilities from five volunteers or training on retries as independent learners. |

Review repository licences before reusing code. The ideas above are architectural references. No external project code was imported into the application in this review.

## 6. What to build, in priority order

### Must • One new activity, “Can you prove the AI wrong?”

Target students who can write a short Python function but struggle to select a meaningful test.

1. **Claim.** Two candidate force laws match at unit radius. The tutor says that the five samples are consistent with a familiar law. Make that claim only when it is true for the actual samples. For the starter 1/r case, claim only agreement at radius 1.
2. **Choice.** Ask students what to test and why. Include an uninformative repeat, a useful distance and a custom input. An “unsure” route supplies a hint. Keep the correct answer hidden on this screen.
3. **Evidence.** Run their chosen measurement. Show predicted acceleration, measured acceleration, Newtonian reference and units. Keep endpoint position error separate from acceleration error. At r = 2 the starter yields 0.5 instead of 0.25, a 100% acceleration error. The endpoint position gap is a different quantity.
4. **Diagnosis.** Maintain separate hypotheses about physics, Python and test design. Ask one disambiguating question. Preserve “undetermined” until the response supports a route. Never label a person from a classifier vote.
5. **Repair.** Offer a conceptual cue, then a numerical comparison, then a code trace. If the learner requests the solution, allow it for practice and mark that attempt assisted. Re-run the identical failing input after the edit.
6. **Transfer.** Hide help and show two new candidate laws calibrated at a different distance. Ask for a distinguishing measurement and an explanation. Record the first answer before feedback and offer a retry with a fresh case.

| Evidence | First follow-up | Teaching response |
|---|---|---|
| Predicted 1/4 but starter returns 1/2 | “What does this line return when r is 2?” | If the trace is correct, ask how to express the intended denominator. The supplied bug is not evidence the student authored it. |
| Predicted 1/2 and reads the code correctly | “When radius triples, how does the squared distance change?” | Compare two distances before offering the rule. |
| Correct code, weak explanation | “Which competing law also fits r = 1?” | Ask them to choose a discriminating input. |
| All five values agree, independent probe fails | “Which observation contradicts the claim?” | Highlight that input and have the learner narrow the interval. |
| No contradiction found, uncertain model | “What part of the range did we leave untested?” | Report coverage and offer another experiment. |

### Must • Make the AI contribution measurable

Keep numeric truth in the solver. Use the learned model to propose a likely output family and a competing explanation. Among verified candidate probes, choose a simple one that separates plausible hypotheses. If all candidates agree, ask a concept question or report insufficient evidence. This selection policy can be deterministic. Describe it honestly.

Compare three versions on the same held-out tasks with identical probe budgets. A uses a fixed radius and generic hint. B uses the direct fit rule and selects a distinguishing radius. C replaces the rule with the forest or a stronger learned selector. Include correct equivalents, wrong sign, wrong power, wrong scale, conditionals, unsupported expressions and ambiguous examples. Report correct-code false alarms, detected faults, abstentions, probes to the first contradiction and time. Split by underlying bug template before tuning. A new constant in the same template is not an independent family.

If C fails to beat B, publish that result. Consider using a model for one task where language matters, such as interpreting a student explanation into a small set of concepts. Require a quoted evidence span and an abstain option. Check it against human labels and keep grading deterministic. A reliable button-based route must still work if the language model is unavailable. Do not send student text to external services without a clear consent process.

### Optional / skip

**Optional.** A short Bangla explanation vetted by a bilingual learner, or a separate tangent-versus-orbit demonstration. Choose one after the core flow works.

**Skip.** New accounts, leaderboards, voice avatars, a second framework, broad physics coverage, a speculative mastery percentage and another colour overhaul. None answers whether the learner can challenge a wrong explanation.

## 7. Small pilot and technical evidence

Recruit 6–10 consenting adult volunteers if feasible. Five can still reveal usability problems. Use anonymous codes. Do not collect raw chat or identifiable recordings by default. Participation is voluntary.

- **Before help.** Give an unseen pair of functions agreeing at one radius. Ask the learner to choose a second radius, predict the direction of the difference and explain the choice.
- **During practice.** Note first unprompted action, missed controls, hint depth, assisted repairs, and time to first contradiction. Ask “What do you think the model has established?”
- **After help.** Use a matched task with a different anchor and constants. Alternate A/B order between people. Example A uses 1/r and 1/r² at anchor 1. B uses 1/(2r) and 1/r² at anchor 2. Neither matched task should appear during practice. If using the existing starter, replace A with a fresh anchor, for example 1/(3r) versus 1/r² at 3.
- **Score 0–3.** One point each for choosing a separating radius, predicting the correct ordering and explaining why agreement at one point is insufficient. Count independent first attempts only. Log missing separately.
- **Report.** Show raw paired scores, completion count, median time, hints and one issue fixed. A small pre/post pilot is descriptive. Practice effects, volunteer selection and the absence of a randomised control limit causal claims. If possible use a delayed unseen question the next day. Never substitute automated tests for learners.

## 8. Solo schedule and submission

[Official overview](https://forgehacks-december-2026.devpost.com/) and [rules](https://forgehacks-december-2026.devpost.com/rules) give all five criteria equal weight. The build window is 20 December 17:00 to 27 December 17:00 UK time. Prior work must be identified and the entry substantially built during the event. Disclosure alone cannot turn cosmetic edits into substantial work. Ask organisers about the planned scope before relying on eligibility. Preserve commit history and disclose this research and baseline testing as pre-event.

| Date, UK | Deliverable | Stop condition |
|---|---|---|
| 19 Dec | Freeze Guided, document existing features, plan and recruit | No competition feature work before opening |
| 20 Dec after 17:00 | New challenge from claim to independent measurement | One learner can contradict a claim |
| 21 Dec | Verified boundaries, reproducible evidence and uncertainty | New equivalent expressions get consistent treatment or an explicit limitation |
| 22 Dec | Diagnostic branches and progressive hints | Same faulty code leads to different help for different answers |
| 23 Dec | Matched transfer tasks, event log and comparison baselines | Export separates prompted and independent attempts |
| 24 Dec | Pilot and observation | Record blockers and incomplete sessions |
| 25 Dec | Fix the biggest blocker, run held-out tests | Publish failures alongside successes |
| 26 Dec | Record video, verify clean deployment and README | Stranger can launch without setup |
| 27 Dec by 14:00 | Submit with three hours in reserve | Check public video, accessible repo, authors, track, description and work disclosure |

### A 100-second demo

- **0–12 s.** “This orbit looks perfect. Would you trust the code?” Show unit radius.
- **12–30 s.** Let the student choose the test. Show the side-by-side contradiction and its measured values.
- **30–50 s.** Show two learners with the same output but different predictions. Demonstrate two visibly different next questions.
- **50–70 s.** Show all five samples agreeing on a second case and one decisive counterexample. Open the supporting record. State that it is a controlled challenge.
- **70–85 s.** Repair the code, replay the same input, then show the independent transfer task.
- **85–100 s.** Present actual pilot counts and technical baseline results, name one limitation, and label exactly what was built this week. If no pilot exists, say so.

The required public video must be at most three minutes. Show the source repository and a clear README, explain users, impact, AI and prior work, and test every link while signed out. Use the event submission as a standalone story.

**One decision before coding.** If the organiser is uncertain about reuse, propose a standalone experiment-design assessment built during the event, with Guided cited as the prior prototype. Retain a separate entry point, new evaluation and honest dependency list. Eligibility remains the organisers’ decision.
