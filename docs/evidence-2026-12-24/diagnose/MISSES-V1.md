# Why model v1 missed 48 of 180

24 Dec 2026, `tests/diagnose/benchmark.json`, frozen and not changed. Each miss is in one group. Eight ideas were read by hand; the rest are sorted by what the model did. "Right in v2" is not a fair test of v2, because these misses had been seen before v2 was trained.

| Main reason | Misses | English | Bengali | Banglish | Right in v2 |
|---|---|---|---|---|---|
| Read as physics, but it was about the algorithm | 9 | 4 | 3 | 2 | 2 |
| New words: asked although the idea was clear | 9 | 3 | 2 | 4 | 5 |
| Only the Bengali or Banglish version failed | 7 | 0 | 5 | 2 | 3 |
| Known words: asked although the idea was clear | 5 | 4 | 0 | 1 | 3 |
| Vague or off topic | 5 | 0 | 2 | 3 | 4 |
| Wrong algorithm step | 3 | 2 | 1 | 0 | 0 |
| Words conflict with what the run showed | 3 | 1 | 1 | 1 | 2 |
| Contradicts itself | 3 | 1 | 1 | 1 | 2 |
| Label can be questioned | 3 | 1 | 1 | 1 | 0 |
| Two ideas in one answer | 1 | 1 | 0 | 0 | 0 |
| **All** | **48** | 17 | 16 | 15 | 21 |

- **What a student would have felt:** 31 of the 48 gave a wrong teaching step. 17 asked a question that was not needed, which wastes time but does not mislead.
- **New vocabulary** is part of most of them: in 23 of the 48, at least a third of the words were not in the training set.
- **Labels that can be questioned:** idea 57 ("I move the top down, no wait, I move the bottom up") was marked "ask", but "which end moves" is a fair choice too. Idea 0 holds two ideas and the label names one. That is 4 of the 48 misses. The labels stay as they are, because the set is frozen.
- **Words against the run:** idea 24 says a crash means "go slower", but in that run the code moved the right end. Phi does not yet compare the two.

## Every miss

