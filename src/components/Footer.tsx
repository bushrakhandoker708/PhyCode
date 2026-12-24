import Link from "next/link";
import Logo from "@/components/Brand/Logo";
import { usePhi } from "@/components/Phi/PhiProvider";
import { ReportProblem } from "@/components/Pilot/Feedback";

const LINK = "inline-flex min-h-[44px] items-center text-muted underline-offset-4 hover:text-link hover:underline";

const Footer = () => {
  const { open } = usePhi();
  return (
  <footer className="border-t border-line">
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-8 sm:px-10 xl:px-14">
      <Logo />
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
        <Link href="/problems" className={LINK}>Problems</Link>
        <Link href="/dsa" className={LINK}>Coding roadmap</Link>
        <a href="/gravity.html" className={LINK}>Gravity Lab</a>
        <button type="button" onClick={open} className={LINK}>Ask Phi</button>
        <Link href="/pilot" className={LINK}>Learning challenge</Link>
        <Link href="/research" className={LINK}>Research</Link>
        <Link href="/about" className={LINK}>About</Link>
        <Link href="/privacy" className={LINK}>Privacy</Link>
        <Link href="/terms" className={LINK}>Terms</Link>
        <ReportProblem className={LINK} />
      </nav>
    </div>
  </footer>
  );
};

export default Footer;
