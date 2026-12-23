import { CHAPTERS, chapterPath } from "../learn/chapters.ts";
import { conceptById, CONCEPTS } from "../learn/concepts.ts";
import { EQUATIONS, type ConceptId, type Equation } from "../learn/equations.ts";
import { DEPTH, type TermQuiz } from "./depth.ts";
import { termById, TERMS } from "./glossary.ts";
import { IDEAS, t, type T } from "./words.ts";

/**
 * Everything Phi can explain by itself, in one shape: the 16 ideas that PhyCode teaches and the physics words without a lesson.
 * A subject is always named by its key, such as "concept:gravitation" or "term:antiparticle". Buttons and answers carry that key,
 * so “explain simply” can never mean another subject than the one it stands under.
 */
export type Key = `concept:${string}` | `term:${string}`;
export interface Subject {
  key: Key;
  id: string;
  kind: "concept" | "term";
  name: T;
  /** Two or three sentences. The first answer. */
  what: T;
  plain: T;
  example: T;
  wrong: T;
  near: string[];
  needs: string[];
  /** Left side and Python text. */
  maths?: [string, string];
  equation?: Equation;
  quiz?: TermQuiz;
  /** Where PhyCode teaches it. Null for a physics word without a lesson. */
  home: { title: string; href: string } | null;
  references: { name: string; href: string }[];
}

const both = (pair: string) => {
  const [en, bn] = pair.split(" ~ ");
  return t(en, bn ?? "");
};
const c = (what: string, example: string, wrong: string, near: string) => ({ what: both(what), example: both(example), wrong: both(wrong), near: near.split(",") });

