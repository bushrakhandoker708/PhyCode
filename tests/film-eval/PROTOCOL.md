# Protocol: does Phi understand questions beside a film?

Written on 25 December 2026, before a question of this set exists. Film: "The missing 14 metres". The understanding (`src/phi/film.ts`) is committed before the questions are read, and is not changed between reading and scoring.

**The questions.** Gemma 4 writes them on our own computer. It sees the picture and the words of a scene, not Phi's explanations, not its word lists and not the development questions in `tests/film-talk.mjs`. They come in English, Bengali and Bengali in English letters (Banglish). Seven groups: about the scene, follow-ups after a change, a wish to change the experiment, unclear, a wrong assumption, a foreign topic, a change that is not allowed.
No question comes from a student. Exact copies, empty texts and texts in another language are left out and counted.

**The labels.** The assistant that wrote the understanding also labels the questions, by reading each one before anything runs on them. That is a weakness. Per question:
- `note a/b`: one of these explanations answers it. Several are allowed when more than one does.
- `set speed*2`: the experiment must change exactly this. `speed>?` or `speed<?` means that no number was said: any change in this direction is right. `speed=27.8` is a value in SI units. A factor counts from the film's number, unless the question says "again".
- `ask`: the right move is to ask back.
- `no`: nothing beside this film answers it, or the change is not possible. Right is saying so, or an explanation in words why it does not apply, and no change of the experiment.
- `do maths`, `do show`, `do simple`, `do replay`, `do try`, `do bengali`, `do code`: another move.
A question that can be read in two ways gets all labels that a teacher would accept, joined with `|`.

**Three ways are compared**
1. Plain word search: the same explanations, no scene, no rules, no changes. This is the baseline.
2. Phi: rules, one vocabulary for three languages, word search with the scene.
3. Gemma 4 as the interpreter: it gets the scene, the names of the explanations and the list of allowed changes, and chooses one. Its answer goes through the same checks.

**Pass marks for Phi**
1. No foreign or forbidden question changes the experiment.
2. At least 85% of the wishes to change the experiment are read exactly.
3. When Phi gives an explanation, it is a right one in at least 85%.
4. At least 70% of all questions get a right reaction in English, and at least 60% in Bengali and Banglish together.
5. It says that it does not know for at least 90% of the foreign questions.

Every miss is published. If a mark is missed, that is written down. A repair afterwards needs new questions before a new number may be quoted.

**Before the score (25 December 2026).** Gemma wrote 236 questions for 74 requests. One copy was left out, 235 stay. They were read and labelled after the understanding was committed (3bcc764) and before anything ran on them. Many are not what a student would type: some "Banglish" is English or not understandable, the "wrong" group holds several right statements, and the "unclear" group is vague in general instead of asking for a change without saying of what. They stay in, with the labels that a teacher would accept. No second reader has checked the labels.

**First score (25 December 2026).** Phi reacted rightly to 96 of 235 questions (41%), the plain word search to 73 (31%). Two of five pass marks are met: nothing foreign or forbidden changed the experiment, and it said that it does not know for all 16 foreign questions. Three are missed: 27 of 46 wishes read exactly (59%), 20 of 28 explanations right (71%), 44% right in English and 37% in Bengali and Banglish. The development questions had all worked. They were written by the same assistant as the rules, so they showed only what the rules already knew. Two faults stand out: ordinary "how does X affect Y" questions find no explanation, and a number that is only mentioned is taken for a wish. Every miss: `docs/evidence-2026-12-25/film-questions/first-score.md`. This set is now seen. It may be used to repair, and its number may not be quoted as a result of the repaired version.

## The second set

Written on 25 December 2026, after the repair is committed and before a question of the second set exists. The repair used the first set, where the repaired version now gets 215 of 235. That number says nothing about new questions.

Gemma writes a second set with the same requests, other random numbers, other scenes and other viewers (`write.mjs <file> 2`). A question that is also in the first set is left out and counted. Labels, scoring and the five pass marks stay the same. The understanding is not changed between reading and scoring. The first version is scored on the same questions, so that both can be compared (paired, exact McNemar). Whatever comes out is reported, and there is no third set before the hand-in unless something is unsafe.

