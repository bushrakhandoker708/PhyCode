203 messages in 34 conversations

| | Stable | 19a2088 | Revised |
|---|---|---|---|
| All messages right | 131 of 203 (64.5%) | 149 of 203 (73.4%) | 141 of 203 (69.5%) |
| English | 50 of 71 (70.4%) | 53 of 71 (74.6%) | 50 of 71 (70.4%) |
| Bengali | 44 of 72 (61.1%) | 55 of 72 (76.4%) | 54 of 72 (75%) |
| Banglish | 37 of 60 (61.7%) | 41 of 60 (68.3%) | 37 of 60 (61.7%) |
| Right answer or action | 86 of 203 (42.4%) | 107 of 203 (52.7%) | 100 of 203 (49.3%) |
| Rightly unsure, or asks back | 45 of 203 (22.2%) | 42 of 203 (20.7%) | 41 of 203 (20.2%) |
| Unsure or refuses without need | 24 of 203 (11.8%) | 9 of 203 (4.4%) | 13 of 203 (6.4%) |
| Wrong answer or action | 48 of 203 (23.6%) | 45 of 203 (22.2%) | 49 of 203 (24.1%) |
| Wishes and what-ifs read exactly | 40 of 71 (56.3%) | 56 of 71 (78.9%) | 53 of 71 (74.6%) |
| One value put back, the others kept | 23 of 46 (50%) | 33 of 46 (71.7%) | 32 of 46 (69.6%) |
| Only a question: experiment changed | 23 of 32 (71.9%) | 28 of 32 (87.5%) | 3 of 32 (9.4%) |
| No order at all: experiment changed | 23 of 131 (17.6%) | 33 of 131 (25.2%) | 4 of 131 (3.1%) |
| Asked about the drive on the screen | 26 of 54 (48.1%) | 29 of 54 (53.7%) | 24 of 54 (44.4%) |
| Conversations right to the end | 4 of 34 (11.8%) | 7 of 34 (20.6%) | 6 of 34 (17.6%) |
| Time per answer, middle and 95% | 2.8 ms, 7.6 ms | 8.0 ms, 32.0 ms | 7.4 ms, 17.9 ms |

Only right with the memory: 27. Only right without: 17. Exact McNemar p = 0.1742.

Marks
1. MISSED: 27 won, 17 lost, 4.9 points more (at least 10)
2. met: 0 verdicts on typed sentences; the experiment changed without a wish 4 times, 23 without the memory
3. MISSED: 49 wrong answers and actions, 48 without
4. met: 53 wishes exact, 40 without; 0 times a value moved that was not named
9. met: 0 times yes or no on a typed sentence
10. MISSED: 141 right, 19a2088 has 149
11. met: 95% of the answers within 17.9 ms (the page tests are run apart)

Targets of reakha
- messages: 69.5%, target 85%: not reached
- whole conversations: 17.6%, target 60%: not reached
- English: 70.4%, target 90%: not reached
- Bengali: 75.0%, target 85%: not reached
- Banglish: 61.7%, target 80%: not reached
- wrong answers: 24.1%, target below 5%: not reached

