import { distance } from "../phi/glossary.ts";

/**
 * Everyday words, in English, Banglish and Bengali, and the idea each one stands for. A question is read as a set of ideas, so
 * "ships", "jahaj" and "জাহাজ" count as the same thing. Bengali entries are word beginnings, because endings change.
 */
const IDEAS: Record<string, string> = {
  RAIN: "rain rains raining rainy rainfall raindrop raindrops shower monsoon precipitation drizzle downpour brishti bristi bishti brsti borsha barsha বৃষ্টি বর্ষা বৃষ্টিপাত barish brishty bristy",
  CLOUD: "cloud clouds cloudy megh meghe megher মেঘ",
  DROP: "drop drops droplet droplets fonta ফোঁটা",
  VAPOUR: "vapour vapor condensation condense condenses evaporation evaporate dew জলীয় বাষ্প ঘনীভ",
  THUNDER: "thunder boom rumble bojro bojropat bajpora বজ্র বাজ থান্ডার গর্জন gorjon thunderclap",
  LIGHTNING: "lightning lightening flash biddut bijli বিদ্যুৎ ঝলক বিজলি",
  SOUND: "sound sounds hear noise shobdo awaj শব্দ আওয়াজ শোনা",
  AFTER: "after later before delay first late then pore por age পর পরে আগে দেরি",
  WATER: "water sea ocean pool river lake pani panite panir jol jole swimming swim পানি জল সমুদ্র পুকুর নদী সাঁতার",
  ROCKET: "rocket rockets spaceship spacecraft রকেট মহাকাশযান",
  EARTH: "earth planet prithibi prithibir prithibite world পৃথিবী ভূপৃষ্ঠ গ্রহের",
  PLANET: "planets mars jupiter venus grohe groho গ্রহ মঙ্গল বৃহস্পতি",
  LEAVE: "leave leaves leaving escape escapes escaping escaped forever charte chere chera chharte ber muktir permanently ছাড় ছেড়ে মুক্ত বেরিয়ে পালা",
  ESCAPEV: "muktibeg escapevelocity মুক্তিবেগ পলায়ন",
  LAUNCH: "launch launched launching jump jumping utkkhepon laf উৎক্ষেপণ লাফ",
  SPEED: "speed fast faster fastest quick quickly velocity slow slower slowest slowly beg goti gotite jore druto বেগ গতি দ্রুত জোরে ধীর দ্রুতি তাড়াতাড়ি জলদি tara tari taratari jaldi rate",
  VELOCITY: "velocity beg বেগ",
  MOON: "moon chad chand chader chander chaad চাঁদ",
  SUN: "sun surjo suurjo সূর্যের সূর্যকে",
  SATELLITE: "satellite satellites iss spacestation upogroho উপগ্রহ স্যাটেলাইট",
  SPACE: "space mohakash মহাকাশ",
  ASTRONAUT: "astronaut astronauts cosmonaut weightless weightlessness zerogravity nobhochari মহাকাশচারী নভোচারী ওজনহীন",
  ORBIT: "orbit orbits orbiting orbital circling round around circle kokkhopoth kokkho ghore ghure ghoray ghora কক্ষপথ ঘোর ঘুর চারদিকে চারপাশে",
  STAY: "stay stays staying keep keeps remain up upore thake উপরে ওপরে থাক",
  CAR: "car cars vehicle bus truck lorry driver driving drive bike motorcycle gari garir গাড়ি বাস ট্রাক চালক",
  STOP: "stop stops stopping stopped halt thamte thama thame thamate thamano থাম",
  BRAKE: "brake brakes braking braked pedal brek ব্রেক",
  CRASH: "crash crashes crashed collide collides collision collisions hit hits hitting accident bump bumper dhakka shonghorsho durghotona সংঘর্ষ ধাক্কা দুর্ঘটনা লাগলে",
  WALL: "wall barrier obstacle deyal দেয়াল দেওয়াল",
  DISTANCE: "distance far farther further long dur dure durotto meter metres range দূর দূরত্ব kotodur koddur",
  ROAD: "road roads highway rasta sorok রাস্তা সড়ক",
  WET: "wet slippery bheja পিচ্ছিল ভেজা",
  DOUBLE: "double doubled doubles twice twofold dwigun digun দ্বিগুণ",
  FLOAT: "float floats floating floated buoyant buoyancy bhase bhashe vashe vase bhasha bhashano vasa ভাস প্লব",
  SINK: "sink sinks sinking sank drown dobe dube dub doba ডোব ডুব",
  SHIP: "ship ships boat boats vessel ferry nouka jahaj জাহাজ নৌকা লঞ্চ",
  WOOD: "wood wooden log cork kath কাঠ কর্ক",
  STONE: "stone rock pebble pathor পাথর",
  ICE: "ice iceberg borof বরফ",
  OIL: "oil tel তেল",
  SALT: "salt salty deadsea nona লবণাক্ত নোনা",
  BALLOON: "balloon balloons helium hydrogen belun বেলুন",
  LIGHTER: "lighter halka হালকা",
  FEEL: "feel feels lage লাগে",
  DENSITY: "density dense denser ghonotto ঘনত্ব",
  ARCHIMEDES: "archimedes আর্কিমিডিস",
  STEEL: "steel iron metal loha lohar লোহা ইস্পাত",
  SUNFLOWER: "sunflower sunflowers surjomukhi suryamukhi সূর্যমুখী",
  SEED: "seed seeds bij beej বীজ বিচি",
  SPIRAL: "spiral spirals spiralling sorpil সর্পিল প্যাঁচ swirl swirls whorl",
  GOLDEN: "goldenangle fibonacci phyllotaxis goldenratio 137.5 137 সোনালি ফিবোনাচ্চি",
  PLANT: "plant plants flower flowers nature leaves petals ful gach ফুল গাছ প্রকৃতি পাতা",
  PATTERN: "pattern patterns arrange arranged arrangement pack packed shajano nokkha সাজানো প্যাটার্ন বিন্যাস নকশা",
  GRAVITY: "gravity gravitation gravitational mohakorsho mohakorshon obhikorsho madhyakorshon মহাকর্ষ অভিকর্ষ মাধ্যাকর্ষণ",
  PULL: "pull pulls pulling attract attraction attracts tan tane akorshon টান আকর্ষণ",
  WEIGHT: "weigh weighs weight ojon ওজন",
  HEAVY: "heavy heavier heaviest bhari vari ভারী ভারি weighty",
  LIGHTW: "light halka lightweight হালকা",
  FALL: "fall falls falling fell drop dropped dropping land lands pore pora porbe porar পড় পতন name namche nambe namena নামে নামা নামছে nire",
  FEATHER: "feather hammer palok পালক হাতুড়ি",
  THING: "thing things object objects stuff item items jinish jinis jinisgulo bostu জিনিস বস্তু",
  AIR: "air vacuum drag batash বাতাস বায়ু",
  TERMINAL: "terminal hurt hurts",
  KINETIC: "kinetic gotishokti গতিশক্তি",
  ENERGY: "energy energies shokti শক্তি",
  MOVING: "moving motion movement move moves cholonto চলন্ত চললে চলা",
  DANGER: "dangerous danger damage deadly bipod ক্ষতি বিপ",
  FORCE: "force forces বল প্রয়োগ",
  NEWTON: "newton newtons secondlaw নিউটন",
  ACCEL: "acceleration accelerate accelerates toron tworon ত্বরণ",
  MASS: "mass massive bhor vor ভর",
  PUSH: "push pushes pushed pushing shove thela ঠেল",
  HARDER: "harder hard difficult kothin কঠিন kothin kathin koshto effort কষ্ট শক্ত",
  CART: "cart trolley box luggage",
  THROW: "throw throwing thrown throws throwin kick chure chhure chora chura marle marbo ছুড়ে ছুড়লে ছোড়া নিক্ষেপ মারলে ছুঁড়",
  PROJECTILE: "projectile projectiles trajectory prokkhepok প্রক্ষেপক প্রাস",
  BALL: "ball balls baseball football cricketball বল বলের",
  ANGLE: "angle angles degree degrees kon kone কোণ",
  FARTHEST: "farthest furthest max maximum best highest shobcheye sobcheye সর্বোচ্চ সবচেয়ে",
  PRESSURE: "pressure crush crushes crushed squeeze squish chap চাপ",
  DEEP: "deep deeper deepest depth bottom underwater dive diving diver submarine dam gobhir gobhire niche nich গভীর তলা নিচে নিচের ডুবুরি ডুবোজাহাজ বাঁধ under beneath tolay",
  EAR: "ear ears kan kane কান",
  MOMENTUM: "momentum bhorbeg vorbeg ভরবেগ",
  BILLIARD: "billiard billiards snooker marble marbles বিলিয়ার্ড মার্বেল",
  AIRBAG: "airbag airbags seatbelt helmet সিটবেল্ট হেলমেট এয়ারব্যাগ",
  RECOIL: "recoil gun cannon bonduk বন্দুক কামান",
  BINSEARCH: "binarysearch bisection bisect বাইনারিসার্চ",
  HALF: "half halve halving halves middle mid ordhek অর্ধেক মাঝখান",
  SEARCH: "search searching find finding lookup locate khuje khoja khujbo ber খুঁজ খোঁজ বের সার্চ dhundh khojar khoj",
  SORTED: "sorted ordered সাজানো সর্টেড",
  LIST: "list lists array arrays sequence numbers talika তালিকা লিস্ট অ্যারে সংখ্যা",
  GUESS: "guess guessing onuman অনুমান",
  WINDOW: "slidingwindow slidingwindows subarray স্লাইডিংউইন্ডো",
  CONSEC: "consecutive contiguous continuous row tana porpor টানা ধারাবাহিক একটানা পরপর",
  DAYS: "days day week weeks weekly din shoptaho দিন সপ্তাহ",
  SUM: "sum total sums jogfol যোগফল মোট",
  MOST: "most largest biggest maximum max highest wettest rainiest longest shobcheye sobcheye beshi সর্বোচ্চ সবচেয়ে সর্বাধিক",
  DIJKSTRA: "dijkstra dijkstras djikstra ডাইক্সট্রা",
  ASTAR: "astar heuristic heuristics এস্টার",
  ROUTE: "route routes path paths way directions navigation gps rasta poth পথ রাস্তা রুট raasta journey গন্তব্য",
  SHORTEST: "shortest cheapest quickest least minimum fastest lowest choto kom ছোট কম সংক্ষিপ্ত দ্রুত",
  COST: "cost costs weighted weights khoroch খরচ",
  MAP: "map maps graph graphs manchitro মানচিত্র ম্যাপ গ্রাফ maps",
  ROVER: "rover maze robot গোলকধাঁধা রোভার",
  ALGO: "algorithm algorithms algo code coding program programming python অ্যালগরিদম কোড প্রোগ্রাম পাইথন",
  BFS: "bfs breadthfirst floodfill",
  DFS: "dfs depthfirst",
  GRID: "grid grids 2d cells গ্রিড traversal traverse box boxes",
  LEVEL: "level levels layer layers লেভেল লেয়ার",
  DP: "dynamicprogramming dp memoization memoisation subproblem subproblems knapsack",
  RETURN: "return returns returning returned ferot রিটার্ন ফেরত",
  NONE: "none nothing null ",
  FUNCTION: "function functions def ফাংশন",
  PRINT: "print prints printed printing",
  SORT: "sort sorts sorting sortalgorithm সর্টিং",
  QUEUE: "priorityqueue heap",
  EVENT: "event events simulate simulation সিমুলেশন",
  BIGO: "bigo complexity timecomplexity runtime",
  SKY: "sky akash akashe akasher আকাশ",
  KEEP: "conserve conserved conserves conservation নিত্যতা সংরক্ষণ",
  EQUATION: "formula equation calculate calculation",
  LOOP: "loop loops looping while infinite iterate iteration লুপ",
  ORDER: "orderofoperations precedence bracket brackets parentheses",
  COLLAPSE: "collapse collapses collapsed collapsing decay decays unstable bhenge ভেঙে",
  KEPLER: "kepler keplers কেপলার",
  RACE: "race runner runners athlete sprint average দৌড় গড়",
  DIRECTION: "direction difference vs পার্থক্য",
  // Ideas PhyCode has no answer for. Seeing one of them keeps the search from answering a neighbouring question.
  NOTHERE: "engine solar nuclear weather heart fish snow wind install file class wifi trees grow rokter roktochap রক্ত রক্তচাপ সৌর ইঞ্জিন sky blue colour color rainbow roktim magnet magnets magnetism battery batteries electricity microwave wifi fridge refrigerator tornado volcano earthquake season seasons autumn blackhole quantum entanglement star stars twinkle aeroplane airplane plane planes fly flying wings flight spin spins spinning curve curves heat cold warm hot temperature vaccine cat dog body brain blood dream yawn tide tides glass mirror traffic jam jams virus acid sour lemon soap rust rusting vinegar toast রংধনু চুম্বক ব্যাটারি ভূমিকম্প আকাশের জোয়ার ভাটা আলো ঋতু তাপ লেবু বিমান ঠান্ডা গরম germ germs bacteria cell cells dna muscle muscles skin lungs digest digestion fever bone bones breathe breathing sneeze hiccup জীবাণু হাড় মস্তিষ্ক সাবান",
  OUTSIDE: "rent vara policy shoes insurance wallpaper download wedding dress jobs funding tracking diet sugar বীমা ভাড়া বিল price prices buy buying cheap discount deal deals ticket tickets hotel hotels recipe recipes cook cooker lyrics lyric song songs music movie film score scores news forecast tomorrow today yesterday tonight aajke ajke kalke shop shopping repair chart gum trading trade invest bitcoin crypto essay letter translate president phone laptop delivery parcel courier medicine doctor headache girlfriend boyfriend jobs salary visa tour holiday vacation resort subway metro toilet coat coats raincoat umbrella league premier playlist gan khela ranna দাম কিনব কেনা রেসিপি রান্না গান সিনেমা খেলা ম্যাচ আজকের আজ কাল কালকে আবহাওয়া টিকিট হোটেল ভ্রমণ চাকরি ওষুধ",
};
/** Several words that are one idea. Read before single words. */
const TOGETHER: [RegExp, string][] = [
  [/\b(never|not|without) (fall|falls|falling|come|comes|coming) (back|down again)\b/g, "escapes"], [/\border of operations\b|\boperator precedence\b/g, "orderofoperations"],
  [/\b(get|fly|go|goes|break) away\b/g, "escapes"],
  [/\bspace station\b/g, "spacestation"], [/\bzero gravity\b/g, "zerogravity"], [/\bescape (velocity|speed)\b/g, "escapevelocity"], [/\bdead sea\b/g, "deadsea"],
  [/\bgolden angle\b/g, "goldenangle"], [/\bgolden ratio\b/g, "goldenratio"], [/\bseat ?belts?\b/g, "seatbelt"], [/\bbinary search(es)?\b/g, "binarysearch"], [/বাইনারি (সার্চ|অনুসন্ধান)/g, "বাইনারিসার্চ"], [/স্লাইডিং উইন্ডো/g, "স্লাইডিংউইন্ডো"],
  [/\b(sliding|moving) windows?\b/g, "slidingwindow"], [/\bpriority queues?\b/g, "priorityqueue"], [/\ba ?\*(?=\s|$)|\ba[ -]star\b/g, "astar"], [/\bbreadth[ -]first\b/g, "breadthfirst"], [/\bdepth[ -]first\b/g, "depthfirst"],
  [/\bflood fill\b/g, "floodfill"], [/\bdynamic programming\b/g, "dynamicprogramming"], [/\bbig[ -]?o\b/g, "bigo"], [/\btime complexity\b/g, "timecomplexity"], [/\bblack holes?\b/g, "blackhole"], [/\bsecond law\b/g, "secondlaw"],
];
export type Idea = string;
const EXACT = new Map<string, Idea[]>();
const BENGALI: [string, Idea][] = [];
for (const [idea, forms] of Object.entries(IDEAS))
  for (const form of forms.split(" ")) {
    if (/[\u0980-\u09FF]/.test(form)) BENGALI.push([form.normalize("NFC"), idea]);
    else EXACT.set(form, [...(EXACT.get(form) ?? []), idea]);
  }
