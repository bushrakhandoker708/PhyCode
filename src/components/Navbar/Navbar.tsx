import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import Avatar from "@/components/Brand/Avatar";
import Logo from "@/components/Brand/Logo";
import Logout from "@/components/Buttons/Logout";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { withNext } from "@/lib/nextPath";

const LINK = "inline-flex min-h-[44px] items-center border-b-2 border-transparent font-medium text-ink transition-colors hover:text-link";

const PAGES = [
  { href: "/", name: "Home" },
  { href: "/dsa", name: "DSA Roadmap" },
];

/** `overArt` lays the menu over the opening picture instead of on its own bar. */
const Navbar: React.FC<{ overArt?: boolean }> = ({ overArt }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useAuth();
  const { asPath } = useRouter();

  useEffect(() => setIsMenuOpen(false), [asPath]);
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setIsMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMenuOpen]);

  const active = (href: string) => (href === "/" ? asPath === "/" : asPath.split(/[?#]/)[0].startsWith(href));
  const pages = (
    <>
      {PAGES.map(({ href, name }) => (
        <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`${LINK} ${active(href) ? "!border-action" : ""}`}>
          {name}
        </Link>
      ))}
      <a href="/gravity.html" className={LINK}>
        Gravity Lab
      </a>
    </>
  );
  const account = user ? (
    <>
      <Link href="/profile" data-testid="account" aria-label={`Profile: ${user.displayName || user.email}`} className={`${LINK} gap-3`}>
        <Avatar name={user.displayName || user.email || ""} />
        <span className="max-w-[160px] truncate">{user.displayName || user.email}</span>
      </Link>
      <Logout className={LINK} />
    </>
  ) : (
    <>
      <Link href={withNext("/login", asPath)} className={LINK}>
        Sign In
      </Link>
      <Link href={withNext("/register", asPath)} className={primaryAction}>
        Sign Up
      </Link>
    </>
  );

  return (
    <nav aria-label="Main" className={`z-50 w-full ${overArt ? `absolute inset-x-0 top-0 ${isMenuOpen ? "sheet" : ""}` : "sheet sticky top-0 border-b border-line"}`}>
      <div className={`mx-auto flex min-h-[72px] items-center justify-between gap-8 px-5 ${overArt ? "max-w-[1500px] sm:px-10" : "max-w-7xl sm:px-6"}`}>
        <Link href="/" className="inline-flex min-h-[44px] items-center">
          <Logo />
        </Link>
        <div className="hidden flex-1 items-center gap-7 lg:flex">{pages}</div>
        <div className="hidden items-center gap-6 lg:flex">{account}</div>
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
          {account}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
