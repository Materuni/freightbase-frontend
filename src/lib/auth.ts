import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useState } from "react";

interface AuthState {
  access: string | null;
  refresh: string | null;
  email: string | null;
  displayName: string | null;
  tenantName: string | null;
  role: string | null;
  setSession: (s: Partial<AuthState>) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      access: null, refresh: null, email: null, displayName: null, tenantName: null, role: null,
      setSession: (s) => set(s),
      logout: () => set({ access: null, refresh: null, email: null, displayName: null, tenantName: null, role: null }),
    }),
    {
      name: "freightbase-auth",
      migrate: (persisted: unknown) => {
        const state = persisted as Record<string, unknown> | undefined;
        if (state && !state.email && state.username) {
          state.email = state.username;
          delete state.username;
        }
        return state as unknown as AuthState;
      },
      version: 2,
    }
  )
);

/** True once persisted auth state has been read from localStorage.
 * Always wait for this before treating a missing access token as logged-out. */
export function useAuthHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const persist = useAuth.persist;
    if (!persist) {
      setHydrated(true);
      return;
    }
    const unsub = persist.onFinishHydration(() => setHydrated(true));
    setHydrated(persist.hasHydrated());
    return unsub;
  }, []);

  return hydrated;
}

export function isAuthHydrated() {
  return useAuth.persist?.hasHydrated() ?? false;
}
