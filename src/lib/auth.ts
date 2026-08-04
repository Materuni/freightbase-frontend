import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AuthState {
  access: string | null;
  refresh: string | null;
  username: string | null;
  tenantName: string | null;
  role: string | null;
  setSession: (s: Partial<AuthState>) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      access: null, refresh: null, username: null, tenantName: null, role: null,
      setSession: (s) => set(s),
      logout: () => set({ access: null, refresh: null, username: null, tenantName: null, role: null }),
    }),
    { name: "freightbase-auth" }
  )
);
