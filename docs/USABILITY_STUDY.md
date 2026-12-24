# Testing PhyCode with 10 volunteers

Written on 24 December 2026 for reakha's briefs of that day (phase 10, and the 17:39 message). It is a script for watching 10 people use PhyCode, one at a time, for about 25 minutes each, in two rounds of five. It asks two things: can people use it, and can they understand a mistake, repair it and use the idea on a new problem? It is a small exploratory test. It has no control group and no ethics approval, and it must not be reported as a study of learning.

**Status.** No session has been run yet, so there are no results. Do not fill in any table with guesses, test accounts or AI-written answers.

**What it tests.** The braking investigation "Can you stop before the barrier?" (/investigate/stop-the-car) comes first, because the before-and-after question is about braking. Then, if there is time, "Escape Earth in 10 launches" (/investigate/escape-earth), then the Journal (/review). If an investigation page is not ready on the day, use the braking problem (/solve/latest-brake) with its replay. Write down which version and which commit or live version each person used.

## Two rounds

1. **Round 1:** five people (A to E).
2. **Between rounds:** list the confusing moments from round 1, fix the biggest ones, and take a before and after screenshot of each fix. Write the commit of each fix in the changes table at the end.
3. **Round 2:** five new people (F to J) on the fixed version.

Report the two rounds separately. Round 2 used a changed product, so the rounds can't be added together into one score, and a difference between them is not proof that the fixes caused it: the people are different too.

## Who to invite

Aim for a varied group across the two rounds, and write each person's group down, never their name:

| Group | How many | Example |
|---|---|---|
| Little programming experience | 3 | has written no code, or only a few lines |
| Computer science students | 3 | knows Python well |
| Physics or engineering students | 2 | knows the braking equations |
| Unrelated subjects | 2 | history, art, business |

Try to put people from every group into both rounds. Adults only (18 or over) in this version.

## Before each session

- **Keep the work until tomorrow.** PhyCode saves progress in the browser, and a private window loses it when it closes, which would spoil the next-day question. So either:
  - the person uses **their own device** in a normal window, with their consent, or
  - on your computer, make **a new browser profile for each person** (in Chrome: profile icon → Add, named with their letter, such as "Tester C") and use only that profile.
- Sign out of PhyCode, so the page shows guest progress only.
- Note the browser, the device and the version being tested.
- Have a timer and this sheet. Keep notes on paper or in a file on your own computer, never in the repository.
- Do not record the screen or audio unless the person says yes to that below.

## Consent (read aloud, then ask each question)

> Thank you for helping. I am testing a website called PhyCode, a hackathon project built with help from an AI coding assistant. I am testing the website, not you. There are no wrong answers. If something is confusing, that is the website's fault.
>
> It takes about 25 minutes. You can stop at any time without giving a reason, and I will delete my notes about you if you ask, today or later.
>
> I will write down what you do and say, and how long things take. I will not write down your name: your notes get a letter. Please do not type personal details into the website.
>
> The website keeps your work in this browser so that you can come back to it. At the end I will show you how to delete it.

Ask each question and write the answer down:

1. Are you 18 or older? (If not, stop politely.)
2. Are you happy to take part? (Required.)
3. May I quote what you say in my hackathon report, without your name? (Optional, default no.)
4. May I record the screen, without your face or voice? (Optional, default no.)
5. May I send you one message tomorrow to ask whether you went back? (Optional, default no. Write the contact detail on a separate sheet, not with the notes, and destroy it after that one message.)

## The session

Don't explain the physics, the code or where the buttons are. If the person asks, say "What would you try?" If they are stuck for 60 seconds, give the smallest hint you can, and write down where and what you said.

1. **The question before (privately, on paper, before they see PhyCode).**
   > If a car doubles its speed, and its braking deceleration stays the same, what happens to its braking distance?

   Write down their answer, their reasoning in their words, and their confidence from 1 (a guess) to 5 (sure). The physics: it becomes four times as long. Don't tell them.
2. **Start, with no instructions.** Open the investigation and say only: "This is a website about physics and code. Please think aloud." Start the timer when the page is ready to use. Write down the seconds until their **first meaningful action**: a choice, a slider, a brake or a launch, not a scroll.
3. **The objective.** After about 30 seconds, ask: "In your own words, what are you trying to do?" Write down whether their answer matches the goal on the page without your help.
4. **The investigation.** Let them work until they finish, or until 10 minutes pass. Write down:
   - each place they hesitate for more than 10 seconds, and what they said;
   - whether they ran the experiment again, or changed something, when nothing asked them to;
   - every hint you gave, and every hint or solution they opened on the page;
   - whether they finished.
