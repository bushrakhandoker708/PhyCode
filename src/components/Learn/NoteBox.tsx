import React, { useEffect, useRef, useState } from "react";
import type { Learn } from "@/learn/store";
import { FIELD } from "./CardDraft";

/** One note for each page. It saves itself shortly after the last key. */
const NoteBox: React.FC<{ learn: Learn; where: string; href: string }> = ({ learn, where, href }) => {
  const saved = learn.data?.notes.find((note) => note.href === href)?.text ?? "";
  const [text, setText] = useState<string | null>(null);
  const { saveNote } = learn;
  const waiting = useRef<string | null>(null);

  useEffect(() => setText(null), [href]);
  useEffect(() => {
    if (text === null || text === saved) return;
    waiting.current = text;
    const save = () => {
      if (waiting.current !== null) saveNote(where, href, waiting.current);
      waiting.current = null;
    };
    const timer = setTimeout(save, 500);
    return () => clearTimeout(timer);
  }, [text, saved, where, href, saveNote]);
  // Leaving the page within that half second must not lose the last words.
  useEffect(
    () => () => {
      if (waiting.current !== null) saveNote(where, href, waiting.current);
      waiting.current = null;
    },
    [where, href, saveNote]
  );

  const value = text ?? saved;
  return (
    <label className="block text-sm text-muted">
      My notes on this page
      <textarea rows={4} value={value} onChange={(event) => setText(event.target.value)} className={FIELD} placeholder="Write it in your own words." />
      <span role="status">{value ? (value === saved ? "Saved in this browser." : "Saving…") : "Only you see this. It stays in this browser."}</span>
    </label>
  );
};

export default NoteBox;