/** Words that a typing mistake may stand for. Words of other subjects are left out: "hote" is not "hotel". */
const LATIN = Array.from(EXACT.keys()).filter((form) => /^[a-z]{4,}$/.test(form) && !EXACT.get(form)!.some((idea) => idea === "OUTSIDE" || idea === "NOTHERE"));

/** Words that carry no subject. They are not counted at all. */
const EMPTY = new Set(("dos dose doe a an the is are was were be been being am do does did doing done i me my mine you your it its this that these those of to in on at for from with and or but if then so as by how what whats what's why when where which who whom whose can could would should will may might must have has had get gets got go goes going gone went come comes there here about into onto out off over under per than too very more much many some any all no not don't dont doesn't doesnt doesn isn isnt isn't aren aren't can't cant won't we us our they them their he she his her one two " +
  "really actually even also just only please pls plz tell explain explanation show help want need know learn understand mean means meaning called call work works working make makes making happen happens happening happened cause causes reason reasons way lol omg ok y u r ur n 2 4 s t d ll ve re m always sometimes ever never again still now right question questions homework simple simply easy answer beginners step steps different kind like let lets say says said think thought wonder curious physics science math maths problem using use used own something someone people person kids thing's " +
  "keno kano ken kivabe kibhabe kemne kemon kmne kn kno ki kii er e te ta ti tar r o ar ami amar amake tumi tomar apni eta ota ei oi je jodi tahole hoy hoi hobe hocche korbo kore korle korte kora koro kori dao den bolo bol bole bujhao bujhte bujhi mane kake ache nai na ektu ekta ekti kichu kisu gele jay jai jete parbo pare pari dorkar chai niye theke lagbe lage koto shei tobe toh kintu shudhu amra hote hoyeche hoyar korar dhore dhoro lagche chole ache thaka thakle tokhon jokhon onek sob shob naki kothay kothao dekhi dekha see seeing seen saw ")
  .split(" "));
