import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/firebase/firebase";
import { ensureUserProfile } from "@/firebase/profile";

interface AuthValue {
  user: User | null;
  loading: boolean;
  /** Re-reads the account, for example after the email was verified. */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue>({ user: null, loading: true, refresh: async () => {} });
export const useAuth = () => useContext(AuthContext);

/** The app's only sign-in listener. Without Firebase settings it reports a guest at once. */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<{ user: User | null; loading: boolean; tick: number }>({
    user: null,
    loading: Boolean(auth),
    tick: 0,
  });

  useEffect(() => {
    if (!auth) return;
    // A blocked network must not hold the page: after 8 s carry on as a guest.
    const timer = setTimeout(() => setState((s) => ({ ...s, loading: false })), 8000);
    const stop = onAuthStateChanged(
      auth,
      (user) => {
        clearTimeout(timer);
        setState((s) => ({ user, loading: false, tick: s.tick + 1 }));
        // Finishes sign-ups that stopped before the profile was saved.
        if (user) ensureUserProfile(user).catch(() => console.warn("The profile could not be checked. It will be retried at the next visit."));
      },
      () => setState((s) => ({ ...s, user: null, loading: false }))
    );
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  const value = useMemo(
    () => ({
      user: state.user,
      loading: state.loading,
      refresh: async () => {
        await state.user?.reload();
        setState((s) => ({ ...s, tick: s.tick + 1 }));
      },
    }),
    [state]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
