import { findEquation, type ConceptId } from "../learn/equations.ts";
import { t, type T } from "./words.ts";

/**
 * Teach Phi. Phi says something wrong on purpose, and the student explains why it is wrong.
 * Each part of the explanation is looked for with fixed rules. Every mark shows the words that earned it,
 * so a student can see why, and can say that Phi missed something. Length, spelling and language are never judged.
 */
export type Mark = "yes" | "part" | "no" | "unclear";
export interface Judged {
  id: string;
  name: T;
  mark: Mark;
  quote?: string;
}
export interface Criterion {
  id: "relationship" | "formula" | "reasoning" | "assumptions" | "evidence" | "limits";
  full: RegExp;
  part?: RegExp;
  /** Says the opposite. */
  against?: RegExp;
  /** An equation of PhyCode counts when its values are right, however it is written. */
  equation?: string;
  ask: T;
}
export interface Lesson {
  id: string;
  concept: ConceptId;
  title: T;
  says: T;
  criteria: Criterion[];
  after: string;
}

export const NAMES: Record<Criterion["id"], T> = {
  relationship: t("The relationship", "সম্পর্ক"),
  formula: t("The formula", "সূত্র"),
  reasoning: t("The reason", "যুক্তি"),
  assumptions: t("What must be true first", "কোন শর্তে সত্য"),
  evidence: t("A test or a number", "পরীক্ষা বা সংখ্যা"),
  limits: t("Where it stops being true", "কোথায় আর সত্য থাকে না"),
};

