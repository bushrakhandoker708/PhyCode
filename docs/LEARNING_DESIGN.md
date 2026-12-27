# Learning design: three investigations

Written 24 December 2026. It covers `/investigate/escape-earth`, `/investigate/stop-the-car` and `/investigate/car-and-truck`.

**What we do not know.** No learner has used these pages yet. We measured physics, code and layout. We did not measure learning. The first tests with volunteers are planned in [USABILITY_STUDY.md](USABILITY_STUDY.md), and their results belong there.

## What was wrong before

The review of 24 December gave the three lesson films 64 out of 100: "still feels like an animated PowerPoint presentation" and "too much watching and clicking Next". A look at the code agreed:

| Before (`/learn/lesson/<id>`) | Now (`/investigate/<id>`) |
| --- | --- |
| Seven stages in a fixed order, moved by "Next" | Five parts, all open from the start |
| One prediction, then a film explains the answer | The learner acts, sees the result, and the rule comes after it |
| Moving a slider had no aim | Every control answers a question that is still open |
| Code was shown at the end | The code moves the car or the spacecraft, also when it is wrong |
| The bug was explained | The wrong program is tried on roads and speeds until it breaks |

The 3D Earth, the braking car, the crash and the Python runner already existed and were used again. The old lessons stay as the deeper part, and saved progress in them is untouched.

## What the research says, and what we did with it

We read abstracts, summaries and search results for these sources, and not every full paper. Where a finding is argued about, the table says so.

