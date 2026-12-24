# How the AI parts fit together

| Part | Kind | Where it runs |
|---|---|---|
| Python runner and physics checks | exact calculation | browser |
| Finding of a run | rules on the result | browser |
| **Phi Diagnose v3** | **trained classifier** | browser |
| Phi's conversation, search and "Why did this happen?" | rules and written texts | browser |
| Choice of a video and of the next idea | rules on the topic, open mistakes, level and time | browser |
| Gemma through Ollama | language model, optional | the owner's own computer only |
| Hosted language model | supported in the code, **none is connected** | |

## In Escape from Earth

1. The code runs, and the physics decides whether the result is right. No AI takes part.
2. Rules name what the run proves, such as "the answer is just below the escape speed".
3. The student explains in their own words.
4. Phi Diagnose chooses a step that this run allows, or asks and names two reasons.
5. The student can correct it.
6. Phi shows written guidance. If a local language model is on, it may word the hint, and its text is checked first.

## Rules that hold everywhere

- Numbers come from the run or the physics, never from a model.
- The page says which part answered: rules, the classifier or a language model.
- Everything except a language model works without a server call.
- An open exam question gets no help.

Files: `src/mission/diagnoseModel.ts`, `src/mission/mentor.ts`, `src/phi/`, `src/learn/videos.ts`, `src/learn/paths.ts`, `src/lib/phiProviders.ts`. Phi itself: [PHI.md](PHI.md).
