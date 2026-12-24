# How Phi investigates a wrong program

```mermaid
flowchart TD
  A["Student's Python"] --> B["Runs in the browser on 14 to 62 cases"]
  E["Equation of the problem"] --> C["Checked physics: the right answer for each case"]
  E --> D["Possible causes: every single change a student might make, and pairs of changes"]
  B --> F{"Same answers?"}
  C --> F
  F -- yes --> G["Phi stays silent"]
  F -- no --> H["Pick the test on which the remaining causes disagree most"]
  D --> H
  I["Signs in the code: numbers, unused inputs, brackets"] -- "only change the order" --> H
  H --> J["Rule out causes that do not give the student's number"]
  J -- "a further test can still separate them" --> H
  J --> K{"What is left?"}
  K -- "one kind" --> L["Phi asks if that is what the student meant"]
  K -- "several kinds" --> M["Phi asks which one"]
  K -- none --> N["Not known: Phi does not guess"]
  L --> O["Next step: units, order of inputs, doubling one input, brackets or a small case"]
  M --> O
  N --> O
  O --> P["Student repairs the code; a new problem checks the idea later"]
```

## What each part is

| Part | What it is | In the app |
|---|---|---|
| Right or wrong | physics in code | yes |
| Possible causes | search: the equation is changed step by step (`src/problems/suspects.ts`) | yes |
| Choice of the next test | expected information, a formula. Not a trained model (`src/problems/investigator.ts`) | yes |
| Choice of the next teaching step | rules on what is still unknown (`src/problems/teach.ts`) | yes |
| Older rules | compare the numbers with patterns and 37 known ideas; they write the "Measured" lines (`src/problems/detective.ts`) | yes |
| Wording | written in advance | yes |
| Small trained models, Gemma | experiments | no |
| Phi Diagnose | a trained text classifier, used in the mission Escape from Earth only | yes, there |

## Three levels of certainty

1. **Measured:** what the program answered beside what the physics gives. Always true for the cases that ran.
2. **Possible explanation:** a cause that gives every number. Phi offers it as a question, beside "None of these". It does not name a cause by itself, because it missed the pass marks for that ([model card](DETECTIVE_MODEL_CARD.md)).
3. **Not known:** no cause fits, or too few different answers.

When two causes give the same numbers for every input, no test can separate them. Then only the student can.

## Limits

- It works for formula problems, not for lists, networks or maps.
- It knows eight kinds of mistake, alone or in pairs.
- The program runs in the browser and is not sent anywhere for this.
