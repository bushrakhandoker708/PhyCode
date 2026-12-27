198 messages in 33 conversations

| | Without memory | With memory |
|---|---|---|
| All messages right | 112 of 198 (56.6%) | 142 of 198 (71.7%) |
| English | 47 of 72 (65.3%) | 52 of 72 (72.2%) |
| Bengali | 24 of 60 (40%) | 40 of 60 (66.7%) |
| Banglish | 41 of 66 (62.1%) | 50 of 66 (75.8%) |
| Right answer or action | 77 of 198 (38.9%) | 109 of 198 (55.1%) |
| Rightly unsure, or asks back | 35 of 198 (17.7%) | 33 of 198 (16.7%) |
| Unsure or refuses without need | 26 of 198 (13.1%) | 14 of 198 (7.1%) |
| Wrong answer or action | 60 of 198 (30.3%) | 42 of 198 (21.2%) |
| Wishes read exactly (only a change is right) | 25 of 52 (48.1%) | 40 of 52 (76.9%) |
| Asked about the drive on the screen | 36 of 70 (51.4%) | 47 of 70 (67.1%) |
| Conversations right to the end | 1 of 33 (3%) | 2 of 33 (6.1%) |
| Time per answer, middle and 95% | 3.3 ms, 11.2 ms | 5.8 ms, 16.5 ms |

Only right with the memory: 40. Only right without: 10. Exact McNemar p = < 0.0001.

Marks
1. met: 40 won, 10 lost, 15.2 points more (at least 10)
2. MISSED: 0 verdicts on typed sentences; the experiment changed without a wish 4 times, 3 without the memory
3. met: 42 wrong answers and actions, 60 without
4. met: 40 wishes exact, 25 without; 0 times a value moved that was not named

Targets of reakha
- messages: 71.7%, target 85%: not reached
- whole conversations: 6.1%, target 60%: not reached
- English: 72.2%, target 90%: not reached
- Bengali: 66.7%, target 85%: not reached
- Banglish: 75.8%, target 80%: not reached
- wrong answers: 21.2%, target below 5%: not reached

