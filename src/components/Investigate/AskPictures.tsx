import React, { useEffect, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { tight, type Stage } from "@/investigate/chat";
import { PARTS, slices, type Side } from "@/investigate/propose";
import { t, type T } from "@/phi/words";
import { COLOURS } from "./RoadGraph";
import { Tap } from "./Numbers";

export type Tongue = "en" | "bn";
export const n = (x: number, places = 1) => String(Number(x.toFixed(places)));
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Counts up to `last`, one step at a time. Without motion everything is there at once. */
export function useSteps(last: number, pause: number, again: number) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (calm()) return setAt(last);
    setAt(0);
    const timer = setInterval(() => setAt((i) => (i >= last ? (clearInterval(timer), i) : i + 1)), pause);
    return () => clearInterval(timer);
  }, [last, pause, again]);
  return Math.min(at, last);
}
const [L, TOP, W, H] = [56, 30, 480, 250];
const Axes: React.FC<{ v: number; takes: number }> = ({ v, takes }) => {
  const every = takes > 12 ? 5 : takes > 6 ? 2 : 1;
  return (
    <g className="text-[18px] max-lg:text-[26px]" fill="#ede6cf">
      <path d={`M${L} ${TOP - 10}V${TOP + H}H${L + W + 14}`} fill="none" stroke="#ADA783" strokeWidth="2" />
      <text x={L - 8} y={TOP + 6} textAnchor="end">{n(v)}</text>
      <text x={L + 8} y="18" fill="#ADA783">m/s</text>
      {Array.from({ length: Math.ceil(takes / every - 0.3) }, (_, i) => i * every).map((s) => <text key={s} x={L + (s / takes) * W} y={TOP + H + 24} textAnchor="middle" fill="#ADA783">{s}</text>)}
      <text x={L + W} y={TOP + H + 24} textAnchor="middle">{n(takes, 2)} s</text>
    </g>
  );
};

