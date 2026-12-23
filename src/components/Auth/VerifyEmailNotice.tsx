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

  const button = "min-h-[36px] font-semibold text-link underline decoration-link/40 underline-offset-4 hover:decoration-link disabled:opacity-60";
  return (
    <section aria-label="Email verification" className="flex flex-wrap items-center gap-x-5 border-b border-line py-1.5 text-sm">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber max-sm:hidden" />
      <p role="status" className="max-sm:w-full max-sm:pt-1">
        {text || "Your email is not verified yet."}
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
