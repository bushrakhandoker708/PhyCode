import React, { useState } from "react";
import type { User } from "firebase/auth";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { FormNotice, type Notice } from "@/components/Modals/fields";
import { BIO_LIMIT, saveAbout } from "@/firebase/profile";
import { useBusy } from "@/hooks/useBusy";

const INTERESTS = ["Mechanics", "Gravity and orbits", "Waves and light", "Heat", "Electricity", "Quantum physics", "Algorithms", "Data structures", "Simulation"];

/** What the student wants to say about themselves. Only they can read it. */
const AboutForm: React.FC<{ user: User; bio: string; interests: string[] }> = ({ user, ...stored }) => {
  const [saved, setSaved] = useState(stored);
  const [bio, setBio] = useState(stored.bio);
  const [interests, setInterests] = useState(stored.interests);
  const [notice, setNotice] = useState<Notice | null>(null);
  const saving = useBusy();
  const same = bio.trim() === saved.bio && [...interests].sort().join("|") === [...saved.interests].sort().join("|");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!saving.start()) return;
    setNotice(null);
    try {
      await saveAbout(user, bio, interests);
      setSaved({ bio: bio.trim(), interests });
      setNotice({ kind: "success", text: "Your notes are saved." });
    } catch {
      setNotice({ kind: "recoverable", text: "We could not save your notes. Please try again." });
    } finally {
      saving.stop();
    }
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="bio" className="mb-2 block text-sm font-medium">
          Short biography
        </label>
        <textarea id="bio" rows={4} maxLength={BIO_LIMIT} value={bio} onChange={(event) => setBio(event.target.value)} aria-describedby="bio-note" className="block w-full rounded border border-[#8D824F] bg-paper/70 p-3 leading-relaxed text-ink" />
        <p id="bio-note" className="mt-1.5 text-sm text-muted">
          {BIO_LIMIT - bio.length} characters left. Only you can see this page.
        </p>
      </div>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Scientific interests</legend>
        <div className="flex flex-wrap gap-2">
          {[...INTERESTS, ...stored.interests.filter((name) => !INTERESTS.includes(name))].map((name) => (
            <label key={name} className="cursor-pointer">
              <input type="checkbox" className="peer sr-only" checked={interests.includes(name)} onChange={(event) => setInterests(event.target.checked ? [...interests, name] : interests.filter((other) => other !== name))} />
              <span className="inline-flex min-h-[40px] items-center rounded border border-line px-3 text-sm transition-colors hover:border-[#ADA783] peer-checked:border-action peer-checked:bg-action peer-checked:font-semibold peer-checked:text-onAction peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link">
                {name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormNotice notice={notice} />
      <button type="submit" disabled={saving.busy || same} className={`${primaryAction} disabled:cursor-not-allowed disabled:opacity-60`}>
        {saving.busy ? "Saving…" : "Save notes"}
      </button>
    </form>
  );
};

export default AboutForm;
