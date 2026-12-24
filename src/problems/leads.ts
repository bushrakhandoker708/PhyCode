/** One true fact or question after a solve, leading to the next idea. Written by hand. */
export const LEADS: Record<string, string> = {
  "kinetic-energy": "Double the speed and the energy is four times as large. What does that do to the distance a car needs to stop?",
  "latest-brake": "Most of a fast car's stopping distance comes after the brakes start. How would you find the fastest stretch of a whole race?",
  "fastest-athlete": "Your loop looked at each window once, so a race ten times longer takes ten times the work, not a hundred.",
  "escape-from-earth": "Halving the gap found the speed in about 15 launches instead of thousands. Could you search for the slowest kick that clears a wall the same way?",
  "clear-the-wall": "A faster kick is always higher at the wall, which is why a search works. When two cars share a road, which pair meets first?",
  "detect-collision": "Sorting meant you only had to compare neighbours. Signals through a network of satellites need a different order: closest first.",
  "satellite-rescue": "Dijkstra settles the closest station first, the same way a ripple spreads. Water through a flooded station spreads like that too, one room at a time.",
  "flooded-station": "Each room entered the queue once, so the whole station took one pass. Planning fuel stops needs you to remember more than one best answer.",
  "fuel-planning": "far[k] kept the best reach for every number of stops at once: that is dynamic programming. Billiard balls need you to find the next event, again and again.",
  "billiard-line": "Equal masses swap their speeds, so a row of balls passes a push along like a Newton's cradle. Every problem on the list is now solved.",
};
