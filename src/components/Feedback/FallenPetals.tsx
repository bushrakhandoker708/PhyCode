import React from "react";

/** The seed head stands for the zero, and its petals lie below (art/sunflower.py paints them). Used on the error pages. */
const FallenPetals: React.FC<{ code: "404" | "500" }> = ({ code }) => (
  <div className="relative" aria-hidden="true">
    <svg viewBox="0 0 1300 800" className="absolute inset-0 h-full w-full overflow-visible">
      {[code[0], code[2]].map((digit, i) => (
        <text key={i} x={i ? 1070 : 215} y="480" textAnchor="middle" fontSize="560" strokeWidth="14" className="fill-[#6F6F48] stroke-[#6F6F48] font-heading lg:fill-[#45451F] lg:stroke-[#45451F]">
          {digit}
        </text>
      ))}
    </svg>
    {/* eslint-disable-next-line @next/next/no-img-element -- a small local file that is already compressed */}
    <img src="/art/fallen.webp" width={1300} height={800} alt="" className="relative h-auto w-full drop-shadow-[-14px_16px_14px_rgb(12_13_7/0.55)]" />
  </div>
);

export default FallenPetals;
