import Link from "next/link";
import { useAuth } from "@/components/Auth/AuthProvider";
import { AccountFrame } from "@/components/Auth/AuthScreen";
import Logout from "@/components/Buttons/Logout";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

/** Opening this address never logs anyone out by itself: a link from another site must not do that. */
export default function LogoutPage() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <AccountFrame title="Log out">
        <p role="status" className="text-muted">Checking your session…</p>
      </AccountFrame>
    );
  return (
    <AccountFrame title={user ? "Log out" : "Logged out"}>
      <h1 className="text-6xl leading-[0.95] xl:text-7xl 2xl:text-8xl">
        {user ? (
          "Log out of PhyCode?"
        ) : (
          <>
            Until <em>next time.</em>
          </>
        )}
      </h1>
      <p className="mt-5 text-lg leading-relaxed text-muted 2xl:text-xl">
        {user ? "Your solved and starred problems stay in your account." : "You are logged out. Return whenever curiosity calls."}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {user ? (
          <>
            <Logout className={primaryAction} />
            <Link href="/" className={secondaryAction}>Stay logged in</Link>
          </>
        ) : (
          <>
            <Link href="/login" className={primaryAction}>Sign in again</Link>
            <a href="/gravity.html" className={secondaryAction}>Explore Gravity Lab</a>
          </>
        )}
      </div>
    </AccountFrame>
  );
}