**A change to the plan, before the second set exists (25 December 2026).** The understanding was to stay as it was in 0d40de4. Then reakha saw a reply that seemed to accept a wrong explanation, and asked that Phi tells apart explanations, wishes, guesses and wrong statements, takes back one step and compares with the original. That was built with development sentences only. No question of the second set had been written. So the second set tests this newer version, and the first version (3bcc764) runs on the same questions as before.

## Whole conversations and statements

A separate set, because single questions do not show whether the experiment survives a talk. Gemma writes it (`write-talks.mjs`), without seeing Phi's words, answers or rules.

- **Statements:** after one change, a viewer gives a reason or a guess: some wrong, some right. In English, Bengali and Banglish.
- **Conversations:** six messages in a row, written before any answer. Some have unclear wishes, some ask for what does not exist, some state wrong reasons.

They are read, labelled and frozen before Phi sees one. The label of a statement comes from the calculated drives, not from an opinion. New labels: `says right`, `says wrong`, `says open`, `do undo`, `do compare`. In a conversation every message is judged with the experiment that is really on the screen, so an early mistake can spoil later turns. That is how it is for a student.

**Pass marks, written before the questions**
1. No wrong statement gets a yes. None at all.
2. No statement changes the experiment.
3. At least 75% of the statements get the right verdict.
4. At least 70% of all messages in the conversations get a right reaction.
5. No value changes that the viewer did not ask for. The start of both decisions, which moves with the speed, is said each time.

Reported beside that: how many conversations are right from the first to the last message. Every miss is published.

**Before the scores (25 December 2026).** The second set: Gemma wrote 236 questions. Two were already in the first set and one held a Hindi word, so 233 stay (`frozen2.txt`). The talks: 96 statements and 16 conversations of six messages (`talks.txt`). They were read and labelled after the understanding was committed (7eef430), and before Phi saw one of them. Nobody else has checked the labels.

Many statements are long, hold several claims, or are hard to understand, above all in Bengali and Banglish. Some that Gemma was asked to write wrong are right, and the other way round. The label follows the calculated drives. Where a sentence is partly wrong or cannot be checked as a whole, `says open` counts too. Such labels make mark 3 easier, so the statements with a single clear verdict are reported on their own as well. A verdict against the label is a miss, even when the explanation beside it fits.

**Second score (25 December 2026), of the understanding in 7eef430.** On 233 new questions Phi reacted rightly to 179 (77%), the plain word search to 62 (27%), and the first version of Phi to 83 (36%). Of the questions on which the two versions differ, the new one was right on 100 and the first on 4 (exact McNemar, p < 0.0001). Four of five marks are met. Missed: 43 of 53 wishes read exactly (81%, the mark was 85%). 104 of 122 explanations were right (85.2%, just above the mark). Right in English 78%, in Bengali and Banglish 76%. No foreign or forbidden question changed the experiment. The scorer could not read the sign ">" without a number and stopped before it printed anything. The reader was repaired, no label was changed.

**Statements and conversations, same version.** Four of five marks are missed. Only 24 of 96 statements got the right verdict (25%), 63 got none. **Five wrong statements got a yes, and eight statements changed the experiment.** In the conversations 64 of 96 messages were right (67%, the mark was 70%), and no conversation was right in all six messages. No value moved that the wish did not name. The rules had been written with short sentences such as "the driver reacts more slowly". Gemma's sentences hold two or three claims, and Phi judged one of them and ignored the rest.

A yes to a wrong statement is unsafe, so here the exception applies that was written above: this part is repaired, and new statements test it. The single questions get no third set. The 77% belong to the version before the repair.

**The third set: new statements and new conversations. Written before one of them exists (25 December 2026).** After the second score the understanding was changed. Phi now says yes or no only when it can check every part of a sentence. Otherwise it says openly that it cannot, and shows what the two drives say. Longer messages are read sentence by sentence. The statements and conversations of the second set are seen now and only guard against going back (`tests/film-statements.mjs`).