const IDEA: Record<ConceptId, ReturnType<typeof c>> = {
  expressions: c(
    "Operator order is the order in which Python calculates a line: powers first, then * and / from left to right, then + and −. Brackets change it. ~ হিসাবের ক্রম মানে পাইথন একটা লাইন কোন ক্রমে হিসাব করে: আগে ঘাত (**), তারপর বাঁ থেকে ডানে * আর /, তারপর + আর −। বন্ধনী দিয়ে এটা বদলানো যায়।",
    "12 / 3 * 2 is 8, because 12 / 3 is done first. 12 / (3 * 2) is 2. A power has two stars: 5**2 is 25. ~ 12 / 3 * 2 হলো 8, কারণ আগে 12 / 3 হয়। 12 / (3 * 2) হলো 2। ঘাত লিখতে দুটো তারা: 5**2 মানে 25।",
    "1 / r*r is not one over r squared. Python divides first and then multiplies, so the result is 1. ~ 1 / r*r মানে এক ভাগ r বর্গ নয়। পাইথন আগে ভাগ করে, পরে গুণ করে, তাই ফল 1।", "functions,recursion"),
  functions: c(
    "A Python function is a named piece of code. It takes inputs, calculates, and hands the result back with return. ~ পাইথন ফাংশন হলো নাম দেওয়া একটু কোড। ইনপুট নেয়, হিসাব করে, আর return দিয়ে ফল ফেরত দেয়।",
    "def double(x): return 2 * x. Then double(5) gives 10. ~ def double(x): return 2 * x। তখন double(5) দেয় 10।",
    "Without return the function gives back None, also when the calculation inside is right. ~ return না থাকলে ভেতরের হিসাব ঠিক হলেও ফাংশন None দেয়।", "expressions,recursion"),
  vectors: c(
    "A vector is a quantity with a size and a direction. Velocity, force and acceleration are vectors. Mass and temperature are not. ~ যে রাশির মান আর দিক দুটোই আছে, সেটা ভেক্টর। বেগ, বল, ত্বরণ ভেক্টর। ভর আর তাপমাত্রা নয়।",
    "Walk 3 m east and 4 m north. You are 5 m from the start, not 7 m. ~ ৩ m পূর্বে আর ৪ m উত্তরে হাঁটো। শুরু থেকে দূরত্ব ৫ m, ৭ m নয়।",
    "You cannot simply add the sizes. 3 N and 4 N can give anything from 1 N to 7 N, depending on the directions. ~ শুধু মান যোগ করলে হয় না। ৩ N আর ৪ N মিলে দিক অনুযায়ী ১ N থেকে ৭ N হতে পারে।", "trigonometry,velocity,newton"),
  trigonometry: c(
    "Sine and cosine split a slanted length into an upright part and a level part. Python's sin and cos want the angle in radians, not in degrees. ~ সাইন আর কোসাইন হেলানো দৈর্ঘ্যকে খাড়া আর সমতল দুই অংশে ভাগ করে। পাইথনের sin আর cos কোণ চায় রেডিয়ানে, ডিগ্রিতে নয়।",
    "A throw at 20 m/s and 30°: 10 m/s upwards and 17.3 m/s forwards. In Python: 20 * sin(radians(30)). ~ ২০ m/s বেগে ৩০° কোণে ছুড়লে: ওপরে ১০ m/s, সামনে ১৭.৩ m/s। পাইথনে: 20 * sin(radians(30))।",
    "sin(30) in Python is −0.988, not 0.5, because Python reads 30 radians. ~ পাইথনে sin(30) হলো −0.988, 0.5 নয়, কারণ পাইথন ৩০ রেডিয়ান ধরে।", "vectors,projectiles"),
  evidence: c(
    "Evidence is a test that could have shown you to be wrong, and did not. Many agreeing tests support a claim. One fair test against it is enough to break “always”. ~ যে পরীক্ষা তোমাকে ভুল প্রমাণ করতে পারত, কিন্তু করেনি, সেটাই প্রমাণ। একটা ন্যায্য উল্টো ফলই “সবসময়” কথাটা ভেঙে দেয়।",
    "1/r and 1/r² agree at r = 1. At r = 2 they give 0.5 and 0.25, so that is the test to make. ~ 1/r আর 1/r² দুটোই r = 1 এ সমান। r = 2 এ 0.5 আর 0.25, তাই সেখানেই পরীক্ষা করো।",
    "Testing the same input again and again proves nothing new. ~ একই ইনপুটে বারবার পরীক্ষা নতুন কিছু প্রমাণ করে না।", "gravitation,overfitting"),
  velocity: c(
    "Velocity is how fast something moves and in which direction: the change of position each second. ~ বেগ মানে কোন দিকে আর কত দ্রুত চলছে: প্রতি সেকেন্ডে অবস্থানের পরিবর্তন।",
    "A bicycle moves at 5 m/s and gains 2 m/s each second. After 3 s its velocity is 5 + 2 × 3 = 11 m/s. ~ সাইকেলের বেগ ৫ m/s, প্রতি সেকেন্ডে ২ m/s বাড়ে। ৩ s পরে 5 + 2 × 3 = 11 m/s।",
    "Speed and velocity are not the same. On a circle the speed can stay while the velocity turns. ~ দ্রুতি আর বেগ এক নয়। গোল পথে দ্রুতি একই থাকলেও বেগের দিক বদলায়।", "acceleration,speed,vectors"),
  acceleration: c(
    "Acceleration is how much the velocity changes each second. Speeding up, braking and turning are all accelerations. ~ প্রতি সেকেন্ডে বেগ কতটা বদলায়, সেটাই ত্বরণ। বেগ বাড়া, ব্রেক করা আর মোড় নেওয়া, সবই ত্বরণ।",
    "From 0 to 20 m/s in 5 s: 20 / 5 = 4 m/s². ~ ৫ s এ ০ থেকে ২০ m/s: 20 / 5 = 4 m/s²।",
    "Zero velocity does not mean zero acceleration. A ball at its highest point stands still for a moment and still has 9.8 m/s² downwards. ~ বেগ শূন্য মানে ত্বরণ শূন্য নয়। সবচেয়ে উঁচুতে বল এক মুহূর্ত থামে, তবু নিচের দিকে ৯.৮ m/s² ত্বরণ থাকে।", "velocity,newton,gravitation"),
  newton: c(
    "A force is a push or a pull. Newton's second law says what it does: acceleration is the total force divided by the mass, a = F / m. ~ বল হলো ঠেলা বা টান। নিউটনের দ্বিতীয় সূত্র বলে এর ফল: ত্বরণ = মোট বল ÷ ভর, a = F / m।",
    "40 N on an 8 kg box give 40 / 8 = 5 m/s². ~ ৮ kg বাক্সে ৪০ N বল দিলে 40 / 8 = 5 m/s²।",
    "A moving thing does not need a force to keep moving. A force changes the motion. ~ চলতে থাকতে বল লাগে না। বল গতি বদলায়।", "newton's first law,newton's third law,acceleration"),
  gravitation: c(
    "Gravity is the pull between all things that have mass. It gets weaker with the square of the distance between their centres: twice as far, a quarter of the pull. ~ ভর আছে এমন সব জিনিস একে অন্যকে টানে, এটাই মহাকর্ষ। কেন্দ্র থেকে দূরত্বের বর্গের সঙ্গে টান কমে: দ্বিগুণ দূরে চার ভাগের এক ভাগ।",
    "At 3 radii from the centre of a planet 1/3² = 1/9 of the surface pull is left. ~ গ্রহের কেন্দ্র থেকে ৩ ব্যাসার্ধ দূরে পৃষ্ঠের টানের 1/3² = 1/9 ভাগ থাকে।",
    "Heavy things do not fall faster in a vacuum. The larger pull has a larger mass to move, and the mass cancels. ~ বায়ুশূন্য জায়গায় ভারী জিনিস আগে পড়ে না। টান বেশি, কিন্তু নড়াতে হয় বেশি ভর, তাই কাটাকাটি হয়।", "orbits,weight,escape velocity"),
  orbits: c(
    "An orbit is a fall that never lands. Gravity pulls the satellite inwards, and its sideways speed carries it round. ~ কক্ষপথ হলো এমন পড়া, যা কখনো মাটি ছোঁয় না। মহাকর্ষ উপগ্রহকে ভেতরে টানে, আর পাশের বেগ তাকে ঘুরিয়ে নেয়।",
    "A space station 6,800 km from the centre of the Earth moves at about 7,650 m/s. Farther out, satellites are slower. ~ পৃথিবীর কেন্দ্র থেকে ৬,৮০০ km দূরে মহাকাশ স্টেশন চলে প্রায় ৭,৬৫০ m/s বেগে। আরও দূরে উপগ্রহ ধীর।",
    "Astronauts do not float because gravity is gone. Almost 90% of it is still there. They and their station fall together. ~ মহাকাশচারীরা মহাকর্ষ নেই বলে ভাসে না। প্রায় ৯০% তখনো আছে। তারা আর স্টেশন একসঙ্গে পড়ছে।", "gravitation,centripetal force,escape velocity"),
  projectiles: c(
    "A projectile is a thrown thing that only gravity acts on. Its path is two motions at once: steady sideways, and up and down with gravity. ~ ছোড়া যে বস্তুর ওপর শুধু মহাকর্ষ কাজ করে, সেটাই প্রাস। পথটা একসঙ্গে দুই গতি: পাশে সমান বেগে, আর মহাকর্ষে ওঠা-নামা।",
    "A ball at 20 m/s and 45° lands after about 40.8 m on flat ground. ~ ২০ m/s বেগে ৪৫° কোণে ছোড়া বল সমতলে প্রায় ৪০.৮ m দূরে পড়ে।",
    "45° is only best on flat ground without air. From a hill a smaller angle goes farther. ~ ৪৫° কেবল সমতলে আর বাতাস ছাড়া সেরা। পাহাড় থেকে ছোট কোণে বেশি দূর যায়।", "trigonometry,acceleration,vectors"),
  energy: c(
    "Kinetic energy is the energy of motion: half the mass times the speed squared. Energy is what lets things do work. ~ গতিশক্তি হলো গতির শক্তি: ভরের অর্ধেক গুণ বেগের বর্গ। শক্তি থাকলে কাজ করা যায়।",
    "A 4 kg ball at 6 m/s: 1/2 × 4 × 36 = 72 J. ~ ৪ kg বল ৬ m/s বেগে: 1/2 × 4 × 36 = 72 J।",
    "Double the speed is not double the energy. It is four times as much. ~ বেগ দ্বিগুণ মানে শক্তি দ্বিগুণ নয়, চার গুণ।", "potential energy,conservation of energy,work"),
  momentum: c(
    "Momentum is mass times velocity. It says how hard something is to stop, and it has a direction. ~ ভরবেগ = ভর × বেগ। কোনো কিছু থামানো কত কঠিন তা বলে, আর এর দিক আছে।",
    "A 5 kg trolley at 8 m/s has 40 kg·m/s. In a collision the total momentum stays the same. ~ ৫ kg ট্রলি ৮ m/s বেগে: 40 kg·m/s। সংঘর্ষে মোট ভরবেগ একই থাকে।",
    "Momentum is not energy. Momentum follows v and has a direction, kinetic energy follows v² and has none. ~ ভরবেগ শক্তি নয়। ভরবেগ v এর সঙ্গে বাড়ে ও দিক আছে, গতিশক্তি v² এর সঙ্গে বাড়ে, দিক নেই।", "velocity,energy,newton's third law"),
  density: c(
    "Density is the mass packed into each unit of volume: mass divided by volume. ~ প্রতি একক আয়তনে কতটা ভর ঠাসা, সেটাই ঘনত্ব: ভর ÷ আয়তন।",
    "Water has 1000 kg/m³, ice about 917 and steel about 7850. ~ পানির ঘনত্ব 1000 kg/m³, বরফের প্রায় 917, ইস্পাতের প্রায় 7850।",
    "Heavy does not mean dense. A large log is heavier than a nail and still floats. ~ ভারী মানে ঘন নয়। বড় কাঠের গুঁড়ি পেরেকের চেয়ে ভারী, তবু ভাসে।", "buoyancy,pressure,mass"),
  pressure: c(
    "Pressure is force on each unit of area. In water it grows with depth, because more water lies above you. ~ প্রতি একক ক্ষেত্রফলে বলই চাপ। পানিতে গভীরতার সঙ্গে চাপ বাড়ে, কারণ ওপরে বেশি পানি থাকে।",
    "At 3 m depth in water: 1000 × 9.8 × 3 = 29,400 Pa more than at the surface. ~ পানির ৩ m গভীরে: 1000 × 9.8 × 3 = 29,400 Pa, পৃষ্ঠের চেয়ে এতটা বেশি।",
    "A wide lake does not press harder than a narrow well of the same depth. ~ একই গভীরতায় চওড়া হ্রদের চাপ সরু কুয়ার চেয়ে বেশি নয়।", "density,buoyancy,ideal gas law"),
  buoyancy: c(
    "Buoyancy is the upward push of a fluid. It is as large as the weight of the fluid that the thing pushes aside. ~ তরল যে ওপরের দিকে ঠেলে, সেটাই প্লবতা। জিনিসটা যতটা তরল সরায়, ঠেলাটা ঠিক ততটুকু তরলের ওজনের সমান।",
    "Half a cubic metre under water is pushed up with 1000 × 9.8 × 0.5 = 4900 N. ~ আধা ঘনমিটার পানির নিচে থাকলে ওপরের ঠেলা 1000 × 9.8 × 0.5 = 4900 N।",
    "It is not the weight that decides. A steel ship floats because it is hollow and moves very much water aside. ~ শুধু ওজন ঠিক করে না। ইস্পাতের জাহাজ ভাসে, কারণ ভেতরটা ফাঁকা আর অনেক পানি সরায়।", "density,pressure,weight"),
};

