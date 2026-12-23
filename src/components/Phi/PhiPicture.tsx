import React from "react";
import Graph from "@/components/Learn/Graph";
import SceneView from "@/components/Learn/SceneView";
import { equationById } from "@/learn/equations";
import { show } from "@/learn/expr";
import type { Picture } from "@/phi/brain";
import type { Lang, T } from "@/phi/words";

/** Phi's own drawings. Each is made from a name and numbers on our list, so no text from a model can end up in the page as code. */
const GOLD = "rgb(var(--link))";
const GREEN = "rgb(var(--accent))";
const CORAL = "#F4A684";
const INK = "rgb(var(--ink))";
const MUTED = "rgb(var(--muted))";
const LINE = "rgb(var(--line))";
const TURN = Math.PI * (3 - Math.sqrt(5));
const at = (n: number) => n.toFixed(1);
const t = (en: string, bn: string): T => ({ en, bn });

const Frame: React.FC<{ label: string; height?: number; children: React.ReactNode }> = ({ label, height = 190, children }) => (
  <svg viewBox={`0 0 360 ${height}`} role="img" aria-label={label} className="w-full font-sans text-[14px]" fill={INK}>
    {children}
  </svg>
);
const curve = (y: (x: number) => number, from = 12, to = 348) => Array.from({ length: 113 }, (_, i) => from + ((to - from) * i) / 112).map((x, i) => `${i ? "L" : "M"}${at(x)} ${at(y(x))}`).join("");

const PAIRS = {
  electron: { left: t("Electron", "ইলেকট্রন"), right: t("Positron", "পজিট্রন"), signs: ["−", "+"], charge: ["−1", "+1"] },
  proton: { left: t("Proton", "প্রোটন"), right: t("Antiproton", "প্রতিপ্রোটন"), signs: ["+", "−"], charge: ["+1", "−1"] },
  atom: { left: t("Hydrogen", "হাইড্রোজেন"), right: t("Antihydrogen", "প্রতিহাইড্রোজেন"), signs: ["+", "−"], charge: ["0", "0"] },
} as const;

const Pair: React.FC<{ of: keyof typeof PAIRS; bn: boolean }> = ({ of, bn }) => {
  const pair = PAIRS[of];
  const say = (text: T) => (bn ? text.bn : text.en);
  const side = (x: number, name: T, sign: string, charge: string, color: string, orbit: string) => (
    <g key={x} textAnchor="middle">
      {of === "atom" && (
        <>
          <circle cx={x} cy={70} r={48} fill="none" stroke={MUTED} strokeDasharray="3 5" />
          <circle cx={x + 48} cy={70} r={11} fill={color === GOLD ? GREEN : CORAL} />
          <text x={x + 48} y={75} fill="#1E1E10" fontWeight={700}>{orbit}</text>
        </>
      )}
      <circle cx={x} cy={70} r={of === "atom" ? 20 : 36} fill={color} />
      <text x={x} y={of === "atom" ? 77 : 80} fill="#1E1E10" fontSize={of === "atom" ? 20 : 30} fontWeight={700}>{sign}</text>
      <text x={x} y={144} fontWeight={600}>{say(name)}</text>
      <text x={x} y={164} fill={MUTED}>{bn ? "আধান" : "charge"} {charge}</text>
      <text x={x} y={183} fill={MUTED}>{bn ? "একই ভর" : "same mass"}</text>
    </g>
  );
  return (
    <Frame label={`${pair.left.en}, charge ${pair.charge[0]}, and ${pair.right.en}, charge ${pair.charge[1]}. Both have the same mass.`}>
      {side(95, pair.left, pair.signs[0], pair.charge[0], GOLD, "−")}
      {side(265, pair.right, pair.signs[1], pair.charge[1], CORAL, "+")}
      <path d="M180 18V118" stroke={LINE} strokeDasharray="4 5" />
    </Frame>
  );
};

