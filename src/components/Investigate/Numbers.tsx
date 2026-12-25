import React, { useEffect, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import type { Experiment, Quantity, Side } from "@/investigate/propose";
import { t, type T } from "@/phi/words";
import { n, type Tongue } from "./AskPictures";
import { COLOURS } from "./RoadGraph";

export interface Num {
  id: string;
  name: T;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  changed: boolean;
}
/** A number inside an equation or a program that opens for a new value. */
export const Tap: React.FC<{ value: string; changed: boolean; name: string; open: () => void }> = ({ value, changed, name, open }) => (
  <button type="button" onClick={open} aria-label={`${name}: ${value}`} className={`-my-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded px-1.5 underline decoration-dotted decoration-2 underline-offset-4 hover:text-link ${changed ? "bg-action/25 text-link" : "text-ink"}`} data-testid="tap">{value}</button>
);

/** The numbers of the experiment. A tap opens one of them, and the run follows the new value. */
export const Numbers: React.FC<{ list: Num[]; edit: string | null; open: (id: string | null) => void; run: (id: string, value: number, predict: boolean) => T | null; lang: Tongue }> = ({ list, edit, open, run, lang }) => {
  const now = list.find((x) => x.id === edit);
  const [text, setText] = useState("");
  const [why, setWhy] = useState<T | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const key = now ? `${now.id} ${now.value}` : "";
  useEffect(() => {
    setWhy(null);
    if (now) setText(String(now.value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (edit && window.matchMedia("(pointer: fine)").matches) field.current?.select();
  }, [edit]);
  const value = Number(text.trim().replace(",", "."));
  const good = text.trim() !== "" && Number.isFinite(value);
  const put = (x: number) => (setWhy(null), setText(String(Number(Math.min(now!.max, Math.max(now!.min, x)).toFixed(2)))));
  const go = (predict: boolean) => {
    if (!now || !good) return;
    const refused = run(now.id, value, predict);
    setWhy(refused);
    if (!refused) open(null);
  };
  return (
    <section className="border-b border-line bg-[#0f110b] px-3 py-2 sm:px-6" aria-label={t("Numbers you can change", "যে সংখ্যাগুলো বদলাতে পারো")[lang]} data-testid="ask-numbers">
      {!now ? (
        <ul className="grid grid-cols-4 gap-1.5">
          {list.filter((x) => x.id !== "decision").map((x) => <li key={x.id}><button type="button" onClick={() => open(x.id)} aria-label={`${x.name[lang]}: ${x.value} ${x.unit}. ${t("Change it", "বদলাও")[lang]}`} className={`min-h-[44px] w-full rounded border px-1 font-mono text-base leading-tight hover:border-link hover:text-link ${x.changed ? "border-link text-link" : "border-line text-ink"}`} data-testid={`num-${x.id}`} data-value={x.value}>{x.value} <span className="whitespace-nowrap">{x.unit}</span></button></li>)}
        </ul>
      ) : (
        <form onSubmit={(e) => (e.preventDefault(), go(false))} className="space-y-2" data-testid="num-edit">
          <p className="flex items-center justify-between gap-2 text-lg"><label htmlFor="num-field" className="first-letter:uppercase">{now.name[lang]}</label><button type="button" className="min-h-[44px] px-2 text-muted hover:text-link" onClick={() => open(null)} data-testid="num-close">{t("Cancel", "বাদ দাও")[lang]}</button></p>
          <div className="flex items-center gap-1.5">
            <button type="button" className={`${secondaryAction} !px-3`} onClick={() => put(value - now.step)} aria-label={`${now.step} ${now.unit} ${t("less", "কম")[lang]}`} data-testid="num-less">−</button>
            <input id="num-field" ref={field} inputMode="decimal" value={text} onChange={(e) => (setWhy(null), setText(e.target.value))} className="min-h-[48px] w-0 min-w-0 flex-1 rounded border border-[#8D824F] bg-[#17170f] px-2 text-right font-mono text-xl text-ink focus:border-link" aria-describedby="num-why" data-testid="num-field" />
            <span className="font-mono text-base text-muted">{now.unit}</span>
            <button type="button" className={`${secondaryAction} !px-3`} onClick={() => put(value + now.step)} aria-label={`${now.step} ${now.unit} ${t("more", "বেশি")[lang]}`} data-testid="num-more">+</button>
            <button type="button" className={`${secondaryAction} !px-3`} onClick={() => put(value * 2)} aria-label={t("Double it", "দ্বিগুণ করো")[lang]} data-testid="num-double">× 2</button>
          </div>
          <p id="num-why" className="text-base text-[#ff9b80]" role="status">{why?.[lang]}</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={`${primaryAction} !px-4`} disabled={!good} data-testid="num-go">{t("Drive it", "চালাও")[lang]}</button>
            <button type="button" className={`${secondaryAction} !px-4`} disabled={!good} onClick={() => go(true)} data-testid="num-predict">{t("Let me predict first", "আগে আমি বলি")[lang]}</button>
          </div>
        </form>
      )}
    </section>
  );
};

/** Speed over time for both drives, on one scale. An area is a length of road, and the dots stand at the moment of the picture. */
export const Speeds: React.FC<{ film: Side; other: Side; time: number; names: [string, string]; lang: Tongue }> = ({ film, other, time, names, lang }) => {
  const [L, W, H, TOP] = [44, 440, 96, 22];
  const stop = (s: Side) => s.setup.wait + s.setup.reaction + s.takes;
  const [tMax, vMax] = [Math.max(stop(film), stop(other)), Math.max(film.setup.road.v, other.setup.road.v)];
  const x = (s: number) => L + (s / tMax) * W;
  const y = (v: number) => TOP + (1 - v / vMax) * H;
  const shapes = (s: Side) => {
    const { wait, reaction, road } = s.setup;
    const bite = wait + reaction;
    return [["wait", `M${x(0)} ${y(road.v)}H${x(wait)}V${y(0)}H${x(0)}Z`, wait], ["react", `M${x(wait)} ${y(road.v)}H${x(bite)}V${y(0)}H${x(wait)}Z`, reaction], ["brake", `M${x(bite)} ${y(road.v)}L${x(stop(s))} ${y(0)}H${x(bite)}Z`, s.takes]] as const;
  };
  const line = (s: Side) => `M${x(0)} ${y(s.setup.road.v)}H${x(s.setup.wait + s.setup.reaction)}L${x(stop(s))} ${y(0)}`;
  const dot = (s: Side) => s.run.at(Math.min(time, s.run.touch?.t ?? stop(s)));
  const every = tMax > 12 ? 5 : tMax > 6 ? 2 : 1;
  return (
    <figure data-testid="ask-speeds">
      <svg viewBox={`0 0 ${L + W + 14} ${TOP + H + 24}`} className="w-full" role="img" aria-label={t(`Speed over time. ${names[0]}: from ${n(other.setup.road.v)} m/s to zero in ${n(stop(other), 2)} s. ${names[1]}: from ${n(film.setup.road.v)} m/s in ${n(stop(film), 2)} s.`, `সময়ের সাথে বেগ। ${names[0]}: ${n(other.setup.road.v)} m/s থেকে ${n(stop(other), 2)} s এ শূন্য। ${names[1]}: ${n(film.setup.road.v)} m/s থেকে ${n(stop(film), 2)} s এ।`)[lang]}>
        {shapes(other).map(([key, d, long]) => long > 0 && <path key={key} d={d} fill={COLOURS[key]} fillOpacity="0.5" />)}
        <path d={line(other)} fill="none" stroke="#ede6cf" strokeWidth="3" />
        <path d={line(film)} fill="none" stroke="#f2c84b" strokeWidth="3" strokeDasharray="7 5" />
        {other.run.touch && <line x1={x(other.run.touch.t)} x2={x(other.run.touch.t)} y1={TOP - 6} y2={y(0)} stroke="#fff" strokeWidth="3" />}
        {other.run.touch && <text x={x(other.run.touch.t) + 6} y={TOP + 6} fontSize="16" fill="#fff">{t("wall", "দেয়াল")[lang]}</text>}
        {[film, other].map((s, i) => { const f = dot(s); return <circle key={i} cx={x(f.t)} cy={y(f.vx)} r="6" fill={i ? "#fff" : "#f2c84b"} stroke="#04060a" strokeWidth="2" />; })}
        <path d={`M${L} ${TOP - 8}V${y(0)}H${L + W + 8}`} fill="none" stroke="#ADA783" strokeWidth="2" />
        <text x={L - 6} y={y(vMax) + 6} fontSize="16" textAnchor="end" fill="#ede6cf">{n(vMax)}</text>
        <text x="0" y="13" fontSize="16" fill="#ADA783">m/s</text>
        {Array.from({ length: Math.floor(tMax / every) + 1 }, (_, i) => i * every).map((s) => <text key={s} x={x(s)} y={y(0) + 19} fontSize="16" textAnchor="middle" fill="#ADA783">{s}{s === Math.floor(tMax / every) * every ? " s" : ""}</text>)}
      </svg>
      <figcaption className="text-base text-muted">{t(`Solid: ${names[0]}. Dashed: ${names[1]}. The area is the road.`, `পুরো দাগ: ${names[0]}। কাটা দাগ: ${names[1]}। ক্ষেত্রফলটাই রাস্তা।`)[lang]}</figcaption>
    </figure>
  );
};

/** The same experiment as a program. The variables are the numbers of the experiment, and the results beside the lines come from the engine. */
export const Code: React.FC<{ other: Side; experiment: Experiment | null; open: (id: Quantity) => void; lang: Tongue }> = ({ other, experiment, open, lang }) => {
  const { road, wait, reaction } = other.setup;
  const vars: [string, Quantity, number][] = [["v", "speed", road.v], ["a", "deceleration", road.a], ["reaction", "reaction", reaction], ["wait", "decision", wait], ["D", "distance", road.D]];
  const fits = !other.run.touch;
  const lines: [string, string][] = [["react = v * reaction", `${n(other.react)} m`], ["brake = v ** 2 / (2 * a)", `${n(other.brake)} m`], ["needs = v * wait + react + brake", `${n(other.total)} m`], ["print(needs <= D)", fits ? "True" : "False"]];
  return (
    <section className="space-y-3" data-testid="ask-code">
      <div className="overflow-x-auto rounded bg-[#17170f] py-2 font-mono text-base sm:text-xl">
        {vars.map(([name, q, x]) => <p key={name} className="flex items-center whitespace-pre px-3" data-var={name} data-value={Number(x.toFixed(2))}>{name} = <Tap value={n(x, 2)} changed={Boolean(experiment?.changed.includes(q))} name={name} open={() => open(q)} /></p>)}
        {lines.map(([code, result]) => <p key={code} className="flex flex-wrap justify-between gap-x-6 px-3 py-1.5"><span className="whitespace-pre">{code}</span><span className="text-link"># {result}</span></p>)}
      </div>
      <p className="text-lg text-muted">{t("Tap a number to change it. The results come from the same model as the car.", "বদলাতে একটা সংখ্যায় চাপ দাও। ফলগুলো গাড়ির একই মডেল থেকে আসে।")[lang]}</p>
    </section>
  );
};