5. **The new problem.** When the page offers the new situation or the follow-up challenge, say: "Please try this one without help." Write down whether they solved it, and whether they used any help.
6. **The question after (privately, on paper; a different question from the one before).**
   > A car travelling at 10 m/s needs 5 metres to brake. Under the same conditions, how far would it need at 30 m/s?

   Write down their answer, reasoning, confidence from 1 to 5, and whether they needed help. The physics: 45 metres, because three times the speed needs nine times the distance.
7. **The Journal.** Open /review and ask: "What does this page say about what you did? Is it right?" Write down anything it got wrong.
8. **Closing questions, in this order.** Write the answers in their words.
   - "What did you find out that you could not explain before?"
   - "Was there a moment that surprised you?"
   - "Would you come back to this on your own? Why, or why not?"
   - "If PhyCode disappeared tomorrow, what would you use instead?"
   - "What would make you choose PhyCode over ChatGPT, YouTube, Brilliant or LeetCode?"
   - "Which part would you show a friend, if any?"
9. **Thank them, and offer to delete.**
   - On your computer: tell them the profile will be deleted after the next-day question, or now if they prefer. Delete it in Chrome with the profile icon → the profile's menu → Delete.
   - On their own device: show them the Journal (/review) → at the bottom, **Delete everything PhyCode keeps in this browser**. It removes their progress, Journal, discoveries and Phi's talks from that browser. Ask whether they want to keep it until tomorrow.
   - Ask whether they want your notes deleted. If yes, delete them now.

## The next day (only for people who said yes to question 5)

Send one message: "Did you open PhyCode again since yesterday? A yes or no is enough." Record their answer as they gave it. If there is no reply, record "no reply", not "no". This is a self-reported return, not a measured one. Then destroy the contact detail, and delete their browser profile if they used your computer.

## Record sheet

One row per person. Leave a cell empty if it wasn't observed. Don't guess.

| Person | Round | Group | Version | Before: answer, confidence | Seconds to first meaningful action | Understood the objective unaided | Finished the investigation | Experimented again unprompted | New problem solved without help (yes / no / not tried) | Hints from me / on the page | After: answer, confidence, help needed | First place of confusion | Next day (yes / no / no reply / not asked) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | | | | | | | | | | | | |
| B | 1 | | | | | | | | | | | | |
| C | 1 | | | | | | | | | | | | |
| D | 1 | | | | | | | | | | | | |
| E | 1 | | | | | | | | | | | | |
| F | 2 | | | | | | | | | | | | |
| G | 2 | | | | | | | | | | | | |
| H | 2 | | | | | | | | | | | | |
| I | 2 | | | | | | | | | | | | |
| J | 2 | | | | | | | | | | | | |

Keep the closing questions on a separate sheet, one per person, in their words.

## Targets for the pilot

These are reakha's proposed product targets, written down before testing so they can't be moved afterwards. They are not benchmarks or results.

| Measure | Target |
|---|---|
| Understood the objective without help | 9 of 10 |
| First meaningful action | median under 15 seconds |
| Finished their investigation | 8 of 10 |
| Experimented again unprompted | 7 of 10 |
| Solved a different problem without help | 6 of 10 |

## Changes made between rounds

| Problem seen in round 1 (who, in their words) | What was changed | Commit | Before screenshot | After screenshot |
|---|---|---|---|---|
| | | | | |

## Reporting the results

- Report counts out of the people who took part in each round, such as "4 of 5 in round 1 finished the investigation". Say how many stopped early, and why if they said.
- Report times as the median and the range.
- The before-and-after questions are exploratory evidence of understanding right after the session only. They are different questions, given minutes apart, to 10 people with no comparison group, so they can't show long-term learning or that PhyCode caused a change. Report each person's two answers side by side, with their confidence and the help they had, rather than a percentage gain.
- Keep these results apart from the automated tests and the synthetic AI evaluation.
- Describe the volunteers in general terms (for example "adult classmates and friends of the developer"). People who know the developer may be kinder than strangers.
- Quote only people who said yes to question 3.
- List the confusing moments word for word. They are the most useful part.

## The results section for the submission

Once real sessions are done, the submission can show this table. Until then every row stays "Pending".

**PhyCode, tested with real learners**

| Evidence | Round 1 | Round 2 |
|---|---|---|
| Participants | Pending | Pending |
| Finished their investigation without help | Pending | Pending |
| Before and after question (each person's answers) | Pending | Pending |
| Experimented again unprompted | Pending | Pending |
| Self-reported return the next day | Pending | Pending |
| Usability problems found | Pending | Pending |
| Problems fixed after feedback | Pending | not applicable |
