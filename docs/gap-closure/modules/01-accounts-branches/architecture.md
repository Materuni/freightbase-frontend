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

### Nav filtering by role/archetype (Phase A, 2026-08-11 — implemented)
- **Source**: `AppShell.tsx` render, on every navigation; permission state itself lives in a new standalone store (`src/lib/permissions.ts`), not bolted onto `useAuth()` as originally sketched — kept separate so any component can subscribe to just permission state without pulling in token/session fields
- **Reads from**: `POST /api/v1/auth/login/` and `POST /api/v1/auth/handoff/` responses directly (both now include `role` *and* `archetype` — see the Phase A endpoint-resolution note below), refreshed via `GET /api/v1/auth/me/` (also now includes `archetype`) on `AppShell` mount (session-restore) and on any `403` response (mid-session role/archetype change — `src/lib/api.ts`'s response interceptor)
- **Writes to**: nothing (read-only render decision); `usePermissions` itself is written to by `setPermissions()` (login/handoff), `refresh()` (`/me/` re-fetch), and `clear()` (logout, 401)
- **State affected**: which `NAV`/`NAV_TEAM` entries render (each `NavEntry` has an optional `require?: (p) => boolean`, currently unset on every item — see below); a `<RequirePermission>`-wrapped route redirects if the check fails, independent of whether a nav link exists for it (mirrors Thosmamis's `PermissionGuard`)
- **Permission gate**: this *is* the permission gate for the UI layer; the backend's own `IsOwnerOrHOD`/`IsFinance`/`IsHeadOfFinance` classes are the real boundary underneath it

**Endpoint resolution (Phase A checklist item 1):** `/api/v1/auth/me/` (`MeView`) is the direct self-lookup endpoint `design.md`/this file speculated might exist — confirmed live. It returned `role` but not `archetype` (same gap in the login/handoff responses); this was a real bug, not just an unconfirmed shape, and was fixed at the source in the same pass (backend `apps/accounts/serializers/auth.py` + `apps/accounts/views/auth.py`, branch `module/01-accounts-branches/phase-a-frontend-fix`, tests in `apps/accounts/tests/test_self_identity.py`) rather than worked around by having the frontend self-filter the full `/api/v1/auth/team/` roster. See this module's `memory.md` (2026-08-11) for the full re-verification record.

**Implementation deviation from the original plan:** no current `NAV`/`NAV_TEAM` entry actually sets `require` — verified against live backend permission classes that every module's list-level route today (including the existing `/team` and `/billing` pages) is open to any active tenant member; the difference between roles is at the action/button level (invite, edit role, suspend, approve — none of it list-visibility). This matches Thosmamis's own pattern once traced through (`AppSidebar.tsx` only hides one top-level item, "Branch Management", finance/cashier/MD-only — and Freightbase's backend deliberately broadened branch-transaction *creation* beyond that same finance-only set, so porting Thosmamis's stricter nav rule verbatim would be wrong once Phase B adds a Branches nav entry). The `require` field and filter are real, tested infrastructure — just not yet exercised by any item. Team page's own invite/edit/suspend controls, which *do* have a real backend-enforced boundary today (`TeamMemberView._is_admin()`), are gated inline via `usePermissions().isOwnerOrAdmin` instead, per `design.md` §6's guidance to use the hook directly for button-level conditionals rather than `<RequirePermission>` (which would incorrectly hide the whole page, not just the admin actions, from non-admin viewers who are allowed to see the roster).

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
