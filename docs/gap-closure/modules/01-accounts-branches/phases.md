# Module 1: Accounts, Branches & Team/Role UI — Phases

## Verification checklist (complete before Phase A starts — see RULES.md §1)

- [x] Deep read of both frontends' routing, permission system (Thosmamis), and auth store (Freightbase) — 2026-08-09
- [x] Checked backend Module 1's `phases.md`/`memory.md` directly (not just its `README.md` tracker cell) — confirmed Phases A–C complete with the exact API surface documented in this module's `design.md` §1
- [ ] Re-check both repos' `git log` immediately before starting, if implementation begins more than ~2 weeks after 2026-08-09
- [ ] Logged in `memory.md`

## Phase A — Permission hook + nav filtering (do first — everything else depends on it)
**Status:** done (2026-08-11)
**Depends on:** backend Module 1 Phase A (complete)

- [x] Confirm the exact endpoint/shape for "what is my role/archetype in the current tenant" — resolved: `/api/v1/auth/me/` (`MeView`) is the direct self-lookup endpoint, but as found it returned only `role`, not `archetype` (same gap in `LoginSerializer`/`HandoffLoginView`). Fixed at the source (backend `apps/accounts`, commit on `module/01-accounts-branches/phase-a-frontend-fix`) rather than working around it with a team-list-and-self-filter — see `memory.md` 2026-08-11.
- [x] `usePermissions` Zustand store (`src/lib/permissions.ts`): `role`, `archetype`, derived booleans (`isOwner`, `isAdmin`, `isOwnerOrAdmin`, `isOwnerOrHOD`, `isHOD`, `isFinance`, `isHeadOfFinance`), populated on login and on workspace switch (handoff) directly from those endpoints' responses, refreshed on session-restore and on any 403 (mid-session role change)
- [x] `<RequirePermission>` wrapper component (`src/components/RequirePermission.tsx`) for route-level gating (Thosmamis's `PermissionGuard` equivalent)
- [x] `AppShell.tsx` `NAV`/`NAV_TEAM` filtered through the new hook — hide, don't disable. Plumbing only for now: verified no current nav item actually needs restricting (every module's list-level route is open to any active tenant member per the live backend permission classes — see `memory.md`), but the `require?: (p) => boolean` field and `.filter()` are wired and ready for the first module that needs it
- [x] Tests (documented manual pass per RULES.md §5 — harness still doesn't exist, `cross-cutting/01-testing-quality.md` unchanged): each derived boolean verified correct for all 5 role/archetype combinations (owner/none, admin/none, staff/finance, staff/hod, viewer/none) by inspecting the persisted store state after login; nav renders consistently (nothing gated yet, as designed); direct navigation to a gated route (a disposable `<RequirePermission>`-wrapped smoke-test page, not reachable via any nav link) redirects a disallowed role (viewer1 → /dashboard) and admits an allowed one (owner1) — full steps in `memory.md`
- [x] Bonus, in-scope real gating: Team page's existing invite/role-edit/suspend controls (previously ungated client-side, silently 403ing for non-admins) now hidden via `usePermissions().isOwnerOrAdmin`, matching backend `TeamMemberView`'s own `_is_admin()` check exactly

## Phase B — Branch screens + branch picker
**Status:** not started
**Depends on:** Phase A (write actions need role gating); backend Module 1 Phase B (complete)

- [ ] Branches list screen (`/branches`) — accessible-branches for non-admins, full list for Owner/Admin/HOD
- [ ] `<BranchPicker>` shared component (see `design.md` §2) — built standalone from the start since Module 8's next phase needs it
- [ ] Branch detail screen with `DetailTabs` shell (new shared component) — Overview / Transactions / Daily Balances tabs
- [ ] Deposit/transfer request modal
- [ ] Tests/manual pass: branch list scoping correct per role, picker reusable (smoke-test it in a second location, even a throwaway one, before calling this phase done)

## Phase C — Transaction approval UI
**Status:** not started
**Depends on:** Phase B; backend Module 1 Phase C (complete)

- [ ] Pending-transactions sub-list on Branch detail, visible to Head-of-Finance-archetype users
- [ ] Approve/Reject actions with amount/notes fields, wired to `/api/v1/branch-transactions/<id>/approve/` and `/reject/`
- [ ] Insufficient-balance and destination-invalid error states surfaced specifically, not genericized (see `design.md` §3)
- [ ] CSV export button on Transactions tab
- [ ] Tests/manual pass: approve/reject only renders for correct archetype; a direct API call from a non-Finance session still 403s (defense-in-depth check, not assumed)

## Phase D — Team/role management upgrade
**Status:** not started
**Depends on:** Phase A

- [ ] Add `archetype` select to the existing Team page alongside `role`, allowing both to be set independently
- [ ] Tests/manual pass: setting archetype without touching role (and vice versa) persists both correctly

## Phase E — Department-aware user management (deferred)
**Status:** not started, deliberately deferred
**Depends on:** backend Module 1 Phase D (Department/JobCategory) — not started, revisit once it lands

- [ ] Department assignment on the Team page
- [ ] Bulk user updates screen (`BulkUserUpdates.tsx` equivalent) — lower priority, defer within this phase if time-constrained

---

## Cumulative acceptance criteria (all phases)
See `prd.md` §4 — don't mark this module complete in `README.md` until every item there is checked and every phase above has cleared its gate per `RULES.md` §3.
