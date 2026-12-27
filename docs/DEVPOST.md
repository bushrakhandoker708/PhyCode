# Devpost text, ready to paste

One section per Devpost box, in the order Devpost asks. Two boxes need your own words; they say **[yours]**. Everything else matches the live site, which since 27 Dec 13:15 runs version 2 (`c1ecb81`, on master as `4fe5a0b`) with Phi and the living Phi switched on. Facts about Phi are checked in docs/PHI_FACTS.md.

Before you paste: if the film's narrator voice is not yours after all, change the sentence about voices under "Video".

---

## Project name

PhyCode — See Your Code Come Alive

## Elevator pitch (short description, up to 200 characters)

An interactive physics lab where your Python code launches rockets, crashes cars and drives Moon rovers, and Phi helps you discover why a wrong answer is wrong.

## Thumbnail headline

What if your code could change the universe?

---

## About the project (the long story; paste the sections below in order)

### Inspiration

**[yours]** Write this in your own words. A starting point, if it helps: while practising data structures and algorithms, you wondered why programming and physics are taught so separately, and you wanted a place where binary search launches a spacecraft and a programming mistake becomes a scientific discovery.

### What it does

Coding platforms let you practise code. Physics simulators let you explore phenomena. AI tutors explain. PhyCode puts the three together: your code drives the experiment, your mistakes become visible, and Phi helps you discover why.

**Try it in two minutes, with no account.** On the home page press **Start interactive demo**. Phi guides you through four steps:

1. **Break my algorithm.** A program for a car's energy passes its first test: 1,000 kg at 1 m/s gives 500 J. Phi keeps the mass fixed and doubles the speed. Your code's energy doubles (5,000 J, then 10,000 J); physics grows four times (50,000 J, then 200,000 J). Phi asks you what happens before it says anything about the mistake.
2. **Escape Earth.** 1,024 possible launch speeds and ten test launches: find the slowest one that escapes. Each launch rules out some of the speeds. Then write the binary search in Python and watch your own search fly, in 3D.
3. **Rescue the rover.** On the same Moon map, breadth-first search finds 36 moves costing 126 energy, and Dijkstra's algorithm finds 38 moves costing 93. Both rovers drive at once, so you watch two extra moves save 33 energy (26.2%). Every number is calculated from the map.
4. **Your Journal.** It keeps each mistake and how you repaired it, and brings the same idea back in a new problem after 1, 3, 7 and 14 days. No points, streaks or leaderboards.

Below the three experiments, **Meet the intelligence behind Phi** opens Phi Diagnose: run the tests on a wrong binary search, tell Phi in English, Bengali or Banglish why your code returned that speed, and it chooses one next step, or asks a question when it isn't sure.

Also there: **The missing 14 metres**, a braking answer that forgets the driver's 0.7 s reaction time, so the car hits the barrier; you step through the code, repair it and replay. The Gravity Lab, eleven 3D experiments, coding problems with a replay of your own run, and the Parallel Universe Debugger, which runs your program beside the correct physics on one clock.

Phi is a small teal bird who lives on every page. You can touch Phi, ask Phi a question, or tell Phi you'd rather try alone.

Everything works without an account. Work is kept in your browser, and one button deletes it. An account is optional.

### How we built it

- Next.js 15, React, TypeScript and Tailwind; three.js for the 3D scenes; Firebase for optional accounts; hosted on Vercel.
- Student Python runs in the browser in a web worker (Skulpt), never on the server.
- Every launch, braking run and collision is computed by a simulation in code. The checker, not an AI, decides what is right. The 3D scenes only draw what the simulation computed, and say when they are not to scale.
- **Phi investigates** is a search in TypeScript. It holds competing explanations of a wrong program and picks the test case that separates them best; the physics engine runs it.
- **Phi Diagnose** is a small text classifier (TF-IDF and a linear SVM, trained with scikit-learn on 1,116 examples) exported as a 2.4 MB file that runs in the browser. It reads English, Bengali and Banglish.
- Phi's conversation is written rules and checked texts with word matching. It is not machine learning and not a language model.
- A local language model (Gemma, through Ollama) was compared on the developer's computer. It is not connected on the public site, so every demonstration works without paid AI access.

### The AI, and how we tested it

| Part | What it is | Where a judge finds it |
| --- | --- | --- |
| Phi Diagnose v3 | a small text classifier we trained, running in the browser | home page, "Meet the intelligence behind Phi", Try Phi Diagnose |
| Phi investigates | a search that picks the most telling test case; the physics engine runs it | home page, card 01, or /phi-investigates |
| Break my algorithm | a search for a failing case, shrunk to the smallest one | /phi-investigates |
| Phi's conversation | written rules and checked texts, not machine learning | the Ask Phi button on every page |
| Every number on screen | the physics engine | everywhere |

