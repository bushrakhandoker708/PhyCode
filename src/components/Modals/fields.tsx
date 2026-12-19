import React from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
  hint?: string;
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(function Field({ label, id, error, hint, ...input }, ref) {
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`block w-full rounded border bg-paper/70 p-3 text-base text-ink placeholder-muted transition-colors hover:border-[#A79869] ${
          error ? "border-danger" : "border-[#8D824F]"
        }`}
        {...input}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
});

export interface Notice {
  kind: "recoverable" | "configuration" | "success";
  text: string;
}

/** Always in the page, so screen readers announce a message as it arrives. */
export const FormNotice: React.FC<{ notice: Notice | null }> = ({ notice }) => (
  <div role={notice && notice.kind !== "success" ? "alert" : "status"} data-testid="form-notice">
    {notice && (
      <p
        className={`rounded-lg border p-3 text-sm ${
          notice.kind === "success"
            ? "border-success/50 bg-success/10 text-success"
            : notice.kind === "configuration"
            ? "border-amber/50 bg-amber/10 text-amber"
            : "border-danger/50 bg-danger/10 text-danger"
        }`}
      >
        {notice.text}
      </p>
    )}
  </div>
);

export const SubmitButton: React.FC<{ busy: boolean; busyText: string; disabled?: boolean; children: React.ReactNode }> = ({
  busy,
  busyText,
  disabled,
  children,
}) => (
  <button
    type="submit"
    disabled={busy || disabled}
    className={`${primaryAction} w-full disabled:cursor-not-allowed disabled:opacity-60`}
  >
    {busy ? busyText : children}
  </button>
);

export const TextButton: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className="min-h-[32px] rounded px-1 font-semibold text-link underline decoration-link/40 underline-offset-4 hover:decoration-link">
    {children}
  </button>
);

export const emailProblem = (email: string): string | undefined => {
  if (!email.trim()) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address, such as name@example.com.";
  return undefined;
};

export const nameProblem = (name: string): string | undefined =>
  name.trim().length < 2 || Array.from(name.trim()).length > 50 ? "Use 2 to 50 characters." : undefined;