const Wave: React.FC<{ of: "wave" | "interference" | "doppler"; bn: boolean }> = ({ of, bn }) => {
  if (of === "doppler") {
    const sources = [0, 1, 2, 3].map((i) => ({ x: 130 + i * 24, r: 92 - i * 24 }));
    return (
      <Frame label="Circles of sound around a source that moves to the right. They are close together in front of it and far apart behind it." height={215}>
        {sources.map(({ x, r }) => <circle key={r} cx={x} cy={100} r={r} fill="none" stroke={GOLD} strokeWidth={2} />)}
        <circle cx={214} cy={100} r={7} fill={CORAL} />
        <path d="M226 100h34m-8-6l8 6-8 6" fill="none" stroke={CORAL} strokeWidth={2.5} />
        <text x={6} y={208} fill={MUTED}>{bn ? "পেছনে: নিচু সুর" : "behind: lower tone"}</text>
        <text x={354} y={208} textAnchor="end" fill={MUTED}>{bn ? "সামনে: চড়া সুর" : "in front: higher tone"}</text>
      </Frame>
    );
  }
  if (of === "interference") {
    const wave = (middle: number, high: number) => curve((x) => middle - high * Math.sin(((x - 12) / 84) * 2 * Math.PI));
    return (
      <Frame label="Two equal waves in step add up to one wave that is twice as high." height={215}>
        <path d={wave(32, 18)} fill="none" stroke={GREEN} strokeWidth={2.5} />
        <text x={180} y={75} textAnchor="middle" fill={MUTED}>+</text>
        <path d={wave(95, 18)} fill="none" stroke={CORAL} strokeWidth={2.5} />
        <text x={180} y={132} textAnchor="middle" fill={MUTED}>=</text>
        <path d={wave(176, 36)} fill="none" stroke={GOLD} strokeWidth={3} />
      </Frame>
    );
  }
  return (
    <Frame label="A wave. The wavelength is the distance from one crest to the next. The amplitude is the height of a crest above the middle.">
      <path d="M12 95H348" stroke={LINE} />
      <path d={curve((x) => 95 - 46 * Math.sin(((x - 12) / 112) * 2 * Math.PI))} fill="none" stroke={GOLD} strokeWidth={3} />
      <path d="M40 34H152M40 28v12M152 28v12" stroke={GREEN} strokeWidth={2} fill="none" />
      <text x={96} y={22} textAnchor="middle">{bn ? "তরঙ্গদৈর্ঘ্য" : "wavelength"}</text>
      <path d="M264 95V49M258 95h12M258 49h12" stroke={CORAL} strokeWidth={2} />
      <text x={274} y={36} fill={INK}>{bn ? "বিস্তার" : "amplitude"}</text>
      <text x={12} y={180} fill={MUTED}>{bn ? "কম্পাঙ্ক = প্রতি সেকেন্ডে কয়টা ঢেউ পার হয়" : "frequency = waves that pass in one second"}</text>
    </Frame>
  );
};

const Decay: React.FC<{ bn: boolean }> = ({ bn }) => (
  <Frame label="After each half-life half of the atoms is left: 100 %, 50 %, 25 %, 12.5 %, 6.25 %." height={210}>
    {[100, 50, 25, 12.5, 6.25].map((left, i) => (
      <g key={left} textAnchor="middle">
        <rect x={22 + i * 66} y={160 - left * 1.3} width={46} height={left * 1.3} fill={GOLD} opacity={1 - i * 0.1} />
        <text x={45 + i * 66} y={152 - left * 1.3}>{left} %</text>
        <text x={45 + i * 66} y={179} fill={MUTED}>{i}</text>
      </g>
    ))}
    <path d="M14 160H346" stroke={MUTED} />
    <text x={180} y={203} textAnchor="middle">{bn ? "কয়টা অর্ধায়ু গেছে" : "half-lives passed"}</text>
  </Frame>
);

const Seeds: React.FC<{ seeds: number; angle: number }> = ({ seeds, angle }) => {
  const step = 88 / Math.sqrt(seeds);
  return (
    <Frame label={`${seeds} seeds with ${show(angle)} degrees between one and the next`}>
      {Array.from({ length: seeds }, (_, i) => (
        <circle key={i} cx={at(180 + step * Math.sqrt(i) * Math.cos(i * ((angle * Math.PI) / 180 || TURN)))} cy={at(95 + step * Math.sqrt(i) * Math.sin(i * ((angle * Math.PI) / 180 || TURN)))} r={Math.min(4, step * 0.55)} fill={GOLD} />
      ))}
    </Frame>
  );
};

const PhiPicture: React.FC<{ picture: Picture; language: Lang }> = ({ picture, language }) => {
  const bn = language !== "en";
  switch (picture.kind) {
    case "pair": return <Pair of={picture.of} bn={bn} />;
    case "wave": return <Wave of={picture.of} bn={bn} />;
    case "decay": return <Decay bn={bn} />;
    case "seeds": return <Seeds seeds={Math.min(400, picture.seeds)} angle={picture.angle} />;
    case "equation": {
      const equation = equationById(picture.equation);
      if (!equation) return null;
      const [variable] = equation.vars;
      const { values } = picture;
      const fits = values[variable.id] >= variable.min && values[variable.id] <= variable.max;
      return (
        <>
          <SceneView equation={equation} values={values} />
          {fits && <Graph equation={equation} variable={variable} values={values} />}
          <p className="text-sm text-muted">{equation.vars.map(({ id, symbol, unit }) => `${symbol} = ${show(values[id])}${unit ? ` ${unit}` : ""}`).join(", ")}</p>
        </>
      );
    }
  }
};

export default PhiPicture;