- We wrote the pass marks down first, froze the test sets, and scored each test once.
- **Phi Diagnose**, on 150 frozen AI-written sentences: right on 89 of the 98 it diagnosed (90.8%), covering 98 of 150 (65%). For the rest it asked a question instead of guessing.
- **Phi's search**, on 285 new programs: found the cause in 83 of 103. On a second set, an earlier version found 15 of 34. It accused none of 158 correct programs. It missed two of five pass marks, so **Phi does not name mistakes. It asks.**
- Fifteen small trained models and a language model answered more often, but were confidently wrong more often. We left them out. The whole comparison, with its failures and the commands to repeat it, is public at /research.
- How Phi Diagnose was chosen: on the same 80 sentences, the run alone got 37 right, keywords 51, Gemma 63, a multilingual embedding model 72, words with logistic regression 72, and words with a linear SVM 74. The SVM is far smaller, so we kept it.
- All test programs and sentences were written with AI help, not by students. No real students have been measured yet.

### Challenges we ran into

- Making an AI that says "I don't know". The higher-scoring models were the ones that guessed, and we chose the one that asks.
- Keeping every number on screen from the simulation, never from a model or an animation: a scene may only say "Landed" or "Hit" after the simulation says so.
- Many AI coding sessions working in one codebase at once. One partial commit stopped the main page compiling, and a full browser test run on the exact commit became the rule before anything goes live.
- The last release: the build could save an investigation page empty, which broke it in the browser. The final test caught it, and it was repaired before going live.

### Accomplishments that we're proud of

- A live site a judge can use in two minutes, without signing up, guided by Phi.
- The final version was tested in a real browser before release: 122 of 123 checks passed with Phi on, and 121 of 123 with Phi off (the two misses are tests of Phi's game, which does not exist when Phi is off). After the last repair, 27 of 28 rechecked tests passed; the miss is a keyboard shortcut that is sometimes lost when pressed the instant a page opens. After release, the guest journeys were repeated on the live site.
- An evaluation that reports its own failures, and a product decision taken because of them.

### What we learned

**[yours]** For example: what surprised you, and what you would teach differently now.

### What's next for PhyCode

- Results from real students, and the changes they lead to.
- More investigations built the same way, each with checked sources.
- Bengali text checked by a Bengali speaker before it is shown as checked.

### What we built during ForgeHacks

| Before ForgeHacks (prior work) | During ForgeHacks (20 Dec 17:00 to 27 Dec) |
| --- | --- |
| Aug 2025: the original LeetCode-style site: accounts, DSA articles, a C++ workspace | 23 Dec: Escape from Earth, its 3D launches, and Phi Diagnose |
| The Gravity Lab (Orbit Lab), frozen on 19 Dec | 23 Dec: the 3D laboratory, eleven experiments |
| 19 Dec: platform repairs, Next.js 15, database rules, the sunflower look | 23 to 24 Dec: coding problems with a replay, emergency braking, the crash and "What if?" |
| 19 Dec: physics chapters, equation explorer, code debugger, revision cards | 23 to 24 Dec: the Mistake Laboratory, the Journal and its follow-ups |
| 19 to 20 Dec, before the event: the first version of Phi (written rules) | 24 Dec: Phi investigates, Break my algorithm, the three investigations, /research |
| | 25 Dec: the Parallel Universe Debugger, Phi's bird body |
| | 26 Dec: the films page, the rover race, the living Phi |
| | 27 Dec: the start-here section, Phi's four-step guide, release of version 2 |

The dated list with commits, and before-and-after pictures, are in docs/FORGEHACKS_BUILT.md and docs/HACKATHON_CHANGELOG.md. Commit dates were never changed.

### AI use

Built by Bushra Khandoker with Claude (Anthropic) as a coding assistant. Most of the code, tests and documents were written by Claude Code sessions on the author's instructions; the author set the direction, reviewed the results and tested the site. The commits carry no AI co-author line at the author's request, which is why it is stated here.

---

## Built with

next.js, react, typescript, tailwindcss, three.js, python, skulpt, scikit-learn, firebase, vercel, blender, ollama

## Video

Film length: 2 minutes 56 seconds. The narrator is the author's own voice; Phi's voice is computer-generated.

## Try it out (links)

- Live site: https://phy-code.vercel.app/
- Phi Diagnose, our trained AI: https://phy-code.vercel.app/mission/escape-from-earth?demo=1
- Break my algorithm: https://phy-code.vercel.app/phi-investigates
- Escape Earth: https://phy-code.vercel.app/investigate/escape-earth
- How we tested the AI: https://phy-code.vercel.app/research
- Code: https://github.com/bushrakhandoker708/PhyCode