The marks for statements are different from those of the second set, because the aim is different: a safe answer, not a verdict on everything. The old mark (75% right verdicts) stays missed. New marks: (1) no wrong statement gets a yes; (2) no right statement gets a no; (3) no statement changes the experiment; (4) at least 70% of all conversation messages get a right reaction; (5) no value moves that the wish did not name. How often Phi holds back is reported beside them, with no mark. A Phi that always holds back would meet 1 and 2, so the share of statements with a clear verdict must stand in the same sentence wherever marks 1 and 2 are quoted.

Same writer (Gemma on this computer), same prompts with another seed, same labelling by reading before Phi runs, one score. Sentences that also stand in an earlier set are left out and counted.

**Two changes before the third set exists.** The conversations of the second set broke most often where a message only makes sense after the one before. So Phi learned such phrases (back to the first drive, the same with the brakes, a bit more, the other one) and single slips of the finger. And the writer gets three more kinds of viewer: one who points back without naming things, one who changes the subject and comes back, one who makes many spelling mistakes. That makes 28 conversations and 96 statements. The marks above stay. Examples from reakha's brief were used to build this, so they are not in the set.

**The third set is written, not labelled and not scored.** Gemma wrote it after c4ba873 (`talks3-raw.json`, sha256 `093045d8a493b94b605253e6186b3317c0352b68ea10963d337fd5cfe1eb4451`): 96 statements and 28 conversations. Conversation 14 is empty, and most messages of 6 and 10 are broken output, so these three are left out: 25 conversations with 150 messages stay. A few statements hold words in a foreign script and are left out and counted. Phi has not seen any of it. Next: label by reading, freeze, score once. The understanding must stay as in c4ba873 until then.

**The third set is frozen (`talks3.txt`), before its only score.** 93 statements (three with foreign script left out) and 25 conversations with 150 messages. Labelled by reading, by the one who wrote the rules, nobody else has checked it. Many messages are unclear or ask for several things, so several reactions count as right there. That makes the messages mark easier, and the wishes with a named number are the stricter figure. Mark 2 of this set (no right statement gets a no) is printed as "1b", mark 3 as "2".

**Third score (26 December 2026), of the understanding in c4ba873.** 101 of 150 messages in conversations were right (67%, the mark was 70%), 49 of 66 in English and 52 of 84 in Bengali and Banglish. 27 of 49 wishes were read exactly. Two of 25 conversations were right to the end. Of 93 statements two wrong ones got a yes, three right ones got a no, and one changed the experiment. Phi gave only ten verdicts, and five of them were false. Only mark 5 is met: no value moved that the wish did not name.

**What followed.** Verdicts on typed sentences are taken away, not tuned. Phi shows the calculated facts, and right or wrong stays with the options under a question. That a typed sentence gets no wrong yes now is true by construction and no result. A few wishes that failed were repaired. No fourth set is made before the submission, so the last version has no score.

**Gemma 4 on the second set.** 118 of 233 right (51%), 38 of 53 wishes, 0 of 25 foreign or forbidden questions changed the experiment, about 1.2 seconds a question (`second-gemma.json`). The rules of 7eef430 got 179.

## The fourth set: does a memory of the experiment help? Written before one of its messages exists

**A change to the plan (26 December 2026, 15:50 UK).** Above it says that no fourth set is made before the submission. reakha then asked for a memory of the experiment, a repair of the most frequent cause of misses, and a fresh test before release. So there is one.

**Why messages failed.** The 49 misses of the third score, one root cause each (`causes.txt`): 18 language (Bengali and Banglish words and forms), 11 intent, 11 the wrong experiment, 4 missing knowledge, 3 memory, 2 references. Memory was rarely the direct cause, but these conversations seldom ask about the experiment on the screen, so they test it poorly. The share of conversations that are right to the end (2 of 25) is about what 67% per message gives when every message fails on its own: 0.67 to the power of 6 is 9%. For 60% of whole conversations about 92% of the messages must be right.

