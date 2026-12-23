import dynamic from "next/dynamic";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { stageCase } from "@/labs/cases";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import { runOf } from "@/labs/physics";
import type { Look } from "@/labs/three/world";
import Flat from "./Flat";
import { useSound } from "./useSound";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const FLAT = "phycode-scene-2d";
const NONE = { top: 12, right: 0, bottom: 12, left: 0 };
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };

export interface CaseProps {
  world: string;
  /** The arguments of the test, by the names in the function's signature. */
  inputs: Record<string, number>;
  /** What the student's function returned. Anything but a number is shown as no mark. */
  answer: unknown;
  expected: number;
}

/** Plays one test of a coding problem that was already checked, with the student's answer beside the right one. It judges nothing. */
const CaseWorld: React.FC<CaseProps> = ({ world, inputs, answer, expected }) => {
  const [open, setOpen] = useState(false);
  const key = JSON.stringify([world, inputs, answer, expected]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const staged = useMemo(() => stageCase(world, inputs, answer, expected), [key]);
  useEffect(() => setOpen(false), [key]);
  if (!staged) return null;
  if (!open)
    return (
      <button type="button" className={secondaryAction} onClick={() => setOpen(true)} data-testid="case-open">
        Watch this test happen
      </button>
    );
  return <Player key={key} staged={staged} />;
};

const Player: React.FC<{ staged: NonNullable<ReturnType<typeof stageCase>> }> = ({ staged }) => {
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(staged.from);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [flat, setFlat] = useState(() => localStorage.getItem(FLAT) === "yes" || !canDraw());
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef<{ straighten: () => void; nudge: (yaw: number, pitch: number, zoom?: number) => void } | null>(null);
  const run = useMemo(() => runOf(staged.id, staged.values), [staged]);
  const sound = useSound(staged.id, clock, run);
  const { wake } = sound;
  // The press that opened this counts as leave to make sound.
  useEffect(() => wake(), [wake]);
  const look: Look = useMemo(
    () => ({ values: staged.values, run, guess: staged.guess, pair: [null, null], goal: staged.goal, within: 0, before: [], open: done, arrows: false, camera: "auto", names: staged.names }),
    [staged, run, done],
  );
  useEffect(() => {
    clock.set(run.length, run.short);
    clock.seek(staged.from);
    const off = [clock.listen((c) => (setTime(c.time), setPlaying(c.playing))), clock.onEnd(() => setDone(true))];
    box.current?.scrollIntoView({ block: "nearest" });
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock, run, staged]);
  // It starts by itself once the world is open.
  useEffect(() => {
    if (flat) return clock.play(staged.from);
    const element = box.current;
    if (!element) return;
    const look = () => {
      if (!element.querySelector('[data-ready="true"]')) return;
      watch.disconnect();
      clock.play(staged.from);
    };
    const watch = new MutationObserver(look);
    watch.observe(element, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-ready"] });
    look();
    return () => watch.disconnect();
  }, [flat, clock, staged]);

  return (
    <div data-testid="case-world" data-done={done} className="space-y-3">
      <div ref={box} className="night relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-paper sm:aspect-video">
        {flat ? <Flat look={look} time={time} /> : <View3D id={staged.id} look={look} clock={clock} tell={TELL} insets={NONE} onFail={() => setFlat(true)} turn={turn} />}
      </div>
      <p data-testid="case-names">
        <span className="font-semibold">{staged.names.goal}.</span> <span className="font-semibold text-link">{staged.names.guess ? `${staged.names.guess}.` : "Your code gave no number, so it has no mark."}</span>
      </p>
      {staged.note.map((line) => (
        <p key={line} className="text-base text-muted">{line}</p>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={secondaryAction} disabled={playing} onClick={() => (setDone(false), clock.play(staged.from))}>Play again</button>
        <button type="button" className={secondaryAction} onClick={() => setFlat(!flat)}>{flat ? "3D" : "2D"}</button>
        {sound.has && <button type="button" className={secondaryAction} aria-pressed={!sound.on} onClick={sound.toggle}>{sound.on ? "Mute" : "Sound on"}</button>}
      </div>
    </div>
  );
};

export default CaseWorld;
