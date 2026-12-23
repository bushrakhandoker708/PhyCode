import type { ConceptId } from "./equations.ts";

/** Every chapter has the same six steps, so a student always knows what comes next. One page draws all chapters. */
export const STEPS = [
  { id: "learn", name: "Learn", next: "Make a prediction" },
  { id: "predict", name: "Predict", next: "Test my prediction" },
  { id: "experiment", name: "Experiment", next: "Write it in Python" },
  { id: "code", name: "Code", next: "Check an AI answer" },
  { id: "verify", name: "Verify", next: "Show what I know" },
  { id: "review", name: "Review", next: "Finish the chapter" },
] as const;
export type StepId = (typeof STEPS)[number]["id"];

export interface Chapter {
  id: string;
  title: string;
  question: string;
  concept: ConceptId;
  goals: string[];
  needs: ConceptId[];
  minutes: number;
  /** Short sections. `maths` lines are Python expressions and are drawn as equations. */
  sections: { title: string; text: string[]; maths?: { left?: string; right: string; note?: string }[] }[];
  equation: string;
  examples: { title: string; given: string; steps: string[]; answer: string }[];
  misconceptions: { wrong: string; right: string }[];
  predict: { text: string; options: string[]; right: number; why: string };
  experiment: { task: string; goal: { text: string; done: (values: Record<string, number>) => boolean }[]; found: string };
  code: { intro: string; start: string };
  claim: string;
  /** Answered alone, without hints. Not used anywhere earlier in the chapter. */
  assessment: string[];
  cards: { front: string; back: string }[];
  summary: string[];
  references: { name: string; href: string }[];
  keywords: string;
}
export interface Book {
  id: string;
  title: string;
  about: string;
  chapters: Chapter[];
  /** Not written yet. Shown as plain text, never as a link. */
  planned: string[];
}

const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;
const openstax = (name: string, path: string) => ({ name: `OpenStax, University Physics Volume 1, ${name}`, href: `https://openstax.org/books/university-physics-volume-1/pages/${path}` });

