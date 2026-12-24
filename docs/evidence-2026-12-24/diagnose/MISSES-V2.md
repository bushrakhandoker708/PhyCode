# The 68 mistakes of model v2, and v1 against v2 case by case

24 Dec 2026. `tests/diagnose/benchmark2.json`: 70 ideas in three languages, 210 sentences, AI-written, frozen before v2 was trained. **These numbers can't be compared with the earlier 180-sentence or 80-sentence tests:** other sentences, other difficulty.

## Old against new, on the same 210 sentences

| | v1 | v2 |
|---|---|---|
| Right | 120/210 (57.1%) | 142/210 (67.6%) |
| Right among the cases where it taught | 93/136 (68.4%) | 106/135 (78.5%) |
| Coverage: how often it taught | 136/210 (64.8%) | 135/210 (64.3%) |
| How often it asked instead | 74/210 (35.2%) | 75/210 (35.7%) |
| Wrong teaching step, of all sentences | 43/210 (20.5%) | 29/210 (13.8%) |

- v2 repaired 37 sentences and broke 15. Net 22.
- Exact McNemar test on the 52 changed sentences: p = 0.0032. It treats translations as independent, so it is too confident.
- Drawing whole ideas again (10,000 times): the net gain is between 5 and 39 sentences in 95% of the draws.
- The same AI wrote this test and v2's training examples. The gain with real students can be smaller.

| Right step | v1 | v2 | Repaired | Broken |
|---|---|---|---|---|
| energy | 12/30 | 11/30 | 3 | 4 |
| objective | 20/36 | 28/36 | 10 | 2 |
| interval | 19/36 | 29/36 | 11 | 1 |
| stopping | 18/30 | 14/30 | 1 | 5 |
| cost | 24/30 | 24/30 | 2 | 2 |
| clarify | 27/48 | 36/48 | 10 | 1 |

| Language | v1 | v2 | Repaired | Broken |
|---|---|---|---|---|
| en | 46/70 | 47/70 | 6 | 5 |
| bn | 36/70 | 48/70 | 17 | 5 |
| banglish | 38/70 | 47/70 | 14 | 5 |

## Why v2 missed 68

One main cause each. Ambiguous, contradictory, several and off topic were read by hand; the others follow from what the model did.

| Main cause | Misses | English | Bengali | Banglish | v1 was right |
|---|---|---|---|---|---|
| Asked although the idea was clear (algorithm) | 18 | 9 | 4 | 5 | 5 |
| Only the Bengali or Banglish version failed | 12 | 0 | 8 | 4 | 4 |
| Ambiguous explanation | 7 | 3 | 2 | 2 | 2 |
| Algorithm idea read wrongly | 7 | 3 | 1 | 3 | 2 |
| Physics idea read as algorithm | 6 | 3 | 1 | 2 | 1 |
| Asked although the idea was clear (physics) | 6 | 2 | 2 | 2 | 0 |
| Contradictory explanation | 5 | 2 | 1 | 2 | 0 |
| Several misconceptions at once | 5 | 1 | 2 | 2 | 0 |
| Off topic | 2 | 0 | 1 | 1 | 1 |

- **Clarification decisions:** 39 of the 68 are a question that was not needed. 12 are a step where Phi should have asked. 17 are one step in place of another.
- **New words:** in 26 of the 68, at least a third of the words were not in the training set.
- **Labels in doubt:** 10 misses, from 4 ideas (idea 1: “which end moves” would also be fair; idea 25: asks about the range after one success, so “slowest, not just any” is close; idea 43: returning mid is also about which end to return; idea 60: “which end moves” would also be fair: the student is unsure exactly there). The frozen labels were not changed, and the score was not corrected for them.

## What v2 broke

