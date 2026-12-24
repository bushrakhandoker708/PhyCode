# PhyCode: learn algorithms by launching rockets

PhyCode teaches programming and physics together. Its flagship mission, **Escape from Earth**, asks one question: what is the slowest speed that escapes a planet? Students launch rockets in 3D, find the answer by halving the gap by hand, write the binary search in Python, and watch their own run replayed beside the flights. When their code is wrong, **Phi Diagnose** reads why they think it is right and picks the teaching step that fits their reasoning.

Entry for ForgeHacks December 2026 (AI + Education). Open `/mission/escape-from-earth`. No sign-in needed.

## The AI part: Phi Diagnose

Two students can hand in the same wrong code for different reasons. One stopped the loop and returned the closest end. The other thinks gravity always wins. The run alone cannot tell them apart; their words can.

- **What it is:** a small trained text classifier (TF-IDF and a linear SVM, made with scikit-learn) that runs in the student's browser. It reads a short explanation in English, Bengali or Banglish and chooses one of six teaching steps: look at the energy, slowest not just any, which end moves, when to stop, right but expensive, or ask one question.
- **What the run adds:** the step must be one that the run's finding allows, so a student is never sent somewhere that does not fit their code. The numbers on screen always come from the run, never from a model.
- **What it is not:** it is not a chat model and writes no text. The words come from Phi's written guidance, or from Gemma when it runs on the owner's computer. The panel says which.
- **When it is unsure:** with one word, no word it knows, two ideas at once, or two reasons that fit almost equally well, Phi asks a question instead of guessing. It shows no percentage, because an SVM gives margins, not probabilities.
- **If it cannot load:** Phi says so and gives written guidance, never a pretend diagnosis.

### Evidence and limits

- Browser and Python give the same answer on all 114 test cases (80 sealed, 34 hard ones with Bengali, emoji and empty text). The largest score difference is 4 × 10⁻¹⁵. `npm run test:diagnose`
- **Current result (model v3):** 150 new test sentences (50 ideas, each in English, Bengali and Banglish), frozen before v3's new training examples were written. Phi teaches only when it is sure enough, and asks otherwise. It taught in **98 of 150 cases (65%) and chose the right step in 89 of those 98 (91%)**. It gave a wrong step in 9 and asked a question in 52; 22 of those questions were not needed.

  | On the same 150 sentences | Right | Wrong step given | English | Bengali | Banglish |
  |---|---|---|---|---|---|
  | Keywords only | 58 | 82 | 19/50 | 18/50 | 21/50 |
  | The run's evidence only | 60 | 84 | 20/50 | 20/50 | 20/50 |
  | The explanation only | 115 | 12 | 40/50 | 37/50 | 38/50 |
  | Model v2, as students got it | 113 | 10 | 38/50 | 38/50 | 37/50 |
  | **Model v3, as students get it** | **119** | **9** | 40/50 | 40/50 | 39/50 |

- **When Phi asks**, it names the two most likely reasons and the student picks one. The right reason was among the two in 18 of the 22 questions that were not needed. If Phi read the words wrongly, the student presses "That's not what I meant".
- **Where it is weak:** physics ideas in new words (16 of 24 right) and when to stop the loop (16 of 27). `npm run benchmark:diagnose` runs it again; [how v3 was tested, with what did not improve](docs/evidence-2026-12-24/diagnose/V3-REPORT.md); [every mistake of v2, sorted by cause](docs/evidence-2026-12-24/diagnose/MISSES-V2.md).
- **Earlier results, on other sentences, so not to be compared with the table:** v2 got 142 of 210 where v1 got 120 ([report](docs/evidence-2026-12-24/diagnose/V2-REPORT.md)), and v1 got 132 of 180 on [our first benchmark](docs/evidence-2026-12-24/diagnose/REPORT.md).
- **All these sentences are synthetic**, written with AI help. No result from real students exists yet, so Phi Diagnose stays labelled experimental.
- How it was trained: [docs/evidence-2026-12-23/diagnose/REPORT.md](docs/evidence-2026-12-23/diagnose/REPORT.md).
- One command retrains, exports, checks parity and scores it: `npm run train:diagnose`. Each model file records its version, training data hash, date and scores.

## The physics is checked, not generated

