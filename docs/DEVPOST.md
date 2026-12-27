# Devpost text (draft for reakha to edit)

Each section below is ready to paste into the matching Devpost box. Two places need your own words; they are marked **[yours]**. The volunteer section is a marked placeholder: fill it only from real sessions.

Not live yet: the new home page (headline, rover race, three ways in), the touchable Phi, Phi investigates (the search that chooses the test, and /phi-investigates; live has only the older rules in the Detective), Ask Phi beside the film, Phi's bird picture, voice and talk on the home page, the /films page, the Journal's record by kind, /research, the new /demo with its three demonstrations, the Parallel Universe Debugger and Today in the Journal are on the branch only. Facts about Phi are checked in docs/PHI_FACTS.md. The live site runs `a857606` until you approve the next release, so check every link before submitting.

---

## Title

PhyCode — See Your Code Come Alive

## Short description

An interactive physics laboratory where students write Python, watch their code control simulations, and investigate mistakes with an intelligent learning companion.

## Thumbnail headline

What if curiosity could write code?

## Why PhyCode

| | What you do there |
| --- | --- |
| Coding platforms | practise writing code |
| Physics simulators | explore physical phenomena |
| AI tutors | ask questions and receive explanations |
| **PhyCode** | **all three together: your code drives the experiment, your mistakes become visible, and Phi helps you discover why** |

## Tagline

What if your code could change the universe?

## Inspiration

**[yours]** A suggestion to put in your own words: while practising data structures and algorithms, you wondered why programming and physics are taught so separately. You wanted a place where binary search launches a spacecraft, equations become experiments, and a programming mistake becomes a scientific discovery.

LeetCode tells you whether your algorithm passes. Nobody shows you what happens when it fails.

## What it does

PhyCode lets you write Python that decides something physical, then shows what your code did.

- **The missing 14 metres.** A braking answer forgets the driver's 0.7 s reaction time. At 20 m/s that is 14 metres. The car hits the barrier. You step through the code line by line, repair it, and replay. "What if?" replays the same moment with one thing changed, and the Parallel Universe Debugger runs your program beside the correct physics on one clock, so you can see where the two first differ.
- **Escape Earth.** 1,024 possible launch speeds and ten test launches: find the slowest that escapes. Then write the binary search in Python and watch your own search fly.
- **The Moon rover.** The shortest path isn't always the cheapest. On the same lunar map, breadth-first search finds 36 moves costing 126 energy; Dijkstra's algorithm finds 38 moves costing 93. Both rovers drive at once from the same battery, so you watch two extra moves save 33 energy (26.2%). The page calculates every number from the map.
- **Break my algorithm.** Your code passes every test. Phi tries cases you never thought of, shrinks the first failure to the smallest one, and asks you why before it explains.
- **Phi investigates.** When a program is wrong, Phi runs experiments on it, such as keeping the mass fixed and doubling the speed, to tell apart the wrong ideas that could explain it. When no experiment can decide, it asks the student instead of guessing.
- **The Journal.** It remembers each mistake and how you repaired it. The same idea comes back in a new problem after 1, 3, 7 and 14 days. Every morning it suggests what to carry on, what to come back to and what to try, and says why. A sunflower's seeds show your real investigations and mistakes: no points, streaks or mastery percentages.

Everything works without an account. Work is kept in the browser, and one button deletes it.

## How we built it

- Next.js 15, React, TypeScript and Tailwind; three.js for the 3D scenes; Firebase for optional accounts.
- Student Python runs in the browser in a web worker (Skulpt), never on the server.
- Every launch, braking run and collision is computed by a simulation in code. The checker, not an AI, decides what is right; the 3D scenes only draw what the simulation computed, and say when they are not to scale.
- **Phi's investigation** is a search in TypeScript. It holds competing explanations of a wrong program and picks the test case that separates them best.
- **Phi Diagnose** is a small text classifier (TF-IDF and a linear SVM, trained with scikit-learn) exported to run in the browser. It reads a student's explanation in English, Bengali or Banglish.
- A local language model (Gemma, through Ollama) was compared on the developer's computer. It is not connected on the public site.

## The AI, and how we tested it