/** The longest name that students use, with a capital letter. */
const title = (text: string) => text[0].toUpperCase() + text.slice(1);

const CONCEPT_SUBJECTS: Subject[] = CONCEPTS.map(({ id, needs }) => {
  const equation = EQUATIONS.find((e) => e.concept === id);
  const lesson = CHAPTERS.find(({ chapter }) => chapter.concept === id);
  const fixed: Partial<Record<ConceptId, [string, string]>> = { density: ["rho", "m / V"], momentum: ["p", "m * v"], velocity: ["v", "u + a * t"] };
  return {
    key: `concept:${id}`, id, kind: "concept", name: IDEAS[id].name, plain: IDEAS[id].simple, ...IDEA[id], needs, equation,
    maths: equation ? [equation.left, equation.python] : fixed[id],
    home: lesson ? { title: lesson.chapter.title, href: chapterPath(lesson.book, lesson.chapter) } : { title: conceptById(id).name, href: conceptById(id).href },
    references: lesson?.chapter.references ?? [],
  };
});
const TERM_SUBJECTS: Subject[] = TERMS.map(({ id, names, bengali, say }) => {
  const { plain, example, wrong, quiz, near, maths } = DEPTH[id];
  return { key: `term:${id}`, id, kind: "term", name: t(names[0], bengali[0] ?? names[0]), what: say, plain, example, wrong, quiz, near, needs: [], maths, home: null, references: [] };
});
export const SUBJECTS: Subject[] = [...CONCEPT_SUBJECTS, ...TERM_SUBJECTS];
const byKey = new Map(SUBJECTS.map((subject) => [subject.key as string, subject]));
export const subjectBy = (key: string | undefined) => byKey.get(key ?? "");
/** From a bare id, as the `near` lists hold it. */
export const subjectById = (id: string) => byKey.get(`concept:${id}`) ?? byKey.get(`term:${id}`);
export const nameOf = (subject: Subject) => t(title(subject.name.en), subject.name.bn);
export const isTerm = (id: string) => Boolean(termById(id));

