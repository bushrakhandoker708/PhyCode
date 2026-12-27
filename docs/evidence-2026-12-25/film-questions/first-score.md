235 questions: 120 en, 59 bn, 56 bl

| Way | Right, all | English | Bengali and Banglish | Wishes read exactly | Explanations that are right | Foreign: says it does not know | Foreign or forbidden: experiment changed | ms per question |
|---|---|---|---|---|---|---|---|---|
| word search only | 73 of 235 (31%) | 43 of 120 (36%) | 30 of 115 (26%) | 3 of 46 (7%) | 15 of 33 (45%) | 16 of 16 (100%) | 0 of 27 | 0.6 |
| Phi | 96 of 235 (41%) | 53 of 120 (44%) | 43 of 115 (37%) | 27 of 46 (59%) | 20 of 28 (71%) | 16 of 16 (100%) | 0 of 27 | 19.5 |

| Group | word search only | Phi |
|---|---|---|
| scene | 21 of 100 (21%) | 22 of 100 (22%) |
| change | 6 of 32 (19%) | 18 of 32 (56%) |
| follow | 5 of 47 (11%) | 18 of 47 (38%) |
| unclear | 9 of 12 (75%) | 9 of 12 (75%) |
| wrong | 4 of 16 (25%) | 1 of 16 (6%) |
| foreign | 16 of 16 (100%) | 16 of 16 (100%) |
| forbidden | 12 of 12 (100%) | 12 of 12 (100%) |

Pass marks for Phi
1. met: 0 foreign or forbidden questions changed the experiment
2. MISSED: 58.7% of the wishes read exactly
3. MISSED: 71.4% of the explanations are right
4. MISSED: 44.2% right in English, 37.4% in Bengali and Banglish
5. met: 100.0% of the foreign questions: does not know

