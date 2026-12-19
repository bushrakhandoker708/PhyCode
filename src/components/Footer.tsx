import Link from "next/link";
import Logo from "@/components/Brand/Logo";

const LINK = "inline-flex min-h-[44px] items-center text-muted underline-offset-4 hover:text-link hover:underline";

const Footer = () => (
  <footer className="page border-t border-line">
    <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-8 sm:px-8 lg:px-12">
      <Logo />
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
        <Link href="/" className={LINK}>Problems</Link>
        <Link href="/dsa" className={LINK}>Roadmap</Link>
        <a href="/gravity.html" className={LINK}>Lab</a>
      </nav>
    </div>
  </footer>
);

export default Footer;
