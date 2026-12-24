/** The investigations of /why: questions with a checked short answer, its sources, and only the activities that really exist for it. How a question is matched to them is in discover.ts. */
export interface Source {
  title: string;
  who: string;
  href: string;
}

/** A way into a question. Only the ones that exist are listed for an entry. */
export type Way = "simple" | "visual" | "maths" | "experiment" | "code" | "bengali";
export const WAY_LABEL: Record<Way, string> = {
  simple: "Explain simply",
  visual: "Show me visually",
  maths: "Explore the mathematics",
  experiment: "Run an experiment",
  code: "Solve a coding challenge",
  bengali: "Explain in Bengali",
};

export interface Investigation {
  /** Address of its page: /why/<id>. */
  id: string;
  question: string;
  /** Two or three sentences that are true without the rest of the page. */
  answer: string;
  /** Read more: short paragraphs. */
  deeper: string[];
  /** The physics ideas, each in one line. */
  physics: { name: string; line: string }[];
  maths?: { title: string; lines: string[]; note: string };
  /** The interactive drawing on the investigation page, by name. */
  experiment?: "rain";
  /** A coding problem on /solve and why it belongs to this question. */
  challenge?: { problem: string; why: string };
  /** Existing PhyCode pages that go further. */
  more?: { title: string; href: string; why: string }[];
  sources: Source[];
  /** Questions it leads to: an id of another investigation, or a page that exists. */
  related: { q: string; id?: string; href?: string }[];
  /** Written with AI help. Not shown as checked until a Bengali speaker has read it. */
  bengali?: { answer: string; checked: false };
}

const USGS_CONDENSATION: Source = { title: "Condensation and the water cycle", who: "U.S. Geological Survey, Water Science School", href: "https://www.usgs.gov/water-science-school/science/condensation-and-water-cycle" };
const USGS_PRECIPITATION: Source = { title: "Precipitation and the water cycle", who: "U.S. Geological Survey, Water Science School", href: "https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle" };
const LAWRENCE: Source = { title: "The relationship between relative humidity and the dewpoint temperature in moist air (2005)", who: "M. G. Lawrence, Bulletin of the American Meteorological Society", href: "https://doi.org/10.1175/BAMS-86-2-225" };
const NOAA_CLOUD_BASE: Source = { title: "Measuring cumulus cloud heights while underway", who: "NOAA Voluntary Observing Ship programme", href: "https://www.vos.noaa.gov/MWL/apr_07/pmodesk.shtml" };
const ATLAS: Source = { title: "Doppler radar characteristics of precipitation at vertical incidence (1973), a fit to Gunn and Kinzer's 1949 measurements", who: "D. Atlas, R. C. Srivastava and R. S. Sekhon, Reviews of Geophysics", href: "https://doi.org/10.1029/RG011i001p00001" };
const NWS_THUNDER: Source = { title: "Understanding lightning: thunder", who: "U.S. National Weather Service", href: "https://www.weather.gov/safety/lightning-science-thunder" };

