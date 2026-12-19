import React from "react";

/** The sunflower, painted into the owner's wall (art/compose.py). `tall` is cut for phones and side panels. */
const FlowerArt: React.FC<{ shape: "wide" | "tall"; className?: string; style?: React.CSSProperties; children?: React.ReactNode; eager?: boolean }> = ({ shape, className = "", style, children, eager }) => (
  <div className={`overflow-hidden ${className}`} style={style} aria-hidden={children ? undefined : true}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a small local file that is already compressed */}
    <img
      src={shape === "wide" ? "/art/sunflower.webp" : "/art/sunflower-tall.webp"}
      width={shape === "wide" ? 2560 : 1100}
      height={shape === "wide" ? 1440 : 1320}
      alt=""
      loading={eager ? "eager" : "lazy"}
      className={`absolute inset-0 h-full w-full object-cover ${shape === "wide" ? "object-right" : "object-center"}`}
    />
    {children}
  </div>
);

export default FlowerArt;