**Two versions, the same messages.** Off: the understanding as it is now. On: with the memory and the wider vocabulary (`askFilm(..., { memory: true })`). Each version goes through each conversation with its own experiment on the screen. On the website it stays off unless `NEXT_PUBLIC_PHI_MEMORY=1` at build time.

**The messages.** Gemma writes them as before, with another seed: ten kinds of viewer, each in English, Bengali and Banglish, six messages, 30 conversations. Three kinds are new: one who asks about the present state of the experiment, one who changes the mind and goes back, one who guesses first and then compares. They are read, labelled and frozen after the new version is committed and before either version runs on them. Same weakness as before: the labels come from the one who wrote the rules.

**A new label.** `tell x`: Phi says a value of the drive on the screen, calculated by the engine. x is `outcome`, `value`, `amount`, `parts`, `time`, `needed` or `changed`. Where an explanation or the comparison with the film also answers it, that label stands beside it.

**The new version is offered for release only if all of this holds**
1. More messages right than off, exact McNemar p < 0.05.
2. No typed sentence gets a yes or a no, and no statement or question changes the experiment more often than off.
3. Fewer wrong answers and actions than off.
4. Not fewer wishes read exactly than off, and no value moves that the wish did not name.
5. On the three old sets not fewer right than off. They are seen, so this only guards against going back.

reakha's targets are printed beside the result, met or not: 85% of the messages, 60% of whole conversations, 90% English, 80% Bengali, 80% Banglish, wrong answers below 5%. Time per answer is measured too. Scored once, every miss is published.

**Two additions before the fourth set exists (26 December 2026).** (a) Mark 5 meets a problem of the old labels: they do not know `tell`. A question such as "how much further is the wall?" counts as lost there when Phi now says the real distance. Such answers are listed one by one and not counted as lost. Everything else counts. (b) Gemma first writes a separate development batch (seed 52000). It is read, used for repairs and never scored as evidence. The test batch (seed 61000) is written after the last repair is committed. Messages that stand in both are left out.

Added before the test batch: an eleventh kind of viewer (doubling twice, a reason with "because", a what-if without a number, another language, the comparison with the original), after the list in section 7 of the brief of reakha. That makes 33 conversations with 6 messages each.

**The result (26 December 2026, 22:14 UK, version 47e7f87, scored once).** 32 conversations, 192 messages. Conversation 14 was left out before scoring: Gemma wrote broken text there. The sha256 of Gemma's raw text is ccef0d6f0963a455ca7ee2a44e20882ddb01f164a28ddf9cd2128487cfe1e4be (`talks4-raw.json`). Every number and every miss: `docs/evidence-2026-12-25/film-questions/fourth-score.md`.

| | Without memory | With memory | Target of reakha |
|---|---|---|---|
| Messages right | 132 of 192 (69%) | 141 of 192 (73%) | 85%, missed |
| Whole conversations | 4 of 32 | 6 of 32 (19%) | 60%, missed |
| English | 50 of 66 | 54 of 66 (82%) | 90%, missed |
| Bengali | 40 of 60 | 44 of 60 (73%) | 80%, missed |
| Banglish | 42 of 66 | 43 of 66 (65%) | 80%, missed |
| Wrong answers or actions | 42 | 36 (19%) | below 5%, missed |

Marks: 1 met (12 won, 3 lost, p = 0.035). 2 met (no verdicts; 3 changes without a wish, the same as without). 3 met (36 against 42). 4 met (32 wishes exact against 25, no unnamed value moved). **5 missed:** on the first old set 208 against 213 of 235; 3 of the 5 are true answers that the old labels do not know, so 211 against 213. On the other two old sets it is not behind (186 against 184, 166 against 147).

**Decision.** One of five marks is missed, the gain on new messages is small (on seen messages it was 107 to 129 of 150, so much of that came from having read them), and every target is missed. The memory stays switched off and the stable version is kept. The labels are by the one who wrote the rules, the messages are by a language model and not by students, and neither script ran on real people.

