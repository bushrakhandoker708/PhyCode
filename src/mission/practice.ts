/**
 * What Phi can do with a mission mistake besides the first question: explain it another way when the student asks,
 * and turn it into a practice card in a different physical setting for the review schedule.
 * Every text is written by hand for one finding of the checker in escape.ts. Nothing here is generated.
 */
export interface Ways {
  /** Fewer ideas at once, everyday words. */
  simple: string;
  /** The mathematics behind it. */
  deeper: string;
  /** For a student who understands the physics but not the code. */
  code: string;
  /** For a student who understands the code but not the physics. */
  physics: string;
  /** Another reading of the same run, for a student who says the diagnosis is wrong. */
  other: string;
}
export interface Practice {
  front: string;
  back: string;
}

const PHYSICS_BASE =
  "A rocket escapes when its kinetic energy is at least the energy needed to climb out of the planet's gravity: ½mv² ≥ GMm/R. The mass m cancels, so there is one speed, √(2GM/R), and every faster launch escapes too.";

export const WAYS: Record<string, Ways> = {
  "slow-search": {
    simple: "Your answer is right. You only tested more speeds than needed. Each test can throw away half of the speeds that are left.",
    deeper: "Halving a gap of width W until it is below ε takes ⌈log₂(W/ε)⌉ tests. From 1 to 20 km/s at ε = 0.001 that is 15 tests. Stepping by ε takes up to W/ε = 19,000.",
    code: "Instead of a loop that adds a small step to the speed, keep low and high. Test mid = (low + high) / 2, then move low or high to mid, and repeat.",
    physics: "Escaping only gets easier as the speed grows. So if 12 km/s escapes, 15 km/s will too, and you never need to test it.",
    other: "If you meant to scan on purpose, that is correct but slow. The mission asks for the fewest simulations, which halving gives.",
  },
  "wrong-way": {
    simple: "When a speed escapes, the answer is that speed or slower. Your code moved the wrong end of the gap.",
    deeper: "Keep the invariant: escapes(low) is False and escapes(high) is True. A test at mid must keep it, so a True result replaces high and a False result replaces low.",
    code: "Look at the line after `if escapes(mid):`. That branch should set `high = mid`. The other branch sets `low = mid`.",
    physics: "Escaping at mid means mid is fast enough. The slowest escaping speed cannot be above mid, so the top of the gap comes down.",
    other: "If the planet's answer could change back from escape to fail as the speed grows, the rule would differ. Here it never does, so the gap must shrink toward the threshold.",
  },
  "returns-failing-speed": {
    simple: "You returned the speed just below the answer. That speed falls back. Return the one that escapes.",
    deeper: "At the end low < v* ≤ high with high − low < ε. Only high is guaranteed to escape, so high is the answer within ε.",
    code: "At the end of the loop, `return high`, not `low` or `mid`.",
    physics: "A launch even slightly below the escape speed comes back down, however close it is. The question asks for a launch that never returns.",
    other: "If you returned the middle on purpose, it may be either side of the threshold. Only high is known to escape.",
  },
  "wrong-speed": {
    simple: "The speed your function returned falls back. Check which variable holds a speed that escaped.",
    deeper: "Track which values have been tested and with what result. The answer must be a value for which escapes() returned True.",
    code: "Print or follow low and high through one pass. The returned value should be the variable you set when escapes(mid) was True.",
    physics: PHYSICS_BASE,
    other: "If the planet's numbers were mixed up, a speed could be right for another planet. Each case uses its own planet.",
  },
  "no-search": {
    simple: "Your function returned without calling escapes(). Without testing, it cannot know the answer.",
    deeper: "The search learns only through escapes(v). With zero calls, the returned value is a guess, so most planets get it wrong.",
    code: "Inside a loop, call `escapes(mid)` and use its True or False to move low or high.",
    physics: "Each planet has its own escape speed, from √(2GM/R). The code must find it by experiment, not assume one number.",
    other: "If you computed the formula directly, the mission still asks for the experiment, because the planet with air has no simple formula.",
  },
  "first-success": {
    simple: "The first speed that escapes is not always the slowest one. Keep searching below it.",
    deeper: "Stopping at the first True gives some v with escapes(v), not the minimum. Only narrowing until high − low < ε bounds the error.",
    code: "Do not `return` inside `if escapes(mid):`. Set `high = mid` and let the loop continue.",
    physics: "Many speeds escape. The question asks for the slowest, because it needs the least fuel.",
    other: "If you wanted any escaping speed, that is a different question. This mission wants the least fuel.",
  },
  "stops-early": {
    simple: "The search stopped while the gap was still wider than allowed. Keep going until it is narrower than epsilon.",
    deeper: "Each test halves the gap. Stop when high − low < ε, not after a fixed count. Then |high − v*| < ε.",
    code: "Use `while high - low > epsilon:` as the loop condition, instead of a fixed number of steps.",
    physics: "Epsilon is how precise the answer must be, in km/s. A wider gap means the answer could be off by more than that.",
    other: "If your stopping rule used a different tolerance, check it uses the epsilon the function was given.",
  },
  "never-stops": {
    simple: "The loop never ends, so the gap is not getting smaller. Each pass must move low or high to mid.",
    deeper: "If neither low nor high changes, high − low stays the same and the condition `high − low > ε` stays True forever.",
    code: "Check that both branches assign mid to low or high, and that mid is recomputed inside the loop.",
    physics: "Every test teaches you which half holds the answer. A search that learns nothing new each time never finishes.",
    other: "A loop can also run forever if epsilon is 0 or negative. The cases here all use a positive epsilon.",
  },
};