const EMPTY_BN = new RegExp("^(কেন|কী|কি|কিভাবে|কীভাবে|কেমন|কোন|কোনো|কোথায়|কখন|কত|কতটা|কাকে|কাজ|করে|কর|করা|করার|করলে|করতে|করব|করো|হয়|হয়ে|হবে|হলে|হওয়ার|হতে|যায়|যাওয়ার|যাবে|যেতে|গেলে|আমার|আমি|আমাদের|তুমি|তোমার|এই|ওই|এটা|সেটা|এর|ও|আর|এবং|বা|না|নেই|কিছু|থেকে|জন্য|সঙ্গে|সাথে|মধ্যে|একটি|একটা|দুই|দুইটি|দুটো|যদি|যে|যা|তা|তার|বলে|বলো|বুঝিয়ে|মানে|ব্যাখ্যা|কারণ|নাম|চাই|দরকার|প্রয়োজন|লাগে|আছে|হঠাৎ|এমন|এভাবে|তখন|যখন|খুব|বেশি|বাড়ে|বাড়লে|কমে|অনেক|সব|সবসময়|সম্ভব|জায়গা|পাওয়া|দেওয়া|পেছনে|রহস্য|প্রদান|প্রদত্ত|পদ্ধতি|নিয়ম|সূত্র)$".normalize("NFC"));

