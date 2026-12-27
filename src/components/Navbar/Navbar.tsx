import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import Logo from "@/components/Brand/Logo";
import { withNext } from "@/lib/nextPath";
import ProfileMenu from "./ProfileMenu";

const LINK = "inline-flex min-h-[44px] items-center border-b-2 border-transparent font-medium text-ink transition-colors hover:text-link";

const PAGES: { href: string; name: string; also?: string[] }[] = [
  { href: "/", name: "Discover" },
  { href: "/experiment", name: "Laboratory", also: ["/learn"] },
  { href: "/problems", name: "Problems", also: ["/solve"] },
  { href: "/practice", name: "Missions", also: ["/dsa", "/mission", "/pilot"] },
  { href: "/review", name: "Journal" },
];

/** `overArt` lays the menu over the opening picture instead of on its own bar. */
const Navbar: React.FC<{ overArt?: boolean }> = ({ overArt }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useAuth();
  const { asPath, pathname } = useRouter();

  // The server does not know the part after ? or #, so the way back is filled in after the first drawing.
  const [here, setHere] = useState(pathname);
  useEffect(() => {
    setIsMenuOpen(false);
    setHere(asPath);
  }, [asPath]);
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setIsMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMenuOpen]);

  const path = asPath.split(/[?#]/)[0];
  const active = (href: string, also: string[] = []) => (href === "/" ? path === "/" : [href, ...also].some((start) => path === start || path.startsWith(`${start}/`)));
  const pages = (
    <>
      {PAGES.map(({ href, name, also }) => (
        <Link key={href} href={href} aria-current={active(href, also) ? "page" : undefined} className={`${LINK} ${active(href, also) ? "!border-action" : ""}`}>
          {name}
        </Link>
      ))}
      <Link href="/films" aria-current={active("/films") ? "page" : undefined} className={`${LINK} lg:ml-auto ${active("/films") ? "!border-action" : ""}`} data-testid="nav-films">
        Films
      </Link>
      <Link href="/search" aria-current={active("/search") ? "page" : undefined} className={`${LINK} lg:!gap-2`}>
        <svg viewBox="0 0 20 20" className="h-5 w-5 max-lg:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="M13 13l5 5" />
        </svg>
        Search
      </Link>
    </>
  );
  const guest = (
    <>
      <Link href={withNext("/login", here)} className={`${LINK} whitespace-nowrap`}>
        Sign in
      </Link>
    </>
  );

  return (
    <nav data-bar aria-label="Main" className={`z-50 w-full ${overArt ? `absolute inset-x-0 top-0 ${isMenuOpen ? "sheet" : ""}` : "sheet sticky top-[var(--guide,0px)] border-b border-line"}`}>
      <div className="flex min-h-[80px] items-center justify-between gap-4 px-5 sm:px-10 lg:gap-12 xl:px-14">
        <Link href="/" className="inline-flex min-h-[44px] items-center">
          <Logo />
        </Link>
        <div className="hidden flex-1 items-center gap-9 lg:flex">{pages}</div>
        {user ? (
          <div className="max-lg:ml-auto">
            <ProfileMenu user={user} />
          </div>
        ) : (
          <div className="hidden items-center gap-6 lg:flex">{guest}</div>
        )}
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded text-ink hover:text-link lg:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
        >
          <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
      </div>
      {isMenuOpen && (
        <div id="mobile-menu" className="flex flex-col items-start gap-2 border-t border-line px-4 py-5 text-lg sm:px-6 lg:hidden">
          {pages}
          {!user && guest}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
