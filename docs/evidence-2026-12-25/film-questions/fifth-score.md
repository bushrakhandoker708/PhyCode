216 messages in 36 conversations

| | Without memory | With memory |
|---|---|---|
| All messages right | 157 of 216 (72.7%) | 178 of 216 (82.4%) |
| English | 48 of 72 (66.7%) | 56 of 72 (77.8%) |
| Bengali | 52 of 72 (72.2%) | 61 of 72 (84.7%) |
| Banglish | 57 of 72 (79.2%) | 61 of 72 (84.7%) |
| Right answer or action | 103 of 216 (47.7%) | 123 of 216 (56.9%) |
| Rightly unsure, or asks back | 54 of 216 (25%) | 55 of 216 (25.5%) |
| Unsure or refuses without need | 17 of 216 (7.9%) | 9 of 216 (4.2%) |
| Wrong answer or action | 42 of 216 (19.4%) | 29 of 216 (13.4%) |
| Wishes read exactly (only a change is right) | 30 of 50 (60%) | 43 of 50 (86%) |
| Asked about the drive on the screen | 29 of 43 (67.4%) | 34 of 43 (79.1%) |
| Conversations right to the end | 7 of 36 (19.4%) | 13 of 36 (36.1%) |
| Time per answer, middle and 95% | 5.2 ms, 19.5 ms | 7.8 ms, 22.7 ms |

Only right with the memory: 23. Only right without: 2. Exact McNemar p = < 0.0001.

Marks
1. MISSED: 23 won, 2 lost, 9.7 points more (at least 10)
2. met: 0 verdicts on typed sentences; the experiment changed without a wish 3 times, 5 without the memory
3. met: 29 wrong answers and actions, 42 without
4. met: 43 wishes exact, 30 without; 0 times a value moved that was not named

Targets of reakha
- messages: 82.4%, target 85%: not reached
- whole conversations: 36.1%, target 60%: not reached
- English: 77.8%, target 90%: not reached
- Bengali: 84.7%, target 85%: not reached
- Banglish: 84.7%, target 80%: reached
- wrong answers: 13.4%, target below 5%: not reached

