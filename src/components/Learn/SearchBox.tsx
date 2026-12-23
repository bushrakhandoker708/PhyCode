import { useRouter } from "next/router";
import React, { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";

const SearchBox: React.FC<{ start?: string; className?: string }> = ({ start = "", className = "w-full sm:w-[26rem]" }) => {
  const [text, setText] = useState(start);
  const router = useRouter();
  return (
    <form
      role="search"
      className={`flex gap-2 ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) router.push(`/search?q=${encodeURIComponent(text.trim())}`);
      }}
    >
      <input type="search" aria-label="Search PhyCode" placeholder="Why do objects float?" value={text} onChange={(event) => setText(event.target.value)} className="min-h-[46px] min-w-0 flex-1 rounded border border-[#8D824F] bg-surface px-4 text-ink placeholder-muted" />
      <button type="submit" className={`${secondaryAction} !px-4`}>
        Search
      </button>
    </form>
  );
};

export default SearchBox;