| Language | Sentence | Right step | v1 | v2 |
|---|---|---|---|---|
| bn | যা উপরে ওঠে তা নিচে নামেই, তাই পালানোর ফলগুলো বিশ্বাস করিনি। | energy | energy | interval |
| banglish | ja upore othe ta niche namei, tai palanor result bishshash korini | energy | energy | clarify |
| en | If it is still losing speed it will surely turn around one day. | energy | energy | objective |
| banglish | shurute kom holeo sheshe gotishokti i jite jay | energy | energy | stopping |
| banglish | shobcheye boro shongkha ta diyechi, ota to fail hobe na | objective | objective | clarify |
| en | I didn't realise they wanted the least possible speed. | objective | objective | clarify |
| en | Which part of the range is still possible after it escapes? | interval | interval | objective |
| bn | ফাঁক প্রায় এক হলেই থেমে গেছি। | stopping | stopping | clarify |
| bn | দুই প্রান্ত হুবহু সমান চেয়েছি বলে ঘুরতেই থাকে। | stopping | stopping | clarify |
| banglish | je tolerance deya chilo sheta use i korini | stopping | stopping | interval |
| en | Three rounds looked accurate enough to me. | stopping | stopping | clarify |
| bn | তিন দফাতেই যথেষ্ট নিখুঁত মনে হয়েছে। | stopping | stopping | clarify |
| banglish | ami 1, 1.01, 1.02 ebhabe dekhe jetam | cost | cost | clarify |
| en | I add epsilon again and again until it flies away. | cost | cost | clarify |
| bn | তুমি আমার হয়ে করে দেবে? | clarify | clarify | interval |

## Every miss