**What is in the released site, by kind** (true once the new release goes live; today's live site, `a857606`, has Phi Diagnose and Break my algorithm, but not /phi-investigates, /research or Ask Phi beside a film):

| Part | Kind | Where a judge finds it |
| --- | --- | --- |
| Phi Diagnose v3 | a small text classifier we trained (TF-IDF and a linear SVM), running in the browser | home page, Start here, "Try our trained AI" on the Escape Earth card (the mission Escape from Earth) |
| Phi investigates | a search: it picks the test case that best separates the possible mistakes, and the physics engine runs it | home page, Start here, "Break my algorithm" (/phi-investigates) |
| Break my algorithm | a search for a failing case, shrunk to the smallest one, run by the physics engine | home page, Start here, "Ask Phi to break code that passes every test" |
| Phi's conversation and the answers beside films | written rules and checked texts with word matching. Not machine learning, and not a language model | the Ask Phi button on every page |
| Every number on screen | the physics engine | everywhere |

No language model is connected on the public site. Gemma and fifteen small models were compared on our computer and left out, for the reasons below.

- We wrote the pass marks down first, froze the test programs, and scored each test once.
- On 285 new programs, an earlier version of Phi's search found the cause in **83 of 103**. On a second set, another earlier version found **15 of 34**. They accused **none of 158** correct programs.
- It missed two of five pass marks, so **Phi does not name mistakes. It asks.**
- The present search, after a repair, on a fourth set of 132 programs, pointed at the mistake in 25 of 35 (the older rules in 21, too close to call) and pointed wrong 4 times (the rules 20). Over the second, third and fourth sets it accused none of 214 correct programs.
- Fifteen small trained models and a language model answered more often, but were confidently wrong more often. We left them out. The whole comparison, the failures and the commands to repeat it are public at /research.
- How Phi Diagnose was chosen: on the same 80 sentences, the run alone got 37, keywords 51, Gemma 4 63, a multilingual embedding model 72, words with logistic regression 72, words with a linear SVM 74 (too close to call; the SVM is far smaller). Harder tests followed, each a different set and not a line of progress: version 1 132 of 180, version 2 142 of 210. The 92.5% of the first test belongs to an older model.
- Phi Diagnose, on 150 frozen AI-written sentences: 90.8% precision on the diagnoses it attempted (89 right of 98), with 98 of 150 covered (65%). For the rest it asked a question.
- **Asking Phi beside a film:** On 233 questions about one film, written by an AI and not by students, our rules reacted rightly to 179 (77%). A language model on our own computer, Gemma 4 (e4b, 7.5 billion parameters, 4-bit), got 118 (51%). We kept the rules, and the physics engine calculates every number. This covers one film and one small model, so it does not show that rules beat language models in general (version `7eef430`, never live). On whole conversations a newer version got 101 of 150 messages right but only 2 of 25 conversations right to the end, so Phi no longer says yes or no to typed sentences.
- **A Phi with a memory of the experiment** was tried on three fresh sets of messages, each scored once: 178 of 216 right against 157 for the present version, 142 of 198 against 112, and on the last set 149 (a revised try 141) of 203 against 131. Whole conversations right to the end: 13 of 36 (present version 7), 2 of 33 (1), and 7, then 6, of 34 (4). Each time it missed pass marks written beforehand, so it stays switched off.
- The conversation of the released Phi, scored on fresh messages: 132 of 192 messages right (scored at `47e7f87`), and in the newest closed test 131 of 203.
- All test programs and sentences were written with AI help, not by students.

## Challenges we ran into

- Making an AI that says "I don't know". The higher-scoring models were the ones that guessed, and we chose the one that asks.
- Keeping every number on screen from the simulation, never from a model or an animation: a scene may only say "Landed" or "Hit" after the simulation says so.
- A shared codebase worked on by several AI coding sessions at once. One partial commit stopped the main page compiling, and a full browser suite on the exact commit became the rule before anything goes live.

## Accomplishments we're proud of

- A live site that a judge can use in two minutes without signing up.
- A release report with a rollback point and smoke tests on the live site. (Correction, 26 Dec: the full browser runs we reported as passing from 24 Dec onward tested an outdated copy of the code, so they do not count. The final full run on the submitted version is reported in the README.)
- An evaluation that reports its own failures, and a product decision taken because of them.

## What we learned

**[yours]** For example: what surprised you when you watched people use it, and what you would teach differently now.

## Usability testing

> **[VOLUNTEER FEEDBACK: for the author to fill in from real sessions only.]**
> Leave this section out of the submission, or write only what real volunteers did and said, with how many took part. Nothing here may be estimated or invented.

## What's next

- Results from real students, and the changes they lead to.
- More investigations built the same way, each with checked sources.
- Bengali text checked by a Bengali speaker before it is shown as checked.

## What we built during ForgeHacks

PhyCode existed before the event (the original LeetCode-style site, the Gravity Lab, the first Phi, the sunflower look). Everything above, apart from those, was built between 20 and 27 December. The dated list, with commits, is in docs/FORGEHACKS_BUILT.md and docs/HACKATHON_CHANGELOG.md, with before-and-after pictures of six pages.

## AI use

Built by the author with Claude (Anthropic) as a coding assistant. Most of the code, tests and documents were written by Claude Code sessions on the author's instructions; the author set the direction, reviewed the results and tested the site.

## Built with

next.js, react, typescript, tailwindcss, three.js, python, skulpt, scikit-learn, firebase, vercel, blender, ollama

## Links

- Live: https://phy-code.vercel.app/
- Start here: https://phy-code.vercel.app/ (the three experiments are right below the first screen)
- Break my algorithm: https://phy-code.vercel.app/phi-investigates
- Escape Earth: https://phy-code.vercel.app/investigate/escape-earth
- Our trained AI, Phi Diagnose: https://phy-code.vercel.app/mission/escape-from-earth?demo=1
- Research: https://phy-code.vercel.app/research
- Code: https://github.com/bushrakhandoker708/PhyCode
