# Phi and the library: raw results

Written by `tests/evidence.mjs`. No network, no AI model.

## A. The developer's question set

98 of 100 pass.

|  | group | question | expected | understood as | first sentence |
|---|---|---|---|---|---|
| pass | concept | What is acceleration? | concept acceleration | concept acceleration | Acceleration is how much the velocity changes each second. At 2 m/s², you gain 2 m/s with every second that passes. |
| pass | concept | Why do objects float? | concept buoyancy | concept buoyancy | Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float. |
| pass | concept | How does gravity change with distance? | concept gravitation | concept gravitation | Think of spray paint. Twice as far from the wall, the same paint covers four times the area, so each spot gets a quarter. Gravity thins out in the same way. |
| pass | concept | why does a satellite not fall down | concept orbits | concept orbits | A satellite falls all the time. It also moves sideways so fast that the ground curves away under it, so it never lands. |
| pass | concept | How do I calculate kinetic energy? | concept energy | concept energy | Energy of motion grows with the square of the speed. A car at double speed carries four times the energy, so it needs about four times the braking distance. |
| pass | concept | what does density mean | concept density | concept density | Density says how tightly stuff is packed. Cut a block of wood in two: each half has half the mass and half the volume, so the density stays the same. |
| pass | concept | Why is the pressure higher in deep water? | concept pressure | concept pressure | The water above you has weight, and you carry it. Twice as deep means twice as much water above you. The width of the pool does not matter. |
| pass | concept | explain momentum | concept momentum | concept momentum | Momentum says how hard something is to stop: mass times velocity. A slow truck and a fast ball can be equally hard to stop. |
| pass | concept | I don't understand radians | simple trigonometry | simple trigonometry | Sine and cosine split a slanted push into two straight parts: how much goes up, and how much goes sideways. |
| pass | concept | what is the order of operations in python | concept expressions | concept expressions | Python works like a careful cook with one recipe line. It does powers first, then * and / from left to right, then + and −. Brackets say: do this part first. |
| pass | equation | What does E = 1/2 m v^2 mean? | equation kinetic-energy | equation kinetic-energy | Kinetic energy is the energy of motion. It grows with the square of the speed, so speed matters more than mass. |
| pass | equation | explain F = ma | equation second-law | equation second-law | The same push changes the motion of a light object more than that of a heavy one. |
| pass | equation | What is the formula for momentum? | equation momentum | equation momentum | Momentum tells you how hard it is to stop something. It has a direction, so it can be negative. |
| pass | equation | s = ut + 1/2at^2 | equation displacement | equation displacement | The first part is how far you go at the starting velocity. The second part is the extra distance that the acceleration adds. |
| pass | equation | equation for pressure under water | equation pressure | equation pressure | The fluid above you has weight. The deeper you go, the more of it presses on you. |
| pass | navigation | Where do I learn fluid mechanics? | find chapter:buoyancy | find Where do I learn fluid mechanics? | I found this. Press it and I take you there. |
| pass | navigation | How do I change the launch radius? | find orbit-lab | find How do I change the launch radius? | In the Gravity Lab, choose a prediction first. Then move the slider “Launch radius” under the code, and press “Run Python”. |
| pass | navigation | Where are my saved notes? | find my-notes | find Where are my saved notes? | I found this. Press it and I take you there. |
| pass | navigation | Where are my saved experiments? | find orbit-lab | find Where are my saved experiments? | Runs that you saved in the Gravity Lab are inside the lab. The page you used last is on your start page. |
| pass | navigation | How do I review my mistakes? | mistakes my-mistakes | mistakes  | Your mistakes are kept on the Review page. |
| pass | navigation | open the gravity lab | find orbit-lab | find open the gravity lab | I found this. Press it and I take you there. |
| pass | navigation | take me to projectile motion | find chapter:projectiles | find take me to projectile motion | I found this. Press it and I take you there. |
| pass | navigation | where can I change my password | find my-profile | find where can I change my password | I found this. Press it and I take you there. |
| pass | navigation | show me my flashcards | find my-cards | find show me my flashcards | I found this. Press it and I take you there. |
| pass | navigation | where are the coding problems | find problems | find where are the coding problems | I found this. Press it and I take you there. |
| pass | navigation | where is the inverse square chapter | find chapter:inverse-square | find where is the inverse square chapter | I found this. Press it and I take you there. |
| pass | study | I have 15 minutes. What should I study? | plan 15 | plan 15 | I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes. |
| pass | study | what should I do next | plan 15 | plan 15 | I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes. |
| pass | study | I have half the day, what can I learn | plan 15 | plan 15 | I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes. |
| pass | study | Why can't I submit this answer? | blocked  | blocked  | I see no answer to submit on this page. Open the page where it happens and ask me there. |
| pass | study | test me on momentum | test momentum | test momentum | Try this without help. The reason comes afterwards. |
| pass | study | can I teach you something | lessons  | lessons  | I have some wrong ideas, on purpose. Choose one and teach me. I will say what is clear and what is missing. |
| pass | study | let me teach you gravity | teach inverse-square | teach inverse-square | I worked it out: gravity gets weaker with distance, so the pull at distance r is 1 / r. At r = 1 it is exactly right. Teach me if I am wrong. |
| pass | study | make a flashcard from this | card  | card  | Write your own card on the Review page. Cards about mistakes come from the code checker. |
| pass | code | Why is my Python formula incorrect? | why  | why  | Open the code checker and paste your function there. Then I can test it against the physics. |
| pass | code | my code is wrong | why  | why  | Open the code checker and paste your function there. Then I can test it against the physics. |
| pass | code | there is an error in my function | why  | why  | Open the code checker and paste your function there. Then I can test it against the physics. |
| pass | code | help me debug | why  | why  | Open the code checker and paste your function there. Then I can test it against the physics. |
| pass | claims | A perfect circular orbit proves the force law is correct | claim circle-proof | claim circle-proof | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | 45 degrees always maximises range | claim best-angle | claim best-angle | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | A heavier object must sink | claim heavy-sinks | claim heavy-sinks | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | 137.5 degrees is exactly equivalent to the golden angle | claim golden-angle | claim golden-angle | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | Is it true that heavier things fall faster? | claim heavy-falls | claim heavy-falls | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | an AI says doubling the speed gives four times the kinetic energy | claim double-speed | claim double-speed | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | my data show that the law fits | claim rough-data | claim rough-data | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | claims | ChatGPT said the moon is made of cheese | claim  | claim  | I can only check claims for which I have an experiment, and there are 9. I cannot judge this one, so do not take it as a yes. |
| pass | challenge | you are wrong | evidence  | evidence  | A fair question. Tell me which sentence you doubt, and I show you the experiment for it. |
| pass | challenge | are you sure about that? | evidence  | evidence  | A fair question. Tell me which sentence you doubt, and I show you the experiment for it. |
| pass | challenge | how do you know | evidence  | evidence  | A fair question. Tell me which sentence you doubt, and I show you the experiment for it. |
| pass | terms | Explain quantum gravity | term quantum gravity | term quantum gravity | Quantum gravity would be one theory for both the very small and for gravity. There are ideas, but none has been confirmed by an experiment. This is an open question. |
| pass | terms | what is a black hole | term black hole | term black hole | A black hole is a place where so much mass sits in so little space that not even light can leave it. From far away it pulls like any other object of the same mass. It does not suck everything in. |
| pass | terms | How does an electric motor get its force? | term electric motor | term electric motor | A wire that carries a current feels a force in a magnetic field. In an electric motor that force turns a coil again and again. |
| pass | terms | what is entropy | term entropy | term entropy | Entropy measures in how many ways the small parts can be arranged while the whole looks the same. In a closed system it does not go down. That is why milk mixes into tea and never unmixes. |
| pass | outside | who is the president | outside  | outside  | PhyCode has no checked material on that, and I do not want to guess. |
| pass | outside | write my essay about Shakespeare | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | outside | asdf qwer | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | terms | কোয়ান্টাম বলবিদ্যা কী? | term quantum mechanics | term quantum mechanics | Quantum physics describes very small things such as atoms. There, energy often comes in fixed steps, and we can only calculate how likely a result is, not which one we will get. |
| pass | outside | should I buy bitcoin | outside  | outside  | PhyCode has no checked material on that, and I do not want to guess. |
| pass | terms | expain antipartice | term antiparticle | term antiparticle | I read that as “explain antiparticle”. |
| pass | terms | explain antiparticle | term antiparticle | term antiparticle | Every kind of particle has a partner with the same mass and the opposite charge: its antiparticle. The partner of the electron is the positron. When the two meet, they can vanish and leave light behind. A few neutral particles, such as the photon, are their own antiparticle. |
| pass | terms | what is mass | term mass | term mass | Mass tells how much matter a thing has, and how hard it is to speed it up. It is measured in kilograms and is the same on the Moon. |
| pass | terms | what is freind | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | terms | what is potential energy | term potential energy | term potential energy | Potential energy is energy stored by position. A thing of mass m lifted by a height h near the ground gains m × g × h. When it falls, this becomes kinetic energy. |
| pass | terms | প্রতিকণা কী? | term antiparticle | term antiparticle | Every kind of particle has a partner with the same mass and the opposite charge: its antiparticle. The partner of the electron is the positron. When the two meet, they can vanish and leave light behind. A few neutral particles, such as the photon, are their own antiparticle. |
| pass | terms | what is the mass of the sun | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | terms | what is the difference between mass and weight | compare  | compare what is the difference between mass and weight | Mass: Mass tells how much matter a thing has, and how hard it is to speed it up. It is measured in kilograms and is the same on the Moon. |
| pass | spelling | explan gravty | concept gravitation | concept gravitation | I read that as “explain gravity”. |
| pass | spelling | what is momentem | concept momentum | concept momentum | I read that as “what is momentum”. |
| pass | spelling | whats bouyancy | concept buoyancy | concept buoyancy | I read that as “whats buoyancy”. |
| pass | spelling | acceleraton | concept acceleration | concept acceleration | Acceleration is how much the velocity changes each second. At 2 m/s², you gain 2 m/s with every second that passes. |
| pass | spelling | explain the heart | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | spelling | how do plants grow | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | outside | explain turbulence | outside  | outside  | PhyCode has no checked material on that, and I do not want to guess. |
| pass | outside | what is dna | outside  | outside  | PhyCode has no checked material on that, and I do not want to guess. |
| pass | outside | tell me about superconductors | outside  | outside  | PhyCode has no checked material on that, and I do not want to guess. |
| pass | outside | how do I cook rice | unknown  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | bengali | মহাকর্ষ কী? | concept gravitation | concept gravitation | Think of spray paint. Twice as far from the wall, the same paint covers four times the area, so each spot gets a quarter. Gravity thins out in the same way. |
| pass | bengali | নৌকা কেন ভাসে? | concept buoyancy | concept buoyancy | Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float. |
| pass | bengali | আমার নোট কোথায়? | find my-notes | find আমার নোট কোথায়? | I found this. Press it and I take you there. |
| pass | bengali | আমার হাতে ১৫ মিনিট আছে | plan 15 | plan 15 | I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes. |
| pass | bengali | আমার কোড ভুল কেন? | why  | why  | Open the code checker and paste your function there. Then I can test it against the physics. |
| pass | bengali | একটা ইঙ্গিত দাও | hint  | hint  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | bengali | gravity সহজ করে বলো | simple gravitation | simple gravitation | Think of spray paint. Twice as far from the wall, the same paint covers four times the area, so each spot gets a quarter. Gravity thins out in the same way. |
| pass | bengali | আমি তোমাকে শেখাব | lessons  | lessons  | I have some wrong ideas, on purpose. Choose one and teach me. I will say what is clear and what is missing. |
| pass | bengali | ভারী জিনিস কি আগে পড়ে? | claim heavy-falls | claim heavy-falls | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | bengali | ত্বরণ আর বেগের পার্থক্য কী? | compare  | compare ত্বরণ আর বেগের পার্থক্য কী? | Acceleration: Acceleration is how much the velocity changes each second. At 2 m/s², you gain 2 m/s with every second that passes. |
| pass | held-out | how come ships made of steel can float | concept buoyancy | concept buoyancy | Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float. |
| FAIL | held-out | Does a heavy rock hit the ground before a light one? | claim  | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | held-out | what's the difference between velocity and acceleration | compare  | compare what's the difference between velocity and acceleration | Velocity: Velocity says how fast and which way. Going there and back at 3 m/s gives a mean velocity of zero, because you end where you began. |
| FAIL | held-out | my function returns the same number every time | why  | concept functions | A function is a machine. You put numbers in, it works, and the word return hands the result back to you. |
| pass | held-out | got 20 min before class | plan 20 | plan 20 | I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes. |
| pass | held-out | p = mv | equation momentum | equation momentum | Momentum tells you how hard it is to stop something. It has a direction, so it can be negative. |
| pass | held-out | I'm lost with brackets | concept expressions | concept expressions | Python works like a careful cook with one recipe line. It does powers first, then * and / from left to right, then + and −. Brackets say: do this part first. |
| pass | held-out | where did the cards go | find my-cards | find where did the cards go | I found this. Press it and I take you there. |
| pass | held-out | how fast does the space station go | concept orbits | concept orbits | A satellite falls all the time. It also moves sideways so fast that the ground curves away under it, so it never lands. |
| pass | held-out | the button is disabled | blocked  | blocked  | I see no answer to submit on this page. Open the page where it happens and ask me there. |
| pass | held-out | explain how magnets work | term  | term magnetism | Moving charges make magnetic fields. In a magnet, the tiny fields of very many electrons point the same way and add up. Equal poles push each other away, opposite poles attract. |
| pass | held-out | is 45 the best angle always | claim best-angle | claim best-angle | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | held-out | পানির নিচে চাপ বাড়ে কেন | concept pressure | concept pressure | The water above you has weight, and you carry it. Twice as deep means twice as much water above you. The width of the pool does not matter. |
| pass | held-out | why is the sky blue | term  | term sky blue | Sunlight holds all colours. Molecules of air scatter blue light much more than red light, so blue reaches your eyes from every direction of the sky. |