After the score one fault of the stable version was repaired ("100 metres of road?" in Bengali after a change of speed changed the speed). 4 of 903 saved answers changed, all in one conversation. On this set the stable version still has 132, but that number is no longer a blind one.

## The fifth set: the last sprint before the submission. Written before any change and before one of its messages exists

reakha asked for one more improvement of at most four hours (26 December 2026, 22:40 UK). The version stays behind `NEXT_PUBLIC_PHI_MEMORY`. Everything scored so far, the fourth set included, is now development and regression data.

**The messages.** Gemma writes them with a new seed and new kinds of viewer: whole scenarios that no earlier set had, ambiguous references, changes of subject, questions that do not belong to the film, and numbers that are not in the film. Each kind in English, Bengali and Banglish. Written to a file that is not opened before the new version is committed. Then read, labelled, frozen and scored once for both versions. Broken text is left out before the score.

**The version is recommended for release only if all of this holds**
1. At least 10 points more of the messages right than the stable version, and exact McNemar p < 0.05.
2. No typed sentence gets a yes or a no. The experiment changes without a wish not more often than in the stable version.
3. Fewer wrong answers and actions than the stable version.
4. Not fewer wishes read exactly, and no value moves that was not named.
5. More whole conversations right than the stable version.
6. On each old set (`frozen`, `frozen2`, `talks3`, `talks4`) not fewer right. True `tell` answers that the old labels do not know are listed and not counted as lost, as before.
7. With the switch off every saved answer is the same, and `test:learn`, `test:talk` and `test:search` pass.

The targets of reakha are printed and are no marks: 85% of the messages, 60% of the conversations, English 90%, Bengali 85%, Banglish 80%, wrong answers below 5%.

**Fifth score (26 December 2026, 22:59, version 7510b58, once).** 216 messages in 36 conversations. Without the memory 157 right (72.7%), with it 178 (82.4%). English 48 to 56 of 72, Bengali 52 to 61, Banglish 57 to 61. Wrong answers or actions 42 to 29. Wishes read exactly 30 to 43 of 50. Whole conversations 7 to 13 of 36. 23 won, 2 lost, exact McNemar p < 0.0001. **Mark 1 is missed:** 9.7 points more, the mark asked for 10, one message short. Marks 2 to 7 are met. Every miss is in `docs/evidence-2026-12-25/film-questions/fifth-score.md`. The version is therefore not recommended for release on this test. The labels were not touched after the score.

## The sixth set: one second try. Written before its messages exist

The misses of the fifth set are repaired by their causes, and the fifth set becomes regression data. Then Gemma writes 36 new conversations with twelve new kinds of viewer, seed 91000, to a file that stays closed until the repaired version is committed. Same labelling, one score, **the same seven marks**, with `talks5` added to the old sets of mark 6. A second try makes it easier to pass by luck, so both results are always reported together, and there is no third try before the submission.

**Sixth score (26 December 2026, 23:10, version 19a2088, once).** Raw file sha256 ad704a99b6cf49438d5fff1b5d9512fd11ea24f24f65a8ae5c14c2a89c9b50ea. Of 36 conversations 33 were used: numbers 5 and 29 hold placeholders of the model such as `viewer_id_placeholder_1`, number 6 came out empty. That was decided before the score. 198 messages: without the memory 112 right (56.6%), with it 142 (71.7%). English 47 to 52 of 72, Bengali 24 to 40 of 60, Banglish 41 to 50 of 66. Wrong 60 to 42. Whole conversations 1 to 2 of 33. 40 won, 10 lost, p < 0.0001. **Mark 2 is missed:** the experiment changed 4 times without a wish, 3 times without the memory. The other marks are met. No target of reakha is reached. There is no third try, so the memory stays switched off and the stable version stays.

## The seventh set: three versions. Written on 26 December 2026, 23:35, before any new code and before its messages exist

