import React, { useState } from "react";
import { sendVerification } from "@/firebase/authActions";
import { useBusy } from "@/hooks/useBusy";
import { describeAuthError } from "@/lib/authErrors";
import { useAuth } from "./AuthProvider";

/** Verification email is sent once at sign-up, and again only when the student asks for it here. */
const VerifyEmailNotice: React.FC = () => {
  const { user, refresh } = useAuth();
  const { busy, start, stop } = useBusy();
  const [text, setText] = useState("");
  if (!user || user.emailVerified) return null;

  const run = async (action: () => Promise<string>) => {
    if (!start()) return;
    try {
      setText(await action());
    } catch (error) {
      setText(describeAuthError(error).message);
    } finally {
      stop();
    }
  };

  const button = "min-h-[36px] rounded-lg border border-line px-3 py-1.5 font-medium text-softSilver hover:border-accent hover:text-accent disabled:opacity-60";
  return (
    <section aria-label="Email verification" className="mx-auto mt-4 flex max-w-[1200px] flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4 text-sm text-softSilver">
      <p className="min-w-[200px] flex-1" role="status">
        {text || "Your email is not verified yet. You can keep using PhyCode."}
      </p>
      <button type="button" disabled={busy} className={button} onClick={() => run(async () => (await sendVerification(user), "Verification email sent. Check your inbox and spam folder."))}>
        Resend email
      </button>
      <button
        type="button"
        disabled={busy}
        className={button}
        onClick={() => run(async () => (await refresh(), user.emailVerified ? "" : "This email is still not verified. Open the link in the email first."))}
      >
        I have verified
      </button>
    </section>
  );
};

export default VerifyEmailNotice;