export const INVESTIGATIONS: Investigation[] = [
  {
    id: "rain",
    question: "Why does it rain?",
    answer:
      "The Sun warms seas, rivers and soil, and water evaporates into the air as invisible vapour. When moist air rises it cools, and once it is cool enough the vapour condenses on tiny specks of dust, salt or smoke into cloud droplets. Rain falls when droplets join into drops heavy enough to fall through the rising air.",
    deeper: [
      "A cloud droplet is about a hundredth of a millimetre across. It falls so slowly that rising air holds it up, which is why most of the water in a cloud never reaches the ground.",
      "Droplets grow by bumping into each other and joining, and in cold clouds by ice crystals growing at the droplets' expense. A raindrop holds the water of about a million cloud droplets.",
      "Air cools as it rises because the pressure around it drops and it expands. Air rises over mountains, along weather fronts, or when the ground heats it on a sunny day.",
    ],
    physics: [
      { name: "Evaporation", line: "Heat from the Sun turns liquid water into vapour." },
      { name: "Condensation", line: "Vapour turns back into liquid when air cools below its dew point, and gives its heat back to the air." },
      { name: "Expansion cooling", line: "Rising air meets lower pressure, expands and cools." },
      { name: "Gravity and air resistance", line: "A drop falls when its weight beats the drag of the air and the updraft." },
      { name: "Terminal velocity", line: "Drag grows with speed until it balances the weight, so a drop stops speeding up." },
    ],
    maths: {
      title: "How high the cloud base is",
      lines: [
        "Dew point (Magnus): γ = ln(RH/100) + 17.62·T / (243.12 + T), then Td = 243.12·γ / (17.62 − γ)",
        "Rising air cools about 9.8 °C per km, its dew point only about 1.8 °C per km, so they meet after about (T − Td) / 8 km.",
        "Cloud base ≈ 125 m × (T − Td)",
      ],
      note: "Estimates for a summer day's heap clouds (cumulus) made by air rising from the ground. They are not a weather forecast.",
    },
    experiment: "rain",
    challenge: {
      problem: "rainiest-week",
      why: "A rain gauge gives one number a day. Finding the wettest seven days in a row is the sliding-window idea: keep a running total, add the day that enters, take away the day that leaves.",
    },
    sources: [USGS_CONDENSATION, USGS_PRECIPITATION, LAWRENCE, NOAA_CLOUD_BASE, ATLAS],
    related: [
      { q: "Why do clouds float?", id: "clouds-float" },
      { q: "Why don't raindrops keep speeding up?", id: "raindrop-speed" },
      { q: "Why does thunder come after lightning?", id: "thunder" },
      { q: "How do I analyse rainfall data in Python?", href: "/solve/rainiest-week" },
    ],
    bengali: {
      answer:
        "সূর্যের তাপে সমুদ্র, নদী আর মাটির পানি বাষ্প হয়ে বাতাসে মেশে। আর্দ্র বাতাস ওপরে উঠলে ঠান্ডা হয়, আর যথেষ্ট ঠান্ডা হলে বাষ্প ধুলো, লবণ বা ধোঁয়ার ক্ষুদ্র কণার গায়ে জমে মেঘের ছোট ছোট ফোঁটা হয়। ফোঁটাগুলো জুড়ে যখন এত ভারী হয় যে ওপরে ওঠা বাতাস আর ধরে রাখতে পারে না, তখন বৃষ্টি পড়ে।",
      checked: false,
    },
  },
  {
    id: "clouds-float",
    question: "Why do clouds float?",
    answer:
      "Clouds do not float: their droplets are falling, just very slowly. A droplet a hundredth of a millimetre across falls only about 3 millimetres per second in still air, and air rising under the cloud is often faster than that, so the droplets stay up.",
    deeper: [
      "Drag on a tiny droplet is large compared with its weight, so it reaches its top speed almost at once and that speed is tiny.",
      "A whole cloud can weigh hundreds of tonnes, but that water is spread through a huge volume of air, as droplets that each weigh almost nothing.",
    ],
    physics: [
      { name: "Terminal velocity", line: "A small droplet's top speed is tiny because drag matters more the smaller it is." },
      { name: "Updrafts", line: "Air rising faster than the droplets fall holds them up." },
    ],
    experiment: "rain",
    sources: [USGS_PRECIPITATION],
    related: [
      { q: "Why does it rain?", id: "rain" },
      { q: "Why don't raindrops keep speeding up?", id: "raindrop-speed" },
    ],
  },
  {
    id: "raindrop-speed",
    question: "Why don't raindrops keep speeding up?",
    answer:
      "As a drop falls faster, the air pushes back harder. Soon that drag balances the drop's weight, and from then on it falls at a steady speed, its terminal velocity. Measured in still air, a 1 mm drop falls about 4 m/s and a 5 mm drop about 9 m/s.",
    deeper: [
      "Without air a drop falling from a cloud 1 km up would hit the ground at about 140 m/s. Air resistance is why rain does not hurt.",
      "Drops bigger than about 5 mm are flattened by the air and break apart, so raindrops rarely fall faster than about 9 m/s.",
    ],
    physics: [
      { name: "Air resistance", line: "Drag grows with speed." },
      { name: "Terminal velocity", line: "When drag equals weight the net force is zero, so the speed stops changing." },
    ],
    maths: {
      title: "A fit to measured fall speeds",
      lines: ["v ≈ 9.65 − 10.3·e^(−0.6·D)  (v in m/s, D the drop's diameter in mm)", "Without air: v = √(2·g·h)"],
      note: "The fit by Atlas and others (1973) to Gunn and Kinzer's measurements works for drops from about 0.6 to 5.8 mm.",
    },
    experiment: "rain",
    sources: [ATLAS],
    related: [
      { q: "Why do clouds float?", id: "clouds-float" },
      { q: "Why does it rain?", id: "rain" },
    ],
  },
  {
    id: "thunder",
    question: "Why does thunder come after lightning?",
    answer:
      "Both start at the same moment. Light reaches you almost instantly, but sound travels only about 343 m per second, so the thunder arrives later. About 3 seconds between flash and thunder means the lightning was about 1 km away.",
    deeper: [
      "Lightning heats the air in its channel so fast that the air expands with a bang. Near the strike it is a crack; far away the sound has spread out and arrives as a low rumble.",
      "If you can hear thunder, you are close enough to be struck. Go indoors.",
    ],
    physics: [
      { name: "Speed of light", line: "About 300,000 km per second: the flash arrives at once." },
      { name: "Speed of sound", line: "About 343 m per second in air at 20 °C, faster in warm air." },
    ],
    maths: { title: "How far away the lightning was", lines: ["distance ≈ 343 m/s × seconds between flash and thunder", "rule of thumb: seconds ÷ 3 = kilometres"], note: "The speed of sound changes a little with temperature." },
    sources: [NWS_THUNDER],
    related: [{ q: "Why does it rain?", id: "rain" }],
  },
];
export const investigation = (id: string) => INVESTIGATIONS.find((i) => i.id === id);

/** The ways into a question that really exist for it, in a fixed order. */
export function waysOf(item: Investigation): Way[] {
  const ways: Way[] = ["simple"];
  if (item.experiment) ways.push("experiment");
  if (item.maths) ways.push("maths");
  if (item.challenge) ways.push("code");
  if (item.bengali) ways.push("bengali");
  return ways;
}
