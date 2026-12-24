import React from "react";
import { BUDGET, IDEAL } from "@/investigate/escape";

const [W, H, L, B] = [480, 170, 44, 26];
const x = (i: number) => L + (i / BUDGET) * (W - L - 14);
const y = (size: number) => 12 + (1 - Math.log2(Math.max(1, size)) / 10) * (H - B - 12);

/** How many speeds were left after each launch, beside someone who always halves. A press on a launch goes back to it. */
const Halving: React.FC<{ sizes: number[]; back?: (n: number) => void }> = ({ sizes, back }) => (
  <figure className="min-w-0" data-testid="seek-line">
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Speeds left after each launch: ${sizes.join(", ")}. Halving every time leaves ${IDEAL.join(", ")}.`}>
      {[1, 32, 1024].map((size) => <g key={size}><line x1={L} x2={W - 14} y1={y(size)} y2={y(size)} stroke="#ede6cf" strokeOpacity="0.15" /><text x={L - 6} y={y(size) + 5} textAnchor="end" fontSize="14" fill="#ADA783">{size.toLocaleString("en")}</text></g>)}
      <path d={IDEAL.map((s, i) => `${i ? "L" : "M"}${x(i)} ${y(s)}`).join("")} fill="none" stroke="#ede6cf" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="5 5" />
      <path d={sizes.map((s, i) => `${i ? "L" : "M"}${x(i)} ${y(s)}`).join("")} fill="none" stroke="#f2c84b" strokeWidth="3" strokeLinejoin="round" />
      {sizes.map((s, i) => <circle key={i} cx={x(i)} cy={y(s)} r="4.5" fill="#f2c84b" />)}
      {IDEAL.slice(1).map((_, i) => <text key={i} x={x(i + 1)} y={H - 6} textAnchor="middle" fontSize="13" fill="#ADA783">{i + 1}</text>)}
    </svg>
    <figcaption className="font-mono text-sm leading-relaxed text-muted" data-testid="seek-sizes"><span className="text-link">{sizes.map((s) => s.toLocaleString("en")).join(" → ")}</span></figcaption>
    {back && sizes.length > 2 && (
      <label className="mt-1 flex items-center gap-2 text-sm text-muted max-sm:hidden">Go back to before launch
        <select className="min-h-[44px] rounded border border-line bg-surface px-2 text-ink" value="" onChange={(e) => e.target.value && back(Number(e.target.value))} data-testid="seek-back">
          <option value="">choose</option>
          {sizes.slice(1).map((_, i) => <option key={i} value={i}>{i + 1}</option>)}
        </select>
      </label>
    )}
  </figure>
);
export default Halving;
