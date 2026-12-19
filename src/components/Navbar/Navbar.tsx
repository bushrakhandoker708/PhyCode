import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { useSetRecoilState } from "recoil";
import { authModalState } from "@/atoms/authModalAtom";
import { useAuth } from "@/components/Auth/AuthProvider";
import Logout from "@/components/Buttons/Logout";

const LINK = "inline-flex min-h-[44px] items-center text-lg font-medium text-softSilver transition-colors hover:text-goldenAmber";
const SIGN_UP =
  "inline-flex min-h-[44px] items-center rounded-lg bg-goldenAmber px-5 font-semibold text-charcoalBlack transition-colors hover:bg-softOrange";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const setAuthModal = useSetRecoilState(authModalState);
  const { user } = useAuth();
  const { asPath } = useRouter();

  useEffect(() => setIsMenuOpen(false), [asPath]);
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setIsMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMenuOpen]);

  const open = (type: "login" | "register") => {
    setIsMenuOpen(false);
    setAuthModal({ isOpen: true, type });
  };

  const items = (
    <>
      <Link href="/" className={LINK}>
        Home
      </Link>
      <Link href="/dsa" className={LINK}>
        DSA Roadmap
      </Link>
      <a href="/gravity.html" className={LINK}>
        Gravity Lab
      </a>
      {user ? (
        <Logout className={LINK} />
      ) : (
        <>
          <button type="button" onClick={() => open("login")} className={LINK}>
            Sign In
          </button>
          <button type="button" onClick={() => open("register")} className={SIGN_UP}>
            Sign Up
          </button>
        </>
      )}
    </>
  );

  return (
    <nav aria-label="Main" className="sticky top-0 z-50 w-full border-b border-line bg-surface shadow-lg">
      <div className="flex min-h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex min-h-[44px] items-center text-xl font-bold text-goldenAmber">
          PhyCode
        </Link>
        <div className="hidden items-center gap-6 md:flex">{items}</div>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-softSilver hover:text-goldenAmber md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
        >
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
      </div>
      {isMenuOpen && (
        <div id="mobile-menu" className="flex flex-col items-center gap-3 border-t border-line py-5 md:hidden">
          {items}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
