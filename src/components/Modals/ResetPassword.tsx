import React, { useEffect, useState } from "react";
import { requestPasswordReset } from "@/firebase/authActions";
import { useBusy } from "@/hooks/useBusy";
import { describeAuthError } from "@/lib/authErrors";
import { emailProblem, Field, FormNotice, SubmitButton, TextButton, type Notice } from "./fields";
import type { AuthFormProps } from "./AuthForm";

const WAIT_SECONDS = 30;

const ResetPassword: React.FC<AuthFormProps> = ({ email, setEmail, show, titleId, Heading }) => {
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const { busy, start, stop } = useBusy();
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (wait > 0) return;
    const found = emailProblem(email);
    setError(found);
    setNotice(null);
    if (found) {
      document.getElementById("email")?.focus();
      return;
    }
    if (!start()) return;
    try {
      await requestPasswordReset(email);
      setNotice({ kind: "success", text: "If an account uses this email, a reset link is on its way. Check your inbox and spam folder." });
      setWait(WAIT_SECONDS);
    } catch (failure) {
      const { message, kind } = describeAuthError(failure);
      setNotice({ kind, text: message });
    } finally {
      stop();
    }
  };

  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      <Heading id={titleId} className="pr-10 text-3xl font-semibold text-heading">Reset your password</Heading>
      <p className="text-sm text-muted">Enter your email and we will send you a link to choose a new password.</p>
      <Field label="Email" id="email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
      <FormNotice notice={notice} />
      <SubmitButton busy={busy} busyText="Sending…" disabled={wait > 0}>
        {wait > 0 ? `Send again in ${wait} s` : "Send reset link"}
      </SubmitButton>
      <p className="text-sm">
        <TextButton onClick={() => show("login")}>Back to log in</TextButton>
      </p>
    </form>
  );
};

export default ResetPassword;
