# Module 1: Accounts, Branches & Team/Role UI — Architecture

## 1. System context

This module sits underneath every other module in the frontend program the same way its backend counterpart does — it's infrastructure, not a peer feature. `AppShell.tsx` (the nav/header shell every authenticated route renders inside) and any module's action buttons are consumers of this module's permission hook; any module whose forms reference a branch is a consumer of this module's branch picker.

| Relationship | Module | Nature |
|---|---|---|
| Blocked by | Backend Module 1 Phases A–C | Role/archetype data and Branch/BranchTransaction API |
| Blocks | Modules 2–13 (frontend) | Every permission-gated button and every branch-referencing form depends on this module's hook/component |
| Reads from (API) | `/api/v1/auth/team/`, `/api/v1/branches/`, `/api/v1/branches/accessible/`, `/api/v1/branches/<id>/transactions/`, `/api/v1/branches/<id>/daily-balance/`, `/api/v1/branches/balances-summary/`, `/api/v1/branch-transactions/<id>/approve/`, `/reject/` | See backend `modules/01-accounts-branches/design.md` §1 for the full, current API surface — re-check it before implementing, per `RULES.md` §1 |
| Shared components used | `ResourcePage.tsx` (branch list), `Modal.tsx`, `primitives.tsx` | Existing generic components, extended not replaced for the simple list views |

## 2. Route tree

| Route | Purpose | Status |
|---|---|---|
| `/app/(app)/team/page.tsx` | Team/role management | Existing — needs archetype field added |
| `/app/(app)/branches/page.tsx` | Branch list | New |
| `/app/(app)/branches/[id]/page.tsx` | Branch detail (tabs: overview, transactions, daily balance) | New |
| `/app/(app)/branches/transactions/[id]/page.tsx` (or a modal, TBD in `design.md`) | Approve/reject a pending transaction | New |

## 3. Data flow maps

### Nav filtering by role/archetype
- **Source**: `AppShell.tsx` render, on every navigation
- **Reads from**: `useAuth()` (existing store) extended with `archetype`, populated at login/session-restore from `/api/v1/auth/team/` (self-lookup) or a dedicated `/api/v1/auth/me/`-equivalent if the backend exposes one more directly — confirm exact endpoint during Phase A implementation, this is the first re-verification item
- **Writes to**: nothing (read-only render decision)
- **State affected**: which `NAV`/`NAV_TEAM` entries render; unauthorized direct navigation to a hidden route redirects (mirrors Thosmamis's `PermissionGuard` wrapping route elements, not just hiding nav links — a hidden nav link alone doesn't stop direct URL entry)
- **Permission gate**: this *is* the permission gate for the UI layer; the backend's own `IsOwnerOrHOD`/`IsFinance`/`IsHeadOfFinance` classes are the real boundary underneath it

### Branch deposit/transfer approval
- **Source**: Branch detail page, pending-transactions tab, Approve/Reject buttons (Head-of-Finance archetype only)
- **Reads from**: `GET /api/v1/branches/<id>/transactions/?status=Pending`
- **Writes to**: `POST /api/v1/branch-transactions/<id>/approve/` or `/reject/`
- **State affected**: transaction row status updates in place (optimistic or re-fetch, decide in `design.md`); branch balance figure re-fetched since approval changes it
- **Permission gate**: Approve/Reject buttons rendered only if `usePermissions().isHeadOfFinance`; backend's `IsHeadOfFinance` is the real enforcement — a direct POST from a non-Finance user must still 403

## 4. Multi-tenancy & permission considerations

All API calls already route through the tenant subdomain (`lib/tenant.ts`/`lib/api.ts` base URL), so cross-tenant data leakage isn't a frontend concern here — it's the backend's schema isolation doing the work. What *is* this module's job: never assume a hidden button is sufficient protection (see `RULES.md` §4's closing rule), and never cache role/archetype data in a way that survives a workspace switch (the existing multi-workspace switcher in `AppShell.tsx` already reloads the page on switch via `window.location.href`, which naturally clears in-memory state — confirm this still holds once the permission hook is added, don't assume).

## 5. Known decisions & trade-offs

- The branch picker is being built as a standalone component from the start (not extracted later from the Branch list screen), specifically because Module 8 (Cash Management)'s next phase needs it immediately — see `README.md`'s Phase 1 sequencing.
- Nav filtering hides items rather than disabling them, matching Thosmamis's `PermissionGuard` behavior — a disabled-but-visible nav item invites "why can't I click this" support questions Thosmamis already learned to avoid.
