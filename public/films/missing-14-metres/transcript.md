# The missing 14 metres

PhyCode, 1 min 59 s. What is said, and what is seen.

**00:00** I wrote three lines of Python to stop this car. According to my calculation, it should stop right here. Fifty-four kilometres an hour.

*A silver car comes towards a concrete barrier in slow motion. A thin gold gate marks the predicted stop. The car reaches the barrier at 54 km/h and the picture stops.*

**00:09** Somewhere in my code, fourteen metres disappeared.

*The run plays backwards while the camera rises in one move. The road becomes a ruler from 0 to 60 m. Title: The missing 14 metres.*

**00:15** We have sixty metres of road. Our brakes need twenty-five metres to stop. So that leaves thirty-five. At twenty metres per second, I can wait exactly one point seven five seconds. Makes sense, right? Except there's something my code forgot.

*The last 25 m are marked for the brakes, which take away 8 m/s of speed every second. The car drives the first 35 m while a clock counts to 1.75 s. 35 m ÷ 20 m/s = 1.75 s.*

**00:31** Deciding to brake and actually slowing down are two different moments. Seven tenths of a second apart. And in that tiny gap... the car travels fourteen metres.

*The camera goes down to the car at 35 m. Two marks: Decide, and Slow down. The next 0.7 s are shown five times slower. The car still drives at 72 km/h. Seven gold pieces of 2 m light up behind it, one by one: 14 metres.*

**00:48** But why do the brakes need twenty-five metres? The car loses eight metres per second of speed every second. It stops in two and a half seconds. Its average speed is ten metres per second. And speed multiplied by time gives distance.

*The road becomes a strip at the top. The seven gold pieces come down into a graph of speed against time: 20 m/s × 0.7 s = 14 m, so the area is the distance. Then the speed falls from 20 m/s to zero in 2.5 s and the area is a triangle. Its top turns and fits into the gap: 10 × 2.5 = 25 m.*

**01:09** Let's give those missing fourteen metres back. Twenty-one metres to wait. Fourteen to react. Twenty-five to stop.

*On the road, the decision and the gold pieces move back by 14 m. 21 + 14 + 25 = 60 m. Then 21 m ÷ 20 m/s = 1.05 s.*

**01:21** My calculation found when the brakes must engage. I needed to find when to make the decision. One subtraction changes everything.

*Python: def latest_brake(v, D, a): braking = v**2 / (2 * a); brake_time = (D - braking) / v; return brake_time. The gold stretch leaves the road and becomes - 0.7 in the last line. The result changes from 1.75 s to 1.05 s. One line is added before it: if brake_time < 0.7: return -1, which means that it is too late already.*

**01:34** Same car. Same speed. Same brakes. Seven tenths of a second earlier.

*Both cars drive side by side. Before: 54 km/h at impact. After: 0 km/h at the barrier. The camera moves in on the car that stopped. Simplified simulation for learning. Real stopping distances vary.*

**01:45** Now I'll give you forty extra metres of road. But your car is travelling fifty percent faster. Have I given you more time to decide... or less?

*The road grows from 60 m to 100 m and the speed from 20 m/s to 30 m/s. Same brakes, 8 m/s². Same reaction, 0.7 s. More time, or less? Your turn.*