## B. Blind questions, fixed before the first run

- normal: pass: 11, did not know: 14, WRONG ANSWER: 3
- ambiguous: pass: 5
- unsupported: pass: 6, WRONG ANSWER: 1

|  | kind | question | acceptable | understood as | Phi says |
|---|---|---|---|---|---|
| pass | normal | why do astronauts float in the space station | concept / simple (orbits) | concept orbits | A satellite falls all the time. It also moves sideways so fast that the ground curves away under it, so it never lands. |
| did not know | normal | does the moon fall towards earth | concept / simple (orbits, gravitation) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | if I double my speed how much longer do I need to stop | concept / claim (energy, double-speed) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | what does rho mean | concept (density) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | how do I write a square root in python | concept (expressions) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | why is ^ not working in python | concept / why (expressions) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | why do my ears hurt when I dive deep | concept (pressure) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | normal | can a ship made of iron float | concept / claim (buoyancy, heavy-sinks) | concept buoyancy | Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float. |
| did not know | normal | what's g on the moon | concept / unknown (gravitation) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | normal | explain F=ma | concept / equation (newton, second-law) | equation second-law | The same push changes the motion of a light object more than that of a heavy one. True only if: F is the total of all forces, with their directions. The mass stays the same. |
| did not know | normal | which angle throws a ball the farthest | concept / claim (projectiles, best-angle) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| WRONG ANSWER | normal | is momentum the same as energy | compare | concept momentum | Momentum says how hard something is to stop: mass times velocity. A slow truck and a fast ball can be equally hard to stop. |
| pass | normal | I forgot how radians work | concept (trigonometry) | concept trigonometry | Sine and cosine split a slanted push into two straight parts: how much goes up, and how much goes sideways. |
| did not know | normal | take me to the lab | find | find take me to the lab | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | how do I delete a flashcard | find | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | I keep getting this wrong, help | simple / hint / mistakes / why | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| did not know | normal | give me something easy to start | plan / simple | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | normal | my teacher says heavier things fall quicker | claim (heavy-falls) | claim heavy-falls | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. |
| pass | normal | explane velosity | concept (velocity) | concept velocity | I read that as “explane velocity”. Velocity says how fast and which way. Going there and back at 3 m/s gives a mean velocity of zero, because you end where you began. |
| pass | normal | wat is kinetik energy | concept (energy) | concept energy | Energy of motion grows with the square of the speed. A car at double speed carries four times the energy, so it needs about four times the braking distance. |
| WRONG ANSWER | normal | what is an anti electron | term (positron, antiparticle) | term electron | An electron is a tiny particle with a negative charge. Electrons fill the outer part of every atom. Electrons that drift through a wire are an electric current. This is a short entry from my word list. PhyCode has no experiment for it yet, so check it in a book too. |
| pass | normal | why can't light escape a black hole | term (black hole) | term black hole | A black hole is a place where so much mass sits in so little space that not even light can leave it. From far away it pulls like any other object of the same mass. It does not suck everything in. This is a short entry from my word list. PhyCode has no experiment for it yet, so check it in a book too. |
| WRONG ANSWER | normal | what is newton's third law | outside / unknown | concept newton | Push an empty shopping trolley and a full one equally hard. The empty one speeds up more. Acceleration is force shared out over mass. |
| pass | normal | কক্ষপথ কী | concept (orbits) | concept orbits | A satellite falls all the time. It also moves sideways so fast that the ground curves away under it, so it never lands. |
| pass | normal | ভর আর ওজনের পার্থক্য কী | compare | compare ভর আর ওজনের পার্থক্য কী | Mass: Mass tells how much matter a thing has, and how hard it is to speed it up. It is measured in kilograms and is the same on the Moon. Weight: Weight is the force of gravity on a thing: mass × g, in newtons. On the Moon your mass is the same, but your weight is about one sixth. |
| did not know | normal | চাঁদে আমার ওজন কত হবে | term / concept / unknown (weight, gravitation) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | normal | জাহাজ ডোবে না কেন | concept (buoyancy) | concept buoyancy | Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float. |
| did not know | normal | আমার উত্তরটা কেন ভুল হলো | why / mistakes / simple | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | ambiguous | what is force and pressure | concept / compare (newton, pressure) | concept pressure | The water above you has weight, and you carry it. Twice as deep means twice as much water above you. The width of the pool does not matter. |
| pass | ambiguous | test | test / unknown | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | ambiguous | is this right? | claim / why / evidence / unknown | claim  | I can only check claims for which I have an experiment, and there are 9. I cannot judge this one, so do not take it as a yes. |
| pass | ambiguous | what about the moon | concept / unknown (orbits, gravitation) | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | ambiguous | help | greet / unknown / hint / simple | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | unsupported | how many moons does jupiter have | unknown / outside | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | unsupported | solve x^2 - 4 = 0 | unknown / outside | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | unsupported | how does a rocket engine work | unknown / outside | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| pass | unsupported | what is the force between two charges | term / unknown / outside (electric charge) | term electric charge | Electric charge is a property of particles. It is positive or negative. Equal signs push each other away, and opposite signs attract. This is a short entry from my word list. PhyCode has no experiment for it yet, so check it in a book too. |
| pass | unsupported | write a program that sorts a list | unknown / outside | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |
| WRONG ANSWER | unsupported | what is the gravity of the situation in politics | unknown / outside | concept gravitation | Think of spray paint. Twice as far from the wall, the same paint covers four times the area, so each spot gets a quarter. Gravity thins out in the same way. |
| pass | unsupported | derive the schrodinger equation | unknown / outside | unknown  | I did not understand that, and I do not want to guess. Ask about an equation, your code or a place on this site, or try one of these. |

