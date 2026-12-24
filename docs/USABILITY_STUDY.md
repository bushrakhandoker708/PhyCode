# A short usability test with 10 volunteers

Written on 24 December 2026 for reakha's brief of the same day (phase 10). This is a script for watching 10 people use PhyCode, one at a time, for about 20 minutes each. It is a usability test, not a study of learning. It has no control group and no ethics approval, and it must not be reported as either.

**Status.** No session has been run yet, so there are no results. Do not fill in the tables below with guesses or with test accounts.

**What it tests.** The investigations "Escape Earth in 10 launches" (/investigate/escape-earth) and "Can you stop before the barrier?" (/investigate/stop-the-car), then the Journal (/review). If an investigation page is not ready on the day, use the rain path instead: the home page search, "Why does it rain?", the cloud experiment and the rainiest-week challenge. Write down which version each person used.

## Before each session

- Use the same browser for everyone. Open it in a private window so each person starts with an empty Journal, and note the commit or live version being tested.
- Turn off anything that would show your own work: close other tabs and sign out of PhyCode.
- Have a timer and this sheet ready. Take notes on paper or in a file on your own computer, never in the repository.
- Do not record the screen or audio unless the person ticks that choice below.

## Consent (read aloud, then ask the person to say yes to each line)

> Thank you for helping. I am testing a website called PhyCode, a hackathon project built with help from an AI coding assistant. I am testing the website, not you. There are no wrong answers, and if something is confusing, that is the website's fault.
>
> It takes about 20 minutes. You can stop at any time without giving a reason, and I will delete my notes about you if you ask, today or later.
>
> I will write down what you do and say, and how long things take. I will not write down your name. Your notes get a letter, A to J. Please do not type personal details into the website.
>
> I may quote something you say in my hackathon report, without your name, only if you agree.

Ask, and write each answer down:

1. Are you 18 or older? (If not, stop politely. This version of the test is for adults only.)
2. Are you happy to take part? (Required.)
3. May I quote what you say, without your name? (Optional, default no.)
4. May I record the screen, without your face or voice? (Optional, default no.)
5. May I contact you tomorrow with one question about whether you went back? (Optional, default no. If yes, write the contact detail on a separate sheet, not with the notes, and destroy it after the question.)

## The session

Do not explain the physics, the code or where the buttons are. If the person asks, say "What would you try?" If they are stuck for 60 seconds, help with the smallest hint you can, and write down where and what you said.

1. **Start (no instructions).** Open the investigation page and say only: "This is a website about physics and code. Please think aloud." Start the timer when the page is ready to use.
   - Write down the seconds until their first meaningful action: a choice, a launch, a slider or a brake, not a scroll.
2. **Objective.** After about 30 seconds, ask: "In your own words, what are you trying to do?" Write down whether the answer matches the goal on the page.
3. **The investigation.** Let them work until they finish or 10 minutes pass. Write down:
   - where they hesitate for more than 10 seconds, and what they said;
   - whether they ran the experiment again or changed something when nothing asked them to;
   - every hint you gave, and every hint or solution they opened on the page.
4. **The new problem.** When the page offers the new situation or the follow-up challenge, say: "Please try this one without help." Write down whether they solved it and whether they used any help.
5. **The Journal.** Open /review and ask: "What does this page say about what you did? Is it right?" Write down anything it got wrong.
6. **Three questions (ask them in this order):**
   - "What did you find out that you could not explain before?"
   - "Was there a moment that surprised you?"
   - "Would you come back to this on your own? Why, or why not?"
7. **Thank them.** Ask whether they want their notes deleted. If yes, delete them now.

## The next day (only for people who said yes to question 5)

Send one message: "Did you open PhyCode again since yesterday? A yes or no is enough." Record the answer as they gave it. If they don't reply, record "no reply", not "no". Then destroy the contact detail.

## Record sheet

One row per person. Leave a cell empty if it was not observed; do not guess.

| Person | Version tested | Seconds to first meaningful action | Understood the objective (yes/no) | Finished the first investigation (yes/no) | Experimented again unprompted (yes/no) | Solved the new problem without help (yes/no/not tried) | Hints from me / on the page | First place of confusion | Would come back (their words) | Next day (yes/no/no reply/not asked) |
|---|---|---|---|---|---|---|---|---|---|---|
| A | | | | | | | | | | |
| B | | | | | | | | | | |
| C | | | | | | | | | | |
| D | | | | | | | | | | |
| E | | | | | | | | | | |
| F | | | | | | | | | | |
| G | | | | | | | | | | |
| H | | | | | | | | | | |
| I | | | | | | | | | | |
| J | | | | | | | | | | |

## Reporting the results

- Report counts out of the people who actually took part, such as "7 of 9 finished the first investigation". Say how many stopped early and why, if they said.
- Report the times as the middle value (the median) and the range, not only an average.
- Keep this separate from the automated tests and the synthetic AI evaluation. Ten people are not enough to claim that PhyCode improves learning, and they are not a representative sample of students.
- Say who the volunteers were in general terms (for example "adult friends and classmates of the developer"), because people who know the developer may be kinder than strangers.
- Quote only people who said yes to question 3.
- List the confusing moments word for word. They are the most useful part of the test.
