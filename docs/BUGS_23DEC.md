# Bugs found walking the student journey, 23 Dec 2026

Walked as a guest on localhost: welcome, search, the buoyancy chapter, its code step, Phi, the laboratory, the journal and back buttons.

| # | What a student sees | Cause | Fix | Test |
|---|---|---|---|---|
| 1 | Asking Phi "how do I fix it?" about wrong code gave a quantum physics answer, the same each time | "fix" matched "fixed steps" in the glossary, and no rule sent repair questions to the code | Repair questions on a page with code give the next code hint, one level further each time; "fix" no longer matches words in the glossary | tests/phi-talk.mjs, two new conversations |
| 2 | A chapter opened from search was scrolled halfway down, hiding its title | The step effect ran twice on first load and the second run scrolled to the content | Scroll only when the student changes step in the same chapter | T88 |
| 3 | "Sign In" and "Sign Up" broke onto two lines at laptop width | The links could wrap | They no longer wrap | seen at 1024 px |
| 4 | /journal, /missions and /laboratory gave "page not found" although the menu uses these names | Pages live at /review, /practice and /experiment | Redirects from the menu names | T88 |
| 5 | Progress made as a guest is lost from view after signing in to a mission | Mission progress is kept under "guest" and under the account separately, with no merge | See the saved-progress work below | |
| 6 | Progress is kept in this browser only, never in the account | Learning and mission data use localStorage only | See the saved-progress work below | |