export const LESSONS: Lesson[] = [
  {
    id: "inverse-square", concept: "gravitation", after: "gravity-1", title: t("Gravity and distance", "মহাকর্ষ ও দূরত্ব"),
    says: t("I worked it out: gravity gets weaker with distance, so the pull at distance r is 1 / r. At r = 1 it is exactly right. Teach me if I am wrong.", "আমি বের করেছি: দূরত্ব বাড়লে মহাকর্ষ কমে, তাই r দূরত্বে টান 1 / r। r = 1 এ একদম ঠিক মেলে। ভুল হলে আমাকে শেখাও।"),
    criteria: [
      { id: "relationship", full: /\b(invers\w* square|square of (the |its )?(distance|r|radius)|distance (is )?squared|squared? distance|r squared|r ?(\^|\*\*) ?2|r²)\b|r²|দূরত্বের বর্গ|বর্গের/i, part: /\b(weaker|faster than|falls? faster|too slow\w*|squared?)\b|কমে|বর্গ/i, against: /\b(stronger (with|as|when)|increases? with (the )?distance)\b|বাড়ে দূরত্ব/i, ask: t("How exactly does the pull change with distance? Say it in words.", "দূরত্বের সঙ্গে টান ঠিক কীভাবে বদলায়? কথায় বলো।") },
      { id: "formula", equation: "gravity", full: /\b(one|1) (over|divided by) (r|the distance) squared\b/i, ask: t("What should I write in place of 1 / r?", "1 / r এর জায়গায় আমি কী লিখব?") },
      { id: "reasoning", full: /\b(spreads?( out)?|sphere|area|surface|thins?( out)?|paint|light|4 ?(pi|π))\b|ছড়া|ক্ষেত্রফল|গোলক/i, part: /\b(because|since|cancel|mass)\b|কারণ/i, ask: t("Why a square? What grows with the square of the distance?", "বর্গ কেন? দূরত্বের বর্গের সঙ্গে কী বাড়ে?") },
      { id: "evidence", full: /((r|distance)\s*=?\s*2|twice|double|two times|দ্বিগুণ|২ গুণ).{0,70}(quarter|1 ?\/ ?4|0?\.25|25 ?%|one fourth|four times (weaker|less|smaller)|চার ভাগের এক)|((r\s*=\s*3)|three times|triple).{0,70}(1 ?\/ ?9|ninth|0?\.11)|(r\s*=\s*4|four times (as far|the distance)).{0,70}(1 ?\/ ?16|sixteenth|0?\.06)|(quarter|1 ?\/ ?4|0?\.25|25 ?%).{0,50}(r\s*=\s*2|twice|double)/i, part: /\b(orbit|measure\w*|test|experiment|r ?= ?\d|at 1\b)\b|পরীক্ষা|মাপ/i, against: /(twice|double|r\s*=\s*2).{0,40}(a half|is half|1 ?\/ ?2|0?\.5\b)/i, ask: t("Which distance would you test, and what number would you get there?", "কোন দূরত্বে পরীক্ষা করবে, আর কত পাবে?") },
      { id: "limits", full: /\b(r ?= ?1|at (one|1)|only (right|true|correct)( there| once)?|same at|agree\w* at|one point|coincid\w*)\b|একটা? (বিন্দু|জায়গা)/i, ask: t("Then why was I right at r = 1?", "তাহলে r = 1 এ আমি ঠিক হলাম কেন?") },
      { id: "assumptions", full: /\b(outside (of )?(the|a) (planet|earth|sphere)|perfect (sphere|ball)|point mass|(from|to) the cent(re|er)|no other (planet|mass))\b|কেন্দ্র থেকে|বাইরে/i, ask: t("From where do I measure r? Does this hold inside the planet too?", "r কোথা থেকে মাপব? গ্রহের ভিতরেও কি এটা খাটে?") },
    ],
  },
  {
    id: "order", concept: "expressions", after: "order-2", title: t("Brackets in Python", "পাইথনে বন্ধনী"),
    says: t("In Python I write 1 / r * r for one over r squared. It has an r times r in it, so it must be right. Is it?", "পাইথনে এক ভাগ r বর্গ লিখতে আমি লিখি 1 / r * r। এতে r গুণ r আছে, তাই ঠিকই হবে। তাই না?"),
    criteria: [
      { id: "relationship", full: /\b(left to right|left[- ]to[- ]right|from (the )?left|same (strength|precedence|priority|level)|equal(ly)? (strong|precedence))\b|বাঁ থেকে ডানে|সমান জোর/i, part: /\b(order|precedence|first|bodmas|pemdas|bidmas)\b|ক্রম|আগে/i, against: /\bmultipl\w+ (comes|is done|goes|happens) (first|before)\b/i, ask: t("In which order does Python do / and *?", "পাইথন / আর * কোন ক্রমে করে?") },
      { id: "formula", equation: "gravity", full: /1 ?\/ ?\( ?r ?\* ?r ?\)|1 ?\/ ?r ?\*\* ?2/i, ask: t("What should I write then?", "তাহলে আমি কী লিখব?") },
      { id: "reasoning", full: /\b(cancels?|cancelled|undo\w*|back to|multiplied again|times r again)\b|\(1 ?\/ ?r\) ?\* ?r|কাটা|বাতিল/i, part: /\b(divides?|only (the )?first|brackets?|parenthes\w*)\b|ভাগ|বন্ধনী/i, ask: t("What happens to the division when the second r comes?", "দ্বিতীয় r এলে ভাগটার কী হয়?") },
      { id: "evidence", full: /\b(always|gives?|is|equals?|get|=)\s*(always\s*)?(1|one)\b(?! ?\/)|constant|same (number|value|answer|result)|(r ?= ?\d+).{0,40}\b1\b|সবসময় ?(1|১|এক)|ধ্রুব/i, part: /\b(r ?= ?\d|try|test|run)\b|পরীক্ষা/i, ask: t("Put r = 4 into my line. What comes out?", "আমার লাইনে r = 4 বসাও। কী আসে?") },
      { id: "limits", full: /\b(r ?= ?1|at 1|when r is 1|only (right|true|correct|works))\b/i, ask: t("Is there any r where my line gives the right number?", "এমন কোনো r আছে যেখানে আমার লাইন ঠিক সংখ্যা দেয়?") },
    ],
  },
  {
    id: "heavy-falls", concept: "newton", after: "throw-3", title: t("Heavy things falling", "ভারী জিনিসের পড়া"),
    says: t("Heavy things always fall faster, because the Earth pulls them harder. A hammer beats a feather every time.", "ভারী জিনিস সবসময় তাড়াতাড়ি পড়ে, কারণ পৃথিবী তাদের বেশি জোরে টানে। হাতুড়ি সবসময় পালকের আগে পড়ে।"),
    criteria: [
      { id: "relationship", full: /\b(same (acceleration|time|rate|speed)|equally fast|together|at once|independent of (the )?mass|mass does(n'?t| not) matter|does(n'?t| not) depend on (the |its )?(mass|weight))\b|একই (সময়|ত্বরণ|সঙ্গে)|ভরের উপর নির্ভর করে না/i, part: /\b(acceleration|9\.8|g)\b|ত্বরণ/i, against: /\bheav(y|ier)\b.{0,30}\balways\b.{0,20}\bfaster\b/i, ask: t("Without air, how do a heavy and a light ball fall?", "বাতাস না থাকলে ভারী আর হালকা বল কীভাবে পড়ে?") },
      { id: "reasoning", full: /\b(harder to (move|accelerate|speed up)|more inertia|inertia|mass cancels|m cancels|cancels? out|more mass to move)\b|জড়তা|ভর কাটা/i, part: /\b(pull(ed|s)? harder|more force|because)\b|কারণ/i, ask: t("The Earth does pull the hammer harder. Why does that not make it faster?", "পৃথিবী তো হাতুড়িকে বেশি জোরেই টানে। তাহলে সেটা দ্রুত পড়ে না কেন?") },
      { id: "formula", equation: "second-law", full: /\b(a|g) ?= ?(f|mg|m ?\* ?g|w) ?\/ ?m\b|mg ?\/ ?m|f ?= ?m ?\*? ?a/i, ask: t("Can you show it with force and mass?", "বল আর ভর দিয়ে দেখাতে পারো?") },
      { id: "assumptions", full: /\b(no air|without air|vacuum|air resistance|drag|on the moon|air)\b|বাতাস|শূন্যস্থান|চাঁদে/i, ask: t("What slows the feather?", "পালকটাকে কে ধীর করে?") },
      { id: "evidence", full: /\b(moon|apollo|galileo|vacuum chamber|tube|two (balls|coins|stones|books)|drop(ped|ping)? (both|two|a)|paper)\b|চাঁদ|গ্যালিলিও|দুটো বল/i, part: /\b(test|experiment|try|video)\b|পরীক্ষা/i, ask: t("Which experiment would show me that?", "কোন পরীক্ষায় এটা দেখা যাবে?") },
      { id: "limits", full: /\b(with air|in air|feather|parachute|shape|size)\b.{0,60}\b(slower|faster|matter|first|differ\w*)\b|shape (and size )?matters?|বাতাসে/i, ask: t("When am I right after all?", "কখন আমার কথা ঠিক?") },
    ],
  },
  {
    id: "heavy-sinks", concept: "buoyancy", after: "float-2", title: t("What sinks", "কী ডোবে"),
    says: t("Heavy things sink and light things float. That is why a stone sinks and a leaf does not.", "ভারী জিনিস ডোবে আর হালকা জিনিস ভাসে। তাই পাথর ডোবে, পাতা ডোবে না।"),
    criteria: [
      { id: "relationship", full: /\b(density|dense|denser|mass (per|for its|divided by|compared (with|to)) (the |its )?volume|weight of (the )?(water|fluid))\b|ঘনত্ব/i, part: /\b(volume|size|shape|big|space)\b|আয়তন/i, against: /\bheav(y|ier)\b.{0,20}\balways\b.{0,12}\bsinks?\b/i, ask: t("If not weight, what decides?", "ওজন না হলে কী ঠিক করে?") },
      { id: "reasoning", full: /\b(displac\w*|pushes? (back )?up|upward (push|force)|upthrust|buoyan\w*|moved? (aside|away)|weight of the water)\b|সরা(য়|নো)|উপরে ঠেল|প্লবতা/i, part: /\b(push|because|water)\b|কারণ/i, ask: t("Where does the push upwards come from?", "উপরের দিকে ঠেলাটা কোথা থেকে আসে?") },
      { id: "formula", equation: "buoyancy", full: /\b(m ?\/ ?v|mass ?(\/|divided by|over) ?volume)\b/i, ask: t("Which numbers would you compare?", "কোন সংখ্যাগুলো তুলনা করবে?") },
      { id: "evidence", full: /\b(ship|boat|log|iceberg|ice|tree|wood(en)?|cruise|submarine|barge|raft)\b|জাহাজ|নৌকা|কাঠ|বরফ/i, part: /\b(test|try|example)\b|উদাহরণ/i, ask: t("Name something very heavy that floats.", "খুব ভারী কিন্তু ভাসে, এমন কিছু বলো।") },
      { id: "limits", full: /\b(same (size|volume)|equal volumes?|hole|fills? with water|salt|oil|mercury|other (liquid|fluid)s?)\b|একই আয়তন|লবণ|তেল|পারদ/i, ask: t("Is my rule right when both things have the same size?", "দুটো জিনিসের আকার সমান হলে কি আমার কথা ঠিক?") },
    ],
  },
  {
    id: "satellite-mass", concept: "orbits", after: "orbit-2", title: t("A heavy satellite", "ভারী উপগ্রহ"),
    says: t("A heavy satellite must fly faster than a light one on the same circle, or it falls down.", "একই কক্ষপথে ভারী উপগ্রহকে হালকাটার চেয়ে দ্রুত চলতে হয়, নইলে পড়ে যাবে।"),
    criteria: [
      { id: "relationship", full: /\b(same speed|equally fast|mass (of the satellite )?(does(n'?t| not) matter|is not|isn'?t|cancels)|independent of (its |the )?mass|does(n'?t| not) depend on (its |the )?(own )?mass)\b|একই (বেগ|গতি)|ভরের উপর নির্ভর করে না/i, part: /\b(speed|radius|height|distance)\b|বেগ/i, against: /\bheavier\b.{0,25}\b(faster|more speed)\b/i, ask: t("How do the two speeds compare?", "দুটোর বেগ কেমন?") },
      { id: "reasoning", full: /\b(cancels?( out)?|harder to turn|more inertia|inertia|both sides)\b|জড়তা|কাটা/i, part: /\b(pulled harder|because|more force)\b|কারণ/i, ask: t("Gravity pulls the heavy one harder. Why is that not a problem?", "ভারীটাকে মহাকর্ষ বেশি টানে। তাতে সমস্যা হয় না কেন?") },
      { id: "formula", equation: "orbital-speed", full: /g ?\*? ?m ?\/ ?r/i, ask: t("What is the speed on a circle of radius r?", "r ব্যাসার্ধের বৃত্তে বেগ কত?") },
      { id: "evidence", full: /\b(astronaut|space station|iss|float\w* (beside|next)|tool ?bag|\d{4} ?m\/s|same orbit)\b|মহাকাশচারী|স্টেশন/i, part: /\b(test|calculate|simulat\w*|try)\b|পরীক্ষা/i, ask: t("An astronaut floats beside a 400-tonne station. What does that show?", "৪০০ টনের স্টেশনের পাশে মহাকাশচারী ভাসে। তাতে কী বোঝা যায়?") },
      { id: "assumptions", full: /\b(much lighter|tiny|small compared|negligible|no air|circular|circle)\b|অনেক হালকা|বৃত্তাকার/i, ask: t("Would it still hold for a satellite as heavy as the planet?", "উপগ্রহ যদি গ্রহের সমান ভারী হয়, তবুও কি খাটবে?") },
    ],
  },
  {
    id: "braking-double", concept: "acceleration", after: "brake-1", title: t("Twice as fast, braking", "দ্বিগুণ বেগে ব্রেক"),
    says: t("I think doubling the car's speed doubles its braking distance. Twice as fast, twice as far. Am I right?", "আমার মনে হয় গাড়ির বেগ দ্বিগুণ হলে ব্রেক করার দূরত্বও দ্বিগুণ হয়। দ্বিগুণ জোরে, দ্বিগুণ দূরে। ঠিক বলছি?"),
    criteria: [
      { id: "relationship", full: /\b(four times|4 ?(x|×|times)|quadruples?|squared?|square of (the )?speed)\b|v²|v ?(\^|\*\*) ?2|চার গুণ|বর্গ/i, part: /\b(more than (double|twice)|grows faster|faster than)\b/i, against: /\bbraking distance (also )?(doubles|is doubled)\b|\btwice as far\b|\bdoubles? (the|its) braking distance\b/i, ask: t("How does the braking distance really change when the speed doubles?", "বেগ দ্বিগুণ হলে ব্রেকের দূরত্ব আসলে কীভাবে বদলায়?") },
      { id: "formula", full: /v ?(\^ ?2|\*\* ?2|²|\* ?v) ?\/ ?\(? ?2 ?\*? ?a\b/i, ask: t("Which formula gives the braking distance?", "কোন সূত্রে ব্রেকের দূরত্ব পাওয়া যায়?") },
      { id: "reasoning", full: /\b(kinetic )?energy\b.{0,80}\b(square|squared|four|4)\b|\b(time to stop|stopping time|takes? (twice|two times) as long)\b|\baverage speed\b.{0,40}\b(twice|double)\b/i, part: /\b(energy|because|friction|work)\b|কারণ/i, ask: t("Why four times and not two? Think of the energy, or of the time it takes to stop.", "দুই গুণ না হয়ে চার গুণ কেন? শক্তির কথা ভাবো, বা থামতে কত সময় লাগে।") },
      { id: "evidence", full: /\b25 ?m\b.{0,80}\b100 ?m\b|\b100 ?m\b.{0,80}\b25 ?m\b|\b\d+ ?m\/s\b.{0,80}\b\d+(\.\d+)? ?(m|metres|meters)\b(?!\/)/i, part: /\b(test|try|example|replay|calculate)\b|পরীক্ষা/i, ask: t("Try 20 m/s and 40 m/s with a = 8 m/s². What distances do you get?", "a = 8 m/s² নিয়ে 20 m/s আর 40 m/s চেষ্টা করো। দূরত্ব কত আসে?") },
      { id: "limits", full: /\b(reaction|thinking)\b.{0,80}\b(only )?(doubles|twice|double|linear\w*|proportional|v ?\* ?t|0\.7)\b/i, part: /\b(reaction|thinking) (distance|time)\b/i, ask: t("And the distance during the reaction time, before the brakes work? Does that also grow four times?", "আর প্রতিক্রিয়ার সময়ে, ব্রেক কাজ করার আগের দূরত্ব? সেটাও কি চার গুণ হয়?") },
      { id: "assumptions", full: /\b(same (brakes|deceleration|road|grip|friction)|constant (deceleration|braking)|steady (braking|deceleration)|a (stays|is) (the same|constant))\b/i, ask: t("What must stay the same for this to be true?", "এটা সত্য হতে কী একই থাকতে হবে?") },
    ],
  },
  {
    id: "energy-double", concept: "energy", after: "power-2", title: t("Twice as fast, energy", "দ্বিগুণ বেগে শক্তি"),
    says: t("If a car goes twice as fast, it has twice the kinetic energy. Energy grows with speed, so 2 × v gives 2 × E.", "গাড়ি দ্বিগুণ জোরে চললে তার গতিশক্তিও দ্বিগুণ। শক্তি বেগের সঙ্গে বাড়ে, তাই 2 × v দিলে 2 × E।"),
    criteria: [
      { id: "relationship", full: /\b(four times|4 ?(x|×|times)|quadruples?|squared?|square of (the )?speed)\b|v²|v ?(\^|\*\*) ?2|চার গুণ|বর্গ/i, part: /\b(more than (double|twice)|grows faster|faster than)\b/i, against: /\b(kinetic )?energy (also )?doubles\b|\btwice the (kinetic )?energy\b|\bdoubles? (the|its) (kinetic )?energy\b/i, ask: t("How does the energy really change when the speed doubles?", "বেগ দ্বিগুণ হলে শক্তি আসলে কীভাবে বদলায়?") },
      { id: "formula", equation: "kinetic-energy", full: /½ ?m ?v ?(²|\^ ?2)|(0\.5|1 ?\/ ?2) ?\* ?m ?\* ?v ?(\*\* ?2|\* ?v)/i, ask: t("Which formula gives the kinetic energy?", "কোন সূত্রে গতিশক্তি পাওয়া যায়?") },
      { id: "reasoning", full: /\bv ?\* ?v\b|\b(speed|v) (appears|comes in|counts) twice\b|\b(speed|velocity|v) (is )?(times|multiplied by) (itself|the speed)\b|\bwork\b.{0,60}\bdistance\b/i, part: /\b(because|square)\b|কারণ/i, ask: t("Why does the speed count twice?", "বেগ দুবার গোনা হয় কেন?") },
      { id: "evidence", full: /\b\d+(\.\d+)? ?(J|joules?|kJ)\b/i, part: /\b(test|try|calculate|example)\b|পরীক্ষা/i, ask: t("A 1 kg ball at 3 m/s and at 6 m/s: how many joules each?", "1 kg এর বল 3 m/s আর 6 m/s এ: প্রতিটার কত জুল?") },
      { id: "limits", full: /\b(mass|m)\b.{0,50}\b(doubles|twice|double|linear\w*|proportional)\b|\bdoubl\w* (the )?mass\b/i, ask: t("What happens when the mass doubles instead of the speed?", "বেগের বদলে ভর দ্বিগুণ হলে কী হয়?") },
      { id: "assumptions", full: /\b(same mass|mass (stays|is) (the same|constant)|much slower than light|non-?relativistic)\b/i, ask: t("What must stay the same for “four times” to hold?", "“চার গুণ” খাটতে কী একই থাকতে হবে?") },
    ],
  },
  {
    id: "wide-pool", concept: "pressure", after: "pressure-1", title: t("Pressure under water", "পানির নিচে চাপ"),
    says: t("A wide lake holds much more water than a thin pipe. So at the same depth, the pressure at the bottom of the lake is larger. Teach me if I am wrong.", "সরু নলের চেয়ে বড় হ্রদে অনেক বেশি পানি থাকে। তাই একই গভীরতায় হ্রদের তলায় চাপ বেশি। ভুল হলে আমাকে শেখাও।"),
    criteria: [
      { id: "relationship", full: /\b(only (the )?depth|depends? (only )?on (the )?depth|same (pressure|depth)|pressure (is|stays) (the )?(same|equal)|(width|shape|size|amount of water) does(n'?t| not) matter|does(n'?t| not) depend on (the )?(width|shape|size|amount))\b|গভীরতার (উপর|ওপর)|একই চাপ|চাপ (একই|সমান)/i, part: /\b(deep(er)?|depth|height)\b|গভীর/i, against: /\b(wider|more water|bigger|larger) .{0,30}\b(more|larger|higher|bigger) pressure\b/i, ask: t("If not the amount of water, what decides the pressure?", "পানির পরিমাণ না হলে চাপ কীসে ঠিক হয়?") },
      { id: "formula", equation: "pressure", full: /(ρ|\brho\b) ?\*? ?g ?\*? ?h\b/i, ask: t("Which formula gives the pressure? Is the width in it?", "কোন সূত্রে চাপ পাওয়া যায়? তাতে কি চওড়া আছে?") },
      { id: "reasoning", full: /\b(directly above|water above|column|(weight|force) .{0,30}\barea|(larger|bigger|wider) (area|bottom|floor)|spread\w* (over|out)|per (unit )?area|per square)\b|ঠিক (উপরের|ওপরের)|ক্ষেত্রফল/i, part: /\b(because|weight|area)\b|কারণ|ওজন/i, ask: t("The lake does weigh more. Where does that extra weight rest?", "হ্রদের পানির ওজন তো বেশিই। সেই বাড়তি ওজন কোথায় পড়ে?") },
      { id: "evidence", full: /\b\d[\d,.]* ?(pa|kpa|pascals?)\b|\b(connected|joined|u[- ]?(tube|shaped)|teapot|hose)\b|same level|সংযুক্ত|কেটলি/i, part: /\b(test|try|experiment|measure|dive|ears?)\b|পরীক্ষা|কান/i, ask: t("What is the extra pressure 2 m down, in each of them? Or join them with a tube: what happens?", "২ মিটার নিচে দুটোতে বাড়তি চাপ কত? অথবা নল দিয়ে জুড়ে দিলে কী হয়?") },
      { id: "assumptions", full: /\b(same (liquid|fluid|density|water)|salt|sea ?water|at rest|still water|not (moving|flowing))\b|একই (তরল|ঘনত্ব)|লবণ|স্থির/i, ask: t("Does it still hold if one is filled with salt water?", "একটায় লবণ পানি থাকলেও কি খাটে?") },
      { id: "limits", full: /\b(total (force|push)|force on the (whole )?(bottom|floor)|whole (bottom|floor))\b|মোট বল/i, ask: t("Is anything larger at the bottom of the lake?", "হ্রদের তলায় কি কিছুই বেশি নয়?") },
    ],
  },
];

export const lessonById = (id: string) => LESSONS.find((lesson) => lesson.id === id);

const NOT = /\b(not|never|isn'?t|doesn'?t|don'?t|cannot|can'?t|wrong to say|নয়|না)\b/i;

/** Is the match denied in the same part of the sentence? "It does not fall with the square" must not count as knowing it. */
function denied(clause: string, at: number, matched: string) {
  if (NOT.test(matched)) return false; // The pattern itself contains the “not”.
  return NOT.test(clause.slice(Math.max(0, at - 28), at).split(/[,:]/).pop()!);
}

/** Formulas in the text whose values are those of the equation. "near" uses the right letters with wrong values. */
function formulaIn(text: string, equation: string): { mark: Mark; quote: string } | null {
  let near: string | null = null;
  const pieces = text.match(/(?:[A-Za-z]\w?\s*=\s*)?(?:[½√(]|\d|\b[A-Za-z]{1,3}\b)[\w\s.()*/^²³·×√½ρ+-]*[*/^²³√·×][\w\s.()*/^²³·×√½ρ+-]*/g) ?? [];
  for (const piece of pieces) {
    // Sentences run on after a formula, so shorter and shorter beginnings are tried.
    const words = piece.trim().replace(/[.\s]+$/, "").split(/\s+/);
    for (let from = 0; from < words.length; from++)
      for (let to = words.length; to > from; to--) {
        const part = words.slice(from, to).join(" ");
        if (!/[*/^²³√·×]/.test(part)) continue;
        const found = findEquation(part);
        if (found.kind === "match" && found.equation.id === equation) return { mark: "yes", quote: part };
        if (found.kind === "near" && found.equation.id === equation) near ??= part;
      }
  }
  return near ? { mark: "no", quote: near } : null;
}

export function judge(lesson: Lesson, text: string): Judged[] {
  const clauses = text.slice(0, 2000).split(/(?<=[.!?;।])\s+|\n|,\s*(?:but|and)\s|\bbut\b|কিন্তু/i).filter((c) => c.trim());
  return lesson.criteria.map(({ id, full, part, against, equation }) => {
    const name = NAMES[id];
    const formula = equation ? formulaIn(text, equation) : null;
    if (formula?.mark === "yes") return { id, name, ...formula };
    let best: Judged = { id, name, mark: "no" };
    for (const clause of clauses) {
      const opposite = against?.exec(clause);
      if (opposite && !denied(clause, opposite.index, opposite[0])) return { id, name, mark: "unclear", quote: opposite[0] };
      const whole = full.exec(clause);
      if (whole) {
        if (!denied(clause, whole.index, whole[0])) return { id, name, mark: "yes", quote: whole[0] };
        best = { id, name, mark: "unclear", quote: clause.trim().slice(0, 80) };
      } else if (best.mark === "no") {
        const some = part?.exec(clause);
        if (some && !denied(clause, some.index, some[0])) best = { id, name, mark: "part", quote: some[0] };
      }
    }
    return best;
  });
}

/** Too little to judge, or nothing that the rules know. Then Phi says so and gives no marks. */
export const canJudge = (text: string, marks: Judged[]) => text.trim().split(/\s+/).length >= 3 && marks.some(({ mark }) => mark !== "no");
/** The idea has come across: the relationship, and at least two other parts. */
export const understood = (marks: Judged[]) => marks[0].mark === "yes" && marks.filter(({ mark }) => mark === "yes").length >= 3;
/** One question at a time: about the first part that is not clear yet. */
export const nextAsk = (lesson: Lesson, marks: Judged[]) => {
  const order: Mark[] = ["unclear", "no", "part"];
  for (const wanted of order) {
    const at = marks.findIndex(({ mark }) => mark === wanted);
    if (at >= 0) return lesson.criteria[at].ask;
  }
  return null;
};
