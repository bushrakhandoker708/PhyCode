import React, { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";

/** Every key PhyCode writes in a browser starts with this. */
const PREFIX = "phycode-";

/** Removes everything PhyCode keeps in this browser: progress, the Journal, discoveries, Phi's talks and settings, for the guest and for every account used here. An account's profile on the server is not touched. */
export function forgetBrowser(): number {
  let n = 0;
  for (const store of [localStorage, sessionStorage]) {
    for (const k of Object.keys(store)) {
      if (k.startsWith(PREFIX)) {
        store.removeItem(k);
        n++;
      }
    }
  }
  return n;
}

/** A plain control at the foot of the Journal, for a tester leaving a shared or borrowed computer, or anyone starting again. */
export default function ForgetBrowser() {
  const [sure, setSure] = useState(false);
  return (
    <section className="mt-10 border-t border-line pt-6 text-muted" data-testid="forget-browser">
      <p>
        PhyCode keeps your work in this browser on this device. A private window loses it when it closes, so use a normal window if you want to come back tomorrow.
      </p>
      {sure ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-danger">Delete everything PhyCode keeps in this browser, for every account used here? Your account itself is not deleted. This cannot be undone.</p>
          <button type="button" onClick={() => (forgetBrowser(), window.location.reload())} className={secondaryAction} data-testid="forget-browser-yes">
            Delete it all
          </button>
          <button type="button" onClick={() => setSure(false)} className={secondaryAction}>
            Keep it
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setSure(true)} className="min-h-[44px] underline underline-offset-4 hover:text-link" data-testid="forget-browser-open">
          Delete everything PhyCode keeps in this browser
        </button>
      )}
    </section>
  );
}