export const BOOKS: Book[] = [
  {
    id: "gravitation", title: "Gravitation and Orbits", about: "One law for a falling apple and a moving moon.",
    planned: ["Kepler's laws", "Escape speed", "Energy of an orbit"],
    chapters: [
      {
        id: "inverse-square", title: "The inverse square law", question: "You go twice as far from a planet. How much of its pull is left?", concept: "gravitation", minutes: 25,
        keywords: "gravity distance inverse square newton change weaker further away orbit collapse",
        goals: ["Say how the pull of gravity changes with distance", "Write the law in Python without a bracket mistake", "Find a test that shows when a model of gravity is wrong"],
        needs: ["newton", "expressions"],
        equation: "gravity",
        sections: [
          { title: "Why the pull spreads out", text: ["Think of the light from a small lamp. At twice the distance, the same light has to cover a sphere with four times the area. Each square metre gets only a quarter.", "Gravity changes with distance in the same way. That is why the distance is squared."], maths: [{ left: "A", right: "4 * pi * r**2", note: "The area of a sphere grows with the square of its radius." }] },
          { title: "The law", text: ["Newton's law gives the force between two masses. To find the acceleration of the small mass, divide the force by that mass. It cancels out, so everything falls in the same way.", "Here we measure distance in radii of the planet, and call the pull at its surface 1. Then only the distance is left."], maths: [{ left: "F", right: "G * M * m / r**2", note: "G is a constant of nature, M the planet, m the small mass." }, { left: "g", right: "G * M / r**2", note: "Divide both sides by m." }, { left: "g", right: "1 / r**2", note: "With the pull at r = 1 as the unit." }] },
          { title: "What r means", text: ["r is the distance from the centre of the planet, not from the ground. On the ground you are already one radius away."] },
        ],
        examples: [
          { title: "A space station", given: "A station orbits 400 km above the ground. The Earth's radius is 6,400 km. How strong is gravity there, compared with the ground?", steps: ["Distance from the centre: 6,400 + 400 = 6,800 km.", "In radii: 6,800 / 6,400 = 1.0625.", "1 / 1.0625² = 0.886."], answer: "About 89% of the pull on the ground. Astronauts float because they are falling all the time, not because gravity is gone." },
          { title: "The Moon", given: "The Moon is about 60 Earth radii away. How much does the Earth pull on each kilogram there?", steps: ["1 / 60² = 1 / 3,600.", "9.8 / 3,600 = 0.0027 m/s²."], answer: "0.0027 m/s². Newton compared this number with the Moon's motion, and they matched." },
        ],
        misconceptions: [
          { wrong: "Twice the distance means half the pull.", right: "Twice the distance means a quarter of the pull, because the distance is squared." },
          { wrong: "There is no gravity in orbit.", right: "At the height of a space station almost 90% of the pull is left. It is what keeps the station on its circle." },
        ],
        predict: { text: "You move from r = 1 to r = 2. How much of the pull is left?", options: ["All of it", "A half", "A quarter", "An eighth"], right: 2, why: "The distance is squared: 1 / 2² is a quarter." },
        experiment: { task: "Move the probe and read the pull. Visit each of these distances.", goal: [{ text: "r = 1", done: ({ r }) => near(r, 1, 0.01) }, { text: "r = 2", done: ({ r }) => near(r, 2, 0.01) }, { text: "r = 4", done: ({ r }) => near(r, 4, 0.01) }], found: "1, then 0.25, then 0.0625. Each time the distance doubles, a quarter is left." },
        code: { intro: "A student wrote this function. It runs without an error. Is the physics right? Test it, then repair it.", start: "def gravity(r):\n    return 1 / r*r" },
        claim: "inverse-square", assessment: ["gravity-2", "gravity-3", "gravity-4"],
        cards: [
          { front: "The distance to a planet becomes 3 times as large. What happens to its pull?", back: "It falls to 1/9, because the distance is squared." },
          { front: "Write 1/r² in Python in two different ways.", back: "1 / r**2 and 1 / (r * r). Not 1 / r*r: that is always 1." },
          { front: "From where do you measure r?", back: "From the centre of the planet, not from its surface." },
        ],
        summary: ["The pull follows one over the square of the distance.", "r starts at the centre.", "In Python the square under the line needs ** or brackets.", "Two models can agree at one distance and differ at all others."],
        references: [openstax("13.1 Newton's Law of Universal Gravitation", "13-1-newtons-law-of-universal-gravitation"), openstax("13.2 Gravitation Near Earth's Surface", "13-2-gravitation-near-earths-surface")],
      },
    ],
  },
  {
    id: "mechanics", title: "Newtonian Mechanics", about: "How things move, and what makes them change.",
    planned: ["Velocity and acceleration", "Forces and Newton's laws", "Energy and momentum"],
    chapters: [
      {
        id: "projectiles", title: "Projectile motion", question: "At what angle does a ball fly farthest?", concept: "projectiles", minutes: 25,
        keywords: "projectile throw range angle 45 parabola ball launch",
        goals: ["Split a throw into two separate motions", "Predict how angle and speed change the range", "Use angles correctly in Python"],
        needs: ["acceleration", "trigonometry"],
        equation: "projectile",
        sections: [
          { title: "Two motions at once", text: ["Nothing pushes the ball sideways after it leaves your hand. So it moves along the ground at a steady speed.", "Gravity pulls only downwards. So the upward speed gets smaller, becomes zero at the top, and then grows downwards."], maths: [{ left: "x", right: "v * cos(angle) * t", note: "Sideways: steady." }, { left: "y", right: "v * sin(angle) * t - 1 / 2 * g * t**2", note: "Up and down: gravity changes it." }] },
          { title: "Where it lands", text: ["On flat ground it lands when y is 0 again. Solve the second line for the time, and put that time into the first line."], maths: [{ left: "t", right: "2 * v * sin(angle) / g", note: "Time in the air." }, { left: "R", right: "2 * v**2 * sin(angle) * cos(angle) / g", note: "Put the time into x." }, { left: "R", right: "v**2 * sin(2 * angle) / g", note: "Because 2 sin θ cos θ is the same as sin 2θ." }] },
          { title: "Why 45° on flat ground", text: ["A low throw is fast along the ground but lands soon. A high throw stays up long but goes mostly upwards. The sine of 2θ is largest when 2θ is 90°, so θ is 45°.", "This is true only when the ball lands at the height where it started."] },
        ],
        examples: [
          { title: "A flat throw", given: "A ball is thrown at 20 m/s at 45°, with g = 9.8 m/s².", steps: ["20² = 400.", "sin(90°) = 1.", "400 / 9.8 = 40.8."], answer: "40.8 m." },
          { title: "Two angles, one place", given: "The same ball is thrown at 30° and at 60°.", steps: ["sin(60°) = 0.866.", "sin(120°) = 0.866.", "400 × 0.866 / 9.8 = 35.3."], answer: "35.3 m in both cases. The high throw takes longer to get there." },
        ],
        misconceptions: [
          { wrong: "The ball needs a force to keep moving forwards.", right: "Without air nothing pushes or stops it sideways, so its sideways speed stays the same." },
          { wrong: "45° is always the best angle.", right: "Only on flat ground. From a hill the best angle is lower." },
        ],
        predict: { text: "You throw at 30°, then at 60° with the same speed. Which lands farther away?", options: ["The one at 30°", "The one at 60°", "Both at the same place"], right: 2, why: "sin(60°) and sin(120°) are equal. The angles 30° and 60° add up to 90°." },
        experiment: { task: "Keep the speed at 20 m/s. Throw at each of these angles and compare where the ball lands.", goal: [{ text: "30°", done: ({ angle, v }) => near(angle, 30, 0.5) && near(v, 20, 0.1) }, { text: "45°", done: ({ angle, v }) => near(angle, 45, 0.5) && near(v, 20, 0.1) }, { text: "60°", done: ({ angle, v }) => near(angle, 60, 0.5) && near(v, 20, 0.1) }], found: "35.3 m, 40.8 m and 35.3 m. Angles at the same distance from 45° land at the same place." },
        code: { intro: "This function runs. Its formula looks exactly like the one in the book. Test it at 45°.", start: "def throw_range(v, angle, g):\n    return v**2 * sin(2 * angle) / g" },
        claim: "best-angle", assessment: ["throw-1", "throw-3", "throw-4"],
        cards: [
          { front: "Two throws have the same speed and land at the same place on flat ground. How are their angles related?", back: "They add up to 90°, like 30° and 60°." },
          { front: "Why does sin(45) in Python not give 0.707?", back: "Python reads 45 radians. Write sin(radians(45))." },
          { front: "When is 45° not the best angle?", back: "When the ball lands lower or higher than it started, or when there is air resistance." },
        ],
        summary: ["A throw is a steady motion sideways and a fall at the same time.", "On flat ground the range is largest at 45°.", "From a height the best angle is lower.", "Python's sin wants radians."],
        references: [openstax("4.3 Projectile Motion", "4-3-projectile-motion")],
      },
    ],
  },
  {
    id: "fluids", title: "Fluids", about: "Why ships float and ears hurt in deep water.",
    planned: ["Pressure and depth", "Flowing fluids"],
    chapters: [
      {
        id: "buoyancy", title: "Why things float", question: "A heavy ship floats, and a small nail sinks. Why?", concept: "buoyancy", minutes: 20,
        keywords: "float sink buoyancy archimedes density ship upthrust why do objects float",
        goals: ["Explain where the upward push comes from", "Predict whether an object floats, and how deep it lies", "Choose the right density in the equation"],
        needs: ["density", "pressure"],
        equation: "buoyancy",
        sections: [
          { title: "Pressure pushes up", text: ["Pressure grows with depth. The water presses harder on the bottom of an object than on its top, so there is a push upwards.", "The difference depends only on the height and the area of the part under water: on its volume."], maths: [{ left: "P", right: "rho * g * h", note: "ρ is the density of the fluid." }, { left: "B", right: "rho * g * h * A", note: "Pressure difference times area A, for a block of height h." }, { left: "B", right: "rho * g * V", note: "Height times area is the volume V under the surface." }] },
          { title: "Float or sink", text: ["The weight pulls down and the buoyant force pushes up. When the whole object is under water and the weight is still larger, it sinks.", "Both forces contain g and the volume. They cancel, and only the two densities are left to compare."], maths: [{ left: "W", right: "d * g * V", note: "The weight, with d for the density of the object." }] },
          { title: "How deep it lies", text: ["A floating object goes down until the water it moves away weighs as much as the object itself. So the part under water is the density of the object divided by the density of the fluid."], maths: [{ left: "f", right: "d / rho", note: "f is the part of the volume that is under the surface." }] },
        ],
        examples: [
          { title: "A log", given: "A log has a mass of 600 kg and a volume of 1 m³. Does it float in water?", steps: ["Density: 600 / 1 = 600 kg/m³.", "600 is less than 1000, so it floats.", "Part under water: 600 / 1000 = 0.6."], answer: "It floats with 60% of its volume under the surface." },
          { title: "A steel ball", given: "A steel ball has a mass of 1 kg. Steel has a density of 7,800 kg/m³.", steps: ["Volume: 1 / 7,800 = 0.000128 m³.", "Buoyant force: 1000 × 9.8 × 0.000128 = 1.26 N.", "Weight: 1 × 9.8 = 9.8 N."], answer: "The weight is larger, so it sinks. The log is 600 times heavier and floats." },
        ],
        misconceptions: [
          { wrong: "Heavy things sink and light things float.", right: "What counts is the mass in each cubic metre: the density." },
          { wrong: "The push is larger in deeper water.", right: "For an object that is fully under water, the push is the same at every depth." },
        ],
        predict: { text: "An object is fully under water. You push it from 1 m down to 5 m. What happens to the buoyant force?", options: ["It becomes 5 times as large", "It stays the same", "It disappears"], right: 1, why: "Depth is not in B = ρgV. The pressure grows on the top and on the bottom by the same amount." },
        experiment: { task: "Keep water (1000 kg/m³) and find these two buoyant forces by changing the volume under the surface.", goal: [{ text: "Half a cubic metre", done: ({ V, rho }) => near(V, 0.5, 0.005) && near(rho, 1000, 5) }, { text: "A whole cubic metre", done: ({ V, rho }) => near(V, 1, 0.005) && near(rho, 1000, 5) }], found: "4,900 N and 9,800 N. Twice the volume under water is twice the push." },
        code: { intro: "A student used the density of the log, 600 kg/m³, for a log in water. Test the function and repair it.", start: "def buoyant_force(rho, g, V):\n    return 600 * g * V" },
        claim: "heavy-sinks", assessment: ["float-1", "float-3", "pressure-1"],
        cards: [
          { front: "Which density goes into B = ρgV?", back: "The density of the fluid, not of the object." },
          { front: "An object has 70% of the density of water. How much of it is under the surface?", back: "70% of its volume." },
          { front: "Why does a steel ship float?", back: "Its mass divided by its whole volume, air included, is less than the density of water." },
        ],
        summary: ["A fluid pushes up with the weight of the fluid that was moved away.", "An object floats when its density is lower than that of the fluid.", "The part under water is the ratio of the two densities.", "The equation needs the density of the fluid."],
        references: [openstax("14.4 Archimedes' Principle and Buoyancy", "14-4-archimedes-principle-and-buoyancy")],
      },
    ],
  },
];

export const chapterPath = (book: Book, chapter: Chapter, step?: StepId) => `/learn/${book.id}/${chapter.id}${step ? `#${step}` : ""}`;
export const CHAPTERS = BOOKS.flatMap((book) => book.chapters.map((chapter) => ({ book, chapter, key: `${book.id}/${chapter.id}` })));
export const chapterByKey = (key: string) => CHAPTERS.find((item) => item.key === key);
