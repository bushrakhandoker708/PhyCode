# One launch, 512 answers

PhyCode, 1 min 59 s. What is said, and what is seen.

**00:00** You have 1,024 possible launch speeds. You can afford 10 launches. Can you guarantee that you find the slowest escape speed? The fastest one escapes. That much we know.

*A line of 1,024 speeds grows from 0.02 to 20.48 km/s. Ten dots count the launches. Two slow rockets fall back. The fastest speed escapes. Goal: the slowest speed that escapes.*

**00:12** Let’s try halfway up the list. If this one falls back, what else have we learned? Every slower launch fails too. With less energy, it turns back even sooner. One test just ruled out 512 speeds.

*A pointer moves to speed No. 512, 10.24 km/s. The camera pulls back until the whole path is in view. The rocket slows down, turns and falls back. Three slower paths fall back too. The lower half of the line is ruled out: 512 speeds with one launch. Title: One launch, 512 answers.*

**00:34** This one escapes. Should we throw it away, with the faster ones? Keep it. It might be the slowest speed that works. Only the faster ones can go.

*The line now shows No. 513 to No. 1,024. No. 768, 15.36 km/s, leaves the picture and escapes. It stays on the line as a green diamond. Only No. 769 to No. 1,024 are ruled out. 256 speeds are left.*

**00:51** Each time, we ask one question and cut the possibilities in half. Our final rocket failed. We’re out of launches. Have we lost? Actually, that failure gave us the answer. Everything slower fails. This one escapes. We’ve found the boundary. That’s binary search.

*Eight more launches, always the middle one. The line halves each time and a staircase of bars keeps the counts. The last launch, No. 559, falls back. Beside it stands No. 560, which escaped before: 11.20 km/s is the answer.*

**01:22** Watch what the code keeps. A failed speed drops out. A successful speed stays in.

*The speeds No. 513 to No. 576 as a row of cells, and a Python function. 10.88 km/s falls back: low = mid + 1. 11.20 km/s escapes: high = mid.*

**01:32** Now change one thing. Throw the successful speed away too. Your code returns No. 559. And that rocket falls back. Keep the speed that worked, and the code finds the answer.

*The code with high = mid - 1 throws No. 560 away and returns No. 559, which falls back. With high = mid it returns No. 560, which escapes.*

**01:48** Now imagine 1,000,000 speeds. How many launches would you need to guarantee an answer?

*The line grows from 1,024 to 1,000,000 speeds. How many launches? 20, 1,000 or 500,000. Your turn.*
