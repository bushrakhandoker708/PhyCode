import React, { useState } from "react";
import { toast } from "react-toastify";
import { logIn } from "@/firebase/authActions";
import { useBusy } from "@/hooks/useBusy";
import { describeAuthError } from "@/lib/authErrors";
import { emailProblem, Field, FormNotice, SubmitButton, TextButton, type Notice } from "./fields";
import type { AuthFormProps } from "./AuthModal";

const Login: React.FC<AuthFormProps> = ({ email, setEmail, show, close, titleId }) => {
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const { busy, start, stop } = useBusy();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = { email: emailProblem(email), password: password ? undefined : "Enter your password." };
    setErrors(found);
    setNotice(null);
    if (found.email || found.password) {
      document.getElementById(found.email ? "email" : "password")?.focus();
      return;
    }
    if (!start()) return;
    try {
      const user = await logIn(email, password);
      toast.success(`Welcome back${user.displayName ? `, ${user.displayName}` : ""}.`);
      close();
    } catch (error) {
      const { message, kind } = describeAuthError(error);
      setNotice({ kind, text: message });
      stop();
    }
  };

  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      <h2 id={titleId} className="pr-10 text-xl font-semibold">Sign in to PhyCode</h2>
      <Field label="Email" id="email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <Field label="Password" id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
      <FormNotice notice={notice} />
      <SubmitButton busy={busy} busyText="Signing in…">Log in</SubmitButton>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          New here? <TextButton onClick={() => show("register")}>Create account</TextButton>
        </span>
        <TextButton onClick={() => show("forgotPassword")}>Forgot password?</TextButton>
      </div>
    </form>
  );
};

export default Login;
