# PhyCode demo script (about 2½ minutes)

For the ForgeHacks video. Every scene uses the live site as a guest, with no account. Record at 1366×768 or larger. Speak slowly: the lines below take about 140 seconds at a calm pace.

Before recording: open a private window so the page starts empty, and keep the code snippets below ready to paste.

| Time | On screen | Say |
|---|---|---|
| 0–8 s | `/solve/latest-brake`. Paste the wrong code (A) and press **Submit**. Press **Watch why your solution failed**. The car hits the barrier. | "This car crashed because of one line of Python." |
| 8–20 s | The result: "You braked 0.70 seconds too late. Your car hit the barrier at 53.9 km/h." | "Most coding sites would just say: wrong answer. PhyCode shows what the wrong answer does." |
| 20–40 s | The replay with both cars: yours and the correct one. Point at the gap. | "My code forgot the driver's reaction time. The correct car decides at 1.05 seconds. Mine waits until 1.75." |
| 40–60 s | Press **Compare other choices on one timeline**. Drag the time slider. Click "Last safe decision" in the timeline. | "What if I had braked half a second earlier? Had more room? Driven slower? Every lane runs on the same physics as the checker. Half a second earlier still crashes, at 28.8 km/h; more room or a slower car would have stopped." |
| 60–80 s | Phi's question: "What would happen if you had braked 0.5 seconds earlier?" Press **Try it in the replay**. | "Phi asks a question instead of giving the answer. The question is written by hand. Phi Diagnose, in the mission, uses a small model in the browser to read the student's own explanation." |
| 80–100 s | Paste the repaired code (B) and press **Submit**. The win panel appears. | "I add the reaction time. All tests pass." |
| 100–120 s | Press **Try to break my solution**. | "Passing the tests is not proof. PhyCode now tries edge cases, random cases and rules the physics must obey, such as: more room can never make you brake sooner." |
| 120–135 s | `/solve/fastest-athlete` with the sneaky code (C) already passing. Press **Try to break my solution**: "Phi found a case where it fails", with a smaller failing case. | "Here the code passed every test, and PhyCode still found a case that breaks it, and shrank it to three numbers." |
| 135–150 s | `/review`: "What you have shown" with the braking idea marked "Got it wrong, not solved yet" or "Solved". | "Every mistake becomes evidence. The Journal shows what you have shown, idea by idea, and brings the idea back days later in a new problem. Every algorithm has a consequence." |

## Code to paste

A, wrong (no reaction time):

```python
def latest_brake(v, D, a):
    t = (D - v * v / (2 * a)) / v
    if t < 0:
        return -1
    return t
```

B, repaired:

```python
def latest_brake(v, D, a):
    t = (D - v * v / (2 * a)) / v - 0.7
    if t < 0:
        return -1
    return t
```

C, passes the tests but skips the first window:

```python
def fastest_stretch(positions, k):
    best = 0
    for i in range(1, len(positions) - k):
        best = max(best, (positions[i + k] - positions[i]) / k)
    if len(positions) == k + 1:
        best = (positions[k] - positions[0]) / k
    return best
```

## Honest wording to keep

- The breaker's cases come from rules written for each problem, not from an AI model. Say "PhyCode tries", not "the AI generates".
- Phi's braking question is written by hand. Phi Diagnose (escape mission) is a small model in the browser: say it is experimental.
- If you quote a score for Phi Diagnose, use the newest one: on 150 new test sentences it taught in 98 cases and was right in 89 of them (91%). In the other 52 it asked a question. Say both parts: how often it is right, and how often it asks. The sentences were written with AI help, not by students. Do not compare it with 142 of 210, 132 of 180 or 74 of 80: those were other sentences and older models.
- The crash after contact is drawn, not measured. The braking up to the barrier is the checker's own model.
- Use real tester numbers only if they arrived. Never say "students learn better": there is no control group.