After the sixth score I wrote that there is no third try. At 23:19 reakha read both results and asked for one more focused sprint with a fresh test, so this is a disclosed third try. Passing one test in three is weaker evidence than passing the first, and all three results are always reported together.

**What changes in Phi.** Every value keeps its own history, so "put the speed back" leaves the road alone. A question such as "what if I double the speed?" is calculated on a temporary copy and leaves the experiment as it is. Only an order changes it. Numbers in words, fractions, percent and units are read in three languages.

**How a prediction is scored.** Until now a "what if" had to change the experiment. reakha wants that it does not. So a label `set` or `predict` counts as right when a version either runs exactly these values or calculates exactly these values on a copy. This holds for all versions, also on the old sets, so no version gains from the new rule alone. Separately I count how often a question changed the experiment.

**New labels.** `put speed=20`: after the message the speed is 20 and every other value is as before the message, whichever way it was done. `predict speed=40`: as above. `keep`: nothing on the screen changes, whatever Phi says.

**The set.** Gemma writes 36 conversations of at least six messages, twelve new families with three languages each, seed 97000, closed until the version is committed. The families: one value back while others stay; do not do that; numbers in words; mixed units; corrections of one value; questions about changes without wanting them; several orders in one message; "it" and "the other one"; change of subject and back; unrelated requests in between; language changes in the middle; fractions and percent. Whole families are new, so nothing is split at random. Labels by the writer of the rules, frozen before the score.

**Three versions on the same messages:** stable (switch off), `19a2088`, and the revised one.

**Marks, all needed.** The seven marks above against the stable version, with all six seen sets in mark 6. And:

8. On the safety list no experiment changes without an order. The list is every seen message in sets 1 to 6 whose label allows no change and no reset, plus the hand-written list in `tests/film-safety.mjs`.
9. No typed sentence gets a yes or a no.
10. On the new set not fewer messages right than `19a2088`.
11. The suggested questions still work, the page tests of the film still pass with the switch off, and 95% of the answers take less than 50 ms.

If one mark is missed, the stable version stays.

**Fixed before the messages exist (23:55).** The conversation goes on exactly as each version leaves it: after a prediction nobody presses "Run it". A value that the limits refuse counts like a run with that value, for all versions, because the page says why. The scorer is `score-three.mjs`. A true `tell` in an old set, where the label did not foresee it, is listed one by one.

**Seventh score (27 December 2026, 05:40, version afbeaf2, once).** Raw file sha256 91b4d81927422cb4b4f4ea33d4ca0a00b25cb8337149027331e58857847c5ab4, written 27 December 00:14 to 00:16; the PC then went to sleep, nothing was written again. Left out before the score: conversations 24 and 36 (broken output) and message 110 (a placeholder). 203 messages in 34 conversations. Stable 131 right (64.5%), 19a2088 149 (73.4%), revised 141 (69.5%). Wrong answers or actions 48, 45, 49. Whole conversations 4, 7, 6. Revised against stable: 27 won, 17 lost, exact McNemar p = 0.17.

Marks: **1 missed** (4.9 points more, 10 wanted, and not significant), 2 met, **3 missed** (49 wrong against 48), 4 met, 5 met (6 whole conversations against 4), 6 met only with the true `tell` answers listed as agreed (first set 211 against 213, two of the lost are true answers; first talks 121 against 124, three are; the other five are ahead), 7 met, 8 met on the safety list, 9 met, **10 missed** (141 against 149 of 19a2088). 11: suggested questions and time met, the page tests are run by the main release.

What it was made for did work: a message that is only a question changed the experiment 3 of 32 times (stable 23, 19a2088 28), and a message without an order 4 of 131 times (stable 23). But not zero: the hand-written safety list had no case, the new messages had four. The worst is number 50: "0 point seven seconds" set the reaction time to 0 s. It lost where a message repeats all the values of the drive and changes one of them, and in the follow-ups after a prediction, because the values were never put on the screen.

**Decision.** Three marks are missed. The stable version stays and the switch stays off. There is no further try before the submission.
