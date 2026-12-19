import React from "react";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import { useBusy } from "@/hooks/useBusy";
import { logOut } from "@/firebase/authActions";

const Logout: React.FC<{ className?: string }> = ({ className }) => {
  const router = useRouter();
  const { busy, start, stop } = useBusy();

  const handleLogout = async () => {
    if (!start()) return;
    try {
      await logOut();
      if (router.pathname !== "/logout") await router.push("/logout");
    } catch {
      toast.error("We could not log you out. Please try again.");
    } finally {
      stop();
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={busy}
      className={className ?? "min-h-[36px] rounded-lg border border-line bg-elevated px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-danger hover:text-danger"}
    >
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
};

export default Logout;