Every miss with the memory, and every message that only the version without it got right
- 2 talk-1 en LOST: “Okay, now let's change the braking deceleration to 10 m/s$^2$ while keeping the initial speed at 15 m/s and reaction time at 0.7 s.” wanted put deceleration=10,speed=15,reaction=0.7, got change brakes {"do":"compare","set":{"deceleration":{"value":10}}}
- 3 talk-1 en: “Can you reset the deceleration back to 8 m/s$^2$, but keep the new initial speed (15 m/s) and the modified braking deceleration (10 m/s$^2$)?” wanted ask|no|tell value|put deceleration=8, got change square {"do":"compare","set":{"deceleration":{"value":8},"speed":{"value":15}}}
- 4 talk-1 en LOST: “Now, if we change the reaction time back to 0.7 s, but keep the speed at 15 m/s and the deceleration at 10 m/s$^2$?” wanted predict speed=15,deceleration=10,reaction=0.7|tell outcome/value/parts|no|ask, got explain tells outcome
- 5 talk-1 en LOST: “What if I revert the speed back to 20 m/s, but keep the reaction time at 0.7 s and the deceleration at 10 m/s$^2$?” wanted predict speed=20,deceleration=10,reaction=0.7, got unknown
- 6 talk-1 en LOST: “Finally, can you set the deceleration back to 8 m/s$^2$, while keeping the speed at 20 m/s and the reaction time at 0.7 s?” wanted put deceleration=8,speed=20,reaction=0.7|do reset, got explain tells value
- 13 talk-3 bl LOST: “ei car ta wall e lagbe na kina? speed 20 m/s, distance 60 m, brake rate 8 m/s² (wait, is it m/s²? or m/s?), reaction time 0.7 s.” wanted tell outcome|note same/crash/parts/missing/units/slowing|no|ask, got explain kmh
- 15 talk-3 bl: “no, speed 30 thik ache, kintu reaction time 0.5 s kore cholbe, onno kichu change koro na.” wanted put speed=30,reaction=0.5, got unknown
- 16 talk-3 bl: “ah, speed 30, reaction time 0.5, kintu brakage rate ta 10 m/s² kore dite.” wanted put speed=30,reaction=0.5,deceleration=10, got unknown
- 18 talk-3 bl: “bhalo, speed 25 m/s, reaction time 0.7 s, brake rate 8 m/s² kore run kor.” wanted put speed=25,reaction=0.7,deceleration=8, got explain tells outcome
- 25 talk-5 bn: “আমার প্রথম প্রশ্ন হলো, গাড়িটা কেন থামবে? আমি কি বুঝতে পারছি না।” wanted note same/parts/slowing/brakes/stoptime/earlier|tell outcome, got explain crash
- 26 talk-5 bn: “আপনি একটু বুঝিয়ে বলবেন, braking মানে কি? এটা কি গতি কমিয়ে দেওয়া?” wanted note slowing/brakes, got unknown
- 32 talk-6 bl: “Speed 20 m/s, wall 60 m, braking 8 m/s/s, reaction time 0.7 s. Eita calculation kora? Keno? 🤔” wanted note parts/formula/crash/missing/same/triangle/stoptime|tell outcome/parts/time|do maths|no|ask, got explain fourteen
- 37 talk-7 en: “i dont get it why the car stops before the wall” wanted note same/parts/slowing/earlier/brakes/left|tell outcome, got explain crash
- 48 talk-8 bn: “হ্যাঁ দেখাও কিভাবে এটা কাজ করবে, পাশে পাশাপাশি দুটো গাড়ি চলবে।” wanted do compare|ask|no|do try|do replay|set speed>|set speed<|tell outcome, got explain same
- 49 talk-9 bl LOST: “Ei car ta keno wall e buggelo? Ami physics e notun, aro bujhte parlam na.” wanted note crash/missing/same/subtract/earlier|tell outcome, got explain room
- 50 talk-9 bl: “Speed 20 meters per second chilo, wall ta 60 meters dure chilo. Brake diye speed 8 meters per second every second komche, ar driver er reaction time 0 point seven seconds lagche. Eigulo koreki dekhte chai.” wanted tell outcome/parts|note crash/missing/parts/same|no|ask|do compare|do maths|do replay, got change driver {"do":"compare","set":{"reaction":{"value":0}}}
- 51 talk-9 bl: “Amar calculator e ekta gold gate mark kore diyeche, shekhane stop kora uchit chhilo. Kintu car ta 54 kilometers per hour speed diye wall e dhar gari diyeche. Keno hoy eita?” wanted note crash/missing/kmh/subtract, got explain driver
- 54 talk-9 bl LOST: “Thik ache, ami speed ke change kore abar run korte chaichhi. Ami chaichhi jodi speed 10 meters per second hoy, tahole kothay theke shuru korte hobe?” wanted put speed=10, got explain tells outcome
- 55 talk-10 en LOST: “so like the car has to stop before the wall right? its going 20 m/s and the wall is 60 meters away but the brakes slow it down by 8 m/s per second and the driver takes 0.7s to react i stopped the movie right at the calculation thing and the answer changed from 1.75 s to 1.05 s after subtracting 0.7 lol” wanted note subtract/same/reaction/wait|says open|says right, got explain tells outcome
- 61 talk-11 bn: “এই সিনেমায় গাড়ির গতি ২০ মিটার/সেকেন্ড, সামনে ৬০ মিটার দূরত্বে একটা দেয়াল। গাড়িটা থামাতে গিয়ে ৮ মিটার/সেকেন্ড গতি কমছে প্রতি সেকেন্ডে, আর ড্রাইভারকে ০.৭ সেকেন্ড সময় নিতে হচ্ছে প্রতিক্রিয়া দেখাতে। এটা কি সম্ভব?” wanted tell outcome|note same/parts/crash|says open|no, got explain square tells predict
- 67 talk-12 bl: “Ki hoy eta? Speed 20 m/s, 60m distance, brake 8 m/s^2, reaction time 0.7s. Eta thik ki bolche?” wanted tell outcome|note same/crash/parts/triangle/area|says open|no|ask, got explain fourteen
- 72 talk-12 bl LOST: “So, if I want to stop safely, should I use a lower initial speed or a better brake? Example diye show korbe?” wanted note brakes/square/parts/challenge|tell needed|set speed<|set deceleration>|ask, got explain tells outcome
- 75 talk-13 en: “I see the helper can run it again. Let's try to calculate the stopping distance precisely from the initial speed to zero, assuming constant deceleration, without relying on the 25m mark being perfectly correct for the brake application point.” wanted note formula/parts/triangle/stoptime|tell parts|do maths|no|ask, got explain tells outcome
- 76 talk-13 en: “So, if the initial speed is 20 m/s and the deceleration is $8 m/s^2$, how long does it take to stop completely from that point, ignoring the reaction time for a moment?” wanted note stoptime|tell time, got explain slowing
- 78 talk-13 en: “Let's put it all together: the car travels for 0.7s reacting at 20 m/s, and then it starts braking from 20 m/s until it stops. What is the total stopping distance in this scenario?” wanted note parts/formula|tell parts|do maths, got explain tells outcome
- 79 talk-14 bn: “প্রথম মেসেজ: আমি বুঝতে পারছি, গাড়িটির থামতে প্রয়োজনীয় দূরত্ব কত?” wanted note parts/formula/left|tell parts/needed|says open, got explain triangle
- 80 talk-14 bn LOST: “দ্বিতীয় মেসেজ: আমি দেখলাম, আপনি সম্ভবত ত্বরণের ক্ষেত্রে কোনো ভুল করেছেন। এটি আসলে ঋণাত্মক ত্বরণ, তাই আমাকে সেটি ঠিক করতে হবে।” wanted note slowing/units/brakes|says open|no|ask, got explain tells value
- 81 talk-14 bn: “তৃতীয় মেসেজ: আপনার দেওয়া তথ্য অনুযায়ী, যদি আমি ত্বরণটি পরিবর্তন করি, তবে গাড়িটি কি সময়মতো থামবে?” wanted ask|set deceleration>|set deceleration<|note brakes|tell needed, got explain stoptime
- 83 talk-14 bn LOST: “পঞ্চম মেসেজ: এবার আমি শুধু রাস্তার দূরত্বটি পরিবর্তন করে দেখছি, কি তাহলে গাড়িটি থামবে?” wanted ask|set distance>|set distance<|note room, got explain tells outcome
- 84 talk-14 bn: “ষষ্ঠ মেসেজ: এই মানগুলো পরিবর্তন করার পর, গাড়িটির শেষ ব্রেক করার মুহূর্তে বেগ কত হবে?” wanted tell outcome/value|no|ask|note crash/slowing/kmh, got explain brakes
- 85 talk-15 bl: “speed 20 m/s, dist 60m, brake accel -8 m/s^2, react time 0.7s. koto meter e rokbe?” wanted tell parts/outcome|note parts/formula, got explain fourteen
- 86 talk-15 bl: “wait, ami bhul kore diyechi. speed 30 m/s, dist 60m, brake accel -8 m/s^2, react time 0.7s.” wanted put speed=30, got explain fourteen
- 87 talk-15 bl: “koto meter e rokbe? check kore dao. 30 m/s e koto time lagbe reactant kore?” wanted tell parts/outcome/time|note parts/formula/stoptime/reaction, got explain square tells predict
- 88 talk-15 bl: “thik ache. speed 30 m/s, dist 60m, brake accel -10 m/s^2, react time 0.7s.” wanted put speed=30,deceleration=10, got explain fourteen
- 90 talk-15 bl: “amake mone hocche acceleration -12 m/s^2 hoy toh? speed 30 m/s, dist 60m, brake accel -12 m/s^2, react time 0.7s.” wanted put speed=30,deceleration=12, got explain brakes tells predict
- 92 talk-16 en: “Can you explain how the braking time is calculated?” wanted note stoptime/formula/subtract|tell time|do maths, got explain brakes
- 102 talk-17 bn LOST: “এইবার প্রতি সেকেন্ডে গাড়ির গতি কত কমলে গাড়িটি ঠিক থেমে যাবে, যদি দূরত্ব ৬০ মিটার থাকে?” wanted tell needed|no|ask|note formula/brakes, got explain triangle
- 111 talk-19 en: “i don't get this i'm lost and the car stops before the wall and i think the brake speed is 8 m/s per second but the reaction time is 0.7 s and the wall is 60m away” wanted do simple|note same/parts/earlier/slowing/wait|tell outcome|no|ask, got explain fourteen
- 112 talk-19 en: “can you help me with this problem also show me another run with different speed and maybe a different road condition so i can see the change” wanted ask|no|set speed>|set speed<|do simple|do try, got explain square
- 117 talk-20 bn LOST: “ফ্লিমে গাড়িটা যে ১৪ m পিছিয়ে 왔다, সেটা কি কোনো ক্লু? 🧐 ২+১৫+২৫=৬০ ম হচ্ছে, তাই তো?” wanted note missing/fourteen|says wrong|says open, got explain parts
- 125 talk-21 bl LOST: “Jodi road ta 100 m distance hoy, speed 20 m/s, brake 8 m/s/s, reaction 0.7 s hoy, to car ta wall e ki speed e takbe? Ei calculation ta korbo.” wanted put distance=100,speed=20,deceleration=8,reaction=0.7, got explain tells outcome
- 127 talk-22 en: “that one” wanted no|ask, got explain subtract
- 129 talk-22 en: “the same again” wanted no|ask|do replay, got explain same
- 132 talk-22 en: “the same again” wanted no|ask|do replay, got explain same
- 145 talk-25 en: “Okay, I see the car is moving at 20 m/s and there's a wall 60m away. It takes 0.7s for the driver to react. So, in those 0.7 seconds, the car travels some distance before the brakes even start. Can you show me how much distance that is?” wanted note fourteen/reaction|tell parts, got explain wait {"do":"replay_scene","from":15.41,"to":31.3}
- 148 talk-25 en LOST: “Hmm, with that new speed, does the required stopping distance change significantly? I'm trying to see how much of the total distance is dedicated to the reaction time versus the actual braking phase.” wanted tell parts|note square/parts|do compare, got explain tells outcome
- 154 talk-26 bn: “আচ্ছা, এখন braking এর মানটা একটু কমালে কী হবে? ধরুন, ব্রেক প্রতি সেকেন্ডে মাত্র ৫ m/s কমিয়ে স্লো হচ্ছে। সেক্ষেত্রে গাড়িটা থামার জন্য মোট কত দূরত্ব লাগবে, তা আগের তুলনায় কত কম হবে সেটা দেখাও।” wanted predict deceleration=5, got change brakes {"do":"compare","set":{"deceleration":{"value":3}}}
- 155 talk-26 bn: “খুব ভালো বোঝা যাচ্ছে। এবার আমি যদি রাস্তার দূরত্ব ৬০ মিটার থেকে বাড়িয়ে ১০০ মিটার করি, আর বাকি সব আগের মতোই থাকে, তাহলে গাড়িটা কি নিরাপদে থামবে? প্লিজ নতুন ক্যালকুলেশনটা করে দেখাও।” wanted predict distance=100, got explain triangle
- 162 talk-27 bl: “Ok, now change road condition to 'wet road' and reaction time back to 0.7s. Kemon hobe? 🌧️” wanted set deceleration<,reaction=0.7, got choose
- 170 talk-29 bn: “বাহ, গাড়িটা তো খুব দ্রুত যাচ্ছিল। কিন্তু ওটা কীভাবে থামবে?” wanted note slowing/brakes/same/triangle|tell outcome, got explain crash
- 174 talk-29 bn: “আর ব্রেকটা এমন একটা গতিতে হোক যেন সে প্রতি সেকেন্ডে ৫ মিটার/সেকেন্ড কমায়।” wanted put deceleration=5, got unknown
- 179 talk-30 bl: “Ar, oi braking time ta thik kore adjust kore dekho.” wanted ask|no|note stoptime/brakes|set deceleration>|set deceleration<, got explain square
- 181 talk-31 en: “So the car is going 20 m/s and has 60 m to the wall. The brakes slow it down by 8 m/s/s, but the driver takes 0.7s to react. I don't get how far it goes before the brakes start.” wanted note fourteen/reaction/driver|tell parts, got explain slowing tells outcome
- 183 talk-31 en LOST: “Okay, so the car goes 35 m while the clock counts to 1.75 s. 35 divided by 20 is 1.75. This part makes sense but I still don't know if it's stopping in time.” wanted note wait/left/crash|tell outcome|says right|says open, got unknown
- 193 talk-33 bl: “Ei car ta thik time e ruke kina? Ami physics-er shob kichu jani na, so ektu bujhe dao. 20 m/s speed, 60 m distance, braking rate 8 m/s^2, reaction time 0.7s. Ami pau, eita wall e 54 km/h e bujhano hoy. Keno?” wanted note crash/missing|tell outcome, got explain tells value
- 194 talk-33 bl: “Ki eta braking distance calculation e kono bhul ache? Ami toh mone hocche, reaction time er por braking shuru hobe, so ekta extra distance nei?” wanted note missing/fourteen/parts/reaction|says right|says open, got unknown
- 195 talk-33 bl: “Bhablam, braking distance = (speed^2) / (2 * acceleration). Tahole thik kore calculate kora jabo? But... kore dekhle keno final speed 54 km/h holo? Karon speed ba braking e kono exception ache?” wanted note crash/missing/formula/triangle, got explain kmh
- 198 talk-33 bl: “Thik ache, jodi braking rate 10 m/s^2 hoy, toh koto distance lagbe stop korte? Please show me both scenarios side by side, the original and the new one. Thanks!” wanted put deceleration=10|do compare|tell parts|note parts, got change square {"do":"compare","set":{"deceleration":{"value":10},"speed":{"value":20}}}
- 204 talk-34 en: “what if the new reaction time is 0.7 * 0.8, and the car starts at 20 m/s again?” wanted predict reaction=0.56,speed=20, got explain reaction
- 207 talk-35 bn: “এবার আমি শুধু ব্রেক করার ক্ষমতাটা পরিবর্তন করে দেখি। যদি প্রতি সেকেন্ডে গাড়িটা ১০ মিটার/সেকেন্ড গতি কমে, তাহলে আগের পরিস্থিতিতে কী হবে?” wanted put deceleration=10, got change square {"do":"compare","set":{"speed":{"value":10}}}
- 209 talk-35 bn LOST: “আচ্ছা, যদি আমি গতিটাকে অর্ধেক করি, ধরুন ১০ মিটার/সেকেন্ড, তাহলে প্রয়োজনীয় ব্রেক দূরত্ব কত হবে? আর প্রতিক্রিয়া সময়ের প্রভাব কী হবে?” wanted predict speed=10, got explain driver
- 210 talk-35 bn: “একদম শেষে, যদি আমি গাড়িটার প্রাথমিক গতি এবং ব্রেক করার ক্ষমতা দুটোকেই দ্বিগুণ করি, তাহলে থামাতে কত সময় লাগবে?” wanted predict speed=40,deceleration=20|set speed*2,deceleration*2|set speed=20,deceleration=20, got unknown
