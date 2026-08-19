# Module 1: Accounts, Branches & Team/Role UI — Memory Log

---

### 2026-08-19 — User Management UI (Phases D–E) + cashier vs Head of Finance

**Who/what:** agent, building Thosmamis-parity User Management against the already-complete backend Module 1 Phase D APIs, plus a real split Thosmamis expresses as job_title × department.

**What was built:**
- Users table at `/team` (tabs, search, role/job/department filters, invite + edit modals with archetype and department).
- `/team/departments` — department CRUD plus a job-categories tab.
- `/team/bulk` — checkbox table against `POST /api/v1/auth/team/bulk-update/`.
- User Management nav dropdown (Users / Departments / Bulk updates), gated `isOwnerOrHOD` via `RequirePermission` on `team/layout.tsx`.
- Backend: `cashier` archetype; `isFinance` includes cashier; `isHeadOfFinance` does not. Department fields on `MemberSerializer`; invite/patch accept department; HOD may invite/manage.

**Not ported:** Django Groups / direct permissions, salary/DOB/hire-date, branch-authorization UI.

---

### 2026-08-11 — Phase B (branch screens + branch picker) implemented, same session as Phase A

**Who/what:** agent, continuing straight from Phase A's completed gate into Phase B per this program's auto-continue policy (no ready-made prompt file existed yet at `docs/gap-closure/prompts/01-accounts-branches/phase-B.md` — only `phase-A.md` — so this phase worked directly from `phases.md`/`design.md`/`architecture.md`, which RULES.md already treats as authoritative).

**Re-verification per RULES.md §1:** confirmed live against the running backend (same `phaseaverify` dev tenant from Phase A) rather than trusting `design.md`'s API surface table blindly — read `apps/branches/views/branch.py`, `views/transaction.py`, `serializers/*.py`, `permissions.py` directly, then curled every endpoint. Two real corrections to the doc found and fixed in this same pass:
- `GET /api/v1/branches/` is **paginated** (`{results:[...]}`); `GET /api/v1/branches/accessible/` and `GET /api/v1/branches/<id>/transactions/` are **plain arrays**. `useList.ts`'s existing `data.results ?? data` already handles both — no frontend code needed changing, but this was worth confirming before assuming one shape everywhere.
- `?status=Pending` on the transactions endpoint is **not implemented server-side** (confirmed live: returns the unfiltered list regardless). `architecture.md`'s Phase C data-flow map originally assumed this worked — corrected there, since Phase C's pending-approvals sub-list will need to filter `current_status === "Pending Approval"` client-side instead.

Also confirmed live: `hod1` (role=staff, archetype=hod, no owner/admin role) can create a branch (`POST /api/v1/branches/` → 201) and `viewer1` cannot (→ 403) — validates the Phase A `isOwnerOrHOD` correction (not just `isOwnerOrAdmin`) was the right call for branch-write gating, and it's now actually exercised by real UI.