const GENERIC: Ways = {
  simple: "Python stopped before it could give an answer. Look at the line it names.",
  deeper: "Read the error type first: a NameError is a name that has no value yet, a TypeError mixes kinds of values.",
  code: "Follow one pass of the loop with low = 1, high = 20 and write each value down.",
  physics: PHYSICS_BASE,
  other: "If the line looks right, check the line just before it.",
};
export const waysFor = (finding: string) => WAYS[finding] ?? GENERIC;

/** A matching exercise in a new setting, so the review checks the idea, not the memory of one mission. */
export const PRACTICE: Record<string, Practice[]> = {
  "slow-search": [
    { front: "A bridge cable snaps at some load between 0 and 64 tonnes. Each test destroys a cable. How many tests does halving need to find the breaking load to within 1 tonne?", back: "6, because 64 → 32 → 16 → 8 → 4 → 2 → 1. Testing every tonne could need 64." },
    { front: "Why can halving find the threshold with so few tests?", back: "Each test rules out half of what is left, because the result changes only once as the value grows." },
  ],
  "wrong-way": [
    { front: "A heater warms a room past 20 °C from some power upward. 500 W is enough. Which end of the search moves?", back: "The top: high = 500 W. The smallest power that is enough is 500 W or less." },
  ],
  "returns-failing-speed": [
    { front: "A search ends with low = 11.185 km/s (falls back) and high = 11.187 km/s (escapes). Which is the answer, and why?", back: "11.187 km/s, high. It is the only one known to escape. low falls back, however close it is." },
  ],
  "wrong-speed": [
    { front: "Your search tested 12 (escapes), 10 (falls back) and 11 (falls back). Which values could be the answer?", back: "Only speeds above 11 and up to 12. Of the tested ones, only 12 escapes, so 12 is safe to return." },
  ],
  "no-search": [
    { front: "Escape speed is √(2GM/R). Why can't one number serve every planet?", back: "It depends on the planet's mass M and radius R. Each planet needs its own search or its own formula." },
  ],
  "first-success": [
    { front: "A ball breaks when dropped from 3 m or higher. Your search finds that 6 m breaks it. Is 6 m the answer?", back: "No. It shows the answer is 6 m or lower. Keep searching between the last safe height and 6 m." },
  ],
  "stops-early": [
    { front: "You need a melting point to within 0.1 °C. Your gap is 25.0 to 25.3 °C. Can you stop?", back: "No. The gap is 0.3 °C, wider than 0.1. Two more halvings bring it to 0.075 °C." },
  ],
  "never-stops": [
    { front: "A loop runs `while high - low > eps:` but only changes low when a test fails. What happens if every test succeeds?", back: "high never changes and low never changes, so the loop runs forever. Both branches must move an end." },
  ],
};
export const practiceFor = (finding: string) => PRACTICE[finding] ?? [];

/** The next challenge to suggest after the mission, chosen from what the student actually did. */
export function nextChallenge(findings: string[], transferSolved: boolean, efficient: boolean): { href: string; title: string; why: string } {
  if (findings.includes("stops-early") || findings.includes("never-stops"))
    return { href: "/pilot#fluid", title: "The lightest fluid that holds it up", why: "It practises where a search must stop, in a list instead of a range." };
  if (!transferSolved) return { href: "/mission/escape-from-earth", title: "Vela, the planet with air", why: "The last stage is still open. Solve it without help." };
  if (!efficient) return { href: "/pilot#fluid", title: "The lightest fluid that holds it up", why: "Your answers were right. This one rewards using as few tests as halving allows." };
  return { href: "/experiment/gravity", title: "The gravity experiment", why: "You solved both planets efficiently. See why the inverse square law makes escape speed depend on M and R." };
}
