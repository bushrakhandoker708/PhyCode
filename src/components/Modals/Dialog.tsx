import React, { useEffect, useRef, useState } from "react";
import { IoClose } from "react-icons/io5";

interface DialogProps {
  titleId: string;
  onClose: () => void;
  children: React.ReactNode;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';

/** Modal shell: traps and restores focus, closes on Escape, locks page scroll, scrolls on short screens. */
const Dialog: React.FC<DialogProps> = ({ titleId, onClose, children }) => {
  const panel = useRef<HTMLDivElement>(null);
  // Read during the first render: a form inside may take focus before the effect runs.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!panel.current?.contains(document.activeElement)) (panel.current?.querySelector("input") ?? panel.current)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close.current();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!panel.current.contains(active) || (event.shiftKey ? active === first || active === panel.current : active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain font-sans">
      <div className="fixed inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div className="relative flex min-h-full items-center justify-center p-4 pointer-events-none">
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="pointer-events-auto relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-softSilver shadow-2xl focus:outline-none sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-softSilver"
          >
            <IoClose className="h-6 w-6" aria-hidden="true" />
          </button>
          {children}
        </div>
      </div>
    </div>
  );
};

export default Dialog;