| Main reason | Language | Sentence | Right step | v1 chose | v2 chooses |
|---|---|---|---|---|---|
| Read as physics, but it was about the algorithm | bn | তৃতীয়বারে রকেট বেরিয়ে গেল, তাই ওটাই জমা দিলাম। | objective | energy | energy |
| Read as physics, but it was about the algorithm | banglish | tritiyo bare rocket beriye gelo tai otai joma dilam | objective | energy | energy |
| Read as physics, but it was about the algorithm | en | I picked 15 because a rocket at 15 gets out for sure. | objective | energy | energy |
| Read as physics, but it was about the algorithm | bn | ১৫ দিলে রকেট নিশ্চিত বেরোয়, তাই ১৫ বসিয়েছি। | objective | energy | energy |
| Read as physics, but it was about the algorithm | banglish | 15 dile rocket nishchit beroy tai 15 boshiyechi | objective | energy | objective |
| Read as physics, but it was about the algorithm | en | Two different speeds both escaped and I took whichever came first. | objective | energy | interval |
| Read as physics, but it was about the algorithm | en | When the rocket fell back I made the ceiling smaller. | interval | energy | interval |
| Read as physics, but it was about the algorithm | en | I launched the same speed again in every round to double check. | cost | energy | energy |
| Read as physics, but it was about the algorithm | bn | নিশ্চিত হতে প্রতিবার একই গতি আবার ছুড়েছি। | cost | energy | clarify |
| New words: asked although the idea was clear | banglish | dorkarer cheye ektu jore gele khoti ki, launch to shofol | objective | clarify | objective |
| New words: asked although the idea was clear | en | Once the check says yes the job is done. | objective | clarify | objective |
| New words: asked although the idea was clear | banglish | duto goti e paliyechilo, age jeta esheche sheta niyechi | objective | clarify | objective |
| New words: asked although the idea was clear | en | I changed both boundaries every time, just to be sure. | interval | clarify | clarify |
| New words: asked although the idea was clear | bn | পালাতে পারলে গতিটা ভালো, তাই নিচের সীমা ওখানে তুলেছি। | interval | clarify | interval |
| New words: asked although the idea was clear | banglish | palate parle goti ta bhalo tai nicher shima okhane tulechi | interval | clarify | interval |
| New words: asked although the idea was clear | en | What is that tiny tolerance number even for? | stopping | clarify | clarify |
| New words: asked although the idea was clear | bn | ওই ছোট্ট সহনসীমা সংখ্যাটা কী কাজে লাগে? | stopping | clarify | interval |
| New words: asked although the idea was clear | banglish | oi chotto tolerance shongkha ta ki kaje lage? | stopping | clarify | clarify |
| Only the Bengali or Banglish version failed | bn | প্রশ্নে সবচেয়ে কম গতির কথা ছিল, খেয়াল করিনি। | objective | energy | objective |
| Only the Bengali or Banglish version failed | bn | মাঝেরটা আবার হিসাব করেছি, কিন্তু দুই প্রান্ত একই জায়গায় ছিল। | interval | clarify | clarify |
| Only the Bengali or Banglish version failed | banglish | majher ta abar hishab korechi kintu dui pranto eki jaygay chilo | interval | stopping | interval |
| Only the Bengali or Banglish version failed | bn | মাঝখান থেকে ভাগ করতে জানি, কিন্তু কোন টুকরোটা রাখব জানি না। | interval | cost | interval |
| Only the Bengali or Banglish version failed | bn | পরিসরটা ছোটই হচ্ছে না, কারণ বুঝতে পারছি না। | interval | clarify | clarify |
| Only the Bengali or Banglish version failed | banglish | tinbar ghurlei jothesto mone hoyechilo | stopping | objective | objective |
| Only the Bengali or Banglish version failed | bn | কোনো গতি বাদ দিতে ভয় লাগছিল, তাই সব দেখেছি। | cost | energy | energy |
| Known words: asked although the idea was clear | en | It got away on the third try so I handed that in. | objective | clarify | objective |
| Known words: asked although the idea was clear | en | Being a bit faster than necessary is still a correct launch. | objective | clarify | objective |
| Known words: asked although the idea was clear | en | I gave back mid since it was the last value I tested. | stopping | clarify | clarify |
| Known words: asked although the idea was clear | banglish | sheshe jeta test korechi mane mid, shetai ferot diyechi | stopping | clarify | stopping |
| Known words: asked although the idea was clear | en | The answer comes out right, it just takes ages. | cost | clarify | clarify |
| Vague or off topic | banglish | taratari shesh kore ghumate chai | clarify | energy | clarify |
| Vague or off topic | bn | এই অংশটা আমার ভাই লিখেছে, ওকে জিজ্ঞেস করো। | clarify | objective | objective |
| Vague or off topic | banglish | ei ongsho ta amar bhai likheche, oke jiggesh koro | clarify | objective | clarify |
| Vague or off topic | bn | একটা ভিডিও দেখে নকল করেছি। | clarify | cost | clarify |
| Vague or off topic | banglish | tomar cricket bhalo lage na football? | clarify | energy | clarify |
| Wrong algorithm step | bn | দুটো গতিই পালিয়েছিল, আগে যেটা এসেছে সেটা নিয়েছি। | objective | interval | clarify |
| Wrong algorithm step | en | Escaping means the speed is good so I raised the bottom to it. | interval | objective | objective |
| Wrong algorithm step | en | I don't know what to write after while. | stopping | interval | interval |
| Words conflict with what the run showed | en | A crash tells me the answer is slower, doesn't it? | interval | clarify | interval |
| Words conflict with what the run showed | bn | রকেট ফিরে এলে উত্তরটা আরও ধীর হবে, তাই তো? | interval | energy | energy |
| Words conflict with what the run showed | banglish | rocket fire ele uttor ta aro dhir hobe, tai to? | interval | energy | interval |
| Contradicts itself | en | Mass matters a lot for escaping, and mass does not matter at all for escaping. | clarify | objective | objective |
| Contradicts itself | bn | পালাতে ভর খুব জরুরি, আবার ভরের কোনো ভূমিকাই নেই। | clarify | energy | clarify |
| Contradicts itself | banglish | palate mass khub joruri, abar mass er kono bhumika i nei | clarify | energy | clarify |
| Label can be questioned | en | After a yes I move the top down, no wait, I move the bottom up, or maybe neither. | clarify | interval | interval |
| Label can be questioned | bn | হ্যাঁ হলে উপরেরটা নামাই, না না নিচেরটা তুলি, নাকি কোনোটাই না। | clarify | stopping | interval |
| Label can be questioned | banglish | yes hole uporer ta namai, na na nicher ta tuli, naki konota i na | clarify | stopping | interval |
| Two ideas in one answer | en | A satellite weighs a lot more than a pebble, so I figured the first speed that worked must already be special for this rocket. | energy | objective | objective |

`node --no-warnings --experimental-strip-types tests/diagnose/misses.mjs --write`
