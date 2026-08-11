import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "./api";

export type Role = "owner" | "admin" | "staff" | "viewer" | null;
export type Archetype = "none" | "hod" | "finance" | null;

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
  /** Mirrors backend IsHeadOfFinance: archetype === "finance", identical to
   * isFinance today (User.is_head_of_finance()'s own docstring: launch scope
   * collapses the two-dimensional Thosmamis check into one archetype value).
   * Kept as its own boolean, not an alias, so call sites don't need to
   * change if that ever diverges — same reasoning as the backend class. */
  isHeadOfFinance: boolean;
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
  const isFinance = archetype === "finance";
  return {
    isOwner,
    isAdmin,
    isOwnerOrAdmin,
    isOwnerOrHOD: isOwnerOrAdmin || isHOD,
    isHOD,
    isFinance,
    isHeadOfFinance: isFinance,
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
