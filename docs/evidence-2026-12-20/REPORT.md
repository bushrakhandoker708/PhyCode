# Phi, rebuilt: what changed and what was measured

Work of 20 December 2026, between 01:45 and morning, local time. This is before the event begins, so it is prior work. Made with AI assistance. Nothing was published, pushed or paid for.

**In short.** The talk that failed now works. Phi keeps the subject, lets you leave an exercise at any moment, and finds its way back. It is still not an AI model: no model is connected, so it only knows what is written in PhyCode. Outside of that it says so.

## 1. The talk that failed

Left: Phi of 19 December (commit `f0c0162`), run again from history. Right: Phi now.

| You say | Before | Now |
|---|---|---|
| What can you do? | "I did not understand that" | Says what it can do |
| expain antipartice | Explains antiparticles | "Did you mean antiparticle?", then explains |
| Let me teach you, Brackets in Python | Starts the exercise | Starts the exercise |
| explain antiparticle | Explains | Explains. The Python exercise waits on the line at the top |
| Explain simply | "Explain what?" | "Think of a mirror twin..." |
| Test my understanding | "I did not understand that" | A question about antiparticles |
| বাংলায় বুঝাও। | "I did not understand that" | Antiparticles, in Bengali |
| Return to my Python exercise | Explains what a function is | Opens the same exercise, with what you had already said |

Pictures: `talk-desktop.jpg`, `talk-desktop-2.jpg`, `talk-phone.jpg`. The browser test T77 repeats this talk in Chrome, Firefox and WebKit.

## 2. What was weak

- Phi had no memory of the subject. Each question was read alone, or as an answer to the running exercise.
- "Explain simply", "Test my understanding" and "in Bengali" only worked when the page gave a subject.
- It understood fixed phrases only. It had no search.
- There was one AI provider in the code, and no way to use a free local one.

## 3. How it works now

A conversation manager holds the subject, earlier subjects, the running exercise and what waits. A question always wins over an exercise. Below it are word repair, a search over PhyCode's own texts with the source named, 10 calculators that check units and show every step, and 97 subjects (16 from the chapters and 81 terms), each with an easier version, an example, a common mistake and a question. Details: `docs/PHI.md`.

Kept as they were: the physics engine, the chapters, the checked tests, the Gravity Lab and its trained model, and Phi's face. The 200-case science benchmark was not touched.

## 4. The AI model: actual status

**No AI model is connected. No real AI answer was ever produced or tested.** The panel says "Local guidance, no AI model".

Ready to connect: Anthropic, OpenAI, Gemini, and Ollama, which is free and runs on your own computer. All four request formats were tested only against a stand-in server written for the tests. The first real connection may still show a surprise. Keys stay on the server.

| Option | Cost | Privacy | Not yet known |
|---|---|---|---|
| Ollama with an open model on this PC | free, about 7.6 GB to download | nothing leaves the PC | quality in Bengali, speed on this graphics card |
| Anthropic, `claude-opus-5-5` (the preset) | about 1 to 2 cents an answer, estimate | the question goes to the company | real quality in this setting |
| OpenAI, Gemini | see their price page, and enter the price | the question goes to the company | everything |

The estimate uses $4 and $20 for a million tokens in and out, 900 to 1,400 tokens in and 250 to 700 out. The daily budget is 1 dollar for everyone together, unless you change it. The server reserves the worst case before each request, so it cannot be passed.

## 5. Measured: 272 test talks

I wrote all of them. They are not questions from real students.

| Set | Talks | Before | Now, first run | Now, after repairs |
|---|---|---|---|---|
| Practice (used while building) | 106 | 43 | | 106 |
| Held back (run once when the work was finished) | 126 | 49 | **109 (87%)** | 126 |
| Fresh (written after that, run once) | 40 | 13 | **31 (78%)** | 38 |

**Use the bold numbers.** The last column only shows that the faults were repaired. It says nothing about new questions. I had seen the held-back talks when I wrote them, so 78% is the fairest estimate for new questions, from a small set.

"Before" is the older answering code, without the conversation manager. It could not pass checks on language or waiting exercises, because it had neither, so part of the gap comes from that.

