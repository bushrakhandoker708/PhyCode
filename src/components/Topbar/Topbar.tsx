import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { BsList } from "react-icons/bs";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { toast } from "react-toastify";
import { useAuth } from "@/components/Auth/AuthProvider";
import Avatar from "@/components/Brand/Avatar";
import Logo, { OrbitMark } from "@/components/Brand/Logo";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { firestore } from "@/firebase/firebase";
import { useBusy } from "@/hooks/useBusy";
import { withDeadline } from "@/lib/deadline";
import { withNext } from "@/lib/nextPath";
import Logout from "../Buttons/Logout";
import Timer from "../Timer/Timer";

type TopbarProps = {
  problemPage?: boolean;
  /** Position of the open problem, used for the previous and next buttons. */
  order?: number;
};

const ARROW = "flex h-9 w-9 items-center justify-center rounded bg-elevated text-ink hover:text-link disabled:opacity-50";

const Topbar: React.FC<TopbarProps> = ({ problemPage, order = 0 }) => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { busy: moving, start, stop } = useBusy();

  // Asks the live list, so the buttons follow the problems that really exist.
  const move = async (forward: boolean) => {
    if (!firestore || !start()) return;
    const list = collection(firestore, "problems");
    const sort = orderBy("order", forward ? "asc" : "desc");
    try {
      let found = await withDeadline(getDocs(query(list, where("order", forward ? ">" : "<", order), sort, limit(1))), 8000);
      if (found.empty) found = await withDeadline(getDocs(query(list, sort, limit(1))), 8000);
      if (!found.empty) await router.push(`/problems/${found.docs[0].id}`);
    } catch {
      toast.error("We could not load the next problem. Please try again.");
    } finally {
      stop();
    }
  };

  return (
    <nav aria-label="Main" className="relative flex min-h-16 w-full shrink-0 items-center border-b border-line bg-surface px-4 font-sans text-ink sm:px-6 lg:px-8">
      {/* Equal side columns keep the arrows still when the account area fills in. */}
      <div className={`w-full items-center gap-2 ${problemPage ? "grid grid-cols-[1fr_auto_1fr]" : "flex justify-between"}`}>
        <Link href="/" className="inline-flex min-h-[44px] items-center justify-self-start text-heading" aria-label="PhyCode home">
          <span className="hidden sm:block">
            <Logo />
          </span>
          <OrbitMark className="h-9 w-9 sm:hidden" />
        </Link>

        {problemPage && (
          <div className="flex items-center gap-2 sm:gap-4">
            <button type="button" className={ARROW} onClick={() => move(false)} disabled={moving} aria-label="Previous problem">
              <FaChevronLeft aria-hidden="true" />
            </button>
            <Link href="/" className="flex min-h-[44px] items-center gap-2 font-medium hover:text-link" aria-label="Problem list">
              <BsList aria-hidden="true" />
              <span className="hidden sm:inline">Problem List</span>
            </Link>
            <button type="button" className={ARROW} onClick={() => move(true)} disabled={moving} aria-label="Next problem">
              <FaChevronRight aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 justify-self-end sm:gap-4">
          {!user && !loading && (
            <Link href={withNext("/login", router.asPath)} className={primaryAction}>
              Sign In
            </Link>
          )}
          {user && problemPage && (
            <div className="hidden sm:block">
              <Timer />
            </div>
          )}
          {user && (
            <Link href="/profile" className="flex min-h-[44px] items-center gap-3 hover:text-link" data-testid="account" aria-label={`Profile: ${user.displayName || user.email}`}>
              <Avatar name={user.displayName || user.email || ""} className="h-8 w-8 text-sm" />
              <span className="hidden max-w-[160px] truncate text-sm sm:inline">{user.displayName || user.email}</span>
            </Link>
          )}
          {user && <Logout />}
        </div>
      </div>
    </nav>
  );
};

export default Topbar;
