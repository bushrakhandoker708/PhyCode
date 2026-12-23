import React, { useState } from "react";
import { toast } from "react-toastify";
import { signUp } from "@/firebase/authActions";
import { useBusy } from "@/hooks/useBusy";
import { describeAuthError } from "@/lib/authErrors";
import { emailProblem, Field, FormNotice, nameProblem, SubmitButton, TextButton, type Notice } from "./fields";
import type { AuthFormProps } from "./AuthForm";

const Signup: React.FC<AuthFormProps> = ({ email, setEmail, show, done, titleId, Heading }) => {
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; displayName?: string; password?: string }>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const { busy, start, stop } = useBusy();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = displayName.trim();
    const found = {
      email: emailProblem(email),
      displayName: nameProblem(name),
      password: password.length < 8 ? "Use at least 8 characters." : undefined,
    };
    setErrors(found);
    setNotice(null);
    const first = (["email", "displayName", "password"] as const).find((id) => found[id]);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    if (!start()) return;
    try {
      const { profileSaved, emailSent } = await signUp(email, name, password);
      toast.success(emailSent ? "Account created. Check your inbox to verify your email." : "Account created.");
      if (!emailSent) toast.warn("We could not send the verification email. You can send it again from the home page.");
      if (!profileSaved) toast.warn("Your profile is not saved yet. We will try again the next time you open PhyCode.");
      done();
    } catch (error) {
      const { message, kind } = describeAuthError(error);
      setNotice({ kind, text: message });
      stop();
    }
  };

  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      <Heading id={titleId} className="pr-10 text-5xl leading-none">Begin your first experiment.</Heading>
      <p className="!mt-3 text-muted">Create a PhyCode account. It keeps your solved problems.</p>
      <Field label="Email" id="email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <Field label="Display name" id="displayName" type="text" autoComplete="nickname" value={displayName} onChange={(e) => setDisplayName(e.target.value)} error={errors.displayName} />
      <Field label="Password" id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters." />
      <FormNotice notice={notice} />
      <SubmitButton busy={busy} busyText="Creating your account…">Create account</SubmitButton>
      <p className="text-sm">
        Already have an account? <TextButton onClick={() => show("login")}>Log in</TextButton>
      </p>
    </form>
  );
};

export default Signup;
