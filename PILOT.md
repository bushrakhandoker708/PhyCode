# Can learners catch a misleading orbit?

Run five individual sessions with volunteers. Ask permission before collecting a session file. Use the same browser settings each time, keep on-device generation off for this first test and start each person with Reset. Do not give the formula or point to buttons. Record when someone needs help.

## Five-minute task

1. Ask the learner to predict what happens at double the distance and run the starter.
2. Ask “Would you trust this orbit? Show me evidence.” Allow 60 seconds for them to find the comparison. Note whether they find it unprompted.
3. Ask them to repair the function and explain how the replay changed. If stuck, let them try the tutor. Record the first place they get stuck.
4. Ask them to complete the independent check and the Lab book question about misleading tests without help. Ask “Which new measurement could show that your rule is wrong?”
5. With consent, use Save anonymous session. The JSON excludes code and chat. Record observations without names. Do not present these sessions as a controlled experiment.

## Report counts

| Participant | Initial prediction correct | Found comparison unaided | Repaired without facilitator | First transfer correct | First reasoning correct | First confusing step |
|---|---|---|---|---|---|---|
| A | | | | | | |
| B | | | | | | |
| C | | | | | | |
| D | | | | | | |
| E | | | | | | |

Use firstPredictionCorrect, firstTransferCorrect and firstReasoningCorrect from the JSON. Missing fields mean unattempted. Report those separately. A comparison open count cannot tell you whether the learner understood the evidence. Check the explanation for two ideas, agreement at one radius and disagreement at another. The tasks differ in difficulty, so do not claim a learning gain from their score difference.

## Reproduce the build

Run node lab/build.cjs and node tests/gravity.cjs. With Playwright and Chromium installed, run python tests/browser.py, python tests/tutor.py and python tests/duet.py. The language model tests simulate availability and failure. Check live model quality separately on a supported device.

The guided layout leads from prediction to comparison and verification. Run python tests/flow.py for the five-width interaction tests. Expand Explore graphs and measurements for the original time-series controls.
