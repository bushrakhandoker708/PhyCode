192 messages in 32 conversations

| | Without memory | With memory |
|---|---|---|
| All messages right | 132 of 192 (68.8%) | 141 of 192 (73.4%) |
| English | 50 of 66 (75.8%) | 54 of 66 (81.8%) |
| Bengali | 40 of 60 (66.7%) | 44 of 60 (73.3%) |
| Banglish | 42 of 66 (63.6%) | 43 of 66 (65.2%) |
| Right answer or action | 94 of 192 (49%) | 108 of 192 (56.3%) |
| Rightly unsure, or asks back | 38 of 192 (19.8%) | 33 of 192 (17.2%) |
| Unsure or refuses without need | 18 of 192 (9.4%) | 15 of 192 (7.8%) |
| Wrong answer or action | 42 of 192 (21.9%) | 36 of 192 (18.8%) |
| Wishes read exactly (only a change is right) | 25 of 48 (52.1%) | 32 of 48 (66.7%) |
| Asked about the drive on the screen | 36 of 54 (66.7%) | 38 of 54 (70.4%) |
| Conversations right to the end | 4 of 32 (12.5%) | 6 of 32 (18.8%) |
| Time per answer, middle and 95% | 3.5 ms, 8.4 ms | 3.6 ms, 9.3 ms |

Only right with the memory: 12. Only right without: 3. Exact McNemar p = 0.0352.

Marks
1. met: 12 won, 3 lost
2. met: 0 verdicts on typed sentences; the experiment changed without a wish 3 times, 3 without the memory
3. met: 36 wrong answers and actions, 42 without
4. met: 32 wishes exact, 25 without; 0 times a value moved that was not named

Targets of reakha
- messages: 73.4%, target 85%: not reached
- whole conversations: 18.8%, target 60%: not reached
- English: 81.8%, target 90%: not reached
- Bengali: 73.3%, target 80%: not reached
- Banglish: 65.2%, target 80%: not reached
- wrong answers: 18.8%, target below 5%: not reached

