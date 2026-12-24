# Public datasets that were checked

24 Dec 2026. Question: can one of them train or test a diagnosis of physics mistakes in Python? **Answer for now: none is used.** Nothing was downloaded except licence and description pages.

| Dataset | What it holds | Licence, as read on its own page | Fit |
|---|---|---|---|
| [Project CodeNet](https://github.com/IBM/Project_CodeNet) | 13.9 million submissions to two contest sites, 55 languages | The code of the repository is listed as Apache 2.0. The licence of the submissions was **not confirmed**. | Contest puzzles, no physics labels |
| [EdNet](https://github.com/riiid/ednet) | Answers of students learning English | CC BY-NC 4.0, for research | No programs |
| [ASSISTments](https://sites.google.com/site/assistmentsdata/) | Answers in maths homework | Own terms of use from the university's ethics board. Any personal detail that is found must be reported and deleted | No programs |
| [CodeWorkout, CSEDM 2021](https://sites.google.com/ncsu.edu/csedm-dc-2021/dataset) in the format [ProgSnap2](https://cssplice.github.io/progsnap2) | Traces of a first programming course | **Not confirmed.** ProgSnap2 is a format, not a dataset | No physics |
| [Refactory](https://github.com/githubhuyang/refactory) | Wrong and right Python programs of students | LGPL-3.0 for the repository | Real Python mistakes, but list and search exercises |
| [McMining](https://arxiv.org/abs/2510.08827) | 1,675 programs, 67 Python misconceptions, partly made by an AI | **Not confirmed** | Misconceptions about Python, not physics |
| FalconCode | Python course programs | The page could not be opened | Unknown |
| OpenStax University Physics | Textbook | **Not confirmed** today, the page did not show it | Only for checking physics, not for training |

Giving a contest program a physics label would be inventing data. So the tests of the diagnosis stay synthetic and are called synthetic.

## What would really help: attempts from PhyCode, with consent

Designed, **not switched on**. It needs a change to the live database rules, and that is the owner's decision.

- **Off by default.** A learner aged 16 or over switches it on, after reading one short text that says what is kept and why.
- **Kept:** the problem, the code with comments and texts removed, the measured numbers, Phi's possible causes, the learner's answer to Phi's question, and whether the repair worked.
- **Not kept:** name, email, account id, address, exact time, free text.
- **Delete:** a random number stays only in the learner's browser. With it the learner can see and delete everything that was sent. All of it is deleted after 12 months.
- **Use:** two people label each attempt without seeing Phi's answer. Attempts stay out of GitHub and out of training until that is agreed separately, and results are reported apart from synthetic ones.
