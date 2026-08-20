import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "./api";

export type Role = "owner" | "admin" | "staff" | "viewer" | null;
export type Archetype = "none" | "hod" | "finance" | "cashier" | null;

interface Derived {
  isOwner: boolean;
  isAdmin: boolean;
  isOwnerOrAdmin: boolean;
  /** Mirrors backend apps/core/permissions.py's IsOwnerOrHOD exactly: role
   * owner/admin OR hod archetype. NOT the same set as isOwnerOrAdmin —
   * verified against the live permission class, not assumed. */
  isOwnerOrHOD: boolean;
  isHOD: boolean;
  isFinance: boolean;
  /** Mirrors backend IsHeadOfFinance: archetype === "finance" only.
   * Cashiers (paying job titles) are isFinance (see cash balances) but not Head of Finance. */
  isHeadOfFinance: boolean;
  isCashier: boolean;
}

interface PermissionState extends Derived {
  role: Role;
  archetype: Archetype;
  /** False until the first setPermissions/refresh completes. Every consumer
   * (usePermissions()-based conditionals, <RequirePermission>) must treat
   * `loaded === false` as "no permissions yet" — fail closed, never open. */
  loaded: boolean;
  setPermissions: (p: { role: Role; archetype: Archetype }) => void;
  /** Re-fetches role/archetype from the self-identity endpoint. Used on a
   * 403 (role/archetype may have changed mid-session — see design.md §5)
   * and on app-shell mount to catch up a stale persisted value. */
  refresh: () => Promise<void>;
  clear: () => void;
}

function derive(role: Role, archetype: Archetype): Derived {
  const isOwner = role === "owner";
  const isAdmin = role === "admin";
  const isOwnerOrAdmin = isOwner || isAdmin;
  const isHOD = archetype === "hod";
  const isFinance = archetype === "finance" || archetype === "cashier";
  return {
    isOwner,
    isAdmin,
    isOwnerOrAdmin,
    isOwnerOrHOD: isOwnerOrAdmin || isHOD,
    isHOD,
    isFinance,
    isHeadOfFinance: archetype === "finance",
    isCashier: archetype === "cashier",
  };
}

export const usePermissions = create<PermissionState>()(
  persist(
    (set, get) => ({
      role: null,
      archetype: null,
      loaded: false,
      ...derive(null, null),

      setPermissions: ({ role, archetype }) =>
        set({ role, archetype, loaded: true, ...derive(role, archetype) }),

      refresh: async () => {
        try {
          const { data } = await api.get("/api/v1/auth/me/");
          get().setPermissions({ role: data.role ?? null, archetype: data.archetype ?? null });
        } catch {
          // Fail closed: a failed refresh must never grant permissions —
          // leave whatever was already loaded (or nothing, on first load).
        }
      },

      clear: () => set({ role: null, archetype: null, loaded: false, ...derive(null, null) }),
    }),
    { name: "freightbase-permissions" }
  )
);
