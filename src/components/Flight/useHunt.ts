import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import { EMPTY, fire, restore, type Hunt } from "@/mission/hunt";

const key = (owner: string) => `phycode-hunt-v1:${owner}`;

/** The student's own investigation, kept in this browser for each account. */
export function useHunt() {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const [hunt, setHunt] = useState<Hunt>(EMPTY);
  useEffect(() => {
    if (loading) return;
    try {
      setHunt(restore(JSON.parse(localStorage.getItem(key(owner)) ?? "null")));
    } catch {
      setHunt(EMPTY);
    }
  }, [owner, loading]);
  const keep = useCallback(
    (next: Hunt) => {
      setHunt(next);
      try {
        localStorage.setItem(key(owner), JSON.stringify({ speeds: next.shots.map(({ v }) => v) }));
      } catch {} // Blocked storage: the investigation still works until the page closes.
    },
    [owner],
  );
  const shoot = useCallback((v: number) => keep(fire(hunt, v)), [hunt, keep]);
  const again = useCallback(() => keep(EMPTY), [keep]);
  return { hunt, shoot, again };
}