/** Where an equation comes from, in steps that can be checked on paper. Left side, right side, reason. */
export const DERIVATIONS: Record<string, [string, string, T][]> = {
  "concept:gravitation": [
    ["A", "4 * pi * r**2", both("The pull spreads over a sphere. Its area grows with r². ~ টান একটা গোলকের ওপর ছড়ায়। তার ক্ষেত্রফল r² এর সঙ্গে বাড়ে।")],
    ["F", "G * M * m / r**2", both("So the force falls with r². It grows with both masses. ~ তাই বল r² এর সঙ্গে কমে, আর দুই ভরের সঙ্গে বাড়ে।")],
    ["g", "F / m", both("Newton's second law: divide by the mass that falls. ~ নিউটনের দ্বিতীয় সূত্র: পড়ন্ত ভর দিয়ে ভাগ করো।")],
    ["g", "G * M / r**2", both("m cancels. That is why everything falls alike. ~ m কাটা যায়। তাই সব জিনিস একইভাবে পড়ে।")],
  ],
  "concept:orbits": [
    ["F", "m * v**2 / r", both("The force that a circle needs. ~ বৃত্তে ঘুরতে যে বল লাগে।")],
    ["F", "G * M * m / r**2", both("The force that gravity gives. The two must be equal. ~ মহাকর্ষ যে বল দেয়। দুটো সমান হতে হবে।")],
    ["v**2", "G * M / r", both("m cancels, and one r too. ~ m কাটা যায়, একটা r ও।")],
    ["v", "sqrt(G * M / r)", both("Take the root. ~ বর্গমূল নাও।")],
  ],
  "term:escape velocity": [
    ["E", "m * v**2 / 2", both("Energy of motion at the start. ~ শুরুর গতিশক্তি।")],
    ["W", "G * M * m / r", both("Energy needed to go from r to very far away. ~ r থেকে অনেক দূরে যেতে যত শক্তি লাগে।")],
    ["v**2", "2 * G * M / r", both("Set them equal. m cancels. ~ দুটো সমান ধরো। m কাটা যায়।")],
    ["v", "sqrt(2 * G * M / r)", both("It is √2 times the speed of a circular orbit at r. ~ এটা r এ বৃত্তাকার কক্ষপথের বেগের √2 গুণ।")],
  ],
  "concept:energy": [
    ["W", "F * s", both("Work done by a steady force over a distance. ~ স্থির বলে কিছু দূর ঠেলার কাজ।")],
    ["F", "m * a", both("Newton's second law. ~ নিউটনের দ্বিতীয় সূত্র।")],
    ["s", "v**2 / (2 * a)", both("The distance needed to reach v from rest. ~ স্থির অবস্থা থেকে v তে পৌঁছাতে যত দূর লাগে।")],
    ["E", "1 / 2 * m * v**2", both("Put both in. a cancels. ~ দুটো বসাও। a কাটা যায়।")],
  ],
  "concept:acceleration": [
    ["a", "(v - u) / t", both("The meaning of acceleration. ~ ত্বরণের সংজ্ঞা।")],
    ["v", "u + a * t", both("Solve for v. ~ v বের করো।")],
    ["s", "(u + v) / 2 * t", both("Distance is the mean velocity times the time. ~ দূরত্ব = গড় বেগ × সময়।")],
    ["s", "u * t + 1 / 2 * a * t**2", both("Put v in. ~ v বসাও।")],
  ],
  "concept:projectiles": [
    ["T", "2 * v * sin(angle) / g", both("Time in the air: up and down again. ~ বাতাসে থাকার সময়: ওঠা আর নামা।")],
    ["R", "v * cos(angle) * T", both("Meanwhile it moves steadily forwards. ~ ততক্ষণ সমান বেগে সামনে যায়।")],
    ["R", "2 * v**2 * sin(angle) * cos(angle) / g", both("Put T in. ~ T বসাও।")],
    ["R", "v**2 * sin(2 * angle) / g", both("Because 2 sin θ cos θ = sin 2θ. ~ কারণ 2 sin θ cos θ = sin 2θ।")],
  ],
  "concept:pressure": [
    ["m", "rho * A * h", both("Mass of the water above an area A. ~ A ক্ষেত্রফলের ওপরের পানির ভর।")],
    ["F", "m * g", both("Its weight. ~ তার ওজন।")],
    ["P", "F / A", both("Pressure is force on each area. ~ চাপ = বল ÷ ক্ষেত্রফল।")],
    ["P", "rho * g * h", both("A cancels. So the width does not matter. ~ A কাটা যায়। তাই চওড়া হলে কিছু যায় আসে না।")],
  ],
  "concept:buoyancy": [
    ["P", "rho * g * h", both("The pressure is larger at the bottom than at the top. ~ নিচে চাপ ওপরের চেয়ে বেশি।")],
    ["B", "(P_2 - P_1) * A", both("The difference pushes up on the area A. ~ এই পার্থক্য A ক্ষেত্রফলকে ওপরে ঠেলে।")],
    ["B", "rho * g * V", both("Height difference times area is the volume. ~ উচ্চতার পার্থক্য × ক্ষেত্রফল = আয়তন।")],
  ],
  "term:pendulum": [
    ["F", "-m * g * x / L", both("The pull back to the middle, for a small swing. ~ ছোট দোলনে মাঝের দিকে টান।")],
    ["k", "m * g / L", both("Compare with a spring, F = −k x. ~ স্প্রিংয়ের সঙ্গে মেলাও, F = −k x।")],
    ["T", "2 * pi * sqrt(m / k)", both("The time of one swing on a spring. ~ স্প্রিংয়ের এক দোলনের সময়।")],
    ["T", "2 * pi * sqrt(L / g)", both("Put k in. m cancels. ~ k বসাও। m কাটা যায়।")],
  ],
};