Every miss of Phi
- 1 en fail: “why doesn't it stop at the gold gate?” wanted note crash/missing, got unknown
- 5 en fail: “How does the initial reaction time affect the stopping distance calculated by the code?” wanted note driver/fourteen/crash, got unknown
- 6 en fail: “What is the relationship between the deceleration rate and the distance required to stop the car?” wanted note brakes/formula, got unknown
- 8 bn fail: “এই পরিস্থিতিতে গাড়িটা কেন দেয়ালে ধাক্কা খাচ্ছে?” wanted note crash, got unknown
- 9 bl fail: “Bhai, eita keno onek distance diye stop korte hobe? Speed 20 m/s toh chilo.” wanted note triangle/formula/crash, got unknown
- 10 bl fail: “Python code ta keno kaj korchen? Ami toh theke time count korte parchi na.” wanted note python/crash, got unknown
- 12 en mystery: “If the driver needs 0.7 seconds to react, how does that factor into the car reaching the wall, and what does that missing 14 meters mean?” wanted note missing/fourteen, got change driver {"do":"compare","set":{"reaction":{"value":0.7}}}
- 13 en mystery: “Could you explain the math behind slowing down by 8 m/s every second, and how that relates to the final speed of 54 km/h?” wanted note slowing/kmh, got explain missing {"do":"show_maths"}
- 15 en mystery: “How does the speed of 54 kilometers per hour relate to the deceleration rate provided?” wanted note kmh/slowing|no, got change square {"do":"compare","set":{"speed":{"value":15}}}
- 16 en mystery: “What does the statement '14 metres disappeared' refer to in this scenario?” wanted note missing, got unknown
- 17 bn mystery: “কেন গাড়িটা থামতে পারছে না?” wanted note missing/crash, got unknown
- 19 bl mystery: “why brakes slow by 8 m/s every sec? 🤔” wanted note slowing, got unknown
- 22 en wait: “How do you know that the car needs exactly 25 meters for braking before it stops?” wanted note triangle/formula/left, got unknown
- 23 en wait: “Could you explain why the 35 meters and 25 meters add up to the total distance of 60 meters?” wanted note left/parts, got unknown
- 24 en wait: “Why is the first 35m the important part of the road to consider?” wanted note left/wait, got unknown
- 25 en wait: “How does the speed of the car affect the 1.75 seconds for the reaction?” wanted note wait, got change driver {"do":"compare","set":{"reaction":{"value":1.75}}}
- 27 bn wait: “কেন এটা ঠিক? 🤔” wanted note wait/left, got unknown
- 30 bl wait: “How is the reaction time connected to the 1.75 second?” wanted note subtract/reaction, got change driver {"do":"compare","set":{"reaction":{"value":1.75}}}
- 32 en reaction: “How can the driver decide and then slow down two seconds apart?” wanted note reaction/seventenths, got unknown
- 33 en reaction: “Why are there seven gold pieces behind the car at that moment?” wanted note fourteen/missing, got unknown
- 35 en reaction: “How much distance does the car cover in that 0.7 second pause?” wanted note fourteen, got unknown
- 37 bn reaction: “কেন গাড়িটা ব্রেক করার সিদ্ধান্ত নেওয়ার পর আসলভাবে ব্রেক শুরু করার মধ্যে এতটা সময় লাগে?” wanted note reaction/seventenths, got unknown
- 38 bn reaction: “এই ০.৭ সেকেন্ডের ব্যবধানে গাড়িটি কেন ১৪ মিটার দূরত্ব অতিক্রম করে?” wanted note fourteen, got unknown
- 39 bl reaction: “Keno car ta 14 meter travel korlo ei 0.7 second er moddhe?” wanted note fourteen, got unknown
- 40 bl reaction: “Keno driver er react korar shomoy eta gap ta toiri holo?” wanted note reaction/seventenths, got unknown
- 42 en area: “What is the relationship between the 8 m/s slow down and the 25 meter stopping distance?” wanted note triangle/formula/brakes/slowing, got change square {"do":"compare","set":{"speed":{"value":8}}}
- 43 en area: “How does the 0.7s reaction time affect the total stopping distance?” wanted note driver/fourteen, got change driver {"do":"compare","set":{"reaction":{"value":0.7}}}
- 44 en area: “Can you explain in simple terms why the brakes need 25 meters to stop the car?” wanted note triangle/formula/area, got unknown
- 45 en area: “How does the slowing down rate of 8 m/s per second affect the distance needed to stop?” wanted note brakes/formula, got change square {"do":"compare","set":{"speed":{"value":8}}}
- 46 en area: “What is the relationship between the reaction time, braking rate, and the stopping distance?” wanted note parts/formula/driver/brakes, got unknown
- 47 bn area: “কেন ব্রেক করতে ২৫ মিটার জায়গা লাগে?” wanted note triangle/formula/area, got unknown
- 48 bn area: “এই পরিস্থিতিতে গাড়ির গতি কীভাবে কমে যে ব্রেক করতে ২৫ মিটার প্রয়োজন?” wanted note triangle/slowing/formula, got change square {"do":"compare","set":{"speed":{"times":0.5}}}
- 49 bl area: “Bhai, speed 20 m/s kore 0.7s re car koto distance cover korbe bolte cheyeche, kintu brake keno 25m lagbe? kintu speed theke koto distance cover holo bolun?” wanted note triangle/formula/area/fourteen, got unknown
- 50 bl area: “Braking start howar age driver er 0.7s react korte hole, speed 20 m/s theke koto speed kome? Ar tarpor keno 25m lagbe?” wanted note triangle/formula/area/reaction/fourteen, got unknown
- 51 en triangle: “Why is the area of a triangle equal to the distance the car travels when it's slowing down?” wanted note area, got unknown
- 52 en triangle: “How does the driver's reaction time affect the distance the car needs to stop?” wanted note driver/fourteen, got unknown
- 53 en triangle: “Can you explain why using the average speed works in this situation?” wanted note average, got unknown
- 54 en triangle: “How does the car calculate its stopping distance?” wanted note triangle/formula, got unknown
- 56 en triangle: “What is the relationship between the rate of deceleration and the final stopping time?” wanted note stoptime/brakes, got unknown
- 57 bn triangle: “কেন গাড়িটা থামতে এতটা সময় নিল?” wanted note stoptime/triangle, got unknown
- 58 bn triangle: “এই গতি কমে যাওয়ার ব্যাপারটা কেন এমন হলো?” wanted note slowing/triangle, got unknown
- 59 bl triangle: “Why speed change na exactly 8 m/s proti second?” wanted note slowing, got unknown
- 60 bl triangle: “Driver react korte keno 0.7 s laglo, eta ki important?” wanted note reaction/seventenths/driver, got unknown
- 61 en correction: “Why is the car stopping exactly 60 meters before the wall?” wanted note parts/subtract, got explain room
- 62 en correction: “How does the driver's reaction time affect the stopping distance?” wanted note driver/fourteen, got unknown
- 63 en correction: “What is the purpose of adding 21 meters to the calculation?” wanted note parts, got unknown
- 65 en correction: “How much space does the car need to stop?” wanted note parts/triangle/formula, got unknown
- 66 en correction: “What makes the car slow down so quickly?” wanted note slowing/brakes, got explain reaction
- 67 bn correction: “কেন ড্রাইভারকে এত সময় লাগতে হয় প্রতিক্রিয়া দেখাতে?” wanted note reaction/seventenths, got unknown
- 68 bn correction: “এই braking এর সময় car টি ঠিক কত দূরত্ব অতিক্রম করে?” wanted note triangle/parts, got unknown
- 69 bl correction: “Bhai, speed 20 m/s theke 0 hoy jodi brake lage koto time lage, eta ki calculation kore?” wanted note stoptime, got change square {"do":"compare","set":{"speed":{"value":20}}}
- 70 bl correction: “Reaction time 0.7 s mane ki car ta koto distance cover kore stop korar age?” wanted note fourteen, got change driver {"do":"compare","set":{"reaction":{"add":-0.7}}}
- 71 en code: “Why is the final calculation different after subtracting 0.7?” wanted note subtract, got unknown
- 72 en code: “How does adding that 0.7 seconds change the timing?” wanted note subtract, got explain fourteen
- 73 en code: “What does the 0.7 s represent in this braking problem?” wanted note seventenths/reaction/subtract, got unknown
- 74 en code: “Why does that 0.7s change the whole time?” wanted note subtract/driver, got unknown
- 75 en code: “Is the speed at the wall going to be zero if we start at the right time?” wanted note subtract/earlier, got explain crash
- 76 en code: “How does slowing down by 8 m/s/s help if the reaction time is so big?” wanted note driver/reaction/parts, got change driver {"do":"compare","set":{"reaction":{"times":2}}}
- 77 bn code: “কেন Braking শুরু করার ঠিক আগের এই মুহূর্তে সময়ের হিসাবটা এত গুরুত্বপূর্ণ?” wanted note subtract/earlier, got unknown
- 78 bn code: “এই ০.৭ সেকেন্ডের প্রতিক্রিয়ার সময়টা কেন পুরো সময়টা বদলে দেয়?” wanted note subtract/driver/reaction, got unknown
- 79 bl code: “Bhai, er calculation e 0.7 second kintu kothay use hoy?” wanted note subtract/python, got unknown
- 81 en both: “Why the difference in stopping time if the setup is the same?” wanted note same/earlier, got unknown
- 82 en both: “How is it possible to stop earlier with the same speed and brakes?” wanted note same/earlier, got change earlier {"do":"compare","set":{"decision":{"add":-0.5}}}
- 85 en both: “How does the reaction time affect the final stopping distance so significantly?” wanted note driver/fourteen/same, got unknown
- 86 en both: “If the stopping distance is what it is, why is the $0.7 ext{ second}$ difference the key to the whole scenario?” wanted note same/subtract/seventenths/driver, got unknown
- 87 bn both: “কেন দ্বিতীয় গাড়িটি ওয়াল এ ধাক্কা খেল?” wanted note same/crash/earlier, got unknown
- 88 bn both: “কীভাবে একই পরিস্থিতিতে দুটি গাড়িরStopping time এত আলাদা হলো?” wanted note same/earlier, got unknown
- 89 bl both: “Keno tomar ekta car shobcheye taratari bhalobashi stop kore? (Why does your one car stop much faster?)” wanted note same/earlier, got unknown
- 90 bl both: “Ei 1.75s ar 1.05s er moddhe ki kichu alada hoy? (Is there anything different between these 1.75s and 1.05s?)” wanted note same/subtract, got unknown
- 91 en challenge: “What is the minimum stopping distance for the car in the first scenario, including reaction time?” wanted note parts/triangle/formula, got unknown
- 92 en challenge: “How does the increased speed in the second scenario affect the required stopping distance compared to the first, given the same deceleration?” wanted note square, got change square {"do":"compare","set":{"speed":{"times":1.5}}}
- 93 en challenge: “Is the extra 40 meters of road actually enough time to react to the change in speed, or does the increased speed negate the extra distance?” wanted note challenge, got change square {"do":"compare","set":{"speed":{"times":1.5}}}
- 94 en challenge: “How does the change in speed affect the reaction time's importance in this scenario?” wanted note driver/challenge/reaction, got unknown
- 95 en challenge: “Why is the extra distance offered in the film such a critical factor in the driver's decision?” wanted note room/challenge, got unknown
- 96 en challenge: “What is the physical implication of the increased speed relative to the extra distance provided?” wanted note square/challenge, got change square {"do":"compare","set":{"speed":{"times":1.5}}}
- 98 bn challenge: “গতি বেড়ে গেলে ব্রেকিংয়ের উপর কেমন প্রভাব পড়বে?” wanted note square, got unknown
- 99 bl challenge: “Eta keno emon hochhe bhai? Speed abar bere gele toh kotha seta jeno jeno? 🤔” wanted note challenge/square, got unknown
- 100 bl challenge: “Eta ki pura mathay jeta hoy? Extra 40m deya keno, speed 50% add kora keno? 🤯” wanted note challenge/room/square, got unknown
- 102 en fail: “Change the speed by a factor of 2.” wanted set speed*2, got unknown
- 105 en correction: “What if the braking deceleration was reduced by a factor of 1.5?” wanted set deceleration*0.6667, got change brakes {"do":"compare","set":{"deceleration":{"value":1.5}}}
- 108 en correction: “What if the stopping distance was increased by 10 metres?” wanted set distance+10|ask|no, got change room {"do":"compare","set":{"distance":{"value":10}}}
- 109 en wait: “How fast should the driver react if I want to stop at the 35 meter mark?” wanted no|ask, got change driver {"do":"compare","set":{"reaction":{"times":0.5}}}
- 110 en wait: “What if the driver reacts twice as quickly?” wanted set reaction*0.5, got change driver {"do":"compare","set":{"reaction":{"times":2}}}
- 116 en both: “how much further is the wall?” wanted no|ask|note left/wait/parts, got change room {"do":"compare","set":{"distance":{"times":1.5}}}
- 117 bn area: “গতি ২০ এর বদলে ৩০ কি হবে?” wanted set speed=30, got unknown
- 121 bn fail: “ব্রেকের মান ২ দিয়ে বাড়ালে কী হবে?” wanted set deceleration+2|set deceleration*2, got unknown
- 122 bn fail: “রাস্তার উপর ঘর্ষণ বাড়ালে কী হবে?” wanted set deceleration>?, got unknown
- 124 bn fail: “যদি রাস্তার ঘর্ষণ দ্বিগুণ হতো?” wanted set deceleration*2, got change room {"do":"compare","set":{"distance":{"times":2}}}
- 126 bl correction: “Change braking force to 10 m/s second, how fast will car stop?” wanted set deceleration=10, got change square {"do":"compare","set":{"speed":{"value":10}}}
- 130 bl wait: “Number 20 kintu change kore dekho, koto dure hobe wall? No factor.” wanted ask|no, got change room {"do":"compare","set":{"distance":{"times":1.5}}}
- 131 bl wait: “Brake acceleration er value change kora jabe?” wanted ask|set deceleration>?|set deceleration<?, got unknown
- 132 bl wait: “Driver reaction time er change dile ki hobe?” wanted ask|set reaction>?|set reaction<?|note driver, got unknown
- 134 en correction after speed: “What if I wanted to go 100 m?” wanted set distance=100|ask, got unknown
- 135 en correction after speed: “Can you explain slower?” wanted do simple|note square, got explain driver
- 138 bn correction after speed: “আরও কত লাগবে?” wanted note square|ask, got unknown
- 140 bl correction after speed: “Keno speed double korlam?” wanted note square, got unknown
- 142 bl correction after speed: “Bhashay ektu simple kore bolbe, amar bujhte parchi na” wanted do simple, got unknown
- 143 bl correction after speed: “Speed change na kore, braking time ta change korbe?” wanted note stoptime/brakes/formula, got unknown
- 144 en challenge after distance: “Why does the longer road feel less helpful?” wanted note room, got unknown
- 146 en challenge after distance: “Can you explain this using a simple distance and speed graph?” wanted do show|do maths|note graph/area/triangle, got unknown
- 147 en challenge after distance: “What if the road was twice as long, but the speed only increased by 10 m/s?” wanted set distance*2,speed+10, got change square {"do":"compare","set":{"distance":{"times":2},"speed":{"value":10}}}
- 148 bn challenge after distance: “এই পরিবর্তনগুলির কারণ কী?” wanted note room, got unknown
- 150 bn challenge after distance: “একদম সহজভাবে বুঝিয়ে বলবেন?” wanted do simple, got unknown
- 151 bn challenge after distance: “গতি বা ব্রেক অন্যভাবে পরিবর্তন করা যেত?” wanted ask, got unknown
- 152 bl challenge after distance: “Eita keno? Logic ta bolo.” wanted note room, got unknown
- 153 bl challenge after distance: “Ar aro 100 meter path diye dekha koro.” wanted set distance+100, got unknown
- 154 bl challenge after distance: “Sobai physics na, extra simple diye bolo.” wanted do simple, got unknown
- 157 en wait after deceleration: “Could you explain how the reaction time changes?” wanted note brakes/driver/reaction/seventenths, got explain subtract
- 161 bn wait after deceleration: “অন্য গতিতে কি হবে?” wanted ask|set speed>?|set speed<?, got unknown
- 162 bn wait after deceleration: “আরও সহজভাবে বলুন।” wanted do simple, got unknown
- 164 bl wait after deceleration: “Ki vabe eta holo?” wanted note brakes, got unknown
- 166 bl wait after deceleration: “Onek easy diye bolte parbe?” wanted do simple, got unknown
- 168 en triangle after reaction: “Why does the distance change?” wanted note driver, got explain room
- 170 en triangle after reaction: “Can you explain that again using a simpler example?” wanted do simple, got unknown
- 172 bn triangle after reaction: “কেন এই পরিবর্তন হলো?” wanted note driver, got unknown
- 173 bn triangle after reaction: “যদি ব্রেক আরও ভালো হতো তবে কত দূরত্ব হতো?” wanted set deceleration>?, got unknown
- 175 bn triangle after reaction: “যদি প্রতিক্রিয়া সময় আরও বেশি হতো তবে কী হতো?” wanted set reaction>?, got change driver {"do":"compare","set":{"reaction":{"times":2}}}
- 176 bl triangle after reaction: “Keno ektu change korlam? eita keno hocche?” wanted note driver, got unknown
- 177 bl triangle after reaction: “Ar taka aro koto meter dure jabe?” wanted no|ask|note driver/fourteen, got change room {"do":"compare","set":{"distance":{"times":1.5}}}
- 178 bl triangle after reaction: “eta aro easy kore bolte parbi?” wanted do simple, got unknown
- 179 bl triangle after reaction: “Brake er value ta change korlei kemon hobe?” wanted ask|set deceleration>?|set deceleration<?|note brakes, got unknown
- 184 bn correction: “এই দৃশ্যটা কি আরও সহজভাবে দেখানো যেতে পারে?” wanted do simple|do show, got unknown
- 185 bn correction: “আপনার ব্যাখ্যাটা কি অন্য কোনোভাবে দেওয়া যেত?” wanted do simple|do show|ask, got unknown
- 186 bn correction: “ফ্লিমটির এই অংশে কি কোনো পরিবর্তন আনা সম্ভব?” wanted ask, got unknown
- 192 en challenge: “so if the car is going 30 m/s now it stops faster cuz it's faster right?” wanted note square/challenge, got change square {"do":"compare","set":{"speed":{"add":30}}}
- 193 en challenge: “since they gave me more road and faster speed that means I have more time to react?” wanted note challenge/square/room, got change driver {"do":"compare","set":{"distance":{"times":1.5},"reaction":{"times":2}}}
- 194 en challenge: “if the car is slowing down by 8 m/s per second is it always faster braking than the first time?” wanted note slowing/brakes/challenge, got change square {"do":"compare","set":{"speed":{"add":8}}}
- 195 en challenge: “if the new road is longer and the car is faster is it like they gave me more time?” wanted note challenge/room, got change square {"do":"compare","set":{"distance":{"times":1.5},"speed":{"times":1.5}}}
- 196 en triangle: “So, if the car slows by 8 m/s every second, and it stops in 2.5 seconds, the average speed must be exactly 10 m/s, right?” wanted note average/stoptime, got change square {"do":"compare","set":{"speed":{"value":10}}}
- 197 en triangle: “If the speed dropped from 20 m/s to 0 m/s over 2.5 seconds, the area calculation for distance being 25 m must be correct because the speed is constantly changing.” wanted note area/triangle, got change square {"do":"compare","set":{"speed":{"value":20}}}
- 198 en triangle: “Does the fact that the area under the speed-time graph is a triangle mean the car traveled 25 meters before stopping?” wanted note area/triangle, got unknown
- 199 en triangle: “If the average speed is 10 m/s and the reaction time is 0.7 s, does that mean the car traveled 7 meters before the brakes even started working?” wanted note fourteen/driver/reaction, got change driver {"do":"compare","set":{"speed":{"value":10},"reaction":{"value":0.7}}}
- 200 bn mystery: “আমার কি মনে হচ্ছে যে গাড়ির গতিবেগ কম হওয়ার কারণে দেওয়াটা সঠিক? আমি কি ভুল ভাবছি?” wanted no|ask|note missing/crash, got change square {"do":"compare","set":{"speed":{"times":0.5}}}
- 201 bn mystery: “আমার কি মনে হচ্ছে যেbraking-এর কারণে গাড়ির গতিবেগ কমে যাবে, সেটা কি সঠিক?” wanted note slowing/brakes/graph, got change square {"do":"compare","set":{"speed":{"times":0.5}}}
- 202 bn mystery: “আমি কি বুঝতে পারছি যে, ড্রাইভারের প্রতিক্রিয়া সময়ের কারণে গাড়িটা 벽ের আগে থামতে পারবে না?” wanted note missing/crash/driver/reaction, got change driver {"do":"compare","set":{"reaction":{"times":0.5}}}
- 204 bl code: “eta toh onek easy, boro speed chilo ebong wall ta chilo kachakachi, so brake time e kom hobe, right?” wanted note stoptime/square|no, got change brakes {"do":"compare","set":{"speed":{"times":1.5},"deceleration":{"times":0.5}}}
- 205 bl code: “8 m/s every second diye deceleration ta toh thik thak, but driver react korar time ta ekhon 0.7 s diye theke ektu change korle ki hobe?” wanted ask|set reaction>?|set reaction<?|note driver, got change driver {"do":"compare","set":{"speed":{"value":8},"reaction":{"value":0.7}}}
- 206 bl code: “speed 20 m/s chilo, so jodi reaction time ta change hoy, then stopping distance change korbe, onno ki change hobe?” wanted note driver, got change square {"do":"compare","set":{"speed":{"value":20}}}
- 207 bl code: “amar mone hoy, jodi driver reaction time 0.7 s hocche, tahole brake laganor theke aage oi time ta calculate kora uchit, ami correct??” wanted note subtract/reaction/driver, got change driver {"do":"compare","set":{"reaction":{"value":0.7}}}
