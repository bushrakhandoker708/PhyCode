# Asking Phi beside a film

A student pauses "The missing 14 metres" and asks about that moment. Phi explains it, or changes the experiment and lets both cars drive.

**No machine learning takes part at the moment.** It works without a server call, a key or a cost.

| Step | Kind | File |
|---|---|---|
| Which scene is on the screen | lookup in times that come from the finished film | `public/films/<film>/scenes.json` |
| English, Bengali and Banglish into one small vocabulary | written word lists | `src/phi/film.ts` |
| Is it a wish, a "why", or a follow-up? Which quantity, and how much? | rules | `src/phi/film.ts` |
| Which explanation answers it | search: BM25 over the written explanations, the present scene counts more | `src/phi/film.ts` |
| The explanations in both languages | written by hand, not generated | `src/films/` |
| Is the change allowed and within its limits? | rules, a fixed list of actions | `src/investigate/propose.ts` |
| Every number of the result | physics calculation, the same engine that checks student code | `src/labs/brake.ts` |
| The question back, and which choice is right | calculated from both drives | `src/investigate/propose.ts` |
| Is it a statement or a guess, and about what? | rules | `src/phi/claims.ts` |
| Does the statement fit? | Phi says neither yes nor no to typed sentences. It shows what both drives give. Right and wrong exist only for the options under a question | `src/phi/claims.ts` |
| The coding challenge | rules, from the problems that exist | `src/phi/film.ts` |

```mermaid
flowchart TD
    A[Question, second of the film] --> B[One vocabulary for three languages]
    B --> C{Rules: wish, why, follow-up?}
    C -- wish --> D[Proposed change]
    D --> E[Allowed? Within limits?]
    E -- no --> F[Says why not]
    E -- yes --> G[Physics engine drives both cars]
    G --> H[Numbers, picture and a question back]
    C -- why --> I[Word search in checked explanations]
    I -- found --> J[Explanation with film and time]
    I -- too little known --> K[Says that it has no checked answer]
```

**What stays between two questions:** the changed quantities, the last explanation, the language. So "What if the road were twice as long?" keeps the doubled speed, and "Explain it in Bengali" keeps the subject.

**What the student sees.** The film keeps its second while Phi answers. In its place stand the two cars, the triangle cut into rectangles, or the equation that builds itself (`src/components/Investigate/AskPhi.tsx`, `AskPictures.tsx`). "Undo my changes" goes back to the drive of the film, and "Go on with the film" to the second of the question. The film has four stops, predict, explain, experiment and apply. Each can be passed, and "Questions are on" switches them off.

**The actions.** `compare` (speed, brakes, reaction, road, moment of the decision, each with limits), `divide_triangle`, `show_maths`, `replay_scene`, `try_it` and `reset`. An unknown name, an extra field, a text in place of a number or a value outside the limits is refused with the reason. Nothing that comes from a question is ever run as code. When the speed changes, both drivers decide at the start, because otherwise the fast car would reach the wall before anybody brakes. The page says so.

**A longer road does not change how the car stops.** It changes the room before the wall. Phi says so, and the test compares the braking metres before and after.

**Where a language model could help.** It could read a question that the rules miss, and only choose from the same list of actions and explanations. Gemma 4 was compared with the rules on the same questions and did worse, see below. It runs only on the owner's computer and is not part of the site.

**Tests.** `tests/propose.mjs` checks the actions: the numbers, 23 malformed proposals, the limits, follow-ups, and that each question back has exactly one right choice. `tests/film-talk.mjs` runs the conversation of the brief as one talk, then in other words and in another order, in English, Banglish and Bengali. Questions that nobody tuned for: `tests/film-eval/PROTOCOL.md`.

**Results.** All questions were written by a language model, not by students, and one reader set the labels. Every miss is listed in `docs/evidence-2026-12-25/film-questions/`.

| New, scored once | Version | Right |
|---|---|---|
| 235 questions | first, `3bcc764` | 96 (41%), three of five marks missed |
| 233 other questions | second, `7eef430` | 179 (77%), one mark missed: 81% of the wishes read exactly, 85% wanted. The first version gets 83 of these |
| 96 statements | second | 24 (25%). Five wrong ones got a yes, eight changed the experiment |
| 16 conversations, 96 messages | second | 64 (67%, 70% wanted). No conversation right to the end |

| 93 other statements | third, `c4ba873` | Two wrong ones got a yes, three right ones a no, one changed the experiment. Phi held back on most |
| 25 other conversations, 150 messages | third | 101 (67%, 70% wanted). Two conversations right to the end. 27 of 49 wishes read exactly |

In the third test five of Phi's ten verdicts on typed sentences were false. So Phi gives none any more: it shows the calculated facts, and right or wrong is only said about the options, which are calculated. Some wishes were repaired too. This last version has no score on new sentences.

**Against a language model.** On the same 233 questions Gemma 4, free and on our own computer, got 118 right (51%) and the rules of the second version 179 (77%). It needed about 1.2 seconds a question. A larger model was not tested.

**Limits.** One film. The talk is kept until the page closes, not longer. Asking works beside the film, not in "Read it instead". The words "Hit at", "Barrier", "Replay" and "Pause" in the picture stay English. It was tried in Chromium at phone and desktop sizes, not yet on a real phone, with a screen reader or by a student. The Bengali was not checked by a teacher. Rules only know the words they were given. Phi says "I have no checked answer" more often than a chatbot would.