Every miss with the memory, and every message that only the version without it got right
- 9 talk-2 bn: “যদি আমি গাড়ির গতি কমিয়ে ১৫ মিটার/সেকেন্ড করি, এবং ব্রেকিং একই রাখি (৮ মিটার/সেকেন্ড/সেকেন্ড), তাহলে কি আগের মতো কম দূরত্ব লাগবে? আমি বুঝতে পারছি, ভেরিয়েবলগুলো পরিবর্তন করলে ফল কী হয়, সেটা দেখতে চাই।” wanted set speed=15, got explain same
- 11 talk-2 bn LOST: “আচ্ছা, ধরুন আমি ব্রেকিং কমানো না, বরং ড্রাইভ করার সময় accelریشن দিয়ে গতি বাড়াই। এটা করলে ব্যাপারটা কেমন হবে? আমি কি এই সাহায্যকারী টুলটা দিয়ে নতুন পরিস্থিতি তৈরি করতে পারি?” wanted set speed>|ask|no, got explain square
- 12 talk-2 bn: “খুব ভালো লাগছে! আমি দেখলাম, রিঅ্যাকশন টাইম এবং ব্রেকিং এর সম্মিলিত প্রভাব দূরত্বকে কীভাবে প্রভাবিত করছে। তবে যদি আমি গতি ২০ এর বদলে ১০০ মিটার/সেকেন্ড করে দেই, তাহলে পুরো প্রক্রিয়াটি কীভাবে পরিবর্তিত হবে? পুরো সিস্টেমটা বুঝতে চাই!” wanted set speed=100|no, got explain driver
- 31 talk-6 bl: “ki hobe eta car ta thike na? 20 m/s te 60m wall er age thamo?” wanted note crash/missing/same/parts/triangle/challenge|tell outcome, got change square {"do":"compare","set":{"speed":{"add":-20}}}
- 32 talk-6 bl: “ki eta choto kore kora jay? speed 30 m/s kora” wanted set speed=30, got unknown
- 33 talk-6 bl: “ar road ta 100m kora. braking ta o change korbo” wanted set distance=100|set distance=100,deceleration>|set distance=100,deceleration<, got explain brakes
- 40 talk-7 en: “You mentioned the helper can run the drive again with other parameters. Could we test a different initial speed, say 30 m/s, and see how the required stopping distance changes?” wanted set speed=30, got explain square
- 44 talk-8 bn: “কিন্তু ব্রেকটা কত জোরে কাজ করছে?” wanted note slowing/brakes|tell value, got unknown
- 45 talk-8 bn: “আমি কি পাল্টানো গতি দিয়ে আবার দেখতে পারি?” wanted ask|set speed>|set speed<, got unknown
- 51 talk-9 bl: “Kintu ami toh chai, driver ta instant react koruk, 0 second!” wanted set reaction=0, got explain reaction
- 58 talk-10 en: “I tried running the simulation backward like the film suggested, and it felt like I had to figure out the initial state from the final state (stopped at the wall). Does the reverse view help calculate the required deceleration or something?” wanted no|ask|note left/wait/parts/earlier/missing, got explain brakes
- 60 talk-10 en: “Okay, so if the reaction time is 0.7s, and the stopping distance is calculated, should I check if the car stops exactly at 60m, or if it has extra distance left? What's the goal here?” wanted note parts/left/formula/crash/missing/earlier|tell outcome/parts/needed|ask, got explain fourteen
- 63 talk-11 bn: “৭২ কি কি মানে? কেন এত জোরে চলছে? 🙄” wanted note kmh, got explain square
- 64 talk-11 bn: “৮ মিটার/সেকেন্ড করে স্লো হওয়া মানে কি প্রতি সেকেন্ডে এই গতিটা কমে যাবে?” wanted note slowing, got unknown
- 72 talk-12 bl: “Run kore dekho. Speed 10 m/s, wall 60 m, brake rate 5 m/s/s, reaction time 1.0 s. Ei shob diye ki jay thik thak thambte parbe? Bata ekbar calculate kore dikhao.” wanted set speed=10,deceleration=5,reaction=1|set deceleration=5,reaction=1, got explain average
- 78 talk-13 en: “then see what happens with other numbers” wanted ask, got unknown
- 85 talk-15 bl: “Speed 20 m/s, 60 m distance, braking 8 m/s^2, reaction 0.7s. Pause, dekhi kintu. 😟” wanted note same/parts/crash/missing|no|ask|says open|tell outcome, got explain fourteen
- 87 talk-15 bl: “Ei speed, distance, braking, reaction time, jodi change kora jay, helper diye abar dekhte chai. 🚗💨” wanted ask, got explain driver
- 89 talk-15 bl: “Okay, now change the braking rate to 10 m/s^2. Same speed, new braking. Run again please. 🚦” wanted set deceleration=10, got do square {"do":"replay_scene","from":94.38,"to":105.78}
- 90 talk-15 bl LOST: “Achha, reaction time change kori, reaction time 0.5s koro. Baaki shob same rakho. Ekhono run koro. 🙏” wanted set reaction=0.5, got explain driver
- 94 talk-16 en: “Okay, I'm back to the original scenario. If I change the reaction time to 0.5s instead of 0.7s, how does that affect the total stopping distance, assuming everything else stays the same?” wanted set speed=20,reaction=0.5, got change driver {"do":"compare","set":{"reaction":{"value":0.5}}}
- 102 talk-17 bn: “ধন্যবাদ, এখন আগের দৃশ্যটা আবার দেখতে চাই।” wanted do replay|do undo|do reset|no, got explain subtract
- 103 talk-18 bl: “Ei car ta keno stop korbe? 20 m/s e jodi 60m dure thake, brake lagbe?” wanted note crash/brakes/parts/missing/triangle/formula/same|tell outcome|no, got change square {"do":"compare","set":{"speed":{"add":20}}}
- 104 talk-18 bl: “Braking rate 8 m/s/s, r reaction time 0.7s. Dekhi dekhi calculation ta kothay hoy? 🤔” wanted no|note parts/formula/subtract/triangle|do maths|ask, got explain slowing
- 106 talk-18 bl: “Bhai, onno speed diye run ta dekhte chai. Speed 10 m/s e keno?” wanted set speed=10, got explain square
- 107 talk-18 bl: “React time change kore, 1 second kora lagbe. Ami confusion hochi.” wanted set reaction=1, got explain driver
- 111 talk-19 en: “then the driver takes 0.7 seconds to react. i dont get how the brake calculation works with the reaction time. can u help?” wanted note reaction/driver/parts/fourteen/slowing/triangle/missing/formula, got explain subtract
- 114 talk-19 en: “thanks for showin me! next time maybe 30m to the wall and same speed, thanks!! 🙏” wanted set distance=30, got explain same
- 120 talk-20 bn: “এখন যদি ৫ সেকেন্ড সময় নিই, তাহলে কত দূর যাবে গাড়িটা? এইটা একটু হিসেব করে বল।” wanted no|ask|set decision=5|set reaction=5|note fourteen/wait, got change square {"do":"compare","set":{"speed":{"value":5}}}
- 121 talk-21 bl: “ei car ta kemon kore thamo? 😟” wanted note crash/triangle/area/parts/slowing/formula/reaction/stoptime|do simple|tell outcome, got unknown
- 129 talk-22 en: “Now what's the speed and distance? I don't see it changing fast enough.” wanted tell value/outcome/parts|no|ask|do compare, got explain brakes
- 135 talk-23 bn LOST: “এখন গাড়িটা কতো স্পিডে চলছে? স্ক্রিনে দেখছিস কি?” wanted tell value|note kmh|no, got explain square
- 142 talk-24 bl: “Hey, ami reaction time 0.7 s change kore dekhte chai. Ki hobe result?” wanted ask|set reaction>|set reaction<, got unknown
- 143 talk-24 bl: “Now, speed 10 m/s and road 100 m, braking 5 m/s^2. Result koto hobe? Show me side by side comparison.” wanted set speed=10,distance=100,deceleration=5, got explain triangle
- 149 talk-25 en: “So, if I change the speed to 15 m/s, the whole calculation changes, right? Show me that side-by-side comparison again.” wanted set speed=15, got explain square
- 150 talk-25 en: “Wait, 15 m/s... I think maybe a slower start is better. Can we try that again with the original braking and reaction times?” wanted set speed=15,reaction=0.7|set reaction=0.7|set speed=15|do replay|ask|tell outcome|do compare, got do {"do":"try_it"}
- 151 talk-26 bn: “এই দৃশ্যটা দেখে তো আমি খুব অবাক হলাম। গাড়িটা 벽 থেকে কত আগে থামবে, সেটা বুঝতে পারছি না। এটা কি আসলে পদার্থবিদ্যার কোনো পরীক্ষা?” wanted note crash/missing/same/parts/left/triangle/real|do simple|no|tell outcome/parts, got explain earlier
- 152 talk-26 bn: “যদি প্রথম গাড়িটা ১.৭৫ সেকেন্ড পর ধাক্কা খায়, আর দ্বিতীয়টা ১.০৫ সেকেন্ডে থামে, এর মধ্যে মূল পার্থক্যটা কি? শুধু ব্রেক নাকি আর কিছু?” wanted note same/subtract/reaction/earlier/missing, got explain stoptime
- 153 talk-26 bn: “আমার মনে হচ্ছে, যদি প্রাথমিক গতি (initial speed) বা ব্রেক করার হার (deceleration) বদলে দেওয়া হয়, তাহলে ফলাফল কেমন হবে? হেল্পার, তুমি কি এটা আবার চালিয়ে দেখাতে পারবে?” wanted ask|set speed>|set speed<|set deceleration>|set deceleration<, got explain missing
- 156 talk-26 bn: “ঠিক আছে, এখন সব পরিষ্কার! এবার যদি আমি প্রাথমিক গতি ২০ মিটার/সেকেন্ড না রেখে ৩০ মিটার/সেকেন্ড করি, তাহলে একই দূরত্বে থামাতে কত সময় লাগবে? আমাকে একটা উদাহরণ দাও।” wanted set speed=30, got explain same
- 157 talk-27 bl: “Eh, ei car ta wall er age keno theke stop korbi? Math ta ki onek confusing.” wanted note crash/missing/parts/same/triangle/reaction|do simple|tell outcome, got explain earlier
- 159 talk-27 bl: “Brake kore stop korar por, driver er reaction time 0.7s. Ei extra time ta calculate kora hole kothay error hochche?” wanted note reaction/subtract/driver/parts/fourteen/missing|no, got change driver {"do":"compare","set":{"reaction":{"add":0.7}}}
- 166 talk-28 en: “Okay, the new run stopped safely! My initial intuition was wrong. The extra road definitely made the difference. But what *was* the calculation for the first run?” wanted note parts/crash/formula/missing/triangle|do maths|tell parts|do compare|do reset, got explain room
- 167 talk-28 en: “Can the helper show me how the braking distance and reaction time actually factor in to determine if it stops or hits the wall in the original scenario? I want to see the math.” wanted note parts/formula/fourteen/triangle/reaction|do maths|tell parts, got explain crash
- 172 talk-29 bn: “এবার আমি ব্রেক করার ক্ষমতা একটু কম করে দেখি। যদি গাড়িটা দেয়ালে ধাক্কা খায়, তাহলে বুঝতে পারব আসল ফ্যাক্টর কী।” wanted set deceleration<|ask, got explain crash
- 173 talk-29 bn: “ওয়াও, এবার গাড়িটা দেয়ালে ধাক্কা খেল! তাহলে বুঝলাম, ব্রেক করার ক্ষমতা কম হলে থামতে সময় বেশি লাগে।” wanted says right|says open|note brakes|tell outcome|no, got change brakes {"do":"compare","set":{"deceleration":{"times":0.5}}}
- 176 talk-30 bl: “ami guess korchi car ta wall e lagbe na. shob calculation ki asbe?” wanted says open|says wrong|note crash/parts/missing/same|tell outcome|do maths, got unknown
- 180 talk-30 bl: “Guess kora amar kono fayda nei. Just show me the final result for original settings, but with speed 18 m/s.” wanted set speed=18,reaction=0.7, got change square {"do":"compare","set":{"speed":{"value":18}}}
- 193 talk-33 bl: “Ei car ta keno thakbe wall er age? 20 m/s, 60 m distance, 8 m/s/s brake, 0.7 s reaction time... calculation kemon hoy?” wanted note crash/missing/parts/formula/same|tell outcome/parts|do maths|do simple, got explain earlier
- 195 talk-33 bl: “If ami speed e dui diye dilam, tahole ki hobe? Keno ei tarpor kichu bolchho? Same explanation English-e dite paro?” wanted set speed*2|set speed*0.5|set speed=2|ask, got explain same
- 196 talk-33 bl: “Why do you keep doubling/halving values? Eta ki logic ache? Compare koro with the original setup, keno ei change kora holo?” wanted do compare|no|ask|note square, got do
