import React from "react";

/** Initials in an orbit ring. It needs no picture and no extra stored data. */
const Avatar: React.FC<{ name: string; className?: string }> = ({ name, className = "h-9 w-9 text-sm" }) => {
  const words = name.split("@")[0].split(/[\s._-]+/).filter(Boolean);
  const initials = words.slice(0, 2).map((word) => Array.from(word)[0].toUpperCase()).join("") || "?";
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-elevated font-heading font-semibold text-heading ring-2 ring-action ring-offset-2 ring-offset-surface ${className}`} aria-hidden="true">
      {initials}
    </span>
  );
};

export default Avatar;
