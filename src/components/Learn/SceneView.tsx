import React, { useState } from "react";
import { G, valueOf, type Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import { CORAL, FORCE, GOLD, GREEN, H, Player, Readout, Ring, useClock, W, type SceneProps } from "./scenes/kit";
import { Car, Push, Roll, Throw } from "./scenes/motion";
import { Orbit, Pair, Pull } from "./scenes/space";
import { Depth, Float } from "./scenes/water";

const round = (x: number, digits = 4) => show(Number(x.toPrecision(digits)));

/** How long the story of each equation lasts, and the moment that is shown first. 0 means nothing moves. */
function story({ id }: Equation, values: Env, result: number): [number, number] {
  switch (id) {
    case "velocity":
    case "displacement": return [values.t, values.t];
    case "second-law": return [3, 0];
    case "kinetic-energy":
    case "momentum": return [4, 0];
    case "projectile": {
      const total = (2 * values.v * Math.sin((values.angle * Math.PI) / 180)) / values.g;
      return [total, total * 0.3];
    }
    case "orbital-speed": return [(2 * Math.PI * values.r) / result, 0];
    default: return [0, 0];
  }
}

/** The physical picture beside the equation. Every position comes from the same values as the number. */
const SceneView: React.FC<{ equation: Equation; values: Env; onChange?: (values: Env) => void; /** The selected symbol of the equation. */ focus?: string | null }> = ({ equation, values, onChange, focus = null }) => {
  const result = valueOf(equation, values);
  const [length, first] = story(equation, values, result);
  const clock = useClock(length, `${equation.id}${JSON.stringify(values)}`, first);
  const [probe, setProbe] = useState(0.5);
  const parts: SceneProps = { equation, values, result, set: onChange && ((id, value) => value !== values[id] && onChange({ ...values, [id]: value })) };
  const { time } = clock;

  let body: React.ReactNode;
  let words: string;
  let numbers: [string, string, string?][] = [];
  switch (equation.id) {
    case "gravity":
      body = <Pull {...parts} />;
      words = `A probe at ${show(values.r)} radii from the centre of a planet. The arrow shows ${show(result)} of the pull at r = 1.`;
      break;
    case "attraction": {
      body = <Pair {...parts} />;
      words = `Two masses pull on each other with ${show(result)} N. Both forces are equally large.`;
      numbers = [["Speed-up of m₁", `${round(result / values.m1, 3)} m/s²`], ["Speed-up of m₂", `${round(result / values.m2, 3)} m/s²`]];
      break;
    }
    case "orbital-speed":
      body = <Orbit {...parts} time={time} length={length} />;
      words = `A satellite on a circle moves at ${show(result)} m/s. The pull of the planet, ${round((G * values.M) / values.r ** 2, 3)} m/s², only bends its path.`;
      break;
    case "velocity":
    case "displacement": {
      const { u, a } = values;
      body = <Car {...parts} time={time} />;
      words = `After ${time.toFixed(2)} s the car is ${round(u * time + (a * time * time) / 2)} m from the start and moves at ${round(u + a * time)} m/s.`;
      numbers = [["Velocity", `${round(u + a * time)} m/s`, GOLD], ["Position", `${round(u * time + (a * time * time) / 2)} m`, GREEN], ["Acceleration", `${show(a)} m/s²`, CORAL]];
      break;
    }
    case "second-law":
      body = <Push {...parts} time={time} />;
      words = `${show(values.F)} N pushes ${show(values.m)} kg. It speeds up by ${round(result)} m/s every second.`;
      break;
    case "kinetic-energy":
    case "momentum":
      body = <Roll {...parts} time={time} />;
      words = `An object of ${show(values.m)} kg moves at ${show(values.v)} m/s. Its ${equation.result.toLowerCase()} is ${show(result)} ${equation.unit}.`;
      break;
    case "projectile": {
      const { v, angle, g } = values;
      const rad = (angle * Math.PI) / 180;
      const at = length * probe;
      const [vx, vy] = [v * Math.cos(rad), v * Math.sin(rad) - g * at];
      const tidy = (x: number) => show(Number(x.toFixed(2)));
      body = <Throw {...parts} time={time} probe={probe} setProbe={setProbe} />;
      words = `Thrown at ${angle}° and ${show(v)} m/s, the ball rises to ${tidy((v * Math.sin(rad)) ** 2 / (2 * g))} m and lands after ${tidy(result)} m.`;
      numbers = [["Ring: time", `${tidy(at)} s`], ["distance", `${tidy(vx * at)} m`], ["height", `${tidy(v * Math.sin(rad) * at - (g * at * at) / 2)} m`], ["speed sideways", `${tidy(vx)} m/s`, FORCE], ["speed upwards", `${tidy(vy)} m/s`, GREEN], ["speed", `${tidy(Math.hypot(vx, vy))} m/s`, GOLD]];
      break;
    }
    case "pressure":
      body = <Depth {...parts} />;
      words = `A diver ${show(values.h)} m under the surface. The extra pressure is ${show(result)} Pa, the same from every side.`;
      break;
    default:
      body = <Float {...parts} />;
      words = `${show(values.V)} m³ of the block is under the surface, so ${show(values.V)} m³ of water had to move aside. That water weighs ${show(result)} N, and the fluid pushes up with the same ${show(result)} N.`;
      numbers = [["Mass of that water", `${round(values.rho * values.V)} kg`], ["Its weight", `${round(result)} N`], ["Push upwards", `${round(result)} N`, CORAL]];
  }
  return (
    <figure data-testid="scene">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={words} className="night w-full select-none rounded-lg bg-paper font-sans text-[21px] max-sm:text-[30px]">
        {body}
        <Ring is={focus} />
      </svg>
      <figcaption className="mt-4 space-y-4">
        {length > 0 && equation.id !== "orbital-speed" && <Player clock={clock} length={length} />}
        {length > 0 && equation.id === "orbital-speed" && (
          <button type="button" onClick={clock.play} className="min-h-[48px] rounded bg-action px-5 font-semibold text-onAction hover:bg-actionHover">
            {clock.playing ? "Pause" : time > 0 && time < length ? "Go on" : "Play one round"}
          </button>
        )}
        {numbers.length > 0 && <Readout items={numbers} />}
        <p className="max-w-prose text-lg">{words}</p>
      </figcaption>
    </figure>
  );
};

export default SceneView;