| Idea | Main cause | Language | Sentence | Right step | v1 | v2 |
|---|---|---|---|---|---|---|
| 12 | Asked although the idea was clear (algorithm) | en | Mine clears the planet, why would a smaller one matter? | objective | clarify | clarify (weak) |
| 13 | Asked although the idea was clear (algorithm) | banglish | shobcheye boro shongkha ta diyechi, ota to fail hobe na | objective | objective | clarify (mixed) |
| 15 | Asked although the idea was clear (algorithm) | en | I didn't realise they wanted the least possible speed. | objective | objective | clarify |
| 15 | Asked although the idea was clear (algorithm) | banglish | nunotomo beg chawa hoyeche sheta bujhte parini | objective | clarify | clarify |
| 16 | Asked although the idea was clear (algorithm) | en | It's above the limit so it is right, a bit over is no problem. | objective | clarify | clarify |
| 16 | Asked although the idea was clear (algorithm) | banglish | shimar upore ache, ektu beshi hole shomossha nei | objective | clarify | clarify (weak) |
| 24 | Asked although the idea was clear (algorithm) | bn | আমার লুপে কোনো কিনারাই নড়ে না। | interval | stopping | clarify |
| 33 | Asked although the idea was clear (algorithm) | en | Is the ceiling the thing I should shrink there? | interval | clarify | clarify |
| 33 | Asked although the idea was clear (algorithm) | banglish | okhane ki chad ta kei namanor kotha | interval | clarify | clarify |
| 35 | Asked although the idea was clear (algorithm) | en | I ran it ten times and hoped that is enough. | stopping | clarify | clarify |
| 35 | Asked although the idea was clear (algorithm) | bn | দশবার চালিয়ে ভেবেছি এতেই হবে। | stopping | clarify | clarify |
| 35 | Asked although the idea was clear (algorithm) | banglish | dosh bar chaliye bhebechi etei hobe | stopping | clarify | clarify (weak) |
| 40 | Asked although the idea was clear (algorithm) | en | I didn't use the tolerance they gave me. | stopping | clarify | clarify |
| 41 | Asked although the idea was clear (algorithm) | en | Three rounds looked accurate enough to me. | stopping | stopping | clarify |
| 41 | Asked although the idea was clear (algorithm) | bn | তিন দফাতেই যথেষ্ট নিখুঁত মনে হয়েছে। | stopping | stopping | clarify |
| 43 | Asked although the idea was clear (algorithm) | en | I gave back mid, the last one I computed. | stopping | clarify | clarify (weak) |
| 43 | Asked although the idea was clear (algorithm) | bn | শেষবার যে mid হিসাব করেছি সেটাই ফেরত দিয়েছি। | stopping | clarify | clarify (weak) |
| 51 | Asked although the idea was clear (algorithm) | en | I add epsilon again and again until it flies away. | cost | cost | clarify |
| 9 | Only the Bengali or Banglish version failed | banglish | shurute kom holeo sheshe gotishokti i jite jay | energy | energy | stopping |
| 17 | Only the Bengali or Banglish version failed | bn | ১৮ তে নিশ্চয়ই বেরিয়ে যায়, তাই ১৮ লিখেছি। | objective | clarify | clarify (unknown) |
| 30 | Only the Bengali or Banglish version failed | bn | যে অংশে উত্তর ছিল সেটাই ফেলে দিয়েছি। | interval | clarify | clarify (weak) |
| 36 | Only the Bengali or Banglish version failed | bn | ফাঁক প্রায় এক হলেই থেমে গেছি। | stopping | stopping | clarify (weak) |
| 37 | Only the Bengali or Banglish version failed | bn | দুই প্রান্ত হুবহু সমান চেয়েছি বলে ঘুরতেই থাকে। | stopping | stopping | clarify |
| 37 | Only the Bengali or Banglish version failed | banglish | dui pranto hubohu shoman cheyechi bole ghurtei thake | stopping | clarify | clarify |
| 42 | Only the Bengali or Banglish version failed | bn | প্রোগ্রাম কীভাবে বুঝবে যে কাজ শেষ? | stopping | clarify | clarify (unknown) |
| 42 | Only the Bengali or Banglish version failed | banglish | program kibhabe bujhbe je kaj shesh | stopping | clarify | clarify |
| 44 | Only the Bengali or Banglish version failed | bn | নিচ থেকে খুব ছোট ছোট ধাপে উঠেছি। | cost | clarify | clarify (unknown) |
| 45 | Only the Bengali or Banglish version failed | bn | আমি ১, ১.০১, ১.০২ এভাবে দেখে যেতাম। | cost | clarify | clarify |
| 45 | Only the Bengali or Banglish version failed | banglish | ami 1, 1.01, 1.02 ebhabe dekhe jetam | cost | cost | clarify |
| 49 | Only the Bengali or Banglish version failed | bn | হাজার হাজার মানের উপর for লুপ, বেশি হয়ে যাবে? | cost | clarify | clarify (weak) |
| 1 | Ambiguous explanation | en | Whatever goes up comes down, so I didn't trust any of the escapes. | energy | objective | objective |
| 1 | Ambiguous explanation | bn | যা উপরে ওঠে তা নিচে নামেই, তাই পালানোর ফলগুলো বিশ্বাস করিনি। | energy | energy | interval |
| 1 | Ambiguous explanation | banglish | ja upore othe ta niche namei, tai palanor result bishshash korini | energy | energy | clarify (weak) |
| 8 | Ambiguous explanation | en | What does energy have to do with it not falling back? | energy | interval | interval |
| 8 | Ambiguous explanation | bn | ফিরে না আসার সঙ্গে শক্তির সম্পর্কটা কী? | energy | clarify | clarify |
| 8 | Ambiguous explanation | banglish | fire na ashar shathe shoktir shomporko ta ki | energy | clarify | clarify |
| 50 | Ambiguous explanation | en | Can fewer tries give the same precision? | cost | clarify | clarify |
| 13 | Algorithm idea read wrongly | en | I put in the biggest number since it can't fail. | objective | interval | interval |
| 24 | Algorithm idea read wrongly | en | Neither edge ever changes in my loop. | interval | stopping | stopping |
| 24 | Algorithm idea read wrongly | banglish | amar loop e kono kinara i nore na | interval | stopping | stopping |
| 25 | Algorithm idea read wrongly | en | Which part of the range is still possible after it escapes? | interval | interval | objective |
| 40 | Algorithm idea read wrongly | bn | যে সহনসীমা দেওয়া ছিল সেটা ব্যবহারই করিনি। | stopping | clarify | interval |
| 40 | Algorithm idea read wrongly | banglish | je tolerance deya chilo sheta use i korini | stopping | stopping | interval |
| 43 | Algorithm idea read wrongly | banglish | shesh bar je mid hishab korechi shetai ferot diyechi | stopping | interval | interval |
| 2 | Physics idea read as algorithm | en | Aiming at the horizon should change how fast it has to go. | energy | clarify | interval |
| 2 | Physics idea read as algorithm | bn | দিগন্তের দিকে তাক করলে দরকারি বেগ বদলে যাওয়ার কথা। | energy | interval | interval |
| 2 | Physics idea read as algorithm | banglish | digonter dike tak korle dorkari beg bodle jawar kotha | energy | interval | interval |
| 3 | Physics idea read as algorithm | en | It just needs to get high enough, after that the planet lets go. | energy | interval | interval |
| 6 | Physics idea read as algorithm | en | If it is still losing speed it will surely turn around one day. | energy | energy | objective |
| 6 | Physics idea read as algorithm | banglish | goti komtei thakle ekdin na ekdin ghure ashbei | energy | clarify | objective |
| 4 | Asked although the idea was clear (physics) | en | I thought the thrusters stay on during the whole trip. | energy | clarify | clarify (weak) |
| 4 | Asked although the idea was clear (physics) | bn | আমি ধরেছি পুরো পথ জুড়ে থ্রাস্টার চলছে। | energy | clarify | clarify |
| 4 | Asked although the idea was clear (physics) | banglish | ami dhorechi puro poth jure thruster cholche | energy | clarify | clarify |
| 6 | Asked although the idea was clear (physics) | bn | গতি কমতেই থাকলে একদিন না একদিন ঘুরে আসবেই। | energy | clarify | clarify |
| 7 | Asked although the idea was clear (physics) | en | A light probe is easier to throw off the Earth. | energy | clarify | clarify |
| 7 | Asked although the idea was clear (physics) | banglish | halka probe ke prithibi theke chure deya shohoj | energy | clarify | clarify |
| 59 | Contradictory explanation | en | The first one is fine because it works, but it is not fine because it isn't the slowest. | clarify | objective | objective |
| 59 | Contradictory explanation | banglish | prothom tai thik karon chole, abar thik na karon shobcheye dhir na | clarify | objective | objective |
| 60 | Contradictory explanation | en | High should go down after an escape, or no, low should go up after an escape. | clarify | interval | interval |
| 60 | Contradictory explanation | bn | পালালে high নামবে, না না, পালালে low উঠবে। | clarify | interval | interval |
| 60 | Contradictory explanation | banglish | palale high nambe, na na, palale low uthbe | clarify | interval | interval |
| 63 | Several misconceptions at once | bn | ভারী হলে বেশি বেগ লাগে, আর আমি ফাঁকের ভুল প্রান্তও ফেরত দিয়েছি। | clarify | stopping | stopping |
| 63 | Several misconceptions at once | banglish | bhari hole beshi beg lage, ar ami faak er bhul pranto o ferot diyechi | clarify | interval | stopping |
| 64 | Several misconceptions at once | en | I'd test them one by one, or the top one is good since it works anyway. | clarify | cost | objective |
| 64 | Several misconceptions at once | bn | একটা একটা করে দেখতাম, নয়তো উপরেরটাই ভালো কারণ ওটা চলে। | clarify | cost | cost |
| 64 | Several misconceptions at once | banglish | ekta ekta kore dekhtam, noyto uporer tai bhalo karon ota chole | clarify | cost | cost |
| 56 | Off topic | banglish | ei patar rong gulo shundor | clarify | interval | interval |
| 68 | Off topic | bn | তুমি আমার হয়ে করে দেবে? | clarify | clarify | interval |

`node --no-warnings --experimental-strip-types tests/diagnose/misses2.mjs --write`