const close = (a: string, b: string) => a[0] === b[0] && Math.abs(a.length - b.length) <= 2 && distance(a, b) <= (b.length > 7 ? 2 : 1);
/** How a Romanised word sounds: brishti, bristi and brsti are the same. */
const skeleton = (w: string) =>
  w.replace(/sh/g, "s").replace(/bh|v/g, "b").replace(/ph/g, "f").replace(/dh/g, "d").replace(/th/g, "t").replace(/kh/g, "k").replace(/gh/g, "g").replace(/jh|z/g, "j").replace(/(.)\1+/g, "$1").replace(/(?!^)[aeiouy]/g, "");
/** Common words close to an idea's word. They are never "repaired" into it. */
const ORDINARY = new Set(("come came down cone cold red green yellow black white brown grey gray pink bell bill bowl boil blow glow flow show snow care cure core cool coal ski oil time timetable tame name game same dine dose rose rise raise race rice nice train grain drain main pain gain vain ran run ring ride rate raid rail plain chain flat coat goat flood blood floor flour sing think link line fine mine nine wind kind mind hind earn learn heard herd word cord card more bore wore store spot shot chop shop sheep slip slap feed weed spend send sand band hand bend full tall hall mall cell sell tell well hell " +
  "there where their these those other mother father water's great create break bread breath leaf leave's beast beach reach teach peach heart hearth north south mouth month house horse nurse course source score store story study steady ready party partly pretty please police place palace piece peace price prize pride bride bridge fridge friend front point paint print's joint mount amount count country county court shout short shirt skirt start smart small smell spell shell still skill skull stand stamp steam stream street strong string swing thing think thank tank bank blank plank " +
  "pasta paste taste waste master minister sister system stage storage orange change chance dance france fence sense since prince principal circle's cycle recycle simple sample example temple people purple couple double's trouble table cable stable able marriage carriage message massage village college college's cottage office offer coffee toffee balance finance romance relax reflex sauce saucer").split(" "));