First runs in detail:

| Measure | Held back | Fresh |
|---|---|---|
| Single answers right | 146 of 165 | 42 of 54 |
| Changing the subject | 6 of 6 talks | 1 of 3 |
| Follow-up questions | 3 of 5 | 2 of 3 |
| Calculations | 7 of 12 | 6 of 6 |
| Bengali, Romanised and mixed | 20 of 20 | 5 of 5 |
| Says "I do not know" when it should | 12 of 12 | 5 of 5 |
| Says "I do not know" although it could have known | 9 | 6 |
| Wrong or beside the point | 8 | 3 |

One answer takes 0.6 ms on average and under 6 ms for 95% of them, in Node on this PC, without drawing the page. API calls: 0. Cost: 0.

The judge had a fault. It accepted an answer about vectors after "say it more simply" in a talk about momentum. I made it stricter and scored the unchanged program again: still 109 of 126, and 146 right answers instead of 147. Both files are kept.

Two fresh talks still fail: "let me teach you about energy" and "can I teach you about pressure". Teaching exists for five subjects. Phi now says that instead of starting something else.

Not measured: whether students learn better, retrieval quality by itself, and the correctness of Bengali by a teacher.

## 6. Limits

| | a day | a minute | at once |
|---|---|---|---|
| Guest | 5 AI answers | 2 | 1 |
| Signed in | 30 AI answers | 6 | 1 |

Everything that is not AI has no limit. When the day, the budget, the network or the provider is gone, Phi says so and its own help still works. Tested with the stand-in. The counts live in the memory of one server and begin again when it restarts. Before a public launch they need a shared store.

## 7. Your ten acceptance talks

| | Result |
|---|---|
| 1 expain antipartice | works, T77 |
| 2 a new question during the Python lesson | works, the lesson waits, T77 |
| 3 Explain simply | stays with antiparticles, T77 |
| 4 Test my understanding | a question about antiparticles, T77 |
| 5 বাংলায় বুঝাও। | works, T77 |
| 6 Return to my Python exercise | works, with the earlier words kept, T77 |
| 7 Why does 1/r*r always give 1? | shows the steps, T78 |
| 8 Can you show me gravity? | explanation and a button to the experiment, T78 |
| 9 allowance used up | Phi's own help goes on, T72 and T76 |
| 10 provider gone | says so, invents nothing, T80 |

## 8. Browsers

All 80 tests of the whole website ran in each browser, on commit `cd2479d`.

| Browser | Passed | Failed | Left out |
|---|---|---|---|
| Chrome | 80 | 0 | 0 |
| Firefox | 79 | 0 | 1 |
| WebKit, the engine of Safari | 78 | 1 | 1 |

The test left out (T76) needs no browser, so it runs once, in Chrome.

The WebKit failure is T65. It opens many pages quickly, one after the other, and the test database's connection reports an error when a page is left. Phi itself opens on every page. The same error comes when Phi is never opened, so Phi does not cause it. The exact cause is not proven: a small page outside PhyCode did not show it. It was there yesterday too.

Afterwards I corrected two small texts and ran the 15 Phi tests again in Chrome. 14 passed. T65 failed once, because it was the first test and the test database had just started. With other tests before it, it passes.

After its last test the WebKit browser did not close, and I had to stop it. No real iPhone or Android phone was used, only phone-sized windows.

## 9. What is still missing

- A real AI model, and every claim about its quality.
- Phi cannot answer what is not in its 97 subjects and the chapters. A free question such as "how do aeroplanes fly" gets an honest no.
- Teaching exists for five subjects. The verdict looks for certain ideas in your words. It can miss a good explanation in unusual words, and then says "not enough evidence".
- The research depth adds limits and sources, but the checked texts end at about first-year level.
- Nobody who teaches has read the Bengali. Some equation notes and picture captions are only in English.
- Earlier talks stay in the browser tab and are gone when it closes.
- Phi's face shows its state. It is a drawing and says nothing about intelligence.

## 10. Run it yourself

```
npm run test:talk -- held
npm run test:limits
npm run test:app
```

Raw results: the `talks-*.json` files and `tests/` in this folder.
