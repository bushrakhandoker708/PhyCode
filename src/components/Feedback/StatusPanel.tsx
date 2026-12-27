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
  "inline-flex min-h-[46px] items-center justify-center rounded bg-action px-6 py-2.5 font-semibold text-onAction shadow-[inset_0_1px_0_rgb(255_245_190/0.55),0_10px_24px_-14px_rgb(173_101_12/0.9)] transition duration-200 active:translate-y-px active:brightness-90 motion-reduce:active:translate-y-0 disabled:translate-y-0 hover:bg-actionHover";
export const secondaryAction =
  "inline-flex min-h-[46px] items-center justify-center rounded border border-[#8D824F] bg-surface/80 px-6 py-2.5 font-semibold text-ink transition duration-200 active:translate-y-px active:brightness-90 motion-reduce:active:translate-y-0 disabled:translate-y-0 hover:border-link hover:text-link";

/** Says what happened and what to do next. Used for every empty and failed state. */
const StatusPanel: React.FC<StatusPanelProps> = ({ title, children, onRetry, home = true, tone = "info", testId }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    data-testid={testId}
    className={`mx-auto w-full max-w-xl sheet border p-6 text-ink sm:p-8 ${tone === "error" ? "border-danger/50" : "border-line"}`}
  >
    <h2 className="text-3xl">{title}</h2>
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