Every miss with the memory, and every message that only the version without it got right
- 3 talk-1 en: “This backwards thing is weird. Like, if I look at the 60m ruler, where *should* the car be when it starts braking? Should I calculate that distance first?” wanted note left/wait/earlier/formula/parts/missing, got explain triangle
- 6 talk-1 en: “Final question based on the comparison: If the car has to stop exactly at 60m, and we use the new braking rate (5 m/s²) and the original speed (20 m/s), what *minimum* reaction time would allow it to stop on the line?” wanted no|ask|tell needed|note parts/challenge/left/wait/room, got change square {"do":"compare","set":{"speed":{"value":20}}}
- 8 talk-2 bn: “আর একটু আস্তে দেখাও প্লিজ। অনেক বেশি ডেটা তো একসাথে দিচ্ছো।” wanted no|do simple|do replay|ask, got change square {"do":"compare","set":{"speed":{"times":1.5}}}
- 22 talk-4 en: “This one, the one that stops at 1.05s, is the good one, I think. How can we change the settings to see how fast we can go?” wanted ask|set speed>|tell needed|do try, got explain subtract
- 24 talk-4 en: “And if we change the reaction time, maybe make it shorter than 0.7s, say 0.5s, for the simulation to show.” wanted set reaction=0.5, got change room {"do":"compare","set":{"distance":{"value":45}}}
- 25 talk-5 bn: “এই যে একটা গাড়ি দেওয়া আছে, গাড়িটা দে দে দেয়ালটার আগে থামবে। প্রথমটাতে ২০ মি/সে গতিতে যাচ্ছে। তারপর রাস্তার দূরত্ব ৬০ মিটার দেওয়া আছে। ব্রেকটা প্রতি সেকেন্ডে ৮ মি/সে কমাতে পারছে। ড্রাইভারের রিঅ্যাক্ট করতে সময় লাগছে ০.৭ সেকেন্ড। এবার এটা উল্টো দিকে দেখলে রাস্তাটা ০ থেকে ৬০ মিটার মাপার স্কেলের মতো লাগে।” wanted no|says open|ask|note same/wait/left/crash/slowing|tell outcome, got explain fourteen
- 29 talk-5 bn: “না না, আমি শুধু প্রথম গাড়িটার জন্য নতুন একটা অবস্থা চাই। গতি ২০ মি/সে রেখে, কিন্তু ব্রেকটা প্রতি সেকেন্ডে ১০ মি/সে কমাতে চাই। এটা যদি হয়, তাহলে কত দূরত্ব লাগবে থামতে?” wanted set speed=20,deceleration=10|set deceleration=10, got change square {"do":"compare","set":{"speed":{"value":20}}}
- 30 talk-5 bn: “আচ্ছা, এবার আগের প্রথম গাড়িটার অবস্থাটা আর নতুন ব্রেক দিয়ে চালানো গাড়িটার অবস্থা পাশাপাশি দেখাও।” wanted do compare, got unknown
- 33 talk-6 bl: “Tumi bolecho 'area is the distance'. Ami bujhte parlam na keno. Speed change hochhe toh? Dekhe kichu bhalo lagche na. 🤔” wanted note area/triangle/average, got choose
- 35 talk-6 bl: “Okay, 40 m/s kore cholo. Aar kono dhoroner calculation change hoy ki? Jeno ami bujhte pari keno result ta change hochhe.” wanted set speed=40|tell outcome|note square|do compare, got unknown
- 47 talk-8 bn LOST: “প্রতিক্রিয়া সময় $1.75 ext{ s}$ এবং ব্রেকিং রেট $8 ext{ m/s/s}$ এর সাথে, যদি প্রাথমিক গতি $10 ext{ m/s}$ হয়, দ্বিতীয় গাড়িটি থামতে কত সময় নেবে?” wanted set speed=10,reaction=1.75,deceleration=8|set speed=10,reaction=1.75, got change square {"do":"compare","set":{"deceleration":{"value":8},"speed":{"value":10}}}
- 49 talk-9 bl: “Hey, kintu er calculation kemon hocche? 20 m/s diye 60m distance-e thama koto time lagbe?” wanted note stoptime/parts/triangle|tell time/parts/outcome, got unknown
- 60 talk-10 en: “Okay, if I want the whole thing to stop *just* before the wall, what's the absolute minimum reaction time the driver would need, keeping everything else the same?” wanted no|ask|tell needed|note parts/left/wait/challenge/driver/fourteen, got explain same
- 69 talk-12 bl LOST: “Wait! Eita keno hoy? Ektu slow kore bishoy ta bolbe? 🐌” wanted do simple|do replay|note crash/same/parts/missing/earlier, got explain square
- 71 talk-12 bl: “Okay, kintu next time speed change korbe? Or braking time?” wanted ask|set speed>|set speed<|no, got explain brakes
- 75 talk-13 en: “Less?” wanted ask|no, got explain challenge
- 96 talk-16 en: “Okay, so with the new speed and 60m total stop, the braking rate is different. If I put the original speed (20 m/s) back in, the braking rate must be the original one.” wanted set speed=20|do reset|says open|says wrong|ask, got explain parts
- 101 talk-17 bn: “এইবার ধরো ব্রেকটা একটু খারাপ, 8 এর বদলে শুধু 5 m/s/s কমাচ্ছে। এই নতুন পরিস্থিতিতে কী হবে?” wanted set deceleration=5, got unknown
- 111 talk-19 en: “the helper thing is cool but i don't get the points either why gold pieces?” wanted note seventenths/fourteen/reaction/driver|no, got explain missing
- 119 talk-20 bn: “আহ, আগের হিসাবটা একটু গুলিয়ে গিয়েছিল। যদি আমি ব্রেক করার ক্ষমতা বাড়িয়ে দেই (অর্থাৎ, প্রতি সেকেন্ডে বেশি গতি কমে), তবে কি গাড়ির প্রয়োজনীয় Stopping Distance কমে যাবে? আমার কি এখানে কোনো সূত্র ব্যবহার করার দরকার?” wanted set deceleration>|note brakes|ask, got change square {"do":"compare","set":{"deceleration":{"value":10},"speed":{"value":15}}}
- 120 talk-20 bn: “ঠিক আছে, আমি নিজেই একটা নতুন Scenario তৈরি করে দেখতে চাই। ধরুন, আমি গতি ২০ m/s থেকে কমিয়ে ১৫ m/s করলাম, কিন্তু অন্য সব একই থাকবে। এবার আমাকে বলুন, এই নতুন পরিস্থিতিতে গাড়িটা দেয়ালে না থেমে কত দূরে থামবে? (কোনো সূত্র ব্যবহার না করেই সহজভাবে বলুন)” wanted set speed=15, got explain tells outcome
- 136 talk-23 bn: “এই 'সিদ্ধান্ত নিন' আর 'ধীরে চলুন' লেখাটা আমাকে কিছু বলছে মনে হচ্ছে, কিন্তু এটা ঠিক কী বোঝাতে চাইছে?” wanted note wait/reaction/left/driver/earlier/slowing, got unknown
- 145 talk-25 en: “Can you explain how you got the time it takes to stop, given the initial speed, distance, braking rate, and reaction time?” wanted note parts/stoptime/formula/triangle/subtract|do maths, got unknown
- 164 talk-28 en: “why it stop so quick” wanted note slowing/triangle/stoptime/brakes/same/square, got unknown
- 165 talk-28 en: “sumthing abt 14m” wanted note fourteen, got change room {"do":"compare","set":{"distance":{"value":14}}}
- 167 talk-28 en: “can u do it again but faster” wanted set speed>, got do {"do":"try_it"}
- 182 talk-31 en: “okay, so $v_0 = 20$ m/s, $d_{total} = 60$ m, $a = -8$ m/s², and reaction time is $t_{react} = 0.7$ s. how does the braking part work?” wanted note formula/slowing/triangle/area/parts|do maths, got explain fourteen
- 184 talk-31 en: “i wanna see it in code. can you write a simple function in python that takes $v_0, d_{target}, a, t_{react}$ and spits out the 'actual stop distance'? no fancy stuff, just the loop/formula.” wanted note subtract/minusone/formula|do code|do replay|no|do maths, got explain python
- 186 talk-31 en: “cool, now change $a$ to $-10$ m/s² but keep the new speed ($v_0=30$) and $d_{target}=60$ m. How far away does the car need to be to stop?” wanted set deceleration=10|set deceleration=10,speed=30|set deceleration=10,speed=30,distance=60|tell needed, got change brakes {"do":"compare","set":{"deceleration":{"value":-10}}}
- 190 talk-32 bn: “ধরুন, আমি প্রারম্ভিক বেগ (Initial Speed) ২০ m/s, দূরত্ব ৬০ m, ত্বরণ (Acceleration, যা মন্দন) ৮ m/s², এবং প্রতিক্রিয়া সময় ০.৭ s দিলাম। এই প্যারামিটারগুলো ব্যবহার করে কি আপনি আমাকে কোডের লজিক দেখাতে পারবেন, বিশেষ করে স্থিতি অবস্থা (stopping condition) কখন পূরণ হচ্ছে?” wanted note subtract/formula/minusone/challenge|do maths|do code|do replay|tell outcome, got explain triangle
- 194 talk-33 bl: “Code-ta dikhao, ami first year student, so thoda beginner friendly kore dao. Kintu calculations-ta clear hote hobe.” wanted note subtract/minusone|do replay|do maths|no, got explain python
- 195 talk-33 bl: “Ei function-er naam `latest_brake`, etai correct? Ekhono amar confusion, ki ei -0.7 ta reaction time-er effect? 🧐” wanted note subtract/minusone/reaction|says right, got explain seventenths
- 196 talk-33 bl: “Okay, code ta dekhte peyechi. Ami ekhono confusion-e achhi, braking distance aar reaction time-er calculation-ta kothay hocche? Can you explain the physics logic? 🧠” wanted note subtract/reaction/parts/minusone/fourteen/driver, got explain seventenths
- 198 talk-33 bl: “Thanks for the explanation. Joto eita helpful holo, eita bujhte paile ami programming-e eto beshi confusion-free thakbo! 👍” wanted no, got explain driver
- 202 talk-34 en: “If I change the braking rate to make the first car stop safely, what reaction time would that new safe stop take? Keep the original speed and distance.” wanted ask|no|tell needed|set deceleration>|note brakes/earlier, got explain driver
- 208 talk-35 bn: “যদি ব্রেক করার ক্ষমতা কমে গিয়ে প্রতি সেকেন্ডে শুধু ৫ কিমি/ঘণ্টা কমে, তবে নতুন দূরত্ব আর সময় কেমন হবে?” wanted set deceleration=1.39|ask|no, got change square {"do":"compare","set":{"speed":{"add":-1.3888888888888888}}}
- 215 talk-36 bl: “What if reaction time 1 second? And the car speed was 54 km/h. Show me the graph for this one too.” wanted set reaction=1,speed=15, got change driver {"do":"compare","set":{"reaction":{"value":1}}}
- 216 talk-36 bl: “Can you show me the comparison? Original vs the new scenario, speed and distance side by side.” wanted do compare, got choose
