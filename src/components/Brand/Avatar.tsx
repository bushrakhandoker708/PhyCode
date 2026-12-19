import React from "react";

/** Initials in an orbit ring. It needs no picture and no extra stored data. */
const Avatar: React.FC<{ name: string; className?: string }> = ({ name, className = "h-9 w-9 text-sm" }) => {
  const words = name.split("@")[0].split(/[\s._-]+/).filter(Boolean);
  const named = words.filter((word) => !/^\d/.test(word));
  const initials = (named.length ? named : words).slice(0, 2).map((word) => Array.from(word)[0].toUpperCase()).join("") || "?";
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-full border border-action bg-elevated font-heading font-semibold text-heading outline outline-1 outline-offset-[3px] outline-[#A79869]/60 ${className}`} aria-hidden="true">
      {initials}
    </span>
  );
};

export default Avatar;
