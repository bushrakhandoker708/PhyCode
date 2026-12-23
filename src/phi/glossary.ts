import { t, type T } from "./words.ts";

/**
 * Short answers for physics words that PhyCode has no lesson or experiment for. General textbook knowledge, written by hand.
 * Phi says each time that there is no experiment here to test them with.
 */
export interface Term {
  id: string;
  /** English names, the usual one first, then Bengali names. */
  names: string[];
  bengali: string[];
  say: T;
  /** An everyday word. It only counts when the question asks for nothing else: “what is mass”, not “the mass of the Sun”. */
  everyday?: true;
}

const term = (names: string, bengali: string, en: string, bn: string, everyday?: true): Term => {
  const list = names.split("|");
  return { id: list[0], names: list, bengali: bengali ? bengali.split("|") : [], say: t(en, bn), everyday };
};

export const TERMS: Term[] = [
  term("antiparticle|anti particle|anti-particle", "প্রতিকণা|অ্যান্টিপার্টিকেল", "Every kind of particle has a partner with the same mass and the opposite charge: its antiparticle. The partner of the electron is the positron. When the two meet, they can vanish and leave light behind. A few neutral particles, such as the photon, are their own antiparticle.", "প্রতিটা কণার একটা সঙ্গী আছে, যার ভর একই কিন্তু আধান উল্টো: তার প্রতিকণা। ইলেকট্রনের প্রতিকণা পজিট্রন। দুটো মিললে তারা মিলিয়ে গিয়ে আলো রেখে যেতে পারে। ফোটনের মতো কিছু নিরপেক্ষ কণা নিজেই নিজের প্রতিকণা।"),
  term("antimatter|anti matter|anti-matter", "প্রতিপদার্থ|অ্যান্টিম্যাটার", "Antimatter is matter built from antiparticles. An anti-hydrogen atom has a positron around an antiproton. It is made in tiny amounts in laboratories. Nobody knows yet why the universe holds so much more matter than antimatter.", "প্রতিকণা দিয়ে গড়া পদার্থই প্রতিপদার্থ। গবেষণাগারে খুব অল্প বানানো হয়। মহাবিশ্বে প্রতিপদার্থের চেয়ে পদার্থ এত বেশি কেন, তা এখনো জানা যায়নি।"),
  term("positron", "পজিট্রন", "The positron is the antiparticle of the electron: the same mass, but a positive charge.", "পজিট্রন হলো ইলেকট্রনের প্রতিকণা: ভর একই, কিন্তু আধান ধনাত্মক।"),
  term("elementary particle|subatomic particle|fundamental particle", "মৌলিক কণা", "An elementary particle is one that is not known to be made of anything smaller. Electrons, quarks and photons are examples. Protons are not, because quarks are inside them.", "যে কণা আরও ছোট কিছু দিয়ে তৈরি বলে জানা নেই, সেটাই মৌলিক কণা। যেমন ইলেকট্রন, কোয়ার্ক, ফোটন। প্রোটন মৌলিক নয়, তার ভিতরে কোয়ার্ক আছে।"),
  term("electron", "ইলেকট্রন", "An electron is a tiny particle with a negative charge. Electrons fill the outer part of every atom. Electrons that drift through a wire are an electric current.", "ইলেকট্রন ঋণাত্মক আধানের খুব ছোট কণা। প্রতিটা পরমাণুর বাইরের দিকে থাকে। তারের মধ্যে ইলেকট্রনের চলাই বিদ্যুৎ প্রবাহ।"),
  term("proton", "প্রোটন", "A proton is a particle in the nucleus of an atom, with a positive charge. The number of protons decides which element the atom is. One proton is hydrogen.", "প্রোটন পরমাণুর নিউক্লিয়াসের ধনাত্মক কণা। প্রোটনের সংখ্যাই ঠিক করে পরমাণুটা কোন মৌল। একটা প্রোটন মানে হাইড্রোজেন।"),
  term("neutron", "নিউট্রন", "A neutron is a particle in the nucleus of an atom. It has no charge and is slightly heavier than a proton.", "নিউট্রন পরমাণুর নিউক্লিয়াসের কণা। এর কোনো আধান নেই, আর প্রোটনের চেয়ে সামান্য ভারী।"),
  term("neutron star", "নিউট্রন তারা", "A neutron star is what can remain when a heavy star explodes. It has more mass than the Sun in a ball about 20 km wide.", "ভারী তারা বিস্ফোরিত হলে নিউট্রন তারা থেকে যেতে পারে। সূর্যের চেয়ে বেশি ভর, অথচ মাত্র প্রায় ২০ কিমি চওড়া।"),
  term("neutrino", "নিউট্রিনো", "A neutrino is a very light particle without charge. Huge numbers from the Sun pass through you every second, and almost none of them touch anything.", "নিউট্রিনো আধানহীন, অত্যন্ত হালকা কণা। সূর্য থেকে আসা অসংখ্য নিউট্রিনো প্রতি সেকেন্ডে তোমার ভিতর দিয়ে চলে যায়, প্রায় কিছুই ছোঁয় না।"),
  term("quark", "কোয়ার্ক", "Quarks are the particles inside protons and neutrons. A proton holds two up quarks and one down quark. A quark has never been seen alone.", "প্রোটন আর নিউট্রনের ভিতরের কণা হলো কোয়ার্ক। প্রোটনে দুটো আপ আর একটা ডাউন কোয়ার্ক। একা কোনো কোয়ার্ক কখনো দেখা যায়নি।"),
  term("photon", "ফোটন", "A photon is the smallest packet of light. It has no mass when at rest, and it always travels at the speed of light in empty space.", "ফোটন হলো আলোর সবচেয়ে ছোট প্যাকেট। এর স্থির ভর নেই, আর শূন্যস্থানে সবসময় আলোর বেগে চলে।"),
  term("higgs boson|higgs", "হিগস", "The Higgs boson is a particle found at CERN in 2012. It belongs to a field that fills all space and gives elementary particles such as the electron their mass.", "হিগস বোসন ২০১২ সালে CERN এ পাওয়া কণা। এটা এমন এক ক্ষেত্রের অংশ, যা ইলেকট্রনের মতো মৌলিক কণাকে ভর দেয়।"),
  term("atom", "পরমাণু", "An atom is the smallest piece of an element. It has a tiny, heavy nucleus of protons and neutrons, and electrons around it. Nearly all of its mass is in the nucleus.", "পরমাণু হলো মৌলের সবচেয়ে ছোট অংশ। মাঝে প্রোটন আর নিউট্রনের ছোট, ভারী নিউক্লিয়াস, চারপাশে ইলেকট্রন। প্রায় সব ভর নিউক্লিয়াসে।"),
  term("molecule", "অণু", "A molecule is two or more atoms held together. A water molecule has two hydrogen atoms and one oxygen atom.", "দুই বা বেশি পরমাণু একসঙ্গে জুড়ে থাকলে অণু। পানির অণুতে দুটো হাইড্রোজেন আর একটা অক্সিজেন।"),
  term("nuclear fission|fission", "ফিশন|নিউক্লীয় বিভাজন", "Fission is the splitting of a heavy nucleus, such as uranium, into two lighter ones. It frees energy. Nuclear power stations use it.", "ইউরেনিয়ামের মতো ভারী নিউক্লিয়াস ভেঙে দুটো হালকা হওয়াই ফিশন। এতে শক্তি বের হয়। পারমাণবিক বিদ্যুৎকেন্দ্রে এটাই কাজে লাগে।"),
  term("nuclear fusion|fusion", "ফিউশন", "Fusion is the joining of light nuclei into a heavier one. It frees energy. The Sun shines because hydrogen fuses into helium in its core.", "হালকা নিউক্লিয়াস জুড়ে ভারী হওয়াই ফিউশন। এতে শক্তি বের হয়। সূর্যের কেন্দ্রে হাইড্রোজেন জুড়ে হিলিয়াম হয়, তাই সূর্য জ্বলে।"),
  term("radioactivity|radioactive decay|radioactive", "তেজস্ক্রিয়তা|তেজস্ক্রিয়", "Some nuclei are unstable. They change by themselves and send out radiation. You cannot say when one nucleus will decay, but half of a large number is always gone after one half-life.", "কিছু নিউক্লিয়াস অস্থির। নিজে থেকেই বদলায় আর বিকিরণ ছাড়ে। একটা কখন বদলাবে বলা যায় না, কিন্তু এক অর্ধায়ু পরে অনেকগুলোর অর্ধেক বদলে যায়।"),
  term("black hole|blackhole", "কৃষ্ণগহ্বর|ব্ল্যাক হোল", "A black hole is a place where so much mass sits in so little space that not even light can leave it. From far away it pulls like any other object of the same mass. It does not suck everything in.", "যেখানে এত কম জায়গায় এত বেশি ভর যে আলোও বের হতে পারে না, সেটাই কৃষ্ণগহ্বর। দূর থেকে এর টান একই ভরের অন্য বস্তুর মতোই। এটা সবকিছু গিলে ফেলে না।"),
  term("event horizon", "ঘটনা দিগন্ত", "The event horizon is the border around a black hole. What crosses it, light too, cannot come back.", "কৃষ্ণগহ্বরের চারপাশের সীমানাই ঘটনা দিগন্ত। একবার পার হলে আলোও ফিরতে পারে না।"),
  term("special relativity|relativity|e = mc2|e=mc2|e = mc^2|e=mc^2", "আপেক্ষিকতা", "Einstein's special relativity says that light in empty space has the same speed for everybody. So moving clocks run slow, and mass is a form of energy: E = mc². His general relativity describes gravity as curved space and time.", "আইনস্টাইনের বিশেষ আপেক্ষিকতা বলে, শূন্যস্থানে আলোর বেগ সবার কাছে একই। তাই চলমান ঘড়ি ধীরে চলে, আর ভরও এক ধরনের শক্তি: E = mc²। সাধারণ আপেক্ষিকতা মহাকর্ষকে বাঁকা স্থান-কাল হিসেবে দেখে।"),
  term("quantum mechanics|quantum physics|quantum theory|quantum", "কোয়ান্টাম", "Quantum physics describes very small things such as atoms. There, energy often comes in fixed steps, and we can only calculate how likely a result is, not which one we will get.", "পরমাণুর মতো খুব ছোট জিনিসের নিয়মই কোয়ান্টাম পদার্থবিজ্ঞান। সেখানে শক্তি প্রায়ই নির্দিষ্ট ধাপে আসে, আর কোনো ফলের শুধু সম্ভাবনা হিসাব করা যায়।"),
  term("quantum gravity", "কোয়ান্টাম মহাকর্ষ", "Quantum gravity would be one theory for both the very small and for gravity. There are ideas, but none has been confirmed by an experiment. This is an open question.", "খুব ছোট জিনিস আর মহাকর্ষ, দুটোকে এক তত্ত্বে আনাই কোয়ান্টাম মহাকর্ষ। অনেক ধারণা আছে, কিন্তু কোনোটাই পরীক্ষায় নিশ্চিত হয়নি। প্রশ্নটা এখনো খোলা।"),
  term("dark matter", "ডার্ক ম্যাটার|গুপ্ত পদার্থ", "Stars in galaxies move as if there were much more mass than we can see. Dark matter is the name for this unseen mass. What it is made of is not known.", "গ্যালাক্সির তারাগুলো এমনভাবে চলে, যেন দেখা ভরের চেয়ে অনেক বেশি ভর আছে। সেই অদেখা ভরের নাম ডার্ক ম্যাটার। সেটা কী দিয়ে তৈরি, জানা নেই।"),
  term("dark energy", "ডার্ক এনার্জি|গুপ্ত শক্তি", "The universe expands, and this expansion is getting faster. Dark energy is the name for the unknown cause.", "মহাবিশ্ব বড় হচ্ছে, আর তা দিন দিন দ্রুততর হচ্ছে। এর অজানা কারণের নাম ডার্ক এনার্জি।"),
  term("big bang", "বিগ ব্যাং|মহাবিস্ফোরণ", "About 13.8 billion years ago the whole universe was extremely hot and dense, and it has been expanding and cooling since. That is the Big Bang. It was not an explosion at one place in empty space.", "প্রায় ১৩৮০ কোটি বছর আগে পুরো মহাবিশ্ব ছিল ভীষণ গরম আর ঘন। তারপর থেকে বড় আর ঠান্ডা হচ্ছে। এটাই বিগ ব্যাং। এটা ফাঁকা জায়গার কোনো এক বিন্দুতে বিস্ফোরণ ছিল না।"),
  term("light year|light-year|lightyear|light years", "আলোকবর্ষ", "A light-year is a distance, not a time: how far light travels in one year, about 9.5 million million km.", "আলোকবর্ষ সময় নয়, দূরত্ব: আলো এক বছরে যতটা যায়, প্রায় ৯.৫ লক্ষ কোটি কিমি।"),
  term("speed of light", "আলোর বেগ|আলোর গতি", "In empty space light travels 299,792,458 metres each second, about 300,000 km/s. Nothing with mass can reach that speed.", "শূন্যস্থানে আলো প্রতি সেকেন্ডে ২৯৯,৭৯২,৪৫৮ মিটার যায়, প্রায় ৩ লক্ষ কিমি। ভর আছে এমন কিছুই এই বেগে পৌঁছাতে পারে না।"),
  term("galaxy|galaxies|milky way", "গ্যালাক্সি|ছায়াপথ", "A galaxy is a very large group of stars, gas and dust, held together by gravity. Ours is the Milky Way, with at least 100 billion stars.", "তারা, গ্যাস আর ধুলার বিশাল দল, যা মহাকর্ষে বাঁধা, সেটাই গ্যালাক্সি। আমাদেরটা মিল্কিওয়ে, অন্তত ১০ হাজার কোটি তারা।"),
  term("star", "তারা|নক্ষত্র", "A star is a huge hot ball of gas that makes its own light. Fusion in its core pushes outwards and gravity pulls inwards. While the two balance, the star is stable.", "তারা হলো গরম গ্যাসের বিশাল গোলক, যা নিজেই আলো দেয়। কেন্দ্রের ফিউশন বাইরে ঠেলে, মহাকর্ষ ভিতরে টানে। দুটো সমান থাকলে তারা স্থির থাকে।", true),
  term("escape velocity|escape speed", "মুক্তিবেগ", "Escape velocity is the speed you need to leave a planet for good without pushing any more. From the surface of the Earth it is about 11.2 km/s, without air.", "আর ঠেলা না দিয়ে চিরতরে গ্রহ ছেড়ে যেতে যে বেগ লাগে, সেটাই মুক্তিবেগ। বাতাস বাদ দিলে পৃথিবীর পৃষ্ঠ থেকে প্রায় ১১.২ কিমি/সেকেন্ড।"),
  term("sky blue|blue sky|sky is blue", "আকাশ নীল", "Sunlight holds all colours. Molecules of air scatter blue light much more than red light, so blue reaches your eyes from every direction of the sky.", "সূর্যের আলোয় সব রঙ আছে। বাতাসের অণু লালের চেয়ে নীল আলো অনেক বেশি ছড়ায়, তাই আকাশের সব দিক থেকে নীল চোখে আসে।"),
  term("light", "আলো", "Light is a wave of electric and magnetic fields that also arrives in packets, called photons. The length of the wave decides the colour.", "আলো হলো তড়িৎ ও চৌম্বক ক্ষেত্রের তরঙ্গ, যা আবার প্যাকেটেও আসে, নাম ফোটন। তরঙ্গের দৈর্ঘ্যই রঙ ঠিক করে।", true),
  term("refraction", "প্রতিসরণ", "Refraction is the bending of light when it enters another material at an angle, because it has another speed there. That is why a straw in water looks broken.", "আলো কোণ করে অন্য মাধ্যমে ঢুকলে বেগ বদলায়, তাই বেঁকে যায়। এটাই প্রতিসরণ। এজন্যই পানিতে রাখা পাইপ ভাঙা দেখায়।"),
  term("reflection", "প্রতিফলন", "Reflection is light or sound bouncing off a surface. At a smooth mirror it leaves at the same angle at which it came.", "আলো বা শব্দ কোনো তলে লেগে ফিরে এলে প্রতিফলন। মসৃণ আয়নায় যে কোণে আসে, সেই কোণেই ফিরে যায়।"),
  term("sound", "শব্দ", "Sound is a wave of pressure in air, water or solids. In air at 20 °C it travels at about 343 m/s. In empty space there is no sound.", "শব্দ হলো বাতাস, পানি বা কঠিনের মধ্যে চাপের তরঙ্গ। ২০ °C বাতাসে প্রায় ৩৪৩ মি/সে। শূন্যস্থানে শব্দ নেই।", true),
  term("wave", "তরঙ্গ", "A wave carries energy from place to place, while the material itself only moves to and fro. Its speed is frequency times wavelength.", "তরঙ্গ শক্তি এক জায়গা থেকে অন্য জায়গায় নেয়, কিন্তু মাধ্যমটা শুধু এদিক-ওদিক দোলে। বেগ = কম্পাঙ্ক × তরঙ্গদৈর্ঘ্য।", true),
  term("frequency", "কম্পাঙ্ক", "Frequency is how many times something repeats in one second. Its unit is the hertz, Hz.", "এক সেকেন্ডে কিছু কতবার ঘটে, সেটাই কম্পাঙ্ক। একক হার্টজ, Hz।"),
  term("wavelength", "তরঙ্গদৈর্ঘ্য", "Wavelength is the distance from one crest of a wave to the next.", "তরঙ্গের এক চূড়া থেকে পরের চূড়ার দূরত্বই তরঙ্গদৈর্ঘ্য।"),
  term("entropy", "এনট্রপি", "Entropy measures in how many ways the small parts can be arranged while the whole looks the same. In a closed system it does not go down. That is why milk mixes into tea and never unmixes.", "বাইরে থেকে একই দেখালেও ভিতরের ছোট অংশগুলো কতভাবে সাজানো যায়, এনট্রপি তার মাপ। বিচ্ছিন্ন ব্যবস্থায় এটা কমে না। তাই দুধ চায়ে মেশে, আর আলাদা হয় না।"),
  term("temperature", "তাপমাত্রা", "Temperature tells how strongly the small particles of a thing move about on average. Heat flows by itself from the hotter thing to the colder one.", "কোনো জিনিসের কণাগুলো গড়ে কতটা কাঁপছে, তাপমাত্রা তার মাপ। তাপ নিজে থেকে গরম থেকে ঠান্ডার দিকে যায়।"),
  term("heat", "তাপ", "Heat is energy that moves because of a difference in temperature. A thing has a temperature. It does not “contain heat”.", "তাপমাত্রার পার্থক্যের কারণে যে শক্তি এক জায়গা থেকে অন্য জায়গায় যায়, সেটাই তাপ।", true),
  term("electric charge|charge", "আধান|চার্জ", "Electric charge is a property of particles. It is positive or negative. Equal signs push each other away, and opposite signs attract.", "আধান কণার একটা বৈশিষ্ট্য, ধনাত্মক বা ঋণাত্মক। একই চিহ্ন বিকর্ষণ করে, উল্টো চিহ্ন আকর্ষণ করে।"),
  term("electric current|electricity|current", "তড়িৎ প্রবাহ|বিদ্যুৎ প্রবাহ|বিদ্যুৎ", "An electric current is charge that flows, for example electrons in a wire. It is measured in amperes. Voltage drives it and resistance limits it: current = voltage / resistance.", "আধানের প্রবাহই বিদ্যুৎ প্রবাহ, যেমন তারে ইলেকট্রন। একক অ্যাম্পিয়ার। ভোল্টেজ চালায়, রোধ কমায়: প্রবাহ = ভোল্টেজ / রোধ।"),
  term("voltage", "ভোল্টেজ|বিভব পার্থক্য", "Voltage is the energy that each unit of charge gets between two points. 1 volt is 1 joule for each coulomb.", "দুই বিন্দুর মধ্যে প্রতি একক আধান যে শক্তি পায়, সেটাই ভোল্টেজ। ১ ভোল্ট = প্রতি কুলম্বে ১ জুল।"),
  term("electrical resistance|ohm's law|ohms law|resistance", "রোধ|ওহমের সূত্র", "Resistance tells how hard it is for a current to flow. For many materials at a steady temperature, voltage = current × resistance. That is Ohm's law.", "প্রবাহ চলা কত কঠিন, রোধ তার মাপ। স্থির তাপমাত্রায় অনেক পদার্থের জন্য ভোল্টেজ = প্রবাহ × রোধ। এটাই ওহমের সূত্র।"),
  term("magnetism|magnetic field|magnet|magnetic", "চুম্বক|চৌম্বক", "Moving charges make magnetic fields. In a magnet, the tiny fields of very many electrons point the same way and add up. Equal poles push each other away, opposite poles attract.", "চলমান আধান চৌম্বক ক্ষেত্র তৈরি করে। চুম্বকে অসংখ্য ইলেকট্রনের ছোট ক্ষেত্র একদিকে সাজানো থাকে, তাই যোগ হয়। একই মেরু বিকর্ষণ করে, উল্টো মেরু আকর্ষণ করে।"),
  term("electric motor", "বৈদ্যুতিক মোটর", "A wire that carries a current feels a force in a magnetic field. In an electric motor that force turns a coil again and again.", "চৌম্বক ক্ষেত্রে বিদ্যুৎবাহী তার বল পায়। বৈদ্যুতিক মোটরে সেই বল একটা কুণ্ডলীকে বারবার ঘোরায়।"),
  term("friction", "ঘর্ষণ", "Friction is the force between two touching surfaces that works against sliding. It turns energy of motion into heat. Without it you could not walk.", "দুটো তল ছুঁয়ে থাকলে পিছলানোর বিরুদ্ধে যে বল, সেটাই ঘর্ষণ। গতিশক্তিকে তাপে বদলায়। ঘর্ষণ ছাড়া হাঁটা যেত না।"),
  term("centripetal force|centripetal", "কেন্দ্রমুখী", "To move in a circle, a thing must be pulled towards the centre all the time. That pull is called the centripetal force: m v² / r. Gravity does this job for a satellite, a string for a stone.", "বৃত্তে চলতে হলে সবসময় কেন্দ্রের দিকে টান লাগে। সেটাই কেন্দ্রমুখী বল: m v² / r। উপগ্রহের জন্য কাজটা করে মহাকর্ষ, পাথরের জন্য সুতা।"),
  term("potential energy", "বিভবশক্তি|স্থিতিশক্তি", "Potential energy is energy stored by position. A thing of mass m lifted by a height h near the ground gains m × g × h. When it falls, this becomes kinetic energy.", "অবস্থানের কারণে জমা শক্তিই বিভবশক্তি। মাটির কাছে m ভরের জিনিস h উচ্চতায় তুললে m × g × h বাড়ে। পড়ার সময় সেটা গতিশক্তি হয়।"),
  term("conservation of energy|energy conservation", "শক্তির সংরক্ষণ|শক্তির নিত্যতা", "Energy is never made or lost. It only changes its form or moves to another thing. A rolling ball stops because its energy becomes heat, not because the energy is gone.", "শক্তি তৈরি বা ধ্বংস হয় না, শুধু রূপ বদলায় বা অন্যখানে যায়। গড়ানো বল থামে কারণ শক্তি তাপ হয়ে যায়, হারিয়ে যায় না।"),
  term("inertia", "জড়তা", "Inertia means that a thing keeps its velocity until a force changes it. More mass means more inertia.", "বল না লাগা পর্যন্ত জিনিস নিজের বেগ ধরে রাখে, সেটাই জড়তা। ভর বেশি হলে জড়তাও বেশি।"),
  term("terminal velocity|terminal speed", "প্রান্তিক বেগ", "When a thing falls through air, the push of the air grows with its speed. Once that push is as large as the weight, it stops speeding up. That steady speed is the terminal velocity.", "বাতাসে পড়ার সময় বেগ বাড়লে বাতাসের বাধাও বাড়ে। বাধা ওজনের সমান হলে আর বেগ বাড়ে না। সেই স্থির বেগই প্রান্তিক বেগ।"),
  term("mass", "ভর", "Mass tells how much matter a thing has, and how hard it is to speed it up. It is measured in kilograms and is the same on the Moon.", "কোনো জিনিসে কতটা পদার্থ আছে আর তার বেগ বদলানো কত কঠিন, ভর তার মাপ। একক কেজি। চাঁদেও একই থাকে।", true),
  term("weight", "ওজন", "Weight is the force of gravity on a thing: mass × g, in newtons. On the Moon your mass is the same, but your weight is about one sixth.", "মহাকর্ষ কোনো জিনিসকে যে বলে টানে, সেটাই ওজন: ভর × g, একক নিউটন। চাঁদে ভর একই, ওজন প্রায় ছয় ভাগের এক ভাগ।", true),
  term("speed", "দ্রুতি", "Speed tells how fast something moves: distance divided by time. Velocity is speed together with a direction.", "কত দ্রুত চলছে, সেটাই দ্রুতি: দূরত্ব ÷ সময়। দিকসহ বললে সেটা বেগ।", true),
  term("power", "ক্ষমতা", "Power tells how fast energy is used: energy divided by time. 1 watt is 1 joule each second.", "কত দ্রুত শক্তি খরচ হয়, সেটাই ক্ষমতা: শক্তি ÷ সময়। ১ ওয়াট = সেকেন্ডে ১ জুল।", true),
  term("work", "কাজ", "In physics, work is force times the distance moved along the force. If you hold a heavy bag still, you get tired but do no work on the bag.", "পদার্থবিজ্ঞানে কাজ = বল × বলের দিকে সরণ। ভারী ব্যাগ স্থির ধরে রাখলে ক্লান্ত হও, কিন্তু ব্যাগের উপর কোনো কাজ হয় না।", true),
  term("torque", "টর্ক", "Torque is how strongly a force turns something: the force times its distance from the axis, measured at a right angle. That is why a door handle is far from the hinge.", "বল কতটা জোরে ঘোরায়, সেটাই টর্ক: বল × অক্ষ থেকে লম্ব দূরত্ব। তাই দরজার হাতল কব্জা থেকে দূরে থাকে।"),
  // Added for the conversation upgrade.
  term("half-life|half life|halflife", "অর্ধায়ু", "The half-life is the time after which half of a radioactive material has decayed. After two half-lives a quarter is left, after three an eighth. You cannot say when one single nucleus will decay.", "তেজস্ক্রিয় পদার্থের অর্ধেক ভেঙে যেতে যত সময় লাগে, সেটাই অর্ধায়ু। দুই অর্ধায়ু পরে চার ভাগের এক ভাগ থাকে, তিনটার পরে আট ভাগের এক ভাগ। একটা নির্দিষ্ট নিউক্লিয়াস কখন ভাঙবে বলা যায় না।"),
  term("interference", "ব্যতিচার", "Interference is what happens when two waves meet: they add up. Crest on crest makes a larger wave, crest on trough makes them cancel.", "দুটো তরঙ্গ মিললে যোগ হয়, এটাই ব্যতিচার। চূড়ার সঙ্গে চূড়া মিললে বড় তরঙ্গ হয়, চূড়ার সঙ্গে খাদ মিললে কাটাকাটি হয়।"),
  term("diffraction", "অপবর্তন", "Diffraction is the spreading of a wave behind a gap or an edge. It is strongest when the gap is about as wide as one wavelength.", "ফাঁক বা কিনারা পেরিয়ে তরঙ্গের ছড়িয়ে পড়াই অপবর্তন। ফাঁকটা এক তরঙ্গদৈর্ঘ্যের কাছাকাছি হলে সবচেয়ে বেশি হয়।"),
  term("doppler effect|doppler shift|doppler", "ডপলার", "The Doppler effect is the change of frequency when a source of waves and you move towards or away from each other. Coming closer the pitch is higher, going away it is lower.", "তরঙ্গের উৎস আর তুমি কাছে এলে বা দূরে গেলে কম্পাঙ্ক বদলে যায়, এটাই ডপলার প্রভাব। কাছে এলে সুর চড়া শোনায়, দূরে গেলে নিচু।"),
  term("resonance", "অনুনাদ|রেজোন্যান্স", "Resonance is a strong swing from small pushes. It happens when the pushes have the same frequency as the thing's own swing.", "অল্প ধাক্কায় বড় দোলনই অনুনাদ। ধাক্কার কম্পাঙ্ক জিনিসটার নিজের কম্পাঙ্কের সমান হলে এটা ঘটে।"),
  term("simple harmonic motion|harmonic motion|oscillation", "সরল ছন্দিত গতি|সরল দোলন গতি|দোলন", "Simple harmonic motion is an even swing to and fro. The pull back to the middle grows in step with the distance from the middle, so every swing takes the same time.", "মাঝ থেকে যত দূরে, মাঝের দিকে টান তত বেশি। এতে সমান তালে যে দোলন হয়, সেটাই সরল ছন্দিত গতি। প্রতিটা দোলনে একই সময় লাগে।"),
  term("pendulum", "দোলক|পেন্ডুলাম", "A pendulum is a weight that swings on a string or rod. For small swings its time depends only on the length and on gravity, not on the weight.", "সুতা বা দণ্ডে ঝুলে দোলে এমন ভরই দোলক। ছোট দোলনে সময় নির্ভর করে শুধু দৈর্ঘ্য আর মহাকর্ষের ওপর, ভরের ওপর নয়।"),
  term("hooke's law|hookes law|hooke law|spring constant", "হুকের সূত্র", "Hooke's law says that a spring pulls back with a force that grows in step with the stretch: twice the stretch, twice the force. It holds until the spring is stretched too far.", "হুকের সূত্র বলে, স্প্রিং যত টানো, তত জোরে ফেরে: দ্বিগুণ টানলে দ্বিগুণ বল। বেশি টেনে ফেললে আর খাটে না।"),
  term("uncertainty principle|heisenberg uncertainty|heisenberg", "অনিশ্চয়তা নীতি|অনিশ্চয়তার নীতি", "The uncertainty principle says that a particle cannot have an exact position and an exact momentum at the same time. The more exactly one is fixed, the less exact the other is.", "অনিশ্চয়তা নীতি বলে, একটা কণার অবস্থান আর ভরবেগ একসঙ্গে পুরোপুরি নিশ্চিত হতে পারে না। একটা যত নিশ্চিত, অন্যটা তত অনিশ্চিত।"),
  term("photoelectric effect|photo electric effect", "আলোক তড়িৎ ক্রিয়া|আলোকতড়িৎ|ফটোইলেকট্রিক", "In the photoelectric effect, light knocks electrons out of a metal. It only works when each photon has enough energy, so the colour decides, not the brightness.", "আলো পড়ে ধাতু থেকে ইলেকট্রন বেরোনোই আলোক তড়িৎ ক্রিয়া। প্রতিটা ফোটনের যথেষ্ট শক্তি থাকতে হয়, তাই উজ্জ্বলতা নয়, রংই ঠিক করে।"),
  term("first law of thermodynamics|thermodynamics", "তাপগতিবিদ্যার প্রথম সূত্র|তাপগতিবিদ্যা", "Thermodynamics is about heat, work and energy. Its first law: the inner energy of a thing grows by the heat that goes in and falls by the work that it does.", "তাপগতিবিদ্যা তাপ, কাজ আর শক্তি নিয়ে। প্রথম সূত্র: যত তাপ ঢোকে অন্তঃশক্তি তত বাড়ে, আর বস্তু যত কাজ করে তত কমে।"),
  term("ideal gas law|ideal gas|gas law|gas laws", "আদর্শ গ্যাস|গ্যাসের সূত্র", "The ideal gas law ties together pressure, volume, amount and temperature of a gas: p V = n R T. Less volume or more heat means more pressure. The temperature is in kelvin.", "আদর্শ গ্যাসের সূত্র গ্যাসের চাপ, আয়তন, পরিমাণ আর তাপমাত্রাকে জোড়ে: p V = n R T। আয়তন কমলে বা গরম করলে চাপ বাড়ে। তাপমাত্রা কেলভিনে।"),
  term("coulomb's law|coulombs law|coulomb law|coulomb force", "কুলম্বের সূত্র", "Coulomb's law gives the force between two charges. It grows with both charges and falls with the square of the distance, just like gravity.", "কুলম্বের সূত্র দুই আধানের মধ্যকার বল দেয়। আধান বাড়লে বল বাড়ে, আর দূরত্বের বর্গের সঙ্গে কমে, মহাকর্ষের মতোই।"),
  term("electric field", "তড়িৎ ক্ষেত্র|তড়িৎক্ষেত্র", "An electric field is the space around a charge in which other charges feel a force. Its strength is the force on each coulomb: E = F / q.", "আধানের চারপাশে যেখানে অন্য আধান বল টের পায়, সেটাই তড়িৎ ক্ষেত্র। এর মান প্রতি কুলম্বে বল: E = F / q।"),
  term("newton's first law|newtons first law|newton first law|first law of motion|law of inertia", "নিউটনের প্রথম সূত্র", "Newton's first law: a thing stays at rest, or keeps moving straight at the same speed, until a force from outside changes that.", "নিউটনের প্রথম সূত্র: বাইরে থেকে বল না পেলে স্থির জিনিস স্থির থাকে, আর চলন্ত জিনিস একই বেগে সোজা চলতে থাকে।"),
  term("newton's third law|newtons third law|newton third law|third law of motion|action and reaction|action reaction", "নিউটনের তৃতীয় সূত্র|ক্রিয়া প্রতিক্রিয়া|ক্রিয়া-প্রতিক্রিয়া", "Newton's third law: when one thing pushes another, the other pushes back with an equal force in the opposite direction. The two forces act on different things.", "নিউটনের তৃতীয় সূত্র: একটা জিনিস আরেকটাকে ঠেললে, সেটাও সমান বলে উল্টো দিকে ঠেলে। বল দুটো আলাদা জিনিসের ওপর কাজ করে।"),
  term("derivative|differentiation|calculus", "অন্তরজ|অন্তরীকরণ|ক্যালকুলাস", "A derivative tells how fast something changes at one moment. On a graph it is the slope. Velocity is the derivative of position over time.", "কোনো কিছু এক মুহূর্তে কত দ্রুত বদলাচ্ছে, অন্তরজ সেটাই বলে। লেখচিত্রে এটা ঢাল। বেগ হলো সময়ের সাপেক্ষে অবস্থানের অন্তরজ।"),
  term("numerical integration|euler method|euler's method|time step|verlet|simulation step", "সংখ্যাগত সমাকলন", "Numerical integration finds a motion in many small time steps. In each step you calculate the force, change the velocity a little, and then the position. Simulations work this way.", "সংখ্যাগত সমাকলনে গতিটা অনেক ছোট সময়ের ধাপে বের করা হয়। প্রতি ধাপে বল হিসাব করো, বেগ একটু বদলাও, তারপর অবস্থান। সিমুলেশন এভাবেই চলে।"),
  term("recursion|recursive function|recursive", "রিকার্সন|রিকারশন", "Recursion means that a function calls itself with a smaller problem, until the problem is so small that the answer is known.", "ফাংশন যখন ছোট একটা সমস্যা নিয়ে নিজেকেই ডাকে, সেটাই রিকার্সন। সমস্যা যথেষ্ট ছোট হলে উত্তর জানা থাকে, তখন থামে।"),
  term("big o|big-o|time complexity|complexity", "বিগ ও|টাইম কমপ্লেক্সিটি", "Big O says how the work of a program grows with the amount of data. O(n) means twice the data, twice the work. O(n²) means twice the data, four times the work.", "ডেটা বাড়লে প্রোগ্রামের কাজ কীভাবে বাড়ে, Big O সেটা বলে। O(n): ডেটা দ্বিগুণ, কাজ দ্বিগুণ। O(n²): ডেটা দ্বিগুণ, কাজ চার গুণ।"),
  term("binary search", "বাইনারি সার্চ", "Binary search finds a value in a sorted list. It looks at the middle, drops the half that cannot hold the value, and repeats.", "বাইনারি সার্চ সাজানো তালিকায় মান খোঁজে। মাঝখানে দেখে, যে অর্ধেকে থাকতে পারে না সেটা বাদ দেয়, আবার একই কাজ করে।"),
  term("overfitting|over fitting|overfit", "ওভারফিটিং", "Overfitting means that a model has learned the examples by heart, with their noise, and does badly on new data.", "মডেল যখন উদাহরণগুলো মুখস্থ করে ফেলে আর নতুন তথ্যে ভুল করে, সেটাই ওভারফিটিং।"),
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FINDERS = TERMS.map((item) => ({ item, words: new RegExp(`(?<![a-z0-9])(?:${item.names.map(escape).join("|")})s?(?![a-z0-9])${item.bengali.length ? `|${item.bengali.map(escape).join("|")}` : ""}`) }));
/** What may stand around an everyday word when the question is only about that word. */
const FILLER = /\b(what|whats|is|are|does|do|the|an?|explain|define|describe|tell|me|us|about|mean(s|ing)?|of|in|physics|simply|simple|words?|please|can|could|you|i|know|want|to)\b|'s|কী|কি|কাকে|বলে|মানে|বোঝাও|ব্যাখ্যা|করো|সহজ|[\s?.,!।]/g;

/** Every term in the text with its place and length, the longest first. */
export const termsIn = (text: string) =>
  FINDERS.flatMap(({ item, words }) => {
    const hit = words.exec(text);
    return hit ? [{ item, at: hit.index, size: hit[0].length }] : [];
  }).sort((a, b) => b.size - a.size);

export const termIn = (text: string) =>
  termsIn(text).find(({ item, at, size }) => !item.everyday || (text.slice(0, at) + " " + text.slice(at + size)).replace(FILLER, "") === "");
export const termById = (id: string) => TERMS.find((item) => item.id === id);

// ---------- Spelling ----------
const SUBJECTS =
  "trigonometry gravity gravitation gravitational orbit orbits satellite satellites planet planets velocity acceleration accelerate momentum collision kinetic energy density pressure buoyancy buoyant float floating sinking archimedes newton force vector vectors direction projectile trajectory parabola sine cosine radians degrees evidence hypothesis counterexample precedence brackets function functions equation equations formula physics python distance particle particles matter orbital third second photon escape numerical integration derivative recursion algorithm simulation weight friction temperature";
const COMMANDS = "explain simple simply simpler understand difference between compare review mistake mistakes flashcard practice question quiz lesson trace debug wrong";
export const KNOWN = new Set([...SUBJECTS.split(" "), ...COMMANDS.split(" "), ...TERMS.flatMap(({ names }) => names.flatMap((name) => name.split(/[^a-z]+/)))].filter((word) => word.length > 4));
/** Correct words that look like a misspelt one. */
export const FINE = new Set("heart plant plants steal staple worse course source forces lights stars waves place plate plane planes sound sounds station notion nation patient partial quality actor factor sector county valley motion motions reaction rotation correct connect protect product direct fraction".split(" "));

/** How many letters must be added, lost, changed or swapped. */
export function distance(a: string, b: string): number {
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** Repairs small typing mistakes in words that Phi knows. Two equally near words mean that nothing is changed. */
export const spell = (text: string): string =>
  text.replace(/[A-Za-z]{5,}/g, (word) => {
    const small = word.toLowerCase();
    if (KNOWN.has(small) || FINE.has(small) || KNOWN.has(small.replace(/s$/, ""))) return word;
    const allowed = small.length > 7 ? 2 : 1;
    let best: string | undefined;
    let least = allowed + 1;
    let tie = false;
    KNOWN.forEach((known) => {
      if (known[0] !== small[0] || Math.abs(known.length - small.length) > allowed) return;
      const d = distance(small, known);
      if (d < least) [best, least, tie] = [known, d, false];
      else if (d === least && d <= allowed) tie = true;
    });
    return best && !tie ? best : word;
  });