Every `escapes(v)` call is a real simulation. Escape is decided by energy, and a test makes sure the exact escape speed escapes on every planet. A speed even one floating-point step below it fails. Flight paths end at the ground. The 3D scene is not to scale: the rocket is enlarged and time is sped up, and the scene says so. The rocket model is NASA's Explorer Jupiter-C, partly remodelled; the mission does not model its real performance.

## Demo

1. Open the mission and launch a few speeds. The result appears only when the flight ends.
2. In step 2, launch a light and a heavy rocket at the same speed. Mass does not decide escape.
3. In step 3, halve the gap by hand. In step 4, write the search. Try `return low` at the end.
4. Explain why in the box under the run. Try "I stopped and returned low because it was closest", then "Gravity always pulls things back, so I thought the lower speed was the safe answer". Each gets a different step and a visual to go with it.

## What was built during the event

ForgeHacks ran from 20 Dec 2026 17:00 to 27 Dec 2026 17:00 UK. Dates are real git commit dates.

Work before 20 Dec 17:00 UK counts as before the event, including 19 Dec and the early hours of 20 Dec. Each row below was checked against the date of the commit that first added the files (`git log --diff-filter=A`).

| Before ForgeHacks (prior work) | During ForgeHacks (20 Dec 17:00 to 27 Dec 17:00 UK) |
|---|---|
| Aug 2025: the original LeetCode-style site: accounts, DSA articles, a C++ workspace with Judge0 | 23 Dec: Escape from Earth: launches, energy, binary search found by hand, then written in Python (`4012021`) |
| The Gravity Lab (Orbit Lab) and its 200-case benchmark, frozen on 19 Dec (`17b99f8`) | 23 Dec: the 3D launch, the two-rocket experiment and three replay modes for Escape from Earth |
| 19 Dec: platform repairs, Next.js 15, proposed database rules | 23 Dec: a repair of the Gravity Lab checker for edges written as fractions or products, measured on the frozen benchmark (`4a9338c`) |
| 19 Dec: the sunflower look (Botanical Academia) | 23 Dec: Phi Diagnose: training data, a sealed test set, the word-matching and Gemma comparison, and the browser model |
| 19 Dec: the physics chapters, equation explorer, code debugger, AI claims and revision cards (`bf1d0cf`) | 23 Dec: the 3D laboratory: eleven experiments in 3D worlds (`src/labs`, first added `1162694`) |
| 19 to 20 Dec (last commit 02:47 on 20 Dec): the first version of Phi, with limits, memory and Bengali (`f0c0162`) | 23 to 24 Dec: coding problems with a visual replay of the failed test, emergency braking with the golden reference car, "What if I had reacted earlier?", and the crash |
| | 23 to 24 Dec: the Mistake Laboratory: remembered mistakes, follow-ups after 1, 3, 7 and 14 days, the Journal workspace and one shared next step |
| | 23 to 24 Dec: the 8-minute challenge (`/try`), Teach Phi for braking and energy, Your own motion, Bring your own problem, the learning challenge and feedback pages |

The full list, commit by commit, is in [docs/HACKATHON_CHANGELOG.md](docs/HACKATHON_CHANGELOG.md).

## AI use and credits

Built by Bushra Khandoker with Claude (Anthropic) as a coding assistant, directed and reviewed by the author. From 19 Dec onwards, most of the code, tests and documents were written by Claude Code sessions working on the author's instructions; the author set the direction, reviewed the results and tested the site; one outside kit was made with another assistant (see the changelog). The training and test explanations for Phi Diagnose were written with AI help, not by students. Earth maps: Solar System Scope (CC BY 4.0). Rocket: NASA / Michael D. Carbajal. Fonts and other assets: `public/flight/CREDITS.md` and the About page.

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

`npm run test:app` runs 88 checks on a production build. It uses the Firebase emulator and a stand-in for Judge0, so it touches no live data and costs nothing. It needs Java, the Firebase CLI and Playwright for Python. `BROWSER=firefox` or `BROWSER=webkit` picks another browser.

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

1. **Escape from Earth**: open `/mission/escape-from-earth`, or Challenges in the menu. No sign-in needed.
1. **Gravity Lab**: open `/gravity.html`. No sign-in needed.
2. **Lessons**: open `/dsa`.
3. **Problems**: sign in, open a problem, then use Run or Submit. C++ is the only language here.

## 📊 Tech Stack

- **Frontend**: Next.js / TailwindCSS / PostCSS
- **Backend**: Firebase
- **Database**: Firebase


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
