# Module 1: Accounts, Branches & Team/Role UI — PRD

**Status:** 🟡 Phases A–B done (permission hook + nav filtering; branch list/detail/picker/deposit-transfer) — Phases C–E not started
**Last verified against live code:** 2026-08-11 — re-verified `git log` on both frontends since 2026-08-09 (no relevant `src/` changes), spot-checked `lib/auth.ts`/`AppShell.tsx` against this doc's claims (held), confirmed backend Module 1 now complete through Phase E (ahead of this doc's original A–C assumption), and confirmed live against a running backend that `/api/v1/auth/me/` needed an `archetype` fix (made, see `architecture.md`).
**Depends on backend module:** Backend Module 1 (Accounts & Branches) — Phases A (role-permission layer) and B (Branch model + `accessible-branches`) are complete as of 2026-08-09; Phase C (transaction ledger) is complete; Phases D–E (Department/JobCategory, fuller auth, driver fields) are not started. This frontend module can build fully against Phases A–C today.

## 1. Why this module matters

Every other frontend module in this program either needs to know "can this user do X" or "which branch does this belong to." Right now, Freightbase's frontend has neither: `useAuth` (`lib/auth.ts`) stores a single flat `role` string and nothing else, every nav item in `AppShell.tsx` renders unconditionally for any authenticated user, and there is no branch concept anywhere in the UI — no branch picker, no branch list, no branch balance view. Thosmamis, by contrast, gates entire routes and individual buttons through `usePermissions()`/`PermissionGuard`, and has four dedicated branch screens (`Branches`, `BranchDetails`, `Transactions`, `DailyBranchBalances`) plus three user-management screens (`Users`, `Departments`, `BulkUserUpdates`). An HOD approving a cash request, a cashier recording a branch deposit, and an MD reviewing branch balances are all real daily workflows in Thosmamis today that Freightbase's frontend cannot yet represent at all.

This is the frontend's version of the backend's "role-permission layer is the universal blocker" finding — everything downstream (Cash Management's approve button, Fleet's driver assignment, Finance's payroll approval) needs a role check and, in several cases, a branch context. Build it once here.

## 2. Scope

**In scope for this round of work:**
- A permission layer (`usePermissions` equivalent) that reads `role`/`archetype` from the backend's `/api/v1/auth/login/`, `/handoff/`, and `/me/` responses (resolved during Phase A — `/me/` needed an `archetype` fix, see `architecture.md`), exposed as a hook + a route/element guard component.
- Nav filtering in `AppShell.tsx` driven by that hook (hide, don't just disable, items a role can't use).
- Branch screens: list, detail (with tabbed transactions/daily-balance sub-views), deposit/transfer request forms, approve/reject action (Head-of-Finance-gated).
- A branch-picker shared component, built once here, reused by every module whose forms need to select a branch (Cash requests, trip expenses, etc.).
- Team/user management screen upgraded from the current single flat "Team" page to expose `role` + `archetype` both, matching what the backend now supports.

**Explicitly out of scope (and why):**
- Department/JobCategory management UI — backend Module 1 Phase D (Department/JobCategory model) isn't built yet; there's nothing to manage. Revisit once that phase lands.
- Driver-specific fields on the user screen, leave requests — backend Module 1 Phase E is deliberately deferred pending a placement decision with Module 4; same applies here.
- Bulk user updates (`BulkUserUpdates.tsx` in Thosmamis) — nice-to-have, not blocking; defer to a later phase of this module once the single-user flows are solid.

## 3. User stories

- As an HOD, I need to see only the nav items and action buttons my role actually permits, so the app doesn't show me dead ends.
- As a Head of Finance, I need to approve or reject a pending branch deposit/transfer, so branch balances stay accurate and auditable.
- As any staff member authorized on a branch, I need to see that branch's current balance and recent transactions, so I know what I'm working with before requesting funds.
- As an Owner/Admin, I need to see and change a team member's role and archetype in one place, so I don't need backend access to manage who can approve what.

## 4. Acceptance criteria

- [ ] A user without the Finance/HOD archetype never sees an Approve/Reject button anywhere in the app, and directly hitting the corresponding endpoint still returns 403 (defense in depth verified, not assumed).
- [ ] Nav items for modules a role has no access to are not rendered (not just disabled) — matches Thosmamis's `PermissionGuard` behavior of hiding, not graying out.
- [ ] A branch's balance and transaction history render correctly and match what the backend's `/api/v1/branches/<id>/transactions/` and `/daily-balance/` return, including CSV export.
- [ ] A deposit/transfer request can be created, and approved/rejected by a Head-of-Finance-archetype user, with the UI reflecting the resulting status change without a manual refresh.
- [ ] The branch-picker component is used by at least one other module's form by the end of this module's Phase B (proving it's genuinely reusable, not just built and unused).

## 5. Dependencies

| Depends on | Why | Status |
|---|---|---|
| Backend Module 1 Phase A (role-permission layer) | Source of `role`/`archetype` data this module's permission hook reads | ✅ Complete |
| Backend Module 1 Phase B (Branch model) | Source of branch list/detail/accessible-branches data | ✅ Complete |
| Backend Module 1 Phase C (transaction ledger) | Source of deposit/transfer/approval data | ✅ Complete |
| Backend Module 1 Phase D (Department/JobCategory) | Needed before this module's Phase D (department-aware user management) | 🔴 Not started |

## 6. Success metrics

No permission-gate bug reports (a role seeing/doing something it shouldn't, or being blocked from something it should be able to do) in the first two weeks after each phase ships. The branch picker gets reused, unmodified, by at least two other modules within a month of shipping.
