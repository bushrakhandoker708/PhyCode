import { evaluate, names, parse, type Env, type Node } from "./expr.ts";

/** The equations PhyCode can explain. Each one is a single expression: the drawing, the graph, the test and the Python all come from it. */
export interface Variable {
  id: string;
  symbol: string;
  name: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  start: number;
}
export type Scene = "orbit" | "track" | "throw" | "tank" | "float";
export type ConceptId =
  | "expressions" | "functions" | "vectors" | "velocity" | "acceleration" | "newton" | "gravitation" | "orbits"
  | "trigonometry" | "projectiles" | "energy" | "momentum" | "density" | "pressure" | "buoyancy" | "evidence";

export interface Equation {
  id: string;
  title: string;
  left: string;
  result: string;
  unit: string;
  /** Name of the Python function the student writes. */
  fn: string;
  python: string;
  vars: Variable[];
  concept: ConceptId;
  keywords: string;
  about: string;
  /** What to notice when a slider moves. */
  look: string;
  assumptions: string[];
  mistakes: string[];
  example: { values: Env; story: string };
  /** Test inputs, simplest first. The first one often hides a mistake, and that is the lesson. */
  points: number[][];
  scene: Scene;
}

export const G = 6.674e-11;
export const CONSTANTS: Env = { G };

const v = (id: string, symbol: string, name: string, unit: string, min: number, max: number, step: number, start: number): Variable => ({ id, symbol, name, unit, min, max, step, start });

