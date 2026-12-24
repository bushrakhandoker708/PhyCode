# PhyCode tester pack (24 December 2026)

One page to send to adult testers. Copy the part under "Message to testers" into your own message. Keep every answer file you receive on your own computer, not in GitHub: `tests/diagnose/real/` is ignored by Git for this reason.

## Message to testers

Hello, and thank you for trying PhyCode.

**What it is.** PhyCode is a free website where you learn physics by writing a little Python. It is a hackathon project, still experimental, built by one developer with help from an AI coding assistant.

**Who can take part.** Adults (18 or over) only. Taking part is voluntary and you can stop at any time without saying why.

**What to do (about 45 to 60 minutes, an estimate).**

1. Open https://phy-code.vercel.app/pilot on a computer if you can. A phone works too.
2. Read the page, tick "I am 18 or older", and tick the evaluation choice if you agree to share your answers. All other choices are optional and start switched off.
3. Answer the four short questions, play the mission Escape from Earth to the end, answer the four questions after it, and try the new problem alone.
4. When Phi asks why your code returned what it did, answer in your own words, in English, Bengali or Banglish. There are no wrong reasons.
5. At the end, fill in "How was it?" if you like.
6. Press **Download my answers** at the bottom of the challenge page and send me the file (`phycode-answers-....json`).

**What is collected.** The file holds a random id made in your browser, your chosen answers, the times you took and anything you typed in the feedback boxes. It holds no name, email, school or code from other pages. Please do not type personal details in the text boxes.

**Phi Diagnose.** The mission uses a small model that runs in your browser to guess which idea your explanation is about. It is experimental, can be wrong, and is not a chatbot. Tell us if its guess was wrong: that helps most.

**Problems.** Use "Report a problem" at the foot of any page. If the site says it cannot save yet, press "Download my answers" and send the file instead.

**Removing your answers.** "Leave the challenge" on the same page removes your answers from that browser and gives you a new id. To remove a file you already sent, ask me and I will delete it.

This is a small volunteer pilot, not a university study, and it has no ethics approval.

## Consent wording (as shown on the challenge page)

- I am 18 or older. (Required to start.)
- The remaining choices are the ones on https://phy-code.vercel.app/pilot. All start switched off; nothing changes on the rest of the site if you say no.

## For reakha: collecting answers

- The live database rules are still those published on 19 December, so the live site refuses feedback, problem reports and challenge answers. Visitors are told this plainly and the answers stay in their browser for the download. Nothing is lost silently.
- Collect the downloaded `.json` files by hand (email or chat). Store them outside the repository, or in `tests/diagnose/real/` which Git ignores.
- Do not train or tune Phi Diagnose on these answers without a separate decision. They are real students, not the synthetic benchmark, and must stay apart from the evaluation set.
- Do not quote anyone unless they ticked the quote choice.
- Report counts only as what arrived. Do not turn them into learning-gain claims: there is no control group.

## A shorter version: 10 minutes, no download

For testers with little time, send https://phy-code.vercel.app/try instead. It has three problems (understand, investigate, demonstrate) and asks four questions at the end. Ask them to:

1. Do the three problems without opening the solution, if they can.
2. If a test fails, press "Watch why your solution failed", then "Compare other choices on one timeline".
3. After a pass, press "Try to break my solution" and say whether the case it found made sense.
4. Come back the next day, without a reminder from you, and open the Journal.

## What to write down for each tester (24 to 26 December)

Keep one row per tester, with no names. Report every row, including people who gave up.

| Column | How to get it |
|---|---|
| Solved the first problem without help | The win panel says "on your own" or "with help" |
| Minutes from the first failure to the fix | Ask them, or note the clock if you are watching |
| Hints or solution opened | The win panel and the Journal show it |
| Solved the new problem alone (Demonstrate step) | The win panel on that problem |
| Did the counterfactual or breaker help? | Their own words, only quoted if they agree |
| Came back the next day without a reminder | Ask them; count separately from people you reminded |

How to report it: "N adults tried it; X solved the third problem without help; Y came back unprompted." Say that the sample is small, self-selected and has no control group, so it shows usability, not that PhyCode teaches better than ordinary feedback. A comparison with plain test feedback would need a second group that does not see the replays, which this site does not offer yet.
