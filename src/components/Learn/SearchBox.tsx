import { useRouter } from "next/router";
import React, { useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

/**
 * The one search box of PhyCode: Learn, the search page and the home page use it. It opens /search, which answers everyday
 * questions from a small checked index and says so when it has no answer. `big` is the large version for the top of a page.
 */
const SearchBox: React.FC<{ start?: string; className?: string; big?: boolean; label?: string }> = ({ start = "", className = "w-full sm:w-[26rem]", big = false, label = "Search PhyCode" }) => {
  const [text, setText] = useState(start);
  const router = useRouter();
  return (
    <form
      role="search"
      className={`flex gap-2 ${className}`}
      data-testid="search-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) router.push(`/search?q=${encodeURIComponent(text.trim())}`);
      }}
    >
      <input
        type="search"
        aria-label={label}
        placeholder={big ? "Why does it rain?" : "Why do objects float?"}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={`min-w-0 flex-1 rounded border border-[#8D824F] bg-surface px-4 text-ink placeholder-muted ${big ? "min-h-[56px] text-xl" : "min-h-[46px]"}`}
        data-testid="search-input"
      />
      <button type="submit" className={`${big ? primaryAction : secondaryAction} !px-5`}>
        {big ? "Ask" : "Search"}
      </button>
    </form>
  );
};

export default SearchBox;
