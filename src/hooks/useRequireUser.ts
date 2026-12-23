import { useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/components/Auth/AuthProvider";

/** For pages that need an account. Guests go to `guest`; a student whose session ended sees the signed-out page. */
export function useRequireUser(guest: string) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const hadUser = useRef(false);
  if (user) hadUser.current = true;

  useEffect(() => {
    // replace, not push: Back must not return to this page and be sent away again.
    if (!loading && !user) router.replace(hadUser.current ? "/logout" : guest);
  }, [user, loading, router, guest]);

  return { user, loading, leave: () => router.replace(guest) };
}
