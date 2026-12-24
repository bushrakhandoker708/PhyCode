import React from "react";
import { climbOf, speedAt } from "@/mission/hunt";

/** The energy of one launch against its height. Its own launch energy is the whole of the graph, so the graph does not tell how much would be enough. */
const Energy: React.FC<{ v: number; h: number | null }> = ({ v, h }) => {
  const c = climbOf(v);
  const far = Number.isFinite(c.top) ? c.top : 40000;
  if (v <= 0) return null;
  const [W, H] = [300, 96];
  const part = (km: number) => (speedAt(v, km) / v) ** 2;
  const x = (km: number) => (Math.min(far, km) / far) * W;
  const y = (share: number) => H - share * (H - 4);
  const line = Array.from({ length: 61 }, (_, i) => (i / 60) ** 2 * far).map((km) => `${x(km).toFixed(1)},${y(part(km)).toFixed(1)}`);
  return (
    <figure data-testid="hunt-energy">
      <svg viewBox={`0 0 ${W} ${H + 2}`} className="w-full" role="img" aria-label={Number.isFinite(c.top) ? "The energy of motion becomes energy of height. At the highest point the least is left, for the flight sideways." : "The energy of motion falls, but it never reaches zero."}>
        <polygon points={`0,${H} ${line.join(" ")} ${W},${H}`} className="fill-action/70" />
        <polygon points={`0,4 ${line.join(" ")} ${W},4`} className="fill-ink/20" />
        {h !== null && <line x1={x(h)} x2={x(h)} y1={0} y2={H} className="stroke-ink" strokeWidth={2} />}
      </svg>
      <figcaption className="flex flex-wrap justify-between gap-x-3 text-sm text-muted">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-action/70" />Motion</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-ink/20" />Height</span>
        <span>ground to {Number(far.toPrecision(3)).toLocaleString("en")} km</span>
      </figcaption>
    </figure>
  );
};
export default Energy;