export const EQUATIONS: Equation[] = [
  {
    id: "gravity", title: "Gravity and distance", left: "g", result: "Pull of gravity", unit: "× pull at r = 1", fn: "gravity", python: "1 / r**2",
    vars: [v("r", "r", "Distance from the centre", "radii", 1, 4, 0.25, 2)],
    concept: "gravitation", keywords: "gravity distance inverse square planet pull newton change further away weaker",
    about: "The pull of gravity gets weaker with the square of the distance. Go twice as far from the centre and only a quarter of the pull is left.",
    look: "Move r from 1 to 2. The pull falls to a quarter, not to a half.",
    assumptions: ["The planet is a perfect ball, and you are outside it.", "Distance is measured from the centre, not from the ground.", "The pull at r = 1 is called 1, so the numbers stay simple."],
    mistakes: ["Writing 1 / r: that falls too slowly.", "Writing 1 / r*r: Python divides first, then multiplies, and the result is always 1.", "Measuring r from the surface."],
    example: { values: { r: 3 }, story: "A probe moves out to three times the distance. How much of the pull is left?" },
    points: [[1], [4], [2], [3], [1.5]], scene: "orbit",
  },
  {
    id: "attraction", title: "The force between two masses", left: "F", result: "Pull on each mass", unit: "N", fn: "attraction", python: "G * m1 * m2 / r**2",
    vars: [v("m1", "m₁", "First mass", "kg", 1e23, 1e25, 1e22, 5.97e24), v("m2", "m₂", "Second mass", "kg", 1e22, 5e24, 1e22, 7e22), v("r", "r", "Distance between the centres", "m", 2e8, 8e8, 1e6, 3.84e8)],
    concept: "gravitation", keywords: "newton law of gravitation force two masses moon earth attract pull equal opposite third law",
    about: "Every mass pulls on every other mass. The force grows with both masses and gets weaker with the square of the distance. Each of the two feels the same force.",
    look: "Make one mass much larger. Both arrows grow by the same amount, because each mass pulls the other equally hard.",
    assumptions: ["Both masses are perfect balls, or very small beside the distance.", "Distance is measured from centre to centre.", "Nothing else pulls on them."],
    mistakes: ["Thinking that the larger mass pulls harder: the two forces are equal.", "Forgetting the square of the distance.", "Putting kilometres where the equation needs metres."],
    example: { values: { m1: 5.97e24, m2: 7e22, r: 3.84e8 }, story: "The Earth and a moon of about the mass of ours. How hard do they pull on each other?" },
    points: [[5.97e24, 7e22, 3.84e8], [1e24, 1e22, 4e8], [1e25, 1e24, 2e8], [2e24, 3e23, 8e8]], scene: "orbit",
  },
  {
    id: "orbital-speed", title: "Speed of a circular orbit", left: "v", result: "Orbital speed", unit: "m/s", fn: "orbital_speed", python: "sqrt(G * M / r)",
    vars: [v("M", "M", "Mass of the planet", "kg", 1e24, 1e25, 1e22, 5.97e24), v("r", "r", "Distance from the centre", "m", 6.4e6, 4.3e7, 1e5, 6.8e6)],
    concept: "orbits", keywords: "orbit satellite speed circular orbital mechanics space station mass collapse",
    about: "A satellite stays on a circle when gravity bends its path by exactly the right amount. Farther out it moves more slowly.",
    look: "Move r outwards. The satellite slows down. Its own mass is nowhere in the equation.",
    assumptions: ["The orbit is a circle.", "The satellite is much lighter than the planet.", "No air and no other planets."],
    mistakes: ["Using the height above the ground in place of r.", "Forgetting the square root.", "Expecting a heavy satellite to need more speed."],
    example: { values: { M: 5.97e24, r: 6.8e6 }, story: "A space station circles the Earth 6,800 km from its centre. How fast does it move?" },
    points: [[5.97e24, 6.8e6], [5.97e24, 4.22e7], [1e24, 1e7], [8e24, 2e7]], scene: "orbit",
  },
  {
    id: "velocity", title: "Speed after constant acceleration", left: "v", result: "Final velocity", unit: "m/s", fn: "velocity", python: "u + a * t",
    vars: [v("u", "u", "Starting velocity", "m/s", 0, 20, 0.5, 5), v("a", "a", "Acceleration", "m/s²", -4, 4, 0.1, 2), v("t", "t", "Time", "s", 0, 10, 0.1, 3)],
    concept: "acceleration", keywords: "acceleration velocity speed time suvat motion what is acceleration",
    about: "Acceleration is how much velocity changes each second. Multiply it by the time and add the velocity you started with.",
    look: "Make a negative. The velocity falls, passes zero, and then the object moves backwards.",
    assumptions: ["The acceleration does not change.", "The motion is along one line."],
    mistakes: ["Writing (u + a) * t.", "Forgetting the starting velocity."],
    example: { values: { u: 5, a: 2, t: 3 }, story: "A bicycle moves at 5 m/s and speeds up by 2 m/s every second for 3 seconds." },
    points: [[0, 2, 1], [5, 2, 3], [10, -2, 4], [3, 1, 6]], scene: "track",
  },
  {
    id: "displacement", title: "Distance with constant acceleration", left: "s", result: "Displacement", unit: "m", fn: "displacement", python: "u * t + 1 / 2 * a * t**2",
    vars: [v("u", "u", "Starting velocity", "m/s", 0, 20, 0.5, 4), v("a", "a", "Acceleration", "m/s²", -4, 4, 0.1, 2), v("t", "t", "Time", "s", 0, 10, 0.1, 3)],
    concept: "acceleration", keywords: "displacement distance suvat s=ut+1/2at^2 kinematics motion acceleration",
    about: "The first part is how far you go at the starting velocity. The second part is the extra distance that the acceleration adds.",
    look: "Set u to 0 and double t. The distance becomes four times as large.",
    assumptions: ["The acceleration does not change.", "The motion is along one line."],
    mistakes: ["Forgetting the half.", "Squaring a * t in place of t alone.", "Adding final velocity in place of starting velocity."],
    example: { values: { u: 4, a: 2, t: 3 }, story: "A runner moves at 4 m/s and speeds up by 2 m/s every second. How far do they go in 3 seconds?" },
    points: [[4, 0, 2], [0, 2, 2], [4, 2, 3], [5, -1, 4]], scene: "track",
  },
  {
    id: "second-law", title: "Newton's second law", left: "a", result: "Acceleration", unit: "m/s²", fn: "acceleration", python: "F / m",
    vars: [v("F", "F", "Resultant force", "N", 0, 100, 1, 40), v("m", "m", "Mass", "kg", 1, 50, 1, 8)],
    concept: "newton", keywords: "force mass acceleration newton second law f=ma weight",
    about: "The same push changes the motion of a light object more than that of a heavy one.",
    look: "Double both F and m. The acceleration does not change.",
    assumptions: ["F is the total of all forces, with their directions.", "The mass stays the same."],
    mistakes: ["Using one force when several act.", "Using weight in newtons where the mass in kilograms is needed."],
    example: { values: { F: 40, m: 8 }, story: "You push an 8 kg box with a resultant force of 40 N." },
    points: [[10, 1], [40, 8], [12, 3], [90, 20]], scene: "track",
  },
  {
    id: "kinetic-energy", title: "Kinetic energy", left: "E", result: "Kinetic energy", unit: "J", fn: "kinetic_energy", python: "1 / 2 * m * v**2",
    vars: [v("m", "m", "Mass", "kg", 1, 50, 1, 4), v("v", "v", "Speed", "m/s", 0, 20, 0.5, 6)],
    concept: "energy", keywords: "kinetic energy speed mass work joule calculate",
    about: "Kinetic energy is the energy of motion. It grows with the square of the speed, so speed matters more than mass.",
    look: "Double v and the energy becomes four times as large. Double m and it only doubles.",
    assumptions: ["The speed is far below the speed of light.", "The object does not spin."],
    mistakes: ["Doubling the energy when the speed doubles.", "Forgetting the half.", "Squaring m * v together."],
    example: { values: { m: 4, v: 6 }, story: "A 4 kg ball moves at 6 m/s." },
    points: [[2, 1], [4, 6], [1, 2], [10, 3]], scene: "track",
  },
  {
    id: "momentum", title: "Momentum", left: "p", result: "Momentum", unit: "kg·m/s", fn: "momentum", python: "m * v",
    vars: [v("m", "m", "Mass", "kg", 1, 50, 1, 5), v("v", "v", "Velocity", "m/s", -20, 20, 0.5, 8)],
    concept: "momentum", keywords: "momentum collision mass velocity",
    about: "Momentum tells you how hard it is to stop something. It has a direction, so it can be negative.",
    look: "Make v negative. The momentum turns round, while the kinetic energy would not.",
    assumptions: ["The speed is far below the speed of light."],
    mistakes: ["Squaring the speed, as in kinetic energy.", "Losing the minus sign."],
    example: { values: { m: 5, v: 8 }, story: "A 5 kg trolley rolls at 8 m/s." },
    points: [[1, 1], [5, 8], [3, -2], [10, 4]], scene: "track",
  },
  {
    id: "projectile", title: "How far a throw goes", left: "R", result: "Range on flat ground", unit: "m", fn: "throw_range", python: "v**2 * sin(2 * radians(angle)) / g",
    vars: [v("v", "v", "Launch speed", "m/s", 1, 40, 0.5, 20), v("angle", "θ", "Launch angle", "°", 0, 90, 1, 45), v("g", "g", "Gravity", "m/s²", 1.6, 25, 0.1, 9.8)],
    concept: "projectiles", keywords: "projectile throw range angle 45 degrees ball launch trajectory parabola",
    about: "The throw is two motions at the same time: steady along the ground, and up and down under gravity. The angle shares the speed between them.",
    look: "Try 30° and then 60°. Both land at the same place.",
    assumptions: ["No air resistance.", "The ball lands at the height it was thrown from.", "Gravity is the same all along the path."],
    mistakes: ["Giving sin an angle in degrees. Python wants radians.", "Expecting 45° to be best from a hill. It is only best on flat ground."],
    example: { values: { v: 20, angle: 45, g: 9.8 }, story: "You throw a ball at 20 m/s, at 45°, on flat ground." },
    points: [[10, 0, 9.8], [20, 45, 9.8], [20, 30, 9.8], [12, 60, 1.6]], scene: "throw",
  },
  {
    id: "pressure", title: "Pressure under water", left: "P", result: "Extra pressure", unit: "Pa", fn: "pressure", python: "rho * g * h",
    vars: [v("rho", "ρ", "Density of the fluid", "kg/m³", 700, 1300, 10, 1000), v("g", "g", "Gravity", "m/s²", 1.6, 25, 0.1, 9.8), v("h", "h", "Depth", "m", 0, 10, 0.1, 3)],
    concept: "pressure", keywords: "pressure fluid depth water density hydrostatic dive",
    about: "The fluid above you has weight. The deeper you go, the more of it presses on you.",
    look: "Double the depth and the extra pressure doubles. The width of the tank is not in the equation.",
    assumptions: ["The fluid is still.", "Its density is the same at every depth.", "This is the extra pressure: the air above adds its own."],
    mistakes: ["Giving the depth in centimetres.", "Thinking a wider tank presses harder at the same depth."],
    example: { values: { rho: 1000, g: 9.8, h: 3 }, story: "A diver is 3 m under the surface of a pool." },
    points: [[1000, 9.8, 1], [1000, 9.8, 3], [800, 9.8, 2], [1025, 1.6, 4]], scene: "tank",
  },
  {
    id: "buoyancy", title: "Buoyant force", left: "B", result: "Upward push", unit: "N", fn: "buoyant_force", python: "rho * g * V",
    vars: [v("rho", "ρ", "Density of the fluid", "kg/m³", 700, 1300, 10, 1000), v("g", "g", "Gravity", "m/s²", 1.6, 25, 0.1, 9.8), v("V", "V", "Volume under the surface", "m³", 0, 1, 0.01, 0.5)],
    concept: "buoyancy", keywords: "buoyancy float sink archimedes upthrust density why do objects float ship",
    about: "A fluid pushes up on an object with a force equal to the weight of the fluid that the object moves out of the way.",
    look: "Only the volume under the surface counts. The mass of the object is not in the equation.",
    assumptions: ["The fluid is still.", "V is only the part under the surface."],
    mistakes: ["Using the density of the object in place of the fluid.", "Using the whole volume of an object that floats."],
    example: { values: { rho: 1000, g: 9.8, V: 0.5 }, story: "Half a cubic metre of a floating log is under water." },
    points: [[1000, 9.8, 1], [1000, 9.8, 0.5], [800, 9.8, 0.2], [1025, 1.6, 2]], scene: "float",
  },
];

