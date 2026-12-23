import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";
import LaunchScene, { type Launch } from "@/components/Mission/LaunchScene";
import type { Planet } from "@/mission/escape";
import { webglWorks } from "./EarthFlight3D";

const EarthFlight3D = dynamic(() => import("./EarthFlight3D"), { ssr: false, loading: () => <div className="aspect-[16/10] w-full rounded-lg bg-[#05070b] max-sm:aspect-[4/5]" /> });
const KEY = "phycode-scene-2d";

/**
 * The launch scene: Earth in 3D where the browser can draw it, the 2D scene otherwise.
 * Both draw the same flight from the same physics. Anyone can switch to the light 2D view, and the choice is kept.
 */
const FlightView: React.FC<{ planet: Planet; launch: Launch | null; earlier?: Launch[]; animate?: boolean; label?: string; testId?: string; fill?: boolean; onLanded?: (outcome: "falls" | "returns" | "escapes") => void }> = (props) => {
  const [mode, setMode] = useState<"unknown" | "3d" | "2d">("unknown");
  useEffect(() => {
    const chosen = localStorage.getItem(KEY) === "yes";
    setMode(props.planet.id === "earth" && !chosen && webglWorks() ? "3d" : "2d");
  }, [props.planet.id]);
  const choose = (flat: boolean) => {
    localStorage.setItem(KEY, flat ? "yes" : "no");
    setMode(flat ? "2d" : props.planet.id === "earth" && webglWorks() ? "3d" : "2d");
  };
  return (
    <div className={`relative ${props.fill ? "h-full" : ""}`}>
      {mode === "3d" ? (
        <EarthFlight3D {...props} onFail={() => setMode("2d")} />
      ) : props.fill ? (
        <div className="mx-auto flex h-full max-w-[min(100%,140svh)] items-center px-2">
          <div className="w-full">
            <LaunchScene {...props} />
          </div>
        </div>
      ) : (
        <LaunchScene {...props} />
      )}
      {props.planet.id === "earth" && mode !== "unknown" && (
        <button type="button" onClick={() => choose(mode === "3d")} className="absolute right-2 top-2 min-h-[36px] rounded bg-black/40 px-3 text-sm text-[#efe4bf] backdrop-blur hover:bg-black/60" data-testid="scene-mode">
          {mode === "3d" ? "2D view" : "3D view"}
        </button>
      )}
    </div>
  );
};

export default FlightView;