**What was built:**
- `src/components/BranchPicker.tsx` — `value`/`onChange`/`onlyAccessible`/`currency`/`label`/`required` per `design.md` §2, plus an `exclude` prop (not in the original contract, added because the transfer modal needs to exclude the source branch from the destination options — a real requirement the original contract missed).
- `src/components/DetailTabs.tsx` — generic tabbed shell, `tabs: {key,label,content,hidden?}[]`.
- `src/components/ResourcePage.tsx` — extended with `canCreate?: boolean` (default `true`, backward-compatible with every existing caller) to hide "+ New" for a role that can't create the resource; also fixed the empty-state copy to not say "create your first X" when the viewer can't create one.
- `src/app/(app)/branches/page.tsx` — list, via `ResourcePage`.
- `src/app/(app)/branches/[id]/page.tsx` — detail, via `DetailTabs` (Overview / Transactions / Daily Balances).
- `src/components/BranchTransactionModal.tsx` — deposit/transfer request modal.
- `AppShell.tsx` — added a "Branches" nav entry (main Menu section, no `require` — matches the Phase A finding that branch *viewing* is open to any tenant member; per-branch authorization, not tenant-wide role, is what actually varies, and that can't be expressed as a nav-level gate anyway) and a `branch`/`branches` quick-search keyword.

**Decisions made:**
- Branch detail's "+ Deposit"/"+ Transfer" buttons gate on a condition that can't live in the global `usePermissions()` store: `isOwnerOrAdmin || isHOD || isFinance || <authorized on this specific branch>`, the exact mirror of backend `can_request_branch_transaction()`. The last clause is per-branch data, so the page fetches `/api/v1/branches/accessible/` itself and checks membership — documented in `architecture.md` as the one gate in this module that's page-local, not hook-derived, and why.
- No "Approve/Reject" UI built yet — correctly out of scope, that's Phase C. Confirmed live anyway (ahead of schedule, while re-verifying the approval endpoint's shape for `architecture.md`'s Phase C section) that `IsHeadOfFinance` still 403s a non-Finance direct POST.

**Manual test pass (RULES.md §5):** reused the Phase A dev tenant/users, added `admin1` (admin/none, not previously seeded — Phase A had covered owner/staff+finance/staff+hod/viewer but not the plain `admin` role) and two real branches (`DAR01` head office, `ZM01`) created live through the actual UI, not fixtures.
- **List scoping**: owner1/admin1/finance1/hod1 all see both branches with real balance figures; viewer1 sees an empty list with the corrected "Nothing here yet." (no "create your first branch" — they can't). "+ New" shows for owner1/admin1/hod1 only (matches `isOwnerOrHOD`, confirmed finance1 does *not* see it despite seeing the full list — the `canViewAll` vs `canCreate` distinction working as designed).
- **Detail + deposit flow, end to end, through the real UI**: as owner1, opened Dar HQ, submitted a 1,000 TZS deposit via the modal — branch balance stayed at 0 (Pending, correctly not yet applied), Transactions tab showed it as "Pending Approval". Then a second 500 TZS deposit, same branch, confirmed both rows appear independently. Daily Balances tab (TZS) correctly showed the closing balance for the one approved-elsewhere transaction from an earlier session.
- **BranchPicker reusability** (phases.md's explicit requirement): mounted a second, independent instance temporarily on the Branches list page (outside the transfer modal's usage), selected a value, confirmed it updates its own state correctly with no cross-instance interference — removed after verification, not part of the final diff.
- `npx tsc --noEmit` and `npm run build`: both clean.

**Hazard discovered mid-phase — cross-session backend state (not a code defect, needs the user's attention):** `freightbase-backend` is being worked on concurrently by a separate session (the backend program's own master build order — Module 6 Fuel Management landed while this phase was in progress). That session's `git checkout` back to `code-migrations` silently reverted the working directory away from `module/01-accounts-branches/phase-a-frontend-fix`, taking the Phase A archetype fix out of the live dev server's served code without this session doing anything to it. The fix itself is **not lost** — it's safely committed as `b52c10b` on `freightbase-backend`'s `module/01-accounts-branches/phase-a-frontend-fix` branch — but it is **not currently on `code-migrations`** (or wherever that repo's integration branch ends up). This session deliberately did not force a checkout back or attempt a merge, since the other session's working tree could have been mid-edit and a git operation from here risked corrupting live, uncommitted work in a shared checkout. **Needs a human decision:** merge/cherry-pick `b52c10b` into whatever branch `freightbase-backend` consolidates onto. Until that happens, this frontend module's `/me/`, login, and handoff responses will lack `archetype` again for anyone running against that branch. This phase's own manual test results are believed unaffected — the finance1-specific tests that would have revealed the regression (full branch list requiring `archetype==="finance"`) passed correctly, and cross-checking the timeline (git reflog) shows the other session's checkout happened after those tests ran, not before.

**Next steps:** Phase C (transaction approval UI) is next per `phases.md`'s own dependency chain (needs Phase B's branch detail + transactions tab, which now exist) and the program's master build order — but per `RULES.md` §1, re-verify the backend hazard above is resolved (or at least understood) before trusting archetype-dependent behavior again at the start of that phase.

---

### 2026-08-09 — Initial audit and six-file scaffold

**Who/what:** agent audit pass (frontend gap-closure program kickoff)

**What was checked:** Thosmamis `hooks/usePermissions.ts`, `contexts/PermissionStore.ts`, `contexts/PermissionContext.tsx`, `components/PermissionGuard.tsx`, `pages/BranchManagement/*` (4 files), `pages/UserManagement/*` (4 files), `App.tsx` routing. Freightbase `lib/auth.ts`, `components/AppShell.tsx`, `app/(app)/team/page.tsx`. Backend gap-closure `modules/01-accounts-branches/{prd,design,phases}.md` and its `memory.md` for the actual current API surface and completion status of Phases A–C.

**What was found:** Freightbase's frontend has no role-aware UI of any kind today — `useAuth` stores a single flat `role` string, every nav item renders unconditionally, and there is no branch concept anywhere (no picker, no list, no balance view). This is a full gap, not a partial one. The backend side of this dependency is in much better shape than expected going in: Phases A–C (role/archetype layer, Branch model, transaction ledger with approval) are all complete, tested, and documented with a concrete API surface — this module is not blocked waiting on backend work, it can start immediately.

**Decisions made:** Scoped Phase A–D as in-scope now; deferred Phase E (department-aware UX, driver fields) since its backend counterpart (Phase D/E) isn't built yet — matches the backend module's own deferral reasoning almost exactly, which is a good sign the two tracks are staying in sync. Chose to build `<BranchPicker>` and `DetailTabs` as the first two "next tier" shared primitives named in the program README, since this module needs both immediately and every later module benefits.

**Next steps / open questions:** Confirm the exact self-role-lookup endpoint before starting Phase A implementation (see Phase A's first checklist item) — this doc assumes `/api/v1/auth/team/` filtered to self is the right source but hasn't confirmed there isn't a more direct endpoint. Also confirm the exact boolean condition backend's `is_head_of_finance()` uses (archetype alone, or archetype + something else) before wiring `isHeadOfFinance` — `design.md` §2 flags this as unverified.

---

### 2026-08-11 — Phase A re-verification pass + endpoint question resolved + implementation

**Who/what:** agent, Phase A implementation session.

**Re-verification per RULES.md §1:**
- `git log --oneline -- src app components lib` in `freightbase-frontend` since 2026-08-09: only two commits touched anything, both docs-only (`8cb9617` gap-closure scaffold, `299f648` a doc tweak, `9b31240` a `.DS_Store` no-op) — zero `src/` changes. `thosmamis_frontend`'s last `src/` commit is `903d714` (2026-08-02), well before this module's 2026-08-09 baseline. **Doc's characterization of both frontends still holds — nothing to re-derive.**
- Spot-checked `src/lib/auth.ts` (still a flat `{access, refresh, username, tenantName, role}` Zustand store, no `archetype`, confirmed) and `src/components/AppShell.tsx` (still renders `NAV`/`NAV_TEAM` unconditionally, gate is only `if (!access) router.replace("/login")` — no permission check anywhere, confirmed). Both match this module's prior audit exactly.
- Opened backend `docs/gap-closure/modules/01-accounts-branches/phases.md` and `memory.md` directly (not just `README.md`'s tracker cell): **backend Module 1 is now Phases A–E all complete** (Phase E landed 2026-08-11, same day) — ahead of what this frontend module's own docs assumed (they only expected A–C). Phases A–C's API surface is unchanged from what's documented here; no re-plan needed for Phase A/B/C scope.
- **Resolved the self-role-lookup endpoint question (Phase A checklist item 1):** grepped backend `apps/accounts/urls.py` and found `MeView` already exists at `GET /api/v1/auth/me/` — the more-direct endpoint this doc's `architecture.md` §3 speculated might exist. Read its implementation (`apps/accounts/views/auth.py`): it returned `role` but **not** `archetype` — confirmed live against a running backend (registered a real demo tenant via `/api/v1/auth/register/`, logged in, curled `/me/`: `{"role":"owner"}`, no archetype key). `/api/v1/auth/team/`'s `MemberSerializer` does include `archetype` per-row, but only as the full team list. Same gap existed in `LoginSerializer` (login response) and `HandoffLoginView` (workspace-switch response) — neither returned `archetype` either, only `role`.
- **This is a real bug, not just an unconfirmed shape** — fixed in the same pass per (frontend) `RULES.md` §7 / (backend) `RULES.md` §7, both "live code wins, fix it in whatever PR discovered it": added `"archetype": membership.archetype` to `LoginSerializer.validate()`, `HandoffLoginView.post()`, and `MeView.get()` in `freightbase-backend`. Added `apps/accounts/tests/test_self_identity.py` (4 tests: MeView with/without an active membership, LoginSerializer, HandoffLoginView) — all pass. Re-verified live via curl after the fix: login and `/me/` both now return `"archetype"`. Full `apps/accounts` + `apps/branches` backend suites re-run to confirm no regression (see backend `memory.md` for the result).
- **Resolved endpoint decision:** the frontend's `usePermissions` store populates `role`+`archetype` directly from the login/handoff response body (no extra round-trip needed — both fields are already in that payload), and calls `GET /api/v1/auth/me/` to refresh on session-restore (page load with a persisted token) or on-demand (e.g. after a 403, per `design.md` §5's mid-session-demotion edge case). `/api/v1/auth/team/` self-filtering is **not** used — unnecessary now that `/me/` carries both fields, and would leak the full team roster into every session-restore call for no reason.
- Seeded a local dev tenant (`phaseaverify.localhost:8010`, via `init_public_tenant` + `seed_plans` + the real `/register/` endpoint — none of the pre-existing tenants in the dev DB had a domain or were usable) with four users covering the full owner/staff+finance/staff+hod/viewer matrix, for the manual test pass.

**Decisions made:** Build `usePermissions` as a Zustand store mirroring Thosmamis's `PermissionStore` pattern (confirmed by reading `thosmamis_frontend/src/contexts/PermissionStore.ts`, `usePermissions.ts`, `PermissionGuard.tsx` directly, not from memory) — computed getter functions backed by state, not React Context (Freightbase already uses Zustand for `useAuth`, so this matches the existing codebase convention over introducing Context). `<RequirePermission>` follows Thosmamis's `PermissionGuard` shape (children + a permission predicate + fallback redirect) but adapted to Next.js `useRouter().replace()` instead of react-router's `<Navigate>`, and fails closed (renders nothing) while permission state is loading, matching `design.md` §1's stated loading behavior.

**What was built:**
- `src/lib/permissions.ts` — `usePermissions` Zustand store (persisted, same pattern as `useAuth`): `role`, `archetype`, `loaded`, derived `isOwner`/`isAdmin`/`isOwnerOrAdmin`/`isOwnerOrHOD`/`isHOD`/`isFinance`/`isHeadOfFinance`, `setPermissions()`/`refresh()`/`clear()`. `isOwnerOrHOD` is a new boolean not in the original `design.md` §2 contract — added because that contract's `isOwnerOrAdmin` comment claimed to "mirror backend `IsOwnerOrHOD`'s 'or admin' inclusion," which is wrong: `IsOwnerOrHOD` (`apps/core/permissions.py`) also ORs in `archetype === "hod"`, which a plain owner/admin role check misses. Kept both: `isOwnerOrAdmin` (plain role check, matches `TeamMemberView._is_admin()` exactly) and `isOwnerOrHOD` (the true mirror, for Phase B's branch-write gating).
- `src/components/RequirePermission.tsx` — route guard, `when: (p) => boolean` predicate + `fallback` route, renders nothing until `loaded`.
- `src/components/AppShell.tsx` — `NavEntry.require?` field + `.filter()` on both `NAV` and `NAV_TEAM` (currently a no-op, see `architecture.md`); calls `usePermissions().refresh()` on mount; clears permissions on sign-out.
- `src/lib/api.ts` — response interceptor clears permissions on 401 (alongside the existing logout), and calls `refresh()` on 403 (`design.md` §5's mid-session role-change edge case).
- `src/app/login/page.tsx`, `src/app/handoff/page.tsx` — both call `setPermissions()` alongside the existing `setSession()`, using the `archetype` field the backend fix above added.
- `src/app/(app)/team/page.tsx` — real, in-scope gating (not just plumbing): "+ Invite member" button, the role `<Select>`, and the Suspend/Restore button now only render for `usePermissions().isOwnerOrAdmin`; non-admins see a plain read-only role label instead. Matches `TeamMemberView._is_admin()` exactly. This was previously fully ungated client-side (any authenticated user, including viewers, saw and could click these — they'd just get a 403 from the backend).

**Manual test pass (RULES.md §5 — no test harness yet):**
- Environment: backend brought up locally (`.venv` + local Postgres/Redis, both already running; `python manage.py runserver 8010`, `init_public_tenant`, `seed_plans`). Registered a real demo tenant (`phaseaverify`, via the actual `POST /api/v1/auth/register/` endpoint — no pre-existing dev tenant had a usable domain). Seeded 5 memberships covering the full matrix: `owner1` (owner/none), `admin1` (admin/none), `finance1` (staff/finance), `hod1` (staff/hod), `viewer1` (viewer/none), all password `TestPass123!`. Frontend run via `npm run dev` on port 3000, `.env.local` pointed at the local backend (`NEXT_PUBLIC_API_PORT=8010`).
- **Derived booleans**, inspected via the persisted `freightbase-permissions` store after login for each user — all 5 combinations correct: owner1 (`isOwner`,`isOwnerOrAdmin`,`isOwnerOrHOD`=true, rest false), admin1 (`isAdmin`,`isOwnerOrAdmin`,`isOwnerOrHOD`=true, rest false), finance1 (`isFinance`,`isHeadOfFinance`=true, rest false), hod1 (`isHOD`,`isOwnerOrHOD`=true, rest false), viewer1 (all false).
- **Nav rendering**: identical for every role today (by design — see `architecture.md`'s implementation-deviation note; nothing is currently role-gated at the nav level).
- **Team page button gating**: owner1 sees "+ Invite member" + editable role selects + Suspend buttons; viewer1 sees none of those, just a plain role label. Confirmed visually for both.
- **Direct-navigation-redirects test** (the specific case a hidden nav link alone doesn't cover): built a disposable `<RequirePermission when={(p) => p.isOwnerOrAdmin}>`-wrapped page at a route with **no nav entry anywhere**, reached only via a temporary `<Link>` planted outside the nav (not via the MCP browser tool's `navigate()`, which turned out to reset the tab's session state on every hard load — reproduced the same reset on the pre-existing, already-working `/team` route with zero code changes, so it's a tool/tab-context quirk, not an app bug; a real `cmd+r` browser refresh on `/team` preserved the session correctly, confirming the app's own persisted-auth handling is sound). owner1 (client-side nav to the link): saw the guarded content. viewer1 (same): redirected to `/dashboard` before the content ever rendered. Both the throwaway route and the temporary link were deleted after verification — not part of the final diff.
- `npx tsc --noEmit` and `npm run build`: both clean (after deleting the throwaway route and clearing the stale `.next` cache it left behind in the type-check).
- **Pre-existing, unrelated finding**: a client/server hydration-mismatch console error on `/login` exists on the unmodified codebase too (verified by `git stash`-ing this phase's changes and reloading) — not introduced by this phase, not investigated further, worth a follow-up.

**Next steps:** Phase B (branch screens + `<BranchPicker>`) is next per this module's own `phases.md` and the program's `README.md` suggested phasing.

---
