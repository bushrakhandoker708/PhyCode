import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { BsList } from "react-icons/bs";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { toast } from "react-toastify";
import { useSetRecoilState } from "recoil";
import { authModalState } from "@/atoms/authModalAtom";
import { useAuth } from "@/components/Auth/AuthProvider";
import { firestore } from "@/firebase/firebase";
import { useBusy } from "@/hooks/useBusy";
import { withDeadline } from "@/lib/deadline";
import Logout from "../Buttons/Logout";
import Timer from "../Timer/Timer";

type TopbarProps = {
  problemPage?: boolean;
  /** Position of the open problem, used for the previous and next buttons. */
  order?: number;
};

const ARROW = "flex h-9 w-9 items-center justify-center rounded bg-elevated text-softSilver hover:text-goldenAmber disabled:opacity-50";

const Topbar: React.FC<TopbarProps> = ({ problemPage, order = 0 }) => {
  const { user, loading } = useAuth();
  const setAuthModal = useSetRecoilState(authModalState);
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
    <nav aria-label="Main" className="relative flex min-h-[56px] w-full shrink-0 items-center border-b border-line bg-surface px-3 font-sans text-softSilver sm:px-5">
      {/* Equal side columns keep the arrows still when the account area fills in. */}
      <div className={`w-full items-center gap-2 ${problemPage ? "grid grid-cols-[1fr_auto_1fr]" : "mx-auto flex max-w-[1200px] justify-between"}`}>
        <Link href="/" className="inline-flex min-h-[44px] items-center justify-self-start font-heading text-lg text-goldenAmber">
          PhyCode
        </Link>

        {problemPage && (
          <div className="flex items-center gap-2 sm:gap-4">
            <button type="button" className={ARROW} onClick={() => move(false)} disabled={moving} aria-label="Previous problem">
              <FaChevronLeft aria-hidden="true" />
            </button>
            <Link href="/" className="flex min-h-[44px] items-center gap-2 font-medium hover:text-goldenAmber" aria-label="Problem list">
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
            <button
              type="button"
              onClick={() => setAuthModal({ isOpen: true, type: "login" })}
              className="min-h-[36px] rounded-lg bg-goldenAmber px-4 py-1.5 font-semibold text-charcoalBlack hover:bg-softOrange"
            >
              Sign In
            </button>
          )}
          {user && problemPage && (
            <div className="hidden sm:block">
              <Timer />
            </div>
          )}
          {user && (
            <span className="flex items-center gap-2" data-testid="account">
              <Image src="/avatar.png" alt="" width={30} height={30} className="rounded-full" />
              <span className="hidden max-w-[160px] truncate text-sm sm:inline" title={user.email ?? undefined}>
                {user.displayName || user.email}
              </span>
            </span>
          )}
          {user && <Logout />}
        </div>
      </div>
    </nav>
  );
};

export default Topbar;