Every miss with the memory, and every message that only the version without it got right
- 4 talk-1 en: “Hold on, I need to see the comparison again. For the first run, use $20 ext{ m/s}$ speed, $60 ext{ m}$ distance, $10 ext{ m/s}^2$ braking, and $0.7 ext{ s}$ reaction time. For the second run, use $20 ext{ m/s}$ speed, $60 ext{ m}$ distance, $12 ext{ m/s}^2$ braking, and $0.5 ext{ s}$ reaction time.” wanted do compare|set deceleration=10,reaction=0.7|set deceleration=12,reaction=0.5|ask|tell outcome|no, got explain fourteen
- 9 talk-2 bn: “উম... গতির জায়গায় ভুল হয়েছে মনে হচ্ছে। এটাকে একটু কমিয়ে দাও, ২০ এর চেয়ে কম যেন হয়।” wanted set speed<, got unknown
- 10 talk-2 bn: “আরেকটা চেষ্টা করো। বিক্রিয়াপক্ষ (reaction time) ঠিক নেই, ওটা একটু বাড়াতে হবে। ০.৭ এর বদলে আরেকটু বেশি দাও।” wanted set reaction>, got explain reaction
- 16 talk-3 bl: “thik ache, road 60m rakho. speed 20 m/s, brake 8 m/s^2, react time 0.7s, calculation kore dao.” wanted tell outcome|do compare|do reset|note parts/stoptime/formula/triangle|do maths|no, got explain fourteen
- 19 talk-4 en: “Okay, so the car is going 20 m/s, 60m to the wall. The brakes slow it by 8m/s/s, and the driver reacts for 0.7s. Two scenarios are shown. One hits the wall at 1.75s, the other stops at 1.05s. I need to understand why.” wanted note same/subtract/reaction/crash/missing/earlier, got explain fourteen
- 33 talk-7 en LOST: “but the driver takes 0.7s to react! so before braking even starts, it travels for 0.7s at 20 m/s. right?” wanted note fourteen/reaction/driver|says right, got explain tells outcome
- 34 talk-7 en: “if it travels at 20 m/s for 0.7s, distance = 20 * 0.7 = 14m. then it has to stop in 60 - 14 = 46m. but the braking part only takes 2.5s, which is only enough for 25m! something is wrong.” wanted note parts/fourteen/left/missing/same/stoptime|says open|says wrong|no|tell outcome/parts, got change room {"do":"compare","set":{"distance":{"value":14}}}
- 36 talk-7 en LOST: “okay, let's try the reaction time again. if the initial speed was 16 m/s, and the reaction time is 0.7s, what's the distance covered during reaction? and then how long does braking take to stop from that new speed?” wanted set speed=16|set speed=16,reaction=0.7|tell parts/time|note fourteen/parts/stoptime/reaction|do compare|ask, got explain tells outcome
- 38 talk-8 bn: “আচ্ছা, যদি ব্রেক দেওয়ার সময় স্পিড কমে ৮ মিটার/সেকেন্ড করে, তাহলে গাড়িটা কত সময় লাগবে থেমে যেতে? আমার মনে হচ্ছে এটা একটা সরল গতির সমস্যা, কিন্তু ব্রেকিং এফেকশনটা কি ত্বরণ (acceleration) না মন্দন (deceleration)?” wanted note stoptime/slowing|tell time, got change square {"do":"compare","set":{"speed":{"value":8}}}
- 39 talk-8 bn: “প্রথম গাড়িটা কেন ১.৭৫ সেকেন্ড পরে ধাক্কা খেল, আর দ্বিতীয়টা কেন ১.০৫ সেকেন্ডে থামল? আমার মনে হচ্ছে, দুই গাড়ির ব্রেকিং এফেকশন একই হলেও রিঅ্যাকশন টাইম আর ট্রাভেল ডিস্ট্যান্স আলাদা হওয়ায় এমন হচ্ছে। কিন্তু কীভাবে?” wanted note same/reaction/subtract/earlier/crash/missing|says right|says open, got explain wait
- 44 talk-9 bl: “Ok, speed 20 m/s, distance 60m, braking 8 m/s² (I think this is deceleration), reaction time 0.7s. Ektu calculate kore dekha dao ki koto time lagbe.” wanted note stoptime/parts/formula|tell time/outcome/parts|do maths|do compare, got explain fourteen
- 47 talk-9 bl: “Wait, braking force constant hobe toh? $ ext{v}^2 = u^2 + 2as$. $0^2 = 20^2 - 2 imes (8) imes d_{ ext{brake}}$. $d_{ ext{brake}} = 20^2 / (2 imes 8) = 400/16 = 25m$. Total distance $14m + 25m = 39m$. Keno 60m hole? There's a mistake in the setup.” wanted note parts/formula/same/crash/left/missing/room|says right|says open|no|do maths, got explain triangle
- 48 talk-9 bl: “So, if the goal is 60m, then either the initial speed must be higher, or the braking strength must be weaker, or the distance must be larger. Can you run a simulation where the car *just* stops exactly at 60m?” wanted no|ask|tell needed|note challenge/room/parts|set speed>|set deceleration<|set distance<, got explain triangle
- 49 talk-10 en LOST: “Ugh, another one of these physics videos. Seriously, who needs to watch a car stop before a wall? 😴” wanted no, got explain tells outcome
- 51 talk-10 en: “Wait, there's a helper that can run a comparison? So I can change the speed or braking rate? Sounds annoying, but maybe useful.” wanted ask|set speed>|set speed<|do try|no|says open, got explain brakes
- 53 talk-10 en: “Hold on... the picture says the brakes are only for the last 25m. But the car has to *stop*. If the reaction time is 0.7s, doesn't that mean the braking needs to start much earlier than just the last 25m?” wanted note left/parts/wait/earlier/driver/reaction|says open, got explain fourteen
- 56 talk-11 bn: “হঠাৎ থেমে গেল। কেন থামলো? আমি তো ভাবছিলাম, এত দ্রুত যাচ্ছিল, থামতে পারবে কিনা। 🧐” wanted note same/triangle/slowing/earlier/parts/crash|tell outcome, got explain stoptime
- 57 talk-11 bn: “দেখলাম একটা জিনিস, গতি ২০ মিটার/সেকেন্ড থেকে ০ হয়ে গেছে ২.৫ সেকেন্ডে। আর ওই ট্রায়া জিনিসটা... 25 মিটার? এটা কী বোঝাতে চাইছে?” wanted note triangle/area, got change room {"do":"compare","set":{"distance":{"value":25}}}
- 58 talk-11 bn: “অ্যাই, এই হেল্পারটা কী করছে? একই জিনিস আবার অন্য প্যারামিটার দিয়ে চালাচ্ছে। এটা কি আমাকে শেখাবে? 🤔” wanted no|ask|do try, got explain same
- 60 talk-11 bn: “ঠিক আছে, আরেকবার দেখাও। কিন্তু এবার একটু কম স্পিডে দেখাও, প্লিজ! আমার মাথাটা একটু ঝিমঝিম করছে। 😉” wanted set speed<, got unknown
- 63 talk-12 bl: “Ar oi paused picture ta toh boro confusing! Ekta car 1.75s e wall ta hit korlo, are onno ta 1.05s e stop holo? Kemon holo eta?” wanted note same/crash/missing/earlier/subtract/reaction, got choose
- 71 talk-13 en: “Revert Change 3: Set Braking Rate back to 8 m/s². Now, revert Change 2: Set Speed back to 20 m/s. Compare this result to the initial scenario.” wanted set deceleration=8,speed=20|do compare, got do square {"do":"reset"}
- 72 talk-13 en: “Final check: Keep the increased Distance of 100 m, but use the original Speed (20 m/s) and original Deceleration (8 m/s²). Final simulation run.” wanted tell outcome|do compare|set distance=100,speed=20,deceleration=8|set distance=100,speed=20|set distance=100|set speed=20,deceleration=8, got explain slowing
- 75 talk-14 bn: “গতির সাথে, দূরত্ব আর ব্রেক কমিয়ে ৫০ মিটার/সেকেন্ড, ৭০ মিটার দূরত্ব, ৭ মিটার/সেকেন্ড ব্রেক দিয়ে দেখাও।” wanted set speed=50,distance=70,deceleration=7, got change square {"do":"compare","set":{"deceleration":{"value":50},"distance":{"value":70},"speed":{"value":7}}}
- 82 talk-15 bl: “react time change $0.7s o 1.0s$. now check.” wanted set reaction=1, got explain subtract
- 84 talk-15 bl LOST: “change distance back to 60 m.” wanted set distance=60, got change brakes {"do":"compare","set":{"distance":{"value":60},"deceleration":{"value":8}}}
- 89 talk-16 en: “If I am a cyclist, maybe I am slower than the car. What if my speed is only 5 m/s? And the road is 100m. How much distance is left? 100 - (something) = ?” wanted set speed=5,distance=100, got change square {"do":"compare","set":{"speed":{"value":5}}}
- 90 talk-16 en: “If I change my speed to 5 m/s and the road to 100m, and I keep the 0.7s reaction time, what is the actual stopping distance? The car calculation is too hard for me.” wanted set speed=5,distance=100|tell parts/outcome|do compare|note parts, got change room {"do":"compare","set":{"distance":{"value":100}}}
- 98 talk-18 bl: “Amar bicycle toh ektu slow, speed 15 m/s boshiye dekhbe?” wanted set speed=15, got unknown
- 102 talk-18 bl LOST: “Ekhon final simulation ta kore dao, 15 m/s speed diye, 5 m/s/sec brake kore, 2 s reaction time diye, total distance koto hobe?” wanted tell outcome/parts|set speed=15,deceleration=5,reaction=2|do compare, got change square {"do":"compare","set":{"speed":{"value":15}}}
- 107 talk-19 en: “Why are there 7 gold pieces lighting up? Is that related to the stopping distance or something? 💰” wanted note seventenths/fourteen/reaction/driver|no, got explain missing
- 112 talk-20 bn: “আগের ব্যাখ্যাটা খুব কঠিন ছিল। আপনি কি আমাকে বলতে পারবেন, যদি অন্য কোনো গতি বা ব্রেকিং টাইম পরিবর্তন করা হয়, তাহলে গাড়িটা কোথায় থামবে?” wanted ask|set speed>|set speed<|do simple, got explain brakes
- 114 talk-20 bn: “সহজ কথায়, যদি আমি সবকিছু পাল্টে চাই, তাহলে এই টুলটা কীভাবে কাজ করে? নতুন মান দিলে কি নতুন ফলাফল দেখাবে?” wanted ask|no|do try, got explain missing
- 117 talk-21 bl: “Brake kemon kaj kore? Driver er reaction time 0.7s, eta ki speed er upor depend kore?” wanted note brakes/slowing/driver/reaction/seventenths/fourteen, got explain subtract
- 121 talk-22 en: “I'm trying to understand this crash scenario. My car is going 20 m/s with 60 m to a wall. The brakes slow it down by 8 m/s every second, and the driver takes 0.7 seconds to react. The film says it hits the wall at 54 km/h. Can you walk me through how that happened?” wanted note crash/missing/kmh/parts, got explain fourteen
- 126 talk-22 en LOST: “If I had much stronger brakes, say they slowed the car by 12 m/s per second instead of 8 m/s, what is the highest speed I could safely handle on the original 60m road with the original reaction time?” wanted set deceleration=12|tell needed, got change driver {"do":"compare","set":{"deceleration":{"value":12},"speed":{"value":20},"reaction":{"value":0.7}}}
- 127 talk-23 bn: “প্রথম গাড়ির গতি কি সর্বোচ্চ হতে পারত? নিরাপত্তা নিশ্চিত করতে সবচেয়ে কম গতিতে চালানো সম্ভব কি?” wanted tell needed|no|ask, got change square {"do":"compare","set":{"speed":{"times":0.5}}}
- 131 talk-23 bn: “যদি রাস্তার দৈর্ঘ্য দ্বিগুণ হয়, তাহলে সর্বনিম্ন গতি কত হওয়া উচিত? দীর্ঘ পথে নিরাপদ থাকার জন্য গতির সীমা জানতে চাই।” wanted set distance*2|tell needed|ask, got change square {"do":"compare","set":{"speed":{"times":2}}}
- 134 talk-24 bl: “Koto speed takle shobcheye nirapod hobe? Ektu kom speed lagbe.” wanted tell needed|set speed<|ask, got explain square
- 144 talk-25 en LOST: “Wait, so the difference between 1.75s and 1.05s is *only* the reaction time? Does that mean the braking time is always the same no matter what?” wanted note subtract/reaction/stoptime/same|says right|says open, got explain slowing
- 147 talk-26 bn: “ব্রেকে কত সময় লাগতে পারে? এইটা বুঝলাম না। 😵‍💫” wanted note stoptime/brakes/slowing|tell time, got explain crash
- 149 talk-26 bn: “যদি আরও আস্তে যেত, তাহলে কি থামতো? 😮” wanted set speed<, got unknown
- 151 talk-27 bl: “ei kaano car ta wall e lagbe na? 🧐” wanted note same/missing/crash/earlier|tell outcome, got unknown
- 155 talk-27 bl: “agar reaction time kintu 0.1s hoto, tahole ki hoto? 🤪” wanted set reaction=0.1, got explain reaction
- 159 talk-28 en LOST: “Wait, I think I see. So that 14 meters is how far the car goes before the brakes even start working because the driver is slow. Does that make sense?” wanted note fourteen/driver/reaction|says right|says open, got explain parts
- 162 talk-28 en: “So, if the remaining distance is 46 meters, and the deceleration is 8 m/s², how much time does it take to come to a complete stop?” wanted note stoptime|tell time, got explain tells outcome
- 172 talk-30 bl: “Amar calculation e lagche, driver reaction time + braking time = total stopping distance. Kintu 54 km/h e wall ta lagle, maybe braking rate ba distance e kono miscalculation hoyeche?” wanted note parts/crash/missing|says right|says open|says wrong, got explain kmh
- 176 talk-31 en: “its like 20 and 60” wanted no|ask|says open|tell outcome|note parts, got explain left
- 180 talk-31 en: “with a speed of fifteen” wanted set speed=15, got unknown
- 181 talk-32 bn LOST: “প্রথম গাড়িটা কেন멈췄, সেটা বুঝতে পারছি না। প্রথম জায়গায় গতি কত ছিল?” wanted note same/crash/kmh|tell value|no, got explain square
- 183 talk-32 bn: “ব্রেক করার পর গতি কত কমছে প্রতি সেকেন্ডে?” wanted note slowing|tell value, got unknown
- 185 talk-32 bn: “আমি কি বুঝতে পারছি, প্রথম গাড়িটা ব্রেক শুরু করার আগে কত দূরত্ব অতিক্রম করেছে?” wanted note fourteen|tell parts, got explain triangle
- 188 talk-33 bl: “speed 30 er jonne koto time lagbe bol.” wanted set speed=30, got explain square
- 199 talk-35 bn: “প্রথম দৃশ্যে গাড়িটা কত গতিতে চলছিল এবং কত দূরত্বে দেওয়াল ছিল? এটা বুঝতে পারছি না কিভাবে গাড়িটা থামবে।” wanted note crash/same/kmh|tell value|no|ask, got explain triangle tells outcome
- 201 talk-35 bn LOST: “আমি কি পিছন দিক থেকে দেখলে বিষয়টি সহজ হবে? এই রেখাটি কি গাড়ির গতিপথ নির্দেশ করছে?” wanted no|ask|note area/triangle/earlier/wait, got explain slowing
- 207 talk-36 bl: “Kintu brakes ta 8 m/s/sec, eta toh time depend kore. Graph ta kemon kore kaj korche?” wanted note slowing/triangle/area/average, got explain graph