export const equationById = (id: string) => EQUATIONS.find((e) => e.id === id);

const trees = new Map<string, Node>();
export function treeOf(equation: Equation): Node {
  if (!trees.has(equation.id)) trees.set(equation.id, parse(equation.python));
  return trees.get(equation.id)!;
}

export const valueOf = (equation: Equation, env: Env) => evaluate(treeOf(equation), { ...CONSTANTS, ...env });
export const envOf = (equation: Equation, point: number[]): Env => Object.fromEntries(equation.vars.map(({ id }, i) => [id, point[i]]));
export const starts = (equation: Equation): Env => Object.fromEntries(equation.vars.map(({ id, start }) => [id, start]));

export const pythonFor = (equation: Equation, body = equation.python) => `def ${equation.fn}(${equation.vars.map(({ id }) => id).join(", ")}):\n    return ${body}`;

/** Points spread over the sliders, the same every time, so a result can be repeated. */
export function spread(equation: Equation, count = 60): number[][] {
  let state = 137;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => equation.vars.map(({ min, max }) => min + (max - min) * random()));
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1e-12);

export type Found = { kind: "match"; equation: Equation } | { kind: "near"; equation: Equation; wrote: Node } | { kind: "none"; reason: string };

/**
 * Finds the supported equation that a student typed. It compares values at many points, so another spelling
 * (u*t + a*t^2/2) and another arrangement (F = ma for a = F/m) are recognised. Nothing the student types is run.
 */
