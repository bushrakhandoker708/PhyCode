import React, { useState } from "react";
import Sunflower, { GOLDEN_ANGLE } from "./Sunflower";

/** The flower on the welcome page. Turning the angle shows why sunflowers use this one. */
const SeedLab: React.FC = () => {
  const [angle, setAngle] = useState(GOLDEN_ANGLE);
  const golden = Math.abs(angle - GOLDEN_ANGLE) < 0.05;
  return (
    <figure className="mx-auto w-full max-w-xl">
      <Sunflower angle={angle} label="A drying sunflower drawn by code" className="max-h-[62vh]" />
      <figcaption className="mt-2 border-t border-line pt-4">
        <label htmlFor="seed-angle" className="flex flex-wrap items-baseline justify-between gap-x-6">
          <span>Angle between one seed and the next</span>
          <span className="font-mono text-accent">{angle.toFixed(1)}°</span>
        </label>
        <input id="seed-angle" type="range" min={134} max={141} step={0.1} value={angle} onChange={(event) => setAngle(Number(event.target.value))} className="mt-2 h-8 w-full cursor-pointer accent-link" />
        <p className="min-h-[3em] text-sm text-muted">
          {golden ? "At 137.5° the seeds leave no gaps. Move the slider to see what another angle does." : "Arms and gaps appear. Sunflowers grow close to 137.5°, where the seeds pack evenly."}
        </p>
      </figcaption>
    </figure>
  );
};

export default SeedLab;
