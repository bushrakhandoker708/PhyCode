import { useRouter } from "next/router";
import { useEffect } from "react";

/** The home page lived here once. Old links and bookmarks go on to it. */
export default function OldWelcome() {
  const router = useRouter();
  useEffect(() => void router.replace("/"), [router]);
  return <main className="min-h-screen bg-[#04060a]" />;
}
