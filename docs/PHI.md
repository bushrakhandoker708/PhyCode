# Phi

Phi is the helper on every page. By itself it is **not** an AI model: it is a conversation manager, a word repairer, a search over texts that are in this repository, and calculators. A language model can be added. It is off until somebody sets a provider.

## How a question travels

1. `src/phi/language.ts` finds out the language (English, বাংলা, Bengali in Latin letters) and repairs typing mistakes in plain words. Code, formulas and numbers are never touched.
2. `src/phi/talk.ts` holds the conversation: the subject, earlier subjects, the running exercise, and exercises that wait. A new question always gets out of an exercise. The exercise is kept and can be continued.
3. `src/phi/tools.ts` calculates. It accepts numbers with units, checks them, and shows every step and assumption. No language model does arithmetic.
4. `src/phi/registry.ts` is the list of subjects: 16 chapter subjects and 81 terms, each with an explanation, an easier one, an example, a common mistake, a question and what to know first.
5. `src/phi/retrieve.ts` searches all texts of PhyCode for a question in the student's own words and says which page the answer comes from. Below a fixed score Phi says that it does not know.
6. `src/phi/brain.ts` answers about the page: code that failed, places, plans, claims.
7. `src/pages/api/phi.ts` asks the AI model, only when one is connected and the student presses the button, or chose “Ask the AI by itself”.

Every button carries the subject it belongs to. A late AI answer is placed under its own question and does not change the subject.

## Connect an AI model

Put these in `.env.local` and start the server again. Never put `NEXT_PUBLIC_` in front of them: that would send the key to every visitor.

| Name | Meaning |
|---|---|
| `PHI_PROVIDER` | `off`, `anthropic`, `openai`, `gemini` or `ollama` |
| `PHI_MODEL` | the model name from the provider's own list |
| `PHI_API_KEY` | the key. Not needed for Ollama |
| `PHI_BASE_URL` | only for another address. Must be https, or this computer |
| `PHI_DAILY_BUDGET` | most US dollars for all answers of one day. Usual: 1 |
| `PHI_MAX_INPUT_TOKENS`, `PHI_MAX_OUTPUT_TOKENS` | size limits of one question and one answer |
| `PHI_PRICE_IN`, `PHI_PRICE_OUT` | US dollars for a million tokens. Without them a paid model stays off, because the budget could not be kept |

Free, on your own computer: install Ollama, run `ollama pull <model>`, then set `PHI_PROVIDER=ollama` and `PHI_MODEL=<model>`.

The panel then says “AI connected” and how many answers are left. If it still says “Local guidance, no AI model”, a setting is missing.

## Limits

| | a day | a minute | at once |
|---|---|---|---|
| Guest | 5 | 2 | 1 |
| Signed in | 30 | 6 | 1 |

The server counts, not the browser. The worst possible cost is reserved before the request, so the daily budget cannot be passed. A failed answer does not use up the allowance. Counts are kept in the memory of one server process: after a restart they begin again, and two servers would count separately.

## What the AI gets, and what happens to its answer

It gets the question, the subject, up to four PhyCode texts, the facts calculated for the open equation, and the code or marked text that the student sees listed on the panel. It never gets a name, an email, notes or history.

`src/lib/phiCheck.ts` removes HTML and links, removes source numbers that were not sent, and shows only sources that exist. If the answer holds an equation that disagrees with the physics engine, the page says so and shows the engine's facts. The answer is always marked “AI-generated explanation. It can be wrong.”

## Tests

| Command | What it checks |
|---|---|
| `npm run test:talk -- tune` (or `held`, `fresh`) | 272 conversations |
| `npm run test:limits` | allowance, budget, the four provider formats against a stand-in server |
| `npm run test:app` | T65 to T80 use Phi in a real browser |

No test asks a real provider.
