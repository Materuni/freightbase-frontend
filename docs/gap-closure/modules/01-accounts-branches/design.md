# Module 1: Accounts, Branches & Team/Role UI — Design

## 1. Screen-by-screen breakdown

### Permission hook + nav filtering (no dedicated screen — cross-cutting)
- **Thosmamis reference:** `src/hooks/usePermissions.ts`, `src/contexts/PermissionStore.ts`, `src/components/PermissionGuard.tsx`
- **Purpose:** central `usePermissions()` hook exposing `isOwner`, `isAdmin`, `isHOD`, `isFinance`, `isHeadOfFinance` (matching the backend's four role-check methods 1:1), used both for nav filtering in `AppShell.tsx` and for gating individual buttons throughout every module.
- **Key components used/new:** new `usePermissions` hook (Zustand, matching Thosmamis's store pattern since `zustand` is already a Freightbase dependency); new `<RequirePermission>` wrapper component (Thosmamis's `PermissionGuard` equivalent) for route-level gating.
- **Loading/empty/error states:** while role/archetype hasn't loaded yet (first paint after login), nav renders nothing gated (fail closed, not open) until the check resolves — mirrors how an unauthenticated user is redirected in `AppShell.tsx` today.

### Branches list
- **Thosmamis reference:** `src/pages/BranchManagement/Branches.tsx`
- **Route:** `/app/(app)/branches/page.tsx`
- **Purpose:** list all branches accessible to the current user (`GET /api/v1/branches/accessible/` for non-admins, full `/api/v1/branches/` for Owner/Admin/HOD), balance summary per branch.
- **Key components used/new:** `ResourcePage.tsx` extended with a per-row balance column (money-formatted, per currency) and a link to detail instead of a generic row action.

### Branch detail
- **Thosmamis reference:** `src/pages/BranchManagement/BranchDetails.tsx`, `Transactions.tsx`, `DailyBranchBalances.tsx`
- **Route:** `/app/(app)/branches/[id]/page.tsx`
- **Purpose:** tabbed view — Overview (balances per currency, manager, sub-branches), Transactions (paginated history + CSV export + pending-approval sub-list for Head-of-Finance users), Daily Balances (chart/table of `daily-balance` snapshots).
- **Key components used/new:** **new shared component** — a tabbed detail-page shell (`DetailTabs` or similar), the first instance of the "next tier of shared primitives" called out in the program README. Build this generically enough that Module 4 (Trip/Vehicle detail) and Module 8 (Cash request detail, if it grows tabs) can reuse it.
- **Loading/empty/error states:** a branch with zero transactions yet (new tenant) shows an explicit empty state, not a blank table.

### Deposit / transfer request + approval
- **Thosmamis reference:** implicit in `BranchDetails.tsx`'s action buttons (Thosmamis's branch approval UI is embedded, not a separate page)
- **Route:** modal from Branch detail, not a separate page (matches Thosmamis's pattern and avoids an extra route for a short-lived action)
- **Purpose:** create a Pending deposit or transfer; Head-of-Finance-archetype users see Approve/Reject on pending rows.
- **Key components used/new:** `Modal.tsx` (existing), new `<BranchPicker>` component for selecting source/destination on a transfer — this is the reusable piece other modules need.

### Team / role management
- **Thosmamis reference:** `src/pages/UserManagement/Users.tsx`, `Departments.tsx` (department part deferred, see `prd.md` §2)
- **Route:** `/app/(app)/team/page.tsx` (existing — extend, don't replace)
- **Purpose:** add an `archetype` select (none/HOD/Finance) alongside the existing `role` select, matching the backend's two-independent-fields model (see backend `design.md` §4) — a user can be `role=owner` and `archetype=finance` at once, the UI must allow setting both, not one-or-the-other.

## 2. Component contracts

```ts
// usePermissions.ts
interface PermissionState {
  role: "owner" | "admin" | "staff" | "viewer" | null;
  archetype: "none" | "hod" | "finance" | null;
  isOwner: boolean;
  isAdmin: boolean;
  isOwnerOrAdmin: boolean;   // plain role check (owner or admin) — matches backend TeamMemberView._is_admin() exactly
  isOwnerOrHOD: boolean;     // the actual mirror of backend IsOwnerOrHOD: isOwnerOrAdmin OR archetype === "hod" — confirmed 2026-08-11, isOwnerOrAdmin alone is NOT equivalent (IsOwnerOrHOD also grants HOD-archetype-only members write access)
  isHOD: boolean;
  isFinance: boolean;
  isHeadOfFinance: boolean;  // archetype === "finance" — confirmed 2026-08-11 against backend's is_head_of_finance(): identical condition to isFinance today, kept as its own boolean per the backend class's own stated reasoning (can diverge later without touching every call site)
  refresh: () => Promise<void>;
}

// BranchPicker.tsx
interface BranchPickerProps {
  value: string | null;             // branch id
  onChange: (branchId: string) => void;
  onlyAccessible?: boolean;         // default true — restricts to /branches/accessible/
  currency?: string;                // optional filter, e.g. only branches holding this currency
  label?: string;
  required?: boolean;
}
```

## 3. Form validation & business rules

- Deposit/transfer amount must be positive, and currency must be one the source branch actually holds — mirror the backend's `CURRENCY_BALANCE_FIELD_MAP` alias set (TZS/Tsh, USD/Dollar, ZMW/Kwacha) in the currency select so users see the same labels Thosmamis users are used to.
- A transfer's source and destination branch must differ — validate client-side before submit, but the backend's own validation (destination missing/inactive → 400) is the real check; surface its error message directly rather than re-deriving a different one.
- Insufficient-balance rejection from the backend (`InsufficientBalance`, 400) must render as a specific, actionable message ("Insufficient TZS balance — available: X"), not a generic "request failed."

## 4. Permission matrix

| Action | Owner/Admin | Head of Finance | Regular staff (authorized on branch) | Other tenant |
|---|---|---|---|---|
| View branch list/balances | ✅ | ✅ | ✅ | ❌ (route redirects) |
| Create deposit/transfer request | ✅ | ✅ | ✅ | ❌ |
| Approve/reject transaction | ❌ unless also Head of Finance | ✅ | ❌ (button not rendered) | ❌ |
| Create/edit/delete branch | ✅ | ❌ (button not rendered) | ❌ | ❌ |
| Set a team member's role/archetype | ✅ | ❌ | ❌ | ❌ |

Backed by, respectively: `IsTenantMember` (read), `IsOwnerOrHOD` (branch write), `IsHeadOfFinance` (approve/reject), `IsTenantMember` + role check on the team endpoint. Confirm each against backend `design.md` §1/§5 before implementing — this table is derived from it, not a separate source of truth.

## 5. Edge cases & error handling

- A user's role/archetype changes while they have the app open (an Owner demotes them mid-session): the next API call that hits a 403 should trigger a permission-state refresh and re-render nav, not just show a raw error toast.
- Branch balance shown on screen can go stale if two users approve transactions against the same branch concurrently — always trust the response of the action just taken over the previously-fetched value, and re-fetch the branch on approve/reject success rather than optimistically incrementing/decrementing client-side (the backend's row-locked approval is the source of truth; don't risk the UI showing a number the backend would reject).
- Empty states: a brand-new tenant has one branch and no transactions — the Branches list and Branch detail screens must both handle "just one row" and "zero transactions" gracefully, not just "many rows."

## 6. Reused patterns

- `<BranchPicker>` — every module whose create/edit form references a branch (Cash requests today; Fleet/trip expenses later) must reuse this component, not build a second branch `<select>`.
- `<RequirePermission>` — every module's action buttons that mirror a backend permission class should use this wrapper (or its `usePermissions()` hook directly for inline conditionals), not a bespoke `if (role === ...)` check scattered per component.
- `DetailTabs` shell — reuse for any future module needing a tabbed detail page (Module 4's vehicle/trip detail is the next obvious candidate) rather than each module hand-rolling its own tab state.