export function findEquation(text: string): Found {
  const typed = text.trim();
  if (!typed) return { kind: "none", reason: "Type an equation first." };
  const sides = typed.split("=").map((side) => side.trim());
  if (sides.length > 2 || sides.some((side) => !side)) return { kind: "none", reason: "Write one equation with one equals sign, like F = ma." };
  let near: Found | null = null;
  let nearNamed = false;
  for (const equation of EQUATIONS) {
    const ids = equation.vars.map(({ id }) => id);
    const symbols = [...ids, equation.left, ...(/\bG\b/.test(equation.python) ? ["G"] : [])];
    const read = (side: string): Node | null => {
      try {
        // Books write G M m / r². Here the two masses are m1 and m2.
        return parse(equation.id === "attraction" ? side.replace(/M(?![12])/g, "m1 ").replace(/m(?![12])/g, "m2 ") : side, symbols);
      } catch {
        // The name of the result may differ. People write Ek or KE for the same energy.
        return sides.length === 2 && /^[A-Za-z]\w{0,3}$/.test(side) ? { k: "name", n: equation.left } : null;
      }
    };
    const left = sides.length === 2 ? read(sides[0]) : parse(equation.left, [equation.left]);
    const right = read(sides[sides.length - 1]);
    if (!left || !right) continue;
    const used = new Set(names(left).concat(names(right)));
    if (!ids.every((id) => used.has(id)) || !used.has(equation.left)) continue;
    const holds = (nudge: number) =>
      [...equation.points, ...spread(equation, 12)].every((point) => {
        const env = envOf(equation, point);
        const all = { ...CONSTANTS, ...env, [equation.left]: valueOf(equation, env) * nudge };
        return close(evaluate(left, all), evaluate(right, all));
      });
    try {
      // It must be true for the real result, and false for a wrong one. That refuses F = F.
      if (holds(1) && !holds(1.01)) return { kind: "match", equation };
      // Of two possible equations, the one with the same letter for its result is more likely.
      const named = sides.includes(equation.left);
      if (!near || (named && !nearNamed)) [near, nearNamed] = [{ kind: "near", equation, wrote: right }, named];
    } catch {} // Not a value everywhere, so not this equation.
  }
  return near ?? { kind: "none", reason: "PhyCode does not know this equation yet. It can only explain the ones in the list below." };
}
