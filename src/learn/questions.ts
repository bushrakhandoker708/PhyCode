import type { ConceptId } from "./equations.ts";
import type { RuleId } from "./diagnose.ts";

/** Written questions. Each one uses other numbers or another situation than the lesson, so a copied answer does not help. */
export interface Question {
  id: string;
  concept: ConceptId;
  text: string;
  code?: string;
  options: string[];
  right: number;
  why: string;
}

const q = (id: string, concept: ConceptId, text: string, options: string[], right: number, why: string, code?: string): Question => ({ id, concept, text, options, right, why, code });

export const QUESTIONS: Question[] = [
  q("order-1", "expressions", "What does Python give?", ["2", "8", "0.5"], 1, "Python works from the left: 12 / 3 is 4, then 4 * 2 is 8.", "12 / 3 * 2"),
  q("order-2", "expressions", "You want the mass M divided by the whole of 4πr³/3. Which line is right?", ["M / 4 * pi * r**3 / 3", "M / (4 * pi * r**3 / 3)", "(M / 4) * pi * r**3 / 3"], 1, "Everything that belongs under the fraction line needs one pair of brackets. In the other two lines only the 4 is under it."),
  q("order-3", "expressions", "A student wants the mean of a and b. What does this line give for a = 4 and b = 6?", ["5", "7", "10"], 1, "Division comes before addition: 6 / 2 is 3, then 4 + 3 is 7. The mean needs (a + b) / 2.", "a + b / 2"),
  q("caret-1", "expressions", "Which line squares the speed in Python?", ["v ^ 2", "v ** 2", "v * 2"], 1, "Two stars make a power. v * 2 only doubles it, and ^ is an operation on bits."),
  q("caret-2", "expressions", "What does Python give? Remember what ^ really does with whole numbers.", ["25", "7", "10"], 1, "^ compares the bits. 5 is 101 and 2 is 010, so the result is 111, which is 7. The square would be 5 ** 2.", "5 ^ 2"),
  q("degrees-1", "trigonometry", "You want the cosine of 60 degrees. Which line gives 0.5?", ["cos(60)", "cos(radians(60))", "radians(cos(60))"], 1, "Python measures angles in radians, so the angle must be changed before cos uses it."),
  q("degrees-2", "trigonometry", "About how many radians are 90 degrees?", ["1.57", "3.14", "90"], 0, "180 degrees are π, about 3.14. Half of that is 1.57."),
  q("floor-1", "expressions", "What does Python give?", ["3.5", "3", "4"], 1, "Two slashes round the answer down to a whole number. One slash gives 3.5.", "7 // 2"),
  q("floor-2", "expressions", "A car goes 250 m in 20 s. Which line gives 12.5 m/s?", ["250 // 20", "250 / 20", "250 % 20"], 1, "// throws the half away, and % gives only the remainder."),
  q("sign-1", "vectors", "Up is positive. A stone falls at 6 m/s. What is its velocity?", ["6 m/s", "−6 m/s", "0 m/s"], 1, "The speed is 6 m/s. The velocity also says where it goes, and down is negative here."),
  q("sign-2", "acceleration", "A car moves forwards and brakes. Forwards is positive. Which sign has its acceleration?", ["Positive", "Negative", "Zero"], 1, "The velocity is getting smaller, so the change each second is negative."),
  q("return-1", "functions", "What does this function give back for m = 2 and v = 3?", ["6", "Nothing", "5"], 1, "The value is calculated, but there is no return, so Python gives back None.", "def momentum(m, v):\n    m * v"),
  q("return-2", "functions", "Python says: name 'R' is not defined. What is the most likely reason?", ["R is too large", "The input is called r", "R needs a return"], 1, "Capital and small letters are different names in Python."),
  q("zero-1", "expressions", "For which r does this line stop with a division by zero?", ["r = 0", "r = 2", "r = 4"], 1, "At r = 2 the bracket is 2 − 2 = 0.", "1 / (r - 2)"),
  q("scale-1", "energy", "A kinetic energy comes out 1000 times too small. Which mistake explains that?", ["The speed was doubled", "The energy was read in kJ as if it were J", "The half is missing"], 1, "A factor of exactly 1000 points to a unit. A missing half would give a factor of 2."),
  q("scale-2", "density", "A block has a mass of 500 g and a volume of 0.001 m³. What is its density in kg/m³?", ["500,000", "500", "0.5"], 1, "500 g are 0.5 kg. 0.5 / 0.001 is 500."),
  q("power-1", "gravitation", "A light gets weaker with the square of the distance, as gravity does. You move 3 times as far away. How much light is left?", ["1/3", "1/6", "1/9"], 2, "3 times the distance means 3² = 9 times less."),
  q("power-2", "energy", "A car goes from 30 to 90 km/h. What happens to its kinetic energy?", ["3 times as much", "6 times as much", "9 times as much"], 2, "Energy follows the square of the speed, and 3² is 9. The mass and the units do not matter for the ratio."),
  q("unused-1", "functions", "This should depend on t. What does it return for every t?", ["0", "5", "5t"], 1, "t / t is always 1, so t cancels out and 5 is left.", "5 * t / t"),
  q("unused-2", "evidence", "A model gives the same result for every input. Which test would show that soonest?", ["Run it twice with the same input", "Run it with two different inputs", "Read the comments"], 1, "The same input tells you nothing about how the result changes."),

  q("gravity-1", "gravitation", "A probe feels a pull of 8 N at distance d. What is the pull at 2d?", ["4 N", "2 N", "1 N"], 1, "Twice as far is a quarter of the pull: 8 / 4 = 2 N."),
  q("gravity-2", "gravitation", "The pull on a satellite fell to 1/16. How much farther away did it go?", ["4 times as far", "8 times as far", "16 times as far"], 0, "The distance is squared, and 4² is 16."),
  q("gravity-3", "gravitation", "The Earth's radius is about 6,400 km. You go up 6,400 km from the ground. How much of the pull is left?", ["None", "A half", "A quarter"], 2, "Distance counts from the centre. You are now 2 radii away, not 1, so a quarter is left."),
  q("gravity-4", "evidence", "Two models of gravity agree at r = 1. What do you know?", ["Both are right", "Both are wrong", "Nothing yet about other distances"], 2, "One point cannot tell two curves apart when both go through it. Test another distance."),
  q("orbit-1", "orbits", "A satellite is replaced by one that is twice as heavy, at the same height. How must the speed change?", ["Twice as fast", "Half as fast", "Not at all"], 2, "The mass of the satellite is not in v = √(GM/r). Gravity pulls harder, and the satellite is harder to move by the same factor."),
  q("orbit-2", "orbits", "A satellite moves to a circle 4 times as far from the centre. Its speed becomes", ["4 times as large", "a half", "a quarter"], 1, "Speed follows one over the square root of the distance: 1/√4 is 1/2."),
  q("newton-1", "newton", "A box is pushed with 30 N, and friction pulls back with 10 N. The box has 5 kg. What is its acceleration?", ["6 m/s²", "4 m/s²", "8 m/s²"], 1, "The resultant force is 20 N, and 20 / 5 is 4."),
  q("newton-2", "newton", "On the Moon, what is different for a 2 kg hammer?", ["Its mass", "Its weight", "Both"], 1, "Mass is how much there is. Weight is the pull on it, and the Moon pulls less."),
  q("accel-1", "acceleration", "A train starts from rest and reaches 12 m/s in 4 s. What is its acceleration?", ["3 m/s²", "48 m/s²", "8 m/s²"], 0, "It gains 12 m/s in 4 s, so 3 m/s every second."),
  q("accel-2", "acceleration", "From rest, an object goes 5 m in the first second at constant acceleration. How far is it after 2 seconds?", ["10 m", "20 m", "25 m"], 1, "The distance follows the square of the time: 2² × 5 m."),
  q("velocity-1", "velocity", "A walker goes 30 m east in 10 s, and 30 m back in 10 s. What is the mean velocity over the whole time?", ["3 m/s", "0 m/s", "6 m/s"], 1, "The walker ends where they started, so the displacement is 0. The mean speed is 3 m/s."),
  q("vectors-1", "vectors", "One force of 3 N points east, and one of 4 N points north. How large is the sum?", ["7 N", "5 N", "1 N"], 1, "They are at right angles: √(3² + 4²) = 5."),
  q("throw-1", "projectiles", "On flat ground, one ball is thrown at 20° and one at 70°, at the same speed. Which lands farther away?", ["The one at 20°", "The one at 70°", "Both land at the same distance"], 2, "The two angles add up to 90°, so sin(2θ) is the same for both."),
  q("throw-2", "projectiles", "You throw a ball from a cliff. Compared with flat ground, the best angle is", ["lower than 45°", "exactly 45°", "higher than 45°"], 0, "From a height the ball has extra time in the air, so it pays to give more speed to the sideways motion."),
  q("throw-3", "projectiles", "One ball is dropped, and another is thrown level from the same height at the same time. No air. Which lands first?", ["The dropped one", "The thrown one", "Both at the same time"], 2, "The sideways motion does not change the fall."),
  q("throw-4", "projectiles", "On flat ground you throw twice at 45°. The second throw is twice as fast. How far does it go?", ["Twice as far", "4 times as far", "8 times as far"], 1, "The range follows the square of the speed, and 2² is 4. The ball is twice as fast along the ground and also twice as long in the air."),
  q("brake-1", "acceleration", "A car brakes from 20 m/s and needs 25 m to stop. With the same brakes, how far does it need from 40 m/s?", ["50 m", "100 m", "75 m"], 1, "Braking distance is v² / (2a). Twice the speed gives 2² = 4 times the distance: 4 × 25 = 100 m."),
  q("energy-1", "energy", "Which has more kinetic energy?", ["A 2 kg ball at 3 m/s", "A 1 kg ball at 6 m/s", "They are equal"], 1, "½ · 2 · 9 = 9 J, and ½ · 1 · 36 = 18 J."),
  q("momentum-1", "momentum", "A 2 kg ball moves at 3 m/s and another at −3 m/s. What is their total momentum?", ["12 kg·m/s", "6 kg·m/s", "0"], 2, "The directions are opposite, so +6 and −6 cancel."),
  q("density-1", "density", "You cut a block of wood into two equal parts. The density of one part is", ["half as large", "the same", "twice as large"], 1, "Half the mass in half the volume is the same density."),
  q("pressure-1", "pressure", "A narrow pipe and a wide pool are both filled to 2 m. Where is the pressure at the bottom larger?", ["In the pipe", "In the pool", "It is the same"], 2, "The width is not in P = ρgh. Only the depth, the fluid and gravity matter."),
  q("pressure-2", "pressure", "The extra pressure at 4 m under water is about 39 kPa. At 12 m it is about", ["39 kPa", "118 kPa", "353 kPa"], 1, "Three times as deep is three times the extra pressure."),
  q("float-1", "buoyancy", "A block of density 800 kg/m³ floats in water of 1000 kg/m³. How much of it is under the surface?", ["20%", "80%", "100%"], 1, "The part under water is 800 / 1000. Water of that volume weighs as much as the whole block."),
  q("float-2", "buoyancy", "A steel ship floats, and a steel nail sinks. Why?", ["The ship is heavier", "The ship holds a lot of air, so its mean density is lower than that of water", "Steel in ships is lighter"], 1, "What counts is the mass divided by the whole volume, and most of the ship's volume is air."),
  q("float-3", "buoyancy", "A ball is held 1 m under water and then 3 m under water. The buoyant force", ["is three times as large", "stays the same", "becomes zero"], 1, "Pressure grows with depth, but the difference between the top and the bottom of the ball does not."),
  q("golden-1", "evidence", "A robot turns 0.02° too far at every step. How far off is its direction after 500 steps?", ["0.02°", "1°", "10°"], 2, "The small error is added each time: 500 × 0.02° = 10°."),
  q("evidence-1", "evidence", "Two models predict 20.1 °C and 20.4 °C. Your thermometer is right to ±1 °C and shows 20.3 °C. Which model is right?", ["The first", "The second", "This measurement cannot tell"], 2, "Both predictions lie within 1 °C of the reading. You need a better thermometer, or a situation where the models differ more."),
];

export const questionById = (id: string) => QUESTIONS.find((item) => item.id === id);
export const questionsOn = (concept: ConceptId) => QUESTIONS.filter((item) => item.concept === concept);

/** After a mistake: new questions about the same idea. */
export const AFTER: Record<RuleId, string[]> = {
  caret: ["caret-1", "caret-2"],
  order: ["order-1", "order-2", "order-3"],
  degrees: ["degrees-1", "degrees-2"],
  floor: ["floor-1", "floor-2"],
  sign: ["sign-1", "sign-2"],
  swap: ["sign-1", "sign-2"],
  unused: ["unused-1", "unused-2"],
  scale: ["scale-1", "scale-2"],
  power: ["power-1", "power-2"],
  unknown: ["gravity-4", "unused-2"],
  syntax: ["order-2", "caret-1"],
  name: ["return-2", "return-1"],
  zero: ["zero-1", "order-2"],
  "missing-return": ["return-1", "return-2"],
  shape: ["return-2", "return-1"],
  refused: ["return-1", "return-2"],
  slow: ["return-1", "unused-2"],
};
