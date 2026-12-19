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
      <h1 className="text-4xl font-semibold text-heading">{user ? "Log out of PhyCode?" : "You are logged out"}</h1>
      <p className="mt-4 text-lg text-muted">
        {user ? "Your solved and starred problems stay in your account." : "Your solved and starred problems are in your account for next time."}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {user ? (
          <>
            <Logout className={primaryAction} />
            <Link href="/" className={secondaryAction}>Stay logged in</Link>
          </>
        ) : (
          <>
            <Link href="/login" className={primaryAction}>Log in again</Link>
            <a href="/gravity.html" className={secondaryAction}>Open the Gravity Lab</a>
          </>
        )}
      </div>
    </AccountFrame>
  );
}