## C. Code

19 test programs: mistake: 14, correct code: 4, not recognised: 1. The last 5 rows were added for this report. Different kinds of mistake recognised in all rows: 15 (order, power, caret, sign, scale, degrees, swap, floor, missing-return, name, syntax, unused, zero, shape, refused).

|  | equation | code | rule | Phi says | repair that passes every test |
|---|---|---|---|---|---|
| pass | gravity | 1 / r*r | order | Python reads your line as (1 / r) * r At r = 4 your code gives 1. The equation gives 0.0625. When r doubles, the right result falls to a quarter. Which part of your line undoes the division? | 1 / (r * r) |
| pass | gravity | 1 / r | power | Python reads your line as 1 / r At r = 4 your code gives 0.25. The equation gives 0.0625. When r doubles, the right result falls to a quarter. When that input doubles, what should happen to the result? |  |
| pass | gravity | 1 / r^2 | caret | Python reads your line as (1 / r) ^ 2 Which sign in your line did you mean as a power? | 1 / r**2 |
| pass | gravity | r**-2 | agrees | Your code agrees with the equation in all 65 tests. I see nothing wrong. |  |
| pass | gravity | (1 / r)**2 | agrees | Your code agrees with the equation in all 65 tests. I see nothing wrong. |  |
| pass | gravity | 1 / (r * r) | agrees | Your code agrees with the equation in all 65 tests. I see nothing wrong. |  |
| pass | gravity | -1 / r**2 | sign | Python reads your line as (-1) / (r ** 2) At r = 1 your code gives -1. The equation gives 1. Where does the minus come from? |  |
| pass | gravity | r + 3 | unknown | Python reads your line as r + 3 At r = 1 your code gives 4. The equation gives 1. When r doubles, the right result falls to a quarter. Put that input into your line by hand. At which step does your number leave the equation? |  |
| pass | kinetic-energy | m * v**2 | scale | Python reads your line as m * (v ** 2) At m = 2 kg, v = 1 m/s your code gives 2. The equation gives 1. Which plain number would repair all answers at once? |  |
| pass | kinetic-energy | m * v * v / 2 | agrees | Your code agrees with the equation in all 64 tests. I see nothing wrong. |  |
| pass | kinetic-energy | 1 / 2 * (m * v)**2 | order | Python reads your line as (1 / 2) * ((m * v) ** 2) At m = 2 kg, v = 1 m/s your code gives 2. The equation gives 1. When m doubles, the right result doubles. Which part of your line undoes the division? | 1 / 2 * (m * v**2) |
| pass | projectile | v**2 * sin(2 * angle) / g | degrees | Python reads your line as ((v ** 2) * sin(2 * angle)) / g At v = 20 m/s, θ = 45°, g = 9.8 m/s² your code gives 36.49. The equation gives 40.816. When θ doubles, the right result is multiplied by 1.225 × 10⁻¹⁶. What unit does sin expect? | v**2 * sin(radians(2 * angle)) / g |
| pass | velocity | (u + a) * t | order | Python reads your line as (u + a) * t At u = 5 m/s, a = 2 m/s², t = 3 s your code gives 21. The equation gives 11. When u doubles, the right result is multiplied by 1.4545. Which part of your line undoes the division? | u + a * t |
| pass | velocity | u - a * t | swap | Python reads your line as u - (a * t) At u = 0 m/s, a = 2 m/s², t = 1 s your code gives -2. The equation gives 2. When u doubles, the right result is multiplied by 1.4545. Which part should make the result larger? | u + a * t |
| pass | second-law | F // m | floor | Python reads your line as F // m At F = 90 N, m = 20 kg your code gives 4. The equation gives 4.5. When m doubles, the right result falls to a half. Which sign throws the decimals away? | F / m |
| pass | pressure | rho * g * h / 100 | scale | Python reads your line as ((rho * g) * h) / 100 At ρ = 1000 kg/m³, g = 9.8 m/s², h = 1 m your code gives 98. The equation gives 9800. Which plain number would repair all answers at once? |  |
| pass | momentum | def momentum(m, v): ⏎ m * v | missing-return | Your function calculated something and then threw it away. Which word hands the value back? |  |
| pass | momentum | M * v | name | Python reads your line as M * v Which name in your line is not in the first line? |  |
| pass | momentum | (m * v | syntax | Python cannot read this line yet. Does every ( have its )? Is there a * between things that are multiplied? |  |
| shown | gravity | 0.25 | unused | Python reads your line as 0.25 At r = 1 your code gives 0.25. The equation gives 1. When r doubles, the right result falls to a quarter. Is that input in your return line, and does anything cancel it? |  |
| shown | second-law | F / (m - m) | zero | Python reads your line as F / (m - m) Which part is under the division, and when is it 0? |  |
| shown | gravity | def pull(r): ⏎ return 1 / r**2 | shape | Python reads your line as 1 / (r ** 2) Compare your first line with the one on the page. What differs? |  |
| shown | gravity | def gravity(r): ⏎ while True: ⏎ pass | refused | This code uses something that the test area does not run. Can you write the same idea as one return line? |  |
| shown | gravity | def gravity(r): ⏎ import os ⏎ return 1 / r**2 | refused | Python reads your line as 1 / (r ** 2) Can you write the same idea as one return line? |  |

## D. The same question in English and Bengali

| same? | English question | English answer | Bengali question | Bengali answer |
|---|---|---|---|---|
| same | What is gravity? | Think of spray paint. Twice as far from the wall, the same paint covers four times the area, so each spot gets a quarter. Gravity thins out in the same way. | মহাকর্ষ কী? | রঙের স্প্রে ভাবো। দেয়াল থেকে দ্বিগুণ দূরে গেলে একই রঙ চার গুণ জায়গায় ছড়ায়, তাই প্রতি জায়গায় চার ভাগের এক ভাগ পড়ে। মহাকর্ষও এভাবেই কমে। |
| same | Why do boats float? | Put your hand in a full bowl and the water has to move aside. It pushes back with the weight of the water you moved. If that is more than your weight, you float. | নৌকা কেন ভাসে? | ভরা পাত্রে হাত দিলে পানি সরে যায়, আর সরানো পানির ওজনের সমান জোরে উপরে ঠেলে। সেই ঠেলা তোমার ওজনের বেশি হলে তুমি ভাসবে। |
| same | What is momentum? | Momentum says how hard something is to stop: mass times velocity. A slow truck and a fast ball can be equally hard to stop. | ভরবেগ কী? | কোনো কিছু থামানো কত কঠিন, সেটাই ভরবেগ: ভর × বেগ। ধীর ট্রাক আর দ্রুত বল থামানো সমান কঠিন হতে পারে। |
| same | Explain acceleration simply | Acceleration is how much the velocity changes each second. At 2 m/s², you gain 2 m/s with every second that passes. | ত্বরণ সহজ করে বোঝাও | প্রতি সেকেন্ডে বেগ কতটা বদলায়, সেটাই ত্বরণ। ২ m/s² মানে প্রতি সেকেন্ডে বেগ ২ m/s বাড়ে। |
| same | What is an antiparticle? | Every kind of particle has a partner with the same mass and the opposite charge: its antiparticle. The partner of the electron is the positron. When the two meet, they can vanish and leave light behind. A few neutral particles, such as the photon, are their own antiparticle. | প্রতিকণা কী? | প্রতিটা কণার একটা সঙ্গী আছে, যার ভর একই কিন্তু আধান উল্টো: তার প্রতিকণা। ইলেকট্রনের প্রতিকণা পজিট্রন। দুটো মিললে তারা মিলিয়ে গিয়ে আলো রেখে যেতে পারে। ফোটনের মতো কিছু নিরপেক্ষ কণা নিজেই নিজের প্রতিকণা। |
| same | Do heavy things fall first? | I have an experiment for exactly this claim. I do not give you my verdict. You test it and decide. | ভারী জিনিস কি আগে পড়ে? | ঠিক এই দাবির জন্য আমার কাছে একটা পরীক্ষা আছে। রায় আমি দেব না, পরীক্ষা করে তুমি ঠিক করবে। |
| same | I have 15 minutes | I am not using your learning record, so this is the same start for everybody. One chapter takes 15 to 20 minutes. | আমার হাতে ১৫ মিনিট আছে | তোমার শেখার রেকর্ড ব্যবহার করছি না, তাই সবার জন্য একই শুরু। একটা অধ্যায়ে ১৫ থেকে ২০ মিনিট লাগে। |
| same | What is the difference between mass and weight? | Mass: Mass tells how much matter a thing has, and how hard it is to speed it up. It is measured in kilograms and is the same on the Moon. | ভর আর ওজনের পার্থক্য কী? | ভর: কোনো জিনিসে কতটা পদার্থ আছে আর তার বেগ বদলানো কত কঠিন, ভর তার মাপ। একক কেজি। চাঁদেও একই থাকে। |

The same code, `1 / r*r`, in both languages:

| English | Bengali |
|---|---|
| Python reads your line as (1 / r) * r | পাইথন তোমার লাইনটা এভাবে পড়ে: (1 / r) * r |
| At r = 4 your code gives 1. The equation gives 0.0625. | r = 4 এ তোমার কোড দেয় 1। সূত্র দেয় 0.0625। |
| When r doubles, the right result falls to a quarter. | r দ্বিগুণ হলে সঠিক ফল চার ভাগের এক ভাগ হয়। |
| Which part of your line undoes the division? | তোমার লাইনের কোন অংশটা ভাগটাকে বাতিল করে দিচ্ছে? |

## E. The library, counted from the data that draws the pages

|  | count | detail |
|---|---|---|
| Books | 3 | Gravitation and Orbits, Newtonian Mechanics, Fluids |
| Complete chapters | 3 | The inverse square law, Projectile motion, Why things float |
| Planned chapters, names only | 8 | Kepler's laws, Escape speed, Energy of an orbit, Velocity and acceleration, Forces and Newton's laws, Energy and momentum, Pressure and depth, Flowing fluids |
| Steps in each chapter | 6 | Learn, Predict, Experiment, Code, Verify, Review |
| Equations with sliders, graph and code check | 10 | Gravity and distance, Speed of a circular orbit, Speed after constant acceleration, Distance with constant acceleration, Newton's second law, Kinetic energy, Momentum, How far a throw goes, Pressure under water, Buoyant force |
| Kinds of picture for them | 5 | orbit: 2, track: 5, throw: 1, tank: 1, float: 1 |
| Claims to test | 9 | The pull of gravity, The best angle, Heavy things sink, Heavy things fall faster, Twice the speed, A heavy satellite, A perfect circle, The golden angle, Which law fits the data? |
| Ready-made flashcards | 9 | Others are made from the student's own mistakes or written by the student. |
| Questions | 46 | expressions: 8, trigonometry: 2, vectors: 2, acceleration: 3, functions: 3, energy: 3, density: 2, gravitation: 4, evidence: 4, orbits: 2, newton: 2, velocity: 1, projectiles: 4, momentum: 1, pressure: 2, buoyancy: 3 |
| Chapter assessments | 3 | The inverse square law: 3 questions, Projectile motion: 3 questions, Why things float: 3 questions |
| Worked examples | 6 |  |
| Ideas in the list | 16 | 13 of them have no chapter |
| Teach Phi lessons | 5 | inverse-square, order, heavy-falls, heavy-sinks, satellite-mass |
| Words in Phi's list, without experiment | 59 |  |
| Things Phi may open or point at | 51 |  |