/**
 * Everyday questions with a short answer. They are passages for the search (retrieve.ts): a question that uses other words can still find them.
 * [subject, the question with other words for it, answer]
 */
const e = (id: string, ask: string, answer: string) => ({ id, ask, say: both(answer) });
export const EVERYDAY = [
  e("orbits", "why do astronauts float weightless in the space station orbit zero gravity", "Astronauts float because they and their station fall together all the time. Almost 90% of the Earth's gravity is still there. They miss the ground because they also move sideways at about 7.7 km/s. ~ মহাকাশচারীরা ভাসে, কারণ তারা আর স্টেশন সব সময় একসঙ্গে পড়ছে। পৃথিবীর মহাকর্ষের প্রায় ৯০% তখনো আছে। পাশের দিকে প্রায় ৭.৭ km/s বেগে চলে বলে মাটি ছোঁয় না।"),
  e("orbits", "why does the moon not fall down to the earth moon falling towards earth stays up", "The Moon does fall towards the Earth, all the time. It also moves sideways at about 1 km/s, so it falls round the Earth and never reaches it. ~ চাঁদ সব সময়ই পৃথিবীর দিকে পড়ছে। কিন্তু পাশের দিকে প্রায় ১ km/s বেগে চলে, তাই পৃথিবীর চারপাশে পড়তে থাকে, কখনো পৌঁছায় না।"),
  e("orbits", "what keeps planets going around the sun solar system", "The Sun's gravity bends their path inwards, and nothing in empty space slows them down. No force pushes them forwards. ~ সূর্যের মহাকর্ষ তাদের পথ ভেতরের দিকে বাঁকায়, আর ফাঁকা মহাকাশে কিছুই তাদের থামায় না। সামনে ঠেলার কোনো বল লাগে না।"),
  e("orbits", "why does orbital speed change closer farther satellites slower faster height", "Closer to the planet gravity is stronger, so a satellite must move faster to stay on its circle. Farther out it is slower: the speed follows one over the square root of r. ~ গ্রহের কাছে টান বেশি, তাই বৃত্তে থাকতে উপগ্রহকে দ্রুত চলতে হয়। দূরে গেলে ধীর: বেগ r এর বর্গমূলের ব্যস্তানুপাতে কমে।"),
  e("orbits", "why does my orbit collapse crash spiral into the planet fall", "An orbit comes down when the sideways speed is too small for that distance, or when the force law in the code is wrong. Check 1 / r**2 first, then the launch speed. ~ পাশের বেগ ওই দূরত্বের জন্য কম হলে, বা কোডে বলের সূত্র ভুল হলে কক্ষপথ ভেঙে পড়ে। আগে 1 / r**2 দেখো, তারপর বেগ।"),
  e("gravitation", "why do i weigh less on the moon weight planets gravity smaller", "The Moon has much less mass than the Earth, so it pulls you with about one sixth of the force. Your mass stays the same. ~ চাঁদের ভর পৃথিবীর চেয়ে অনেক কম, তাই তোমাকে প্রায় ছয় ভাগের এক ভাগ জোরে টানে। তোমার ভর একই থাকে।"),
  e("gravitation", "does a heavy stone rock hit the ground first before a light one fall faster feather hammer", "Without air both land together. The heavier stone is pulled harder, but it is also harder to speed up, and the two cancel. In air, a feather is held back. ~ বাতাস না থাকলে দুটো একসঙ্গে পড়ে। ভারী পাথরে টান বেশি, কিন্তু তাকে নড়ানোও কঠিন, তাই কাটাকাটি হয়। বাতাসে পালক আটকে যায়।"),
  e("gravitation", "why does a ball thrown up come back down apple fall earth pulls", "Gravity pulls it towards the centre of the Earth all the time, also while it rises. Its upward speed shrinks by 9.8 m/s each second until it turns round. ~ ওপরে ওঠার সময়ও পৃথিবী তাকে টানে। প্রতি সেকেন্ডে ওপরের বেগ ৯.৮ m/s করে কমে, তারপর সে ফিরে আসে।"),
  e("gravitation", "why does gravity get weaker with distance far away inverse square quarter", "The same pull spreads over a larger sphere. At twice the distance the sphere has four times the area, so a quarter is left at each place. ~ একই টান বড় গোলকে ছড়িয়ে পড়ে। দ্বিগুণ দূরে গোলকের ক্ষেত্রফল চার গুণ, তাই প্রতি জায়গায় চার ভাগের এক ভাগ থাকে।"),
  e("pressure", "why do my ears hurt when i dive deep swimming pool underwater", "More water lies above you, and its weight presses on your eardrums. Every metre adds about 9,800 Pa. ~ ওপরে বেশি পানি থাকে, তার ওজন কানের পর্দায় চাপ দেয়। প্রতি মিটারে প্রায় ৯,৮০০ Pa বাড়ে।"),
  e("pressure", "why does a submarine or dam need thick strong walls at the bottom", "The pressure of water grows with depth, so the lowest part is pushed hardest. That is why a dam is thickest at its foot. ~ গভীরতার সঙ্গে পানির চাপ বাড়ে, তাই সবচেয়ে নিচে চাপ সবচেয়ে বেশি। এজন্য বাঁধের গোড়া সবচেয়ে মোটা।"),
  e("pressure", "why does a sharp knife cut better nail needle snow shoes area force", "The same force on a smaller area is a larger pressure. A sharp edge has very little area. ~ একই বল ছোট জায়গায় পড়লে চাপ বেশি হয়। ধারালো কিনারার ক্ষেত্রফল খুব কম।"),
  e("buoyancy", "why do boats ships made of steel iron float heavy ship not sink", "A ship is hollow. It pushes aside water that weighs as much as the whole ship, and that water pushes back. A solid lump of steel moves too little water, so it sinks. ~ জাহাজের ভেতরটা ফাঁকা। সে নিজের ওজনের সমান পানি সরায়, আর সেই পানি ওপরে ঠেলে। নিরেট ইস্পাত কম পানি সরায়, তাই ডোবে।"),
  e("buoyancy", "why do i feel lighter in a pool swimming under water body weight feels less", "Your weight is the same, but the water pushes you upwards with the weight of the water you move aside. So your legs have less to carry. ~ তোমার ওজন একই থাকে, কিন্তু পানি তোমাকে ওপরে ঠেলে, যতটা পানি সরাও তার ওজনের সমান। তাই পায়ে চাপ কম পড়ে।"),
  e("buoyancy", "why does ice float on water iceberg wood", "Ice is less dense than water, about 917 against 1000 kg/m³. So it has to push aside only about 92% of its own volume to be held up. ~ বরফের ঘনত্ব পানির চেয়ে কম, 917 বনাম 1000 kg/m³। তাই নিজের আয়তনের প্রায় ৯২% ডুবলেই ভেসে থাকে।"),
  e("buoyancy", "why does a helium balloon or hot air balloon rise go up in air", "The balloon pushes aside air that weighs more than the balloon does. The air pushes it up, just as water does with a cork. ~ বেলুন নিজের চেয়ে ভারী বাতাস সরায়। তাই বাতাস তাকে ওপরে ঠেলে, পানি যেমন কর্ককে ঠেলে।"),
  e("buoyancy", "why is it easier to float in salt sea water dead sea", "Salt water is denser than fresh water. The same volume pushed aside weighs more, so the upward push is larger. ~ নোনা পানির ঘনত্ব বেশি। একই আয়তন সরালে তার ওজন বেশি, তাই ওপরের ঠেলাও বেশি।"),
  e("density", "what does rho mean symbol greek letter", "ρ (rho) is the sign for density: mass divided by volume, in kg/m³. In Python we write rho. ~ ρ (রো) হলো ঘনত্বের চিহ্ন: ভর ÷ আয়তন, একক kg/m³। পাইথনে rho লিখি।"),
  e("density", "why does oil float on water liquids layers honey", "Oil is less dense than water, about 900 against 1000 kg/m³, and the two do not mix. The denser one goes to the bottom. ~ তেলের ঘনত্ব পানির চেয়ে কম, প্রায় 900 বনাম 1000 kg/m³, আর দুটো মেশে না। যেটা ঘন, সেটা নিচে যায়।"),
  e("momentum", "why is it hard to stop a truck lorry train heavy moving", "A truck has a large mass, so even at low speed it has much momentum. To stop it you need a large force or a long time. ~ ট্রাকের ভর বেশি, তাই ধীরে চললেও ভরবেগ বেশি। থামাতে বড় বল বা বেশি সময় লাগে।"),
  e("momentum", "why do airbags seat belts helmets protect save you in a crash", "Your momentum must go to zero in any case. An airbag makes that take longer, and a longer time means a smaller force. ~ তোমার ভরবেগ শূন্য হতেই হবে। এয়ারব্যাগ সময়টা বাড়িয়ে দেয়, আর বেশি সময় মানে কম বল।"),
  e("momentum", "why does a gun recoil kick back cannon", "Bullet and gun start with zero momentum together. When the bullet gets some forwards, the gun gets as much backwards. ~ শুরুতে বন্দুক আর গুলির মোট ভরবেগ শূন্য। গুলি সামনে যতটা পায়, বন্দুক পেছনে ততটাই পায়।"),
  e("energy", "if i double the speed braking distance stopping car kinetic energy", "Double the speed means four times the kinetic energy, because the speed is squared. With the same brakes the car needs about four times the distance to stop. ~ বেগ দ্বিগুণ হলে গতিশক্তি চার গুণ, কারণ বেগের বর্গ আছে। একই ব্রেকে থামতে প্রায় চার গুণ পথ লাগে।"),
  e("newton", "why does a full trolley cart need more push heavy box harder to move", "Acceleration is force divided by mass. With more mass the same push changes the motion less. ~ ত্বরণ = বল ÷ ভর। ভর বেশি হলে একই ঠেলায় গতি কম বদলায়।"),
  e("inertia", "why do i fly lean forward when the car bus brakes suddenly", "Your body keeps its velocity while the car slows down. Nothing pushes you forwards. The seat belt gives the force that stops you too. ~ গাড়ি ধীর হয়, কিন্তু তোমার শরীর আগের বেগ ধরে রাখে। কেউ তোমাকে সামনে ঠেলে না। সিটবেল্ট যে বল দেয়, তাতেই তুমি থামো।"),
  e("newton's third law", "how does a rocket fly move in empty space push against", "The rocket pushes hot gas backwards, and the gas pushes the rocket forwards with the same force. It does not need air to push against. ~ রকেট গরম গ্যাসকে পেছনে ঠেলে, গ্যাস সমান বলে রকেটকে সামনে ঠেলে। ঠেলার জন্য বাতাস লাগে না।"),
  e("projectiles", "which angle throw ball farthest distance best range", "On flat ground without air, 45° goes farthest. 30° and 60° land at the same place. From a hill the best angle is smaller. ~ সমতলে বাতাস ছাড়া ৪৫° সবচেয়ে দূরে যায়। ৩০° আর ৬০° একই জায়গায় পড়ে। পাহাড় থেকে সেরা কোণ আরও ছোট।"),
  e("projectiles", "bullet dropped and fired horizontally land at the same time", "Both reach the ground at the same moment. The sideways motion does not change the fall. ~ দুটো একই সময়ে মাটিতে পড়ে। পাশের গতি পড়ার গতিকে বদলায় না।"),
  e("expressions", "why is ^ not working in python caret power wrong number", "In Python ^ is not a power. It compares bits, so 5 ^ 2 is 7. Write 5**2 to get 25. ~ পাইথনে ^ মানে ঘাত নয়। এটা বিট তুলনা করে, তাই 5 ^ 2 হলো 7। 25 পেতে 5**2 লেখো।"),
  e("expressions", "how do i write square raise number to a power exponent cube in python", "Use two stars: r**2 is r squared, and 2**3 is 8. ~ দুটো তারা দাও: r**2 মানে r এর বর্গ, আর 2**3 মানে 8।"),
  e("expressions", "how do i write a square root sqrt in python", "Write from math import sqrt, and then sqrt(x). Or raise to a half: x**0.5. ~ আগে from math import sqrt লেখো, তারপর sqrt(x)। অথবা আধা ঘাত দাও: x**0.5।"),
  e("expressions", "why does 5/2 give 2.5 and 5//2 give 2 slash integer division remainder modulo percent % sign in python", "One slash divides exactly. Two slashes round down to a whole number, and % gives what is left over. ~ এক স্ল্যাশ ঠিক ভাগ করে। দুই স্ল্যাশ নিচের পূর্ণসংখ্যায় নামায়, আর % দেয় অবশিষ্ট।"),
  e("expressions", "why is 0.1 + 0.2 not 0.3 rounding decimal floating point error", "Python keeps decimals in binary with limited places, so 0.1 and 0.2 are stored almost exactly, not exactly. Compare with a small tolerance in place of ==. ~ পাইথন দশমিক সংখ্যা বাইনারিতে সীমিত ঘরে রাখে, তাই 0.1 আর 0.2 প্রায় ঠিক, পুরো ঠিক নয়। == এর বদলে ছোট একটা সীমা ধরে তুলনা করো।"),
  e("functions", "how do i use pi in python value of pi import math", "Write from math import pi at the top. Then pi is 3.14159..., for example 2 * pi * r. ~ ওপরে লেখো from math import pi। তারপর pi মানে 3.14159..., যেমন 2 * pi * r।"),
  e("functions", "my function returns none nothing printed python", "The function has no return, or the return is in a branch that was not reached. Write return in front of the result. ~ ফাংশনে return নেই, অথবা return এমন জায়গায় যেখানে কোড পৌঁছায়নি। ফলের আগে return লেখো।"),
  e("functions", "what is the difference between print and return why do i need return", "print only shows a value on the screen. return hands it back, so the next line can calculate with it. ~ print শুধু পর্দায় দেখায়। return মানটা ফেরত দেয়, তাই পরের লাইন তা দিয়ে হিসাব করতে পারে।"),
  e("trigonometry", "why does sin cos give a strange wrong number python radians degrees", "Python's sin and cos read the angle in radians. For degrees write sin(radians(30)). ~ পাইথনের sin আর cos কোণ ধরে রেডিয়ানে। ডিগ্রি হলে লেখো sin(radians(30))।"),
  e("acceleration", "is acceleration negative slowing down deceleration brake minus sign", "A minus sign only tells the direction. If you move forwards and the acceleration points backwards, you slow down. ~ ঋণাত্মক চিহ্ন শুধু দিক বোঝায়। তুমি সামনে চলছ আর ত্বরণ পেছনে হলে গতি কমে।"),
  e("sound", "why do i see lightning before thunder storm", "Light reaches you almost at once, sound needs about 3 seconds for each kilometre. ~ আলো প্রায় সঙ্গে সঙ্গে আসে, শব্দের প্রতি কিলোমিটারে প্রায় ৩ সেকেন্ড লাগে।"),
  e("refraction", "why does a straw spoon stick look bent broken in water glass", "Light changes its speed when it leaves the water, and so it changes direction. Your eye follows the light straight back and sees the spoon in another place. ~ পানি থেকে বেরোনোর সময় আলোর বেগ বদলায়, তাই দিকও বদলায়। চোখ আলোটাকে সোজা পেছনে ধরে, তাই চামচ অন্য জায়গায় দেখায়।"),
  e("sky blue", "why is the sky blue sunset red colour", "Air scatters blue light much more than red light, so blue comes from every side of the sky. At sunset the way through the air is long, most of the blue is gone, and red is left. ~ বাতাস নীল আলোকে লালের চেয়ে অনেক বেশি ছড়ায়, তাই আকাশের সব দিক থেকে নীল আসে। সূর্যাস্তে পথ লম্বা, নীল হারিয়ে লাল থাকে।"),
  e("antimatter", "what happens when matter meets antimatter annihilate touch", "They destroy each other, and their mass becomes the energy of light: E = m c². One gram of each would free about as much energy as a large bomb. ~ দুটো একে অন্যকে ধ্বংস করে, আর ভর আলোর শক্তি হয়: E = m c²। এক গ্রাম করে হলেও বিশাল বোমার মতো শক্তি বেরোয়।"),
  e("speed of light", "can anything travel go faster than light why not limit", "No. The closer a thing with mass gets to the speed of light, the more energy each further step needs, without end. ~ না। ভর আছে এমন জিনিস আলোর বেগের যত কাছে যায়, আরও বাড়াতে তত বেশি শক্তি লাগে, সীমাহীনভাবে।"),
  e("heat", "why does metal feel colder than wood at the same temperature", "Metal takes heat from your hand faster. Your skin feels how fast heat leaves, not the temperature itself. ~ ধাতু হাত থেকে দ্রুত তাপ নেয়। ত্বক তাপমাত্রা নয়, তাপ কত দ্রুত যাচ্ছে তা টের পায়।"),
  e("ideal gas law", "why does a tyre balloon pressure rise when hot heated warm", "Warm molecules move faster and hit the wall harder and more often. With the same volume the pressure rises. ~ গরম অণু দ্রুত চলে, দেয়ালে জোরে আর বেশি বার ধাক্কা দেয়। আয়তন একই থাকলে চাপ বাড়ে।"),
  e("electric current", "why do birds on a power line wire not get a shock", "Both feet are on the same wire, so there is almost no voltage between them, and hardly any current flows through the bird. ~ দুই পা একই তারে, তাই মাঝে প্রায় কোনো ভোল্টেজ নেই, পাখির শরীর দিয়ে প্রায় কিছুই যায় না।"),
  e("friction", "why do things stop moving slide roll by themselves ice slippery", "Friction and air take energy away and turn it into heat. Without them a sliding thing would go on. ~ ঘর্ষণ আর বাতাস শক্তি কেড়ে তাপ বানায়। এগুলো না থাকলে জিনিসটা চলতেই থাকত।"),
];