| Finding | Source | Decision |
| --- | --- | --- |
| In 225 studies of science courses, active learning raised exam scores by a little under half a standard deviation. Students in lectures were 1.5 times as likely to fail. | [Freeman et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4060654/) | Every part asks for a decision, a prediction or a program. |
| Students who only watched a demonstration did no better than those who did not see it. Students who predicted first did better. | Crouch, Fagen, Callan and Mazur 2004, *American Journal of Physics* 72(6), 835–838 | Each page opens with a prediction. "Just play the run" is there, so nobody is forced. |
| Trying a problem before the teaching helped on average (g = 0.36 in 53 studies). For younger learners the results favoured teaching first. | Sinha and Kapur 2021, *Review of Educational Research* | Learners search and crash first. A mistake can be rewound to the launch where it happened, and hints are one click away. |
| Remembering beats reading again after days, though not after five minutes. | [Roediger and Karpicke 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/) | The Journal keeps the discovery and asks again on later days. |
| Practice tests and spaced practice were rated the most useful of ten techniques. | Dunlosky et al. 2013, *Psychological Science in the Public Interest* 14(1), 4–58 | Every page ends with a new situation: a wall, a wet road, a spacecraft. |
| Doing beats watching, and explaining beats doing. The order is contested. | [Chi and Wylie 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC10652002/) | We use it as a checklist and claim nothing from it. |
| Material in parts that the learner paces helps remembering and transfer a little to moderately (56 studies). | [Rey et al. 2019](https://doi.org/10.1007/s10648-018-9456-4) | Short parts, one equation at a time, and a clock that the learner can stop and turn back. |
| Structured fading from worked examples to own problems is recommended for beginners. Help that beginners need can get in the way of advanced learners. | [Overview of fading](https://en.wikipedia.org/wiki/Worked-example_effect), [expertise reversal](https://en.wikipedia.org/wiki/Expertise_reversal_effect) | Four filled-in steps, then a program to repair, then an empty function. Advanced learners can open the code part at once. |
| Studies of algorithm animations disagree. Those based on active, constructive learning found effects most often (24 studies). | Hundhausen, Douglas and Stasko 2002, *Journal of Visual Languages and Computing* 13(3), 259–290 | Learners choose each launch themselves. The page only repeats their own rule. |

## What we looked at in other places

We took ideas and no text, pictures, code or exercises.

| Place | What we noticed | Used here |
| --- | --- | --- |
| [Brilliant](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/) | Problems in place of videos, one idea at a time, feedback at once | A short question, and an answer that belongs to the mistake |
| [PhET](https://arxiv.org/pdf/1306.6544) | Guidance is built into the controls, and little is explained | The band of open speeds, the flag on the graph, the ruler under the plate |
| [3Blue1Brown](https://www.3blue1brown.com/about) | Discovery and pictures come before the formula | The triangle folds into a rectangle before ½ is written |
| [Explorable explanations](https://worrydream.com/ExplorableExplanations/) | The reader changes the assumptions of the author | "What if?" and "Now build your own car" |
| [VisuAlgo](https://visualgo.net/) | A guided mode beside a free one, and generated questions | The free parts are open from the start |
| [Algorithm Visualizer](https://github.com/algorithm-visualizer) | The picture comes from the running code | The calls of the learner's program move the band |
| [Python Tutor](https://pg.ucsd.edu/publications/Online-Python-Tutor-web-based-program-visualization_SIGCSE-2013.pdf) | Steps forwards and backwards through a program | Lines and variables beside each launch |
| Bartosz Ciechanowski | Many small models that the reader can move | One large scene that stays for the whole page |
| [OpenStax, work-energy theorem](https://openstax.org/books/university-physics-volume-1/pages/7-3-work-energy-theorem), [HyperPhysics, stopping distance](https://hyperphysics.gsu.edu/hbase/crstp.html) | The physics | Checked against our formulas |

We found no usable page of The Physics Classroom in our search and did not rely on it.

## The three pages

**Escape Earth in 10 launches.** 1,024 speeds, ten launches. After a launch the learner decides which speeds to cross out. Crossing out a speed that escaped can lose the answer, and the page then rewinds to exactly that launch. Binary search is named only when the learner's own launches show it.

**The missing 14 metres.** A program says that the car stops at the wall. It hits the wall at 54 km/h. The learner follows the 0.7 s in which the driver reacts, moves the decision, folds the braking triangle and repairs the program that crashed.

**Can a lighter car hit harder than a heavy one?** Both cars push a plate that pushes back with 50,000 N. The distance is the energy: 1.39 m against 2.78 m. Then the speed changes alone, the square appears, the half follows from the average speed, and the program that says twice too much is repaired.

**"What if?"** After a failed drive or a launch that fell back, the same run starts again beside a second one in which one thing is different. Both use one clock.

**The film with three stops.** On the braking page, "The missing 14 metres" can also be watched. It stops at "Makes sense, right?", at the braking triangle and at the last question. What the page says next depends on the answer. "Let me test it myself" leaves the film for the real car, where the moment of the decision and the reaction time can both be changed. The learner's own result then stands beside the film. Nobody has to answer, and all of it can be read instead. The page offers the film only when its files are in `public/films/missing-14-metres`.

**The Parallel Universe Debugger.** When a program is wrong, two runs start on one clock: what the program decided, and the reference. The page looks for the first time at which they differ, and marks it. A click on the mark sets both runs to that time and shows the two values, the difference and the line of code that gave the number.

- Braking: the decision differs first (1.05 s with the program that crashed). The speeds differ only when the brakes of one car work, so this is a second mark. "First divergence" stands only at a time that was found by comparing both runs.
- Kinetic energy: a formula has no time. So the program is asked for the energy at 121 speeds, and its answers become the law of a second world, in which the plate takes 50,000 J on every metre. The speed there falls as the learner's formula demands. When a formula describes no such world, for example because a slower car has more energy, the page gives the reason and draws nothing.
- The marked expression is the one that computed the answer. The page does not say that it is the mistake.
- After the repair, the old program drives beside the new one.

## Choices between the two briefs

Where the review and the director's script differ, the later script decides.

- The first drive is the wrong program, and not the learner's own braking. Braking live is still there as a second way.
- The two vehicles are a heavy and a light car, not a truck. That is the wording of the script, and both can then be filmed in the same way.
- The page speaks of the energy of a push, and never of damage or injuries.
- During the search, "What if?" cannot change the speed. That would be a free launch.

## What is calculated, and what is only drawn

| Calculated | Only drawn |
| --- | --- |
| Paths, heights and times of the launches, for the Earth and for Mars | The size of the rocket and its light |
| Position and speed of the cars, the impact speed | The folding car body, the pieces and the sound |
| Pushed distances and energies | The nose that dips while the plate pushes |
| Every result of the learner's Python | |

Left out: air, the turning Earth, engines after the launch, brakes that grip unevenly, plates that do not push evenly. Each page says so.

## What we checked

- 51 checks without a browser: `tests/investigate.mjs`, `-stop`, `-energy`, `-whatif` and `-film`.
- Each page from start to end in a test browser, at 1440 × 860 and 390 × 844, in 3D and in the 2D drawing with reduced motion.
- 320, 768 and 1366 px and the space that is left at 200% zoom, for all 15 parts in 2D.
- The keyboard alone, for the first three parts of the energy page. Reloading keeps the place.
- The numbers of the last measurement are below. One computer, development server, 24 December.

| Page | Question can be answered | 3D is there | Middle frame time in the first run | Pictures and models |
| --- | --- | --- | --- | --- |
| Escape Earth, desktop | 3.2 s | 3.2 s | 7.6 ms | 2.2 MB |
| Stopping car, desktop | 1.5 s | 4.9 s | 22.5 ms | 5.5 MB |
| Two cars, desktop | 1.4 s | 4.5 s | 15.6 ms | 4.2 MB |

At phone size on the same computer the middle frame time was 7.5 to 7.7 ms. That says nothing about a real phone.

## What is still weak

1. No learner has tried the pages, so we do not know whether they teach better than the old lessons.
2. No real phone and no slow network have been tested, only the size of a phone.
3. A mouse and a keyboard were tested. A screen reader was not.
4. The 2D drawings are plain.
5. The heavy and the light car look alike except for their paint. The labels carry the mass.
6. The two worlds with cars need four to five seconds until the 3D is there. The question can be answered before that.
7. A clue about a mistake in the code appears only for mistakes that we thought of. Other mistakes get the numbers of the failed test and nothing else.
8. The pages are in English only. Phi can answer in Bangla.
9. The other lessons still have the old form.