/** The braking triangle cut into rectangles. Each one keeps the speed of its beginning, so the sum comes down to the triangle from above. */
export const Slices: React.FC<{ v: number; a: number; parts: number; lang: Tongue }> = ({ v, a, parts, lang }) => {
  const LADDER = [1, 2, 5, 10, 25, 50];
  const from = Math.max(0, LADDER.findIndex((x) => x >= parts));
  const [again, setAgain] = useState(0);
  const step = useSteps(LADDER.length - 1 - from, 1300, again);
  const [own, setOwn] = useState<number | null>(null);
  useEffect(() => setOwn(null), [parts, v, a]);
  const count = own ?? (step || LADDER[from] === parts ? LADDER[from + step] : parts);
  const { slices: list, sum, exact, takes } = slices(count, { v, a });
  const x = (s: number) => L + (s / takes) * W;
  const y = (u: number) => TOP + (1 - u / v) * H;
  const one = list[0];
  const says = t(
    `${count} ${count === 1 ? "rectangle" : "rectangles"}: ${n(sum, 2)} m together. The triangle: ${n(exact, 2)} m.`,
    `${count}টি আয়তক্ষেত্র: মোট ${n(sum, 2)} m। ত্রিভুজ: ${n(exact, 2)} m।`
  );
  return (
    <section className="space-y-3" data-testid="ask-slices" data-parts={count}>
      <svg viewBox={`0 0 ${L + W + 40} ${TOP + H + 36}`} className="w-full" role="img" aria-label={says[lang]}>
        {list.map((s) => <rect key={`${count} ${s.from}`} x={x(s.from)} y={y(s.v)} width={x(s.to) - x(s.from)} height={y(0) - y(s.v)} fill="#9cc9e4" fillOpacity="0.45" stroke="#9cc9e4" strokeWidth={count > 25 ? 0.6 : 1.5} />)}
        <path d={`M${x(0)} ${y(v)}L${x(takes)} ${y(0)}H${x(0)}Z`} fill={COLOURS.brake} fillOpacity="0.35" stroke={COLOURS.brake} strokeWidth="3" />
        <Axes v={v} takes={takes} />
      </svg>
      <p className="text-xl leading-snug" role="status">{says[lang]}</p>
      <p className="text-lg text-muted">{t(`The first one: ${n(one.v)} m/s for ${n(one.to, 2)} s is ${n(one.metres, 2)} m of road.`, `প্রথমটা: ${n(one.v)} m/s বেগে ${n(one.to, 2)} s, মানে ${n(one.metres, 2)} m রাস্তা।`)[lang]}</p>
      <div className="flex flex-wrap items-center gap-4">
        <label className="min-w-[14rem] flex-1 text-lg">{t("Pieces", "টুকরো")[lang]}: <output className="font-mono text-link">{count}</output>
          <input type="range" min={PARTS.min} max={PARTS.max} value={count} onChange={(e) => setOwn(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${((count - 1) / (PARTS.max - 1)) * 100}%` }} data-testid="ask-parts" />
        </label>
        <button type="button" className={secondaryAction} onClick={() => (setOwn(null), setAgain(again + 1))}>{t("Cut it again", "আবার কাটো")[lang]}</button>
      </div>
    </section>
  );
};

/** The braking distance as an equation that builds itself, with the numbers of the experiment, and its triangle beside that of the film. */
export const Maths: React.FC<{ film: Side; other: Side; lang: Tongue; /** Opens a number of the equation for a new value. */ open: (id: "speed" | "deceleration") => void }> = ({ film, other, lang, open }) => {
  const [again, setAgain] = useState(0);
  const [v, a] = [other.setup.road.v, other.setup.road.a];
  const k = v / film.setup.road.v;
  // Copies of the film's triangle fill the new one only when both cars lose speed equally fast and the factor is whole.
  const whole = Math.abs(k - Math.round(k)) < 1e-6 && k > 1.5 && Math.abs(a - film.setup.road.a) < 1e-9 ? Math.round(k) : 0;
  const same = Math.abs(other.brake - film.brake) < 1e-6;
  const lines: [string, string, T][] = [
    [t("time to stop", "থামার সময়")[lang], `v ÷ a = ${n(v)} ÷ ${n(a)} = ${n(other.takes, 2)} s`, t("The speed falls by the same amount every second.", "প্রতি সেকেন্ডে বেগ সমান কমে।")],
    [t("average speed", "গড় বেগ")[lang], `v ÷ 2 = ${n(v / 2)} m/s`, t("It falls evenly to zero, so the average is the middle.", "বেগ সমানভাবে শূন্যে নামে, তাই গড় হলো মাঝেরটা।")],
    [t("distance", "দূরত্ব")[lang], `${n(v / 2)} · ${n(other.takes, 2)} = ${n(other.brake)} m`, t("Average speed times time.", "গড় বেগ গুণ সময়।")],
    [t("so", "তাই")[lang], "d = v² ÷ (2a)", t("The speed is in it twice: once in the time, once in the average speed.", "বেগ এখানে দুবার আছে: একবার সময়ে, একবার গড় বেগে।")],
  ];
  const step = useSteps(lines.length + whole * whole, whole > 3 ? 420 : 750, again);
  const [vMax, tMax] = [Math.max(v, film.setup.road.v), Math.max(other.takes, film.takes)];
  const x = (s: number) => L + (s / tMax) * W;
  const y = (u: number) => TOP + (1 - u / vMax) * H;
  const tri = (sx: number, sy: number, down: boolean) => {
    const [dx, dy] = [film.takes, film.setup.road.v];
    return down ? `M${x((sx + 1) * dx)} ${y((sy + 1) * dy)}L${x(sx * dx)} ${y((sy + 1) * dy)}L${x((sx + 1) * dx)} ${y(sy * dy)}Z` : `M${x(sx * dx)} ${y(sy * dy)}L${x((sx + 1) * dx)} ${y(sy * dy)}L${x(sx * dx)} ${y((sy + 1) * dy)}Z`;
  };
  const copies: string[] = [];
  for (let row = 0; row < whole; row++) for (let col = 0; col + row < whole; col++) {
    copies.push(tri(col, row, false));
    if (col + row < whole - 1) copies.push(tri(col, row, true));
  }
  const filled = Math.max(0, step - lines.length);
  const end = same
    ? t(`The braking part is ${n(other.brake)} m, as in the film.`, `ব্রেকের অংশ ${n(other.brake)} m, ভিডিওর মতোই।`)
    : t(`${n(other.brake)} m in place of ${n(film.brake)} m: ${n(other.brake / film.brake, 2)} times${whole ? `, because ${whole} · ${whole} = ${whole * whole} small triangles fit into the large one` : ""}.`, `${n(film.brake)} m এর বদলে ${n(other.brake)} m: ${n(other.brake / film.brake, 2)} গুণ${whole ? `, কারণ বড় ত্রিভুজে ${whole} · ${whole} = ${whole * whole}টি ছোট ত্রিভুজ ধরে` : ""}।`);
  return (
    <section className="grid items-center gap-x-8 gap-y-4 xl:grid-cols-2" data-testid="ask-maths" data-done={step >= lines.length + whole * whole}>
      <div className="space-y-3">
        <p className="flex flex-wrap items-center gap-x-5 font-mono text-xl sm:text-2xl" data-testid="ask-given"><span>v = <Tap value={n(v)} changed={Math.abs(v - film.setup.road.v) > 1e-9} name="v" open={() => open("speed")} /> m/s</span><span>a = <Tap value={n(a)} changed={Math.abs(a - film.setup.road.a) > 1e-9} name="a" open={() => open("deceleration")} /> m/s²</span></p>
      <svg viewBox={`0 0 ${L + W + 40} ${TOP + H + 36}`} className="w-full" role="img" aria-label={end[lang]}>
        <path d={`M${x(0)} ${y(v)}L${x(other.takes)} ${y(0)}H${x(0)}Z`} fill={COLOURS.brake} fillOpacity={whole ? 0.12 : 0.4} stroke={COLOURS.brake} strokeWidth="3" />
        {!whole && !same && <path d={`M${x(0)} ${y(film.setup.road.v)}L${x(film.takes)} ${y(0)}H${x(0)}Z`} fill="#f2c84b" fillOpacity="0.35" stroke="#f2c84b" strokeWidth="2" strokeDasharray="6 5" />}
        {copies.slice(0, Math.max(1, filled)).map((d, i) => <path key={i} d={d} fill={i ? COLOURS.brake : "#f2c84b"} fillOpacity={i ? 0.55 : 0.6} stroke="#ede6cf" strokeWidth="1.5" className={i ? "motion-safe:animate-[square-in_.4s_ease-out]" : ""} />)}
        {whole > 0 && <text x={x(film.takes / 3.2)} y={y(film.setup.road.v / 4)} textAnchor="middle" className="text-[20px] max-lg:text-[26px]" fontWeight="700" fill="#fff" stroke="#04060a" strokeWidth="3" paintOrder="stroke">{n(film.brake)} m</text>}
        <Axes v={vMax} takes={tMax} />
      </svg>
        <p className={`text-xl leading-snug ${step >= lines.length + whole * whole ? "" : "invisible"}`} role="status">{tight(end[lang])}</p>
      </div>
      <div className="space-y-3">
        <dl className="space-y-3">
          {lines.map(([name, sum, why], i) => <div key={name} className={i < step ? "motion-safe:animate-[square-in_.4s_ease-out]" : "invisible"}><dt className="text-base text-muted">{name}</dt><dd className="font-mono text-xl text-link sm:text-2xl">{sum}</dd><dd className="text-base">{why[lang]}</dd></div>)}
        </dl>
        <button type="button" className={`${secondaryAction} max-sm:hidden`} onClick={() => setAgain(again + 1)}>{t("Build it again", "আবার দেখাও")[lang]}</button>
      </div>
    </section>
  );
};

const LEGEND: [keyof typeof COLOURS, T][] = [["wait", t("waiting", "অপেক্ষা")], ["react", t("reacting", "প্রতিক্রিয়া")], ["brake", t("braking", "ব্রেক")]];
/** Both ways on one road: reacting and braking, what lies behind the wall, and where the cars are now. */
export const TwoWays: React.FC<{ film: Side; other: Side; time: number; names: [string, string]; lang: Tongue }> = ({ film, other, time, names, lang }) => {
  const far = Math.max(film.total, other.total, film.run.barrier, other.run.barrier) * 1.02;
  const pc = (m: number) => `${(m / far) * 100}%`;
  return (
    <div className="space-y-2" data-testid="ask-ways">
      {[other, film].map((s, i) => {
        const parts = [["wait", s.wait], ["react", s.react], ["brake", s.brake]] as const;
        let from = 0;
        return (
          <div key={i}>
            <p className="flex justify-between gap-3 text-base"><span className={i ? "text-muted" : "font-semibold text-link"}>{names[i]}</span><span className="font-mono">{n(s.total)} m</span></p>
            <div className="relative h-6">
              {parts.map(([key, metres]) => { const left = from; from += metres; return metres > 0 && <span key={key} className="absolute inset-y-1" style={{ left: pc(left), width: pc(metres), background: COLOURS[key] }} />; })}
              {s.total > s.run.barrier && <span className="absolute inset-y-1 right-0" style={{ left: pc(s.run.barrier), right: `calc(100% - ${pc(s.total)})`, background: "repeating-linear-gradient(45deg,#04060acc 0 4px,transparent 4px 8px)" }} />}
              <span className="absolute inset-y-0 w-1 bg-[#ede6cf]" style={{ left: pc(s.run.barrier) }} />
              <span className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_2px_#04060a]" style={{ left: pc(s.run.at(time).x) }} />
            </div>
          </div>
        );
      })}
      <p className="flex flex-wrap gap-x-4 text-base text-muted" aria-hidden="true">
        {LEGEND.filter(([key]) => key !== "wait" || film.wait + other.wait > 0).map(([key, name]) => <span key={key} className="flex items-center gap-1.5"><i className="h-3 w-3" style={{ background: COLOURS[key] }} />{name[lang]}</span>)}
        <span>{t("light line: the wall", "হালকা দাগ: দেয়াল")[lang]}</span>
      </p>
    </div>
  );
};

/** On a phone one small list replaces the row of tabs. */
export const Shows: React.FC<{ stages: [Stage, string][]; at: Stage; show: (s: Stage) => void; lang: "en" | "bn" }> = ({ stages, at, show, lang }) => (
  <label className="lg:hidden"><span className="sr-only">{t("What to show", "কী দেখাব")[lang]}</span>
    <select value={at.kind} onChange={(e) => show(stages.find(([s]) => s.kind === e.target.value)![0])} className="min-h-[44px] rounded border border-line bg-[#17170f] px-2 text-lg text-ink" data-testid="ask-show">{stages.map(([s, name]) => <option key={s.kind} value={s.kind}>{name}</option>)}</select>
  </label>
);
