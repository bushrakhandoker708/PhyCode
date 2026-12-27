[![PhyCode: Run your code. See the physics. Phi, a teal bird, watches a rocket climb above the Earth while a rover drives on the Moon.](docs/media/thumbnail.png)](https://phy-code.vercel.app/)

# PhyCode — See Your Code Come Alive

An interactive physics laboratory where students write Python, watch their code control simulations, and investigate mistakes with an intelligent learning companion, Phi.

Coding platforms let you practise code, physics simulators let you explore phenomena, and AI tutors explain. PhyCode brings the three together: your code drives the experiment, your mistakes become visible, and Phi helps you discover why.

LeetCode tells you whether your algorithm passes. PhyCode shows you what happens when it fails, investigates why, and helps you discover the science underneath.

**Live:** https://phy-code.vercel.app/ · **Start here:** the home page, then the three experiments below its first screen. Direct links: [Break my algorithm](https://phy-code.vercel.app/phi-investigates) · [Escape Earth](https://phy-code.vercel.app/investigate/escape-earth) · [Rescue the rover](https://phy-code.vercel.app/#rover) · [Phi Diagnose, our trained AI](https://phy-code.vercel.app/mission/escape-from-earth?demo=1). No account needed.

The live site runs version 2, `c1ecb81` (on master as `4fe5a0b`), live since 27 Dec 13:15 UK, with Phi and the living Phi switched on. On the home page, "Start interactive demo" starts Phi's four-step guide. Facts about Phi, checked against the code: [docs/PHI_FACTS.md](docs/PHI_FACTS.md). Test results and known faults of this release: [the release report](https://github.com/bushrakhandoker708/PhyCode/blob/forgehacks-dec-2026/docs/RELEASE_REPORT_DEC27.md).

Entry for ForgeHacks, December 2026 (AI + Education).

## See it run

Recorded from the live website, <https://phy-code.vercel.app>, on 27 December 2026.

| | |
|---|---|
| ![A wrong program passes its first test. Phi finds two cases that show the mistake: speed ×2, program ×2, physics ×4.](docs/media/02-break-my-algorithm.gif) | ![A rocket launched at 3.02 km/s climbs above the Earth and falls back.](docs/media/04-escape-earth.gif) |
| **[Break my algorithm](https://phy-code.vercel.app/phi-investigates).** It passed the first test and is still wrong. | **[Escape Earth](https://phy-code.vercel.app/investigate/escape-earth).** 1,024 speeds, ten launches: binary search. |
| ![The car hits the barrier at 54 km/h. With one repaired line it stops in front of it, beside the old run.](docs/media/06-braking.gif) | ![Two rovers drive with the same battery: 36 moves use 126 energy, 38 moves use 93.](docs/media/07-rover-race.gif) |
| **[Stop the car](https://phy-code.vercel.app/investigate/stop-the-car).** Repair one line, then drive both versions. | **[Rescue the rover](https://phy-code.vercel.app/).** The shortest path is not the cheapest. |

![Phi jumps with the same push on Earth, 0.46 m, and on the Moon, 2.78 m.](docs/media/09-phi-on-the-moon.gif)

**Meet Phi.** The same push on Earth and on the Moon.

**The film (2:59).** [Watch PhyCode in under three minutes](docs/media/phycode-film.mp4), narrated by the author; only Phi's voice is computer-generated.

More pictures from the live site, with captions: [docs/media](docs/media).

## Three things to try

All three are in the start-here section of the home page, with no account and a working example to start from. The old address /demo leads there.

| | The question | What happens |
|---|---|---|
| 🚀 **Escape Earth** | Can you find the minimum escape speed in ten launches? | Search 1,024 launch speeds with ten test launches, then write the binary search in Python and watch your own search fly. |
| 🧠 **Break my algorithm** | Why is my answer wrong? | Give Phi a faulty energy formula. Phi keeps the mass fixed, doubles the speed, and shows your code's numbers beside the physics: your answer doubles, the energy grows four times. It asks you for the relationship before it says anything about the mistake. |
| 🌙 **Rescue the rover** | Why can travelling further save energy? | Two searches drive the same Moon map at once: BFS takes 36 moves and 126 energy, Dijkstra 38 moves and 93 energy. |

Also there: Phi Diagnose telling two explanations of the same wrong code apart, Phi breaking code that passes every test, and the 90-second braking tour ("the missing 14 metres").

## How it fits together

```mermaid
flowchart LR
  S[Student's Python] -->|runs in a web worker, Skulpt| R[Run results]
  R --> C{Physics checker}
  P[Physics engine: braking, orbits, collisions] --> C
  C -->|right| J[Journal and follow-ups]
  C -->|wrong| D[Phi investigates: a search picks the most telling test]
  D --> Q[Phi asks the student]
  E[Student's explanation] --> M[Phi Diagnose: trained text classifier, in the browser]
  M --> T[One teaching step, or a question]
  P --> V[2D and 3D replays draw what the engine computed]
  F[(Firebase, optional accounts)] --- J
```

Everything above runs in the browser except the optional accounts. No language model is connected on the public site.

After a run, "What if?" replays the same situation with one thing changed (deciding earlier, a wet road), and on the braking and energy problems a wrong program runs beside the correct physics on one clock, so you can see where the two first differ.

## The AI part: Phi investigates, and says when it cannot tell

When a program is wrong, Phi does not guess why. It runs experiments on the program, rules causes out, and asks the student when no experiment can decide. The physics checker, not an AI, decides what is right.

- **How:** Phi holds several possible wrong ideas (speed used once instead of squared, a missing reaction time, a units slip) and picks the test case that best separates them. Example: keep the mass fixed and double the speed. Physics gives four times the energy, a program that forgot the square gives two times.
- **Measured on frozen test programs, pass marks written down first:** an earlier version of the search found the cause in **83 of 103** of 285 new programs, and another earlier version **15 of 34** on a second set. They accused **none of 158** correct programs. They missed two of five pass marks, **so Phi does not name mistakes. It only asks.** The present search, after a repair, was tested on a fourth set of 132 programs: it pointed at the mistake in 25 of 35 (the older rules in 21, too close to call) and pointed wrong 4 times (the rules 20). Over the second, third and fourth sets it accused none of 214 correct programs. These numbers belong together; please quote them together.
- **Phi Diagnose**, a small trained text classifier in the Escape Earth mission, reads a student's explanation in English, Bengali or Banglish and picks a teaching step. On 150 frozen AI-written sentences it chose the right step in 89 of the 98 it attempted (90.8% precision), with 98 of 150 covered (65%); otherwise it asked a question. It is labelled experimental.
- **Asking Phi beside a film:** On 233 questions about one film, written by an AI and not by students, our rules reacted rightly to 179 (77%). A language model on our own computer, Gemma 4 (e4b, 7.5 billion parameters, 4-bit), got 118 (51%). We kept the rules, and the physics engine calculates every number. This covers one film and one small model, so it does not show that rules beat language models in general (version `7eef430`, never live). On whole conversations a newer version got 101 of 150 messages right but only 2 of 25 conversations right to the end, so Phi no longer says yes or no to typed sentences.
- **What was rejected:** fifteen small trained models and a local language model (Gemma) were compared. They answered more often, but were confidently wrong more often, so they are not used for diagnosis. The comparison is on the /research page (on the branch; public once the next version is released).
- **Not claimed:** no student has used PhyCode in a study yet, so there is no result on learning. All test programs and sentences were written with AI help, not by students. Passing many tests is not a proof.

More: [the AI for judges](docs/FOR_JUDGES_AI.md), [model card](docs/DETECTIVE_MODEL_CARD.md), [how it works](docs/DETECTIVE_ARCHITECTURE.md), [what failed](docs/DETECTIVE_AUDIT.md), [limits](docs/LIMITATIONS.md).

## The physics is checked, not generated

- Student Python runs in the browser, in a web worker (Skulpt), never on the server, with a step limit. This is a worker, not a complete security sandbox.
- Every launch, braking run and collision comes from a simulation in code. The checker compares the student's answer with the reference physics; the 3D scenes only draw what the simulation computed.
- The 3D scenes are not to scale and time is sped up, and each scene says so. The rocket is NASA's Explorer Jupiter-C, partly remodelled; PhyCode does not model its real performance.

## The Journal: learning that comes back

- **Today:** carry on an unfinished investigation, come back to an idea that is due, or try something new. Each suggestion says why it was chosen, from the learner's own record.
- **Mistake Laboratory:** a repaired mistake comes back in a new problem after 1, 3, 7 and 14 days (a starting point being tested, not a proven best). Solved with help, it comes back the next day.
- **Seeds:** a sunflower whose seeds are the learner's investigations and remembered mistakes, in the state the record shows: not explored, started, finished with help, finished alone, due.
- No points, streaks, leaderboards or mastery percentages. Everything is kept in the learner's browser, and one button deletes it.

## What was built during ForgeHacks

ForgeHacks ran from 20 Dec 2026 17:00 to 27 Dec 2026 17:00 UK. PhyCode existed before the event, and the table separates the two. Dates are real git commit dates.

| Before ForgeHacks (prior work) | During ForgeHacks |
|---|---|
| Aug 2025: the original LeetCode-style site: accounts, DSA articles, a C++ workspace with Judge0 | 23 Dec: Escape from Earth, its 3D launches and replays, and Phi Diagnose |
| The Gravity Lab (Orbit Lab) and its 200-case benchmark, frozen on 19 Dec (`17b99f8`) | 23 Dec: the 3D laboratory, eleven experiments |
| 19 Dec: platform repairs, Next.js 15, database rules, the sunflower look | 23 to 24 Dec: coding problems with a visual replay, emergency braking, the crash and "What if?" |
| 19 Dec: physics chapters, equation explorer, code debugger, revision cards (`bf1d0cf`) | 23 to 24 Dec: the Mistake Laboratory, the Journal and the follow-up schedule |
| 19 to 20 Dec (last commit 02:47 on 20 Dec): the first version of Phi (`f0c0162`) | 24 Dec: Phi investigates (the Misconception Detective), Break my algorithm, the three investigations, /demo, the evidence page |
| | 24 to 25 Dec: the Parallel Universe Debugger, the daily return and seeds, /research |
| | 25 to 26 Dec: Phi's bird body, the films page, the rover race, the living Phi |
| | 27 Dec: the start-here section, Phi's four-step guide, release of version 2 |

Before-and-after pictures of six pages, the full list with commits, and the live release report: [docs/FORGEHACKS_BUILT.md](docs/FORGEHACKS_BUILT.md), [docs/HACKATHON_CHANGELOG.md](docs/HACKATHON_CHANGELOG.md), [release of a857606](docs/evidence-2026-12-24/release-a857606/README.md), [release of c1ecb81](https://github.com/bushrakhandoker708/PhyCode/blob/forgehacks-dec-2026/docs/RELEASE_REPORT_DEC27.md).

## AI use and credits

Built by Bushra Khandoker with Claude (Anthropic) as a coding assistant, directed and reviewed by the author. From 19 Dec onwards most of the code, tests and documents were written by Claude Code sessions working on the author's instructions; the author set the direction, reviewed the results and tested the site. The training and test material for Phi was written with AI help, not by students. Asset credits: [docs/CREDITS.md](docs/CREDITS.md).

## 🛠️ Installation

Get started in minutes!

1. Clone the repository:
   ```
   git clone https://github.com/bushrakhandoker708/PhyCode.git
   ```
2. Navigate to the project directory:
   ```
   cd PhyCode
   ```
3. Install dependencies:
   ```
   npm ci
   ```
4. Copy `.env.example` to `.env.local` and fill it in. Without it the Gravity Lab and the local lessons still work, and the other pages say what is missing.
5. Start the app, then open http://localhost:3000. Restart it after any change to `.env.local`.
   ```
   npm run dev
   ```

### Tests

`npm run test:app` runs the browser suite (110 tests) on a production build. It uses the Firebase emulator and a stand-in for Judge0, so it touches no live data and costs nothing. It needs Java, the Firebase CLI and Playwright for Python. `BROWSER=firefox` or `BROWSER=webkit` picks another browser.

Faster checks without a browser: `npm run test:mission` (the mission's physics, checker and Python runner), `npm run test:learn`, `npm run test:talk` (Phi's conversations), `npm run test:gravity` and `npm run test:limits`. The two frozen benchmarks run with `node docs/pre-event-evidence/boundary-200/run.cjs` and `node docs/evidence-2026-12-23/boundary-new/run.cjs`.

`firestore.rules` holds the database rules. They were published by hand on 19 December 2026. Nothing deploys them automatically.

### How the checking works
- **Student Python runs in the browser**, in a web worker with Skulpt, never on the server. In missions it may only use numbers, names, arithmetic, `if`, `while`, `for`, `def` and `return`, and it is stopped after a fixed number of steps.
- **Every `escapes(v)` call is a real simulation** (`src/mission/physics.js`): energy for planets without air, and a step-by-step climb with drag for the planet with air. The checker (`src/mission/escape.ts`) compares the student's answer with the true threshold, counts the simulations against the halving limit, and names the most likely slip (a bug in the code, a numerical slip, or a slow search) with the evidence from the run.
- **The Gravity Lab** samples `gravity(r)` across the range and also tests the edges written in the code, including edges written as arithmetic such as `201/100`.

### Phi, the helper
In missions, Phi Diagnose (above) chooses the teaching step in the browser. With a local model (Gemma through Ollama) the reply is written for that step; the numbers always come from the run, and replies with code or invented numbers are thrown away. Without one, Phi uses written steps and says so.
Phi works without any AI model: written explanations, a search over this project's own texts, and calculators. How it works, how to connect an AI model (Anthropic, OpenAI, Gemini, or free with Ollama), and its limits: [docs/PHI.md](docs/PHI.md).

## 🚀 Usage

1. **Start**: open `/` and scroll to Start here for the three experiments, or ask a question.
2. **Problems**: `/problems`. Python, in the browser, no sign-in needed.
3. **Investigations**: `/investigate/escape-earth`, `/investigate/stop-the-car`, `/investigate/car-and-truck`.
4. **Journal**: `/review`.
5. **Gravity Lab** (prior work): `/gravity.html`. The older C++ workspace with Judge0 is off on the live site, because no Judge0 key is set.

## 📊 Tech Stack

- **Frontend**: Next.js 15 (Pages Router), React 18, TypeScript, Tailwind CSS, three.js
- **Student code**: Python in the browser with Skulpt, in a web worker
- **Accounts and saved work**: Firebase (optional; guests keep their work in the browser)
- **AI**: rules and search in TypeScript; Phi Diagnose, a scikit-learn model exported to the browser; Gemma through Ollama only on the developer's computer


## 🤝 Contributing

We love contributions! Help us grow PhyCode:

1. Fork the repo.
2. Create a new branch: `git checkout -b feature/your-feature`.
3. Commit your changes: `git commit -m 'Add some feature'`.
4. Push to the branch: `git push origin feature/your-feature`.
5. Open a Pull Request.

## 📝 License

No licence file has been added yet, so no licence is granted. The owner will choose one.

## 👋 Get Involved

- Star ⭐ the repo if you like it!
- Follow me on GitHub: [@bushrakhandoker708](https://github.com/bushrakhandoker708)
- Tweet about it: #PhyCode #PhysicsCoding #DSA
- Join the discussion in [Issues](https://github.com/bushrakhandoker708/PhyCode/issues)

Let's bridge the gap between Physics and Programming! 🌌💻

---

*Built with ❤️ by Bushra Khandoker. Inspired by the laws of the universe.*
