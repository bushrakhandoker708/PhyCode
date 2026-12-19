import React from "react";
import Link from "next/link";

interface StatusPanelProps {
  title: string;
  children?: React.ReactNode;
  onRetry?: () => void;
  home?: boolean;
  tone?: "error" | "info";
  testId?: string;
}

export const primaryAction =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-action px-5 py-2.5 font-heading text-[1.05rem] font-semibold text-onAction transition-colors hover:bg-actionHover";
export const secondaryAction =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface px-5 py-2.5 font-heading text-[1.05rem] font-semibold text-ink transition-colors hover:border-link hover:text-link";

/** Says what happened and what to do next. Used for every empty and failed state. */
const StatusPanel: React.FC<StatusPanelProps> = ({ title, children, onRetry, home = true, tone = "info", testId }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    data-testid={testId}
    className={`mx-auto w-full max-w-xl rounded-xl border bg-surface p-6 text-ink sm:p-8 ${tone === "error" ? "border-danger/50" : "border-line"}`}
  >
    <h2 className="text-2xl font-semibold">{title}</h2>
    {children && <div className="mt-2 space-y-2 text-muted">{children}</div>}
    <div className="mt-6 flex flex-wrap gap-3">
      {onRetry && (
        <button type="button" onClick={onRetry} className={primaryAction}>
          Retry
        </button>
      )}
      {home && (
        <Link href="/" className={secondaryAction}>
          Back to Home
        </Link>
      )}
    </div>
  </div>
);

export default StatusPanel;
