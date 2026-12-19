import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import Avatar from "@/components/Brand/Avatar";
import Logout from "@/components/Buttons/Logout";

const PLACES = [
  { href: "/profile", name: "Profile" },
  { href: "/profile#details", name: "Edit profile" },
  { href: "/profile#progress", name: "Learning progress" },
  { href: "/profile#security", name: "Settings" },
];
const ITEM = "flex min-h-[44px] w-full items-center px-5 text-left text-ink transition-colors hover:bg-elevated hover:text-link";

/** The account button and what it opens. Escape, a click outside or leaving with Tab closes it. */
const ProfileMenu: React.FC<{ user: User }> = ({ user }) => {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { asPath } = useRouter();
  const name = user.displayName || user.email || "";
  const short = (user.displayName ?? "").split(/\s+/)[0];

  useEffect(() => setOpen(false), [asPath]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onPress = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  return (
    <div ref={box} className="relative" onBlur={(event) => event.relatedTarget && !box.current?.contains(event.relatedTarget as Node) && setOpen(false)}>
      <button ref={button} type="button" data-testid="account" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)} className="flex min-h-[44px] items-center gap-3 rounded font-medium text-ink hover:text-link">
        <Avatar name={name} />
        <span className="sr-only">Account: {name}</span>
        {/* A long name is shown whole inside the menu, never cut here. */}
        {short && Array.from(short).length <= 14 && (
          <span aria-hidden="true" className="max-sm:hidden">
            {short}
          </span>
        )}
        <svg viewBox="0 0 12 8" className={`h-2 w-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M1 1.5L6 6.5L11 1.5" />
        </svg>
      </button>
      {open && (
        <div id="account-menu" className="absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2rem)] border border-line bg-surface pb-2 shadow-[0_18px_40px_rgb(14_10_2/0.55)]">
          <div className="border-b border-line px-5 py-4">
            {user.displayName && <p className="font-heading text-2xl font-semibold leading-tight [overflow-wrap:anywhere]">{user.displayName}</p>}
            <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">{user.email}</p>
          </div>
          {PLACES.map(({ href, name: place }) => (
            <Link key={href} href={href} className={ITEM} onClick={() => setOpen(false)}>
              {place}
            </Link>
          ))}
          <div className="mt-2 border-t border-line pt-2">
            <Logout className={ITEM} />
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
