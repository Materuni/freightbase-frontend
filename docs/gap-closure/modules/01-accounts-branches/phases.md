# Module 1: Accounts, Branches & Team/Role UI — Phases

## Verification checklist (complete before Phase A starts — see RULES.md §1)

- [x] Deep read of both frontends' routing, permission system (Thosmamis), and auth store (Freightbase) — 2026-08-09
- [x] Checked backend Module 1's `phases.md`/`memory.md` directly (not just its `README.md` tracker cell) — confirmed Phases A–C complete with the exact API surface documented in this module's `design.md` §1
- [ ] Re-check both repos' `git log` immediately before starting, if implementation begins more than ~2 weeks after 2026-08-09
- [ ] Logged in `memory.md`

## Phase A — Permission hook + nav filtering (do first — everything else depends on it)
**Status:** not started
**Depends on:** backend Module 1 Phase A (complete)

- [ ] Confirm the exact endpoint/shape for "what is my role/archetype in the current tenant" — `/api/v1/auth/team/` (self row) is the known candidate; verify there isn't a more direct `/me/`-style endpoint before building against team-list-and-filter-by-self
- [ ] `usePermissions` Zustand store: `role`, `archetype`, derived booleans (`isOwner`, `isAdmin`, `isHOD`, `isFinance`, `isHeadOfFinance`), populated on login and on workspace switch
- [ ] `<RequirePermission>` wrapper component for route-level gating (Thosmamis's `PermissionGuard` equivalent)
- [ ] `AppShell.tsx` `NAV`/`NAV_TEAM` filtered through the new hook — hide, don't disable
- [ ] Tests (or documented manual pass per RULES.md §5 until the harness exists): each derived boolean correct for each role/archetype combination; nav hides correctly; direct navigation to a gated route redirects even with no nav link shown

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
