import React from "react";

/** The sunflower, painted into the owner's wall (art/compose.py). `tall` is cut for phones; `still` is the larger still life of the account pages. */
const FlowerArt: React.FC<{ shape: "wide" | "tall" | "still"; className?: string; style?: React.CSSProperties; children?: React.ReactNode; eager?: boolean }> = ({ shape, className = "", style, children, eager }) => (
  <div className={`overflow-hidden ${className}`} style={style} aria-hidden={children ? undefined : true}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a small local file that is already compressed */}
    <img
      src={`/art/sunflower${shape === "wide" ? "" : `-${shape}`}.webp`}
      width={shape === "tall" ? 1100 : 2560}
      height={shape === "tall" ? 1320 : 1440}
      alt=""
      loading={eager ? "eager" : "lazy"}
      className={`absolute inset-0 h-full w-full object-cover ${shape === "tall" ? "object-center" : "object-right"}`}
    />
    {children}
  </div>
);

export default FlowerArt;