export interface Read {
  ideas: Idea[];
  /** Words with a meaning that stands in no list. */
  unknown: string[];
  /** What was read differently, as "rane → rain". */
  heard: string[];
}
/** The ideas in a question, in English, Bengali or Banglish. */
export function read(question: string): Read {
  const ideas = new Set<Idea>();
  const unknown: string[] = [];
  const heard: string[] = [];
  let text = question.normalize("NFC").replace(/[\u200c\u200d]/g, "").toLowerCase().replace(/[’`]/g, "'");
  for (const [words, one] of TOGETHER) text = text.replace(words, one);
  // Repair the halves of a pair first: "binary sarch" is "binary search".
  for (const [half, other] of [["binary", "search"], ["sliding", "window"], ["escape", "velocity"], ["golden", "angle"], ["dynamic", "programming"], ["priority", "queue"]]) {
    const words = text.split(/\s+/);
    const at = words.findIndex((word, i) => i + 1 < words.length && close(word, half) && close(words[i + 1].replace(/[?.!,]+$/, ""), other));
    if (at >= 0) { heard.push(`${words[at]} ${words[at + 1]} → ${half} ${other}`); words.splice(at, 2, half + other); text = words.join(" "); }
  }
  const add = (list: Idea[]) => list.forEach((idea) => ideas.add(idea));
  for (const word of text.match(/[a-z][a-z']*|\d+(?:\.\d+)?d?/g) ?? []) {
    const plain = word.replace(/'s?$/, "").replace(/'/g, "");
    if (EXACT.has(plain)) { add(EXACT.get(plain)!); continue; }
    if (EMPTY.has(word) || EMPTY.has(plain) || plain.length < 2 || /^\d/.test(plain)) continue;
    const known = near(plain);
    if (known) { heard.push(`${plain} → ${known}`); add(EXACT.get(known)!); } else unknown.push(plain);
  }
  for (const word of text.match(/[\u0980-\u09FF]+/g) ?? []) {
    if (/^[০-৯]+$/.test(word)) continue;
    const found = BENGALI.filter(([form]) => word.startsWith(form) && word.length - form.length <= (form.length < 3 ? 2 : 4)).sort((a, b) => b[0].length - a[0].length);
    if (found.length) add(found.filter(([form]) => form.length === found[0][0].length).map(([, idea]) => idea));
    else if (!EMPTY_BN.test(word)) unknown.push(word);
  }
  return { ideas: Array.from(ideas), unknown, heard };
}
/** The word of an idea that a mistyped word stands for. A short word must also sound the same, so "cheye" is not read as "chere". */
function near(word: string): string | null {
  if (ORDINARY.has(word) || EMPTY.has(word) || word.length < 4) return null;
  const most = word.length >= 8 ? 2 : 1;
  const sound = skeleton(word);
  const close = LATIN.filter((form) => form[0] === word[0] && Math.abs(form.length - word.length) <= most).map((form) => ({ form, d: distance(word, form) }))
    .filter(({ form, d }) => d <= most && (word.length > 5 || skeleton(form) === sound)).sort((a, b) => a.d - b.d);
  const same = (forms: string[]) => forms.length > 0 && forms.every((form) => String(EXACT.get(form)) === String(EXACT.get(forms[0])));
  const best = close.filter(({ d }) => d === close[0].d).map(({ form }) => form);
  if (same(best)) return best[0];
  const alike = (best.length ? best : sound.length < 3 ? [] : LATIN).filter((form) => skeleton(form) === sound && distance(word, form) <= 2);
  return same(alike) ? alike[0] : null;
}
