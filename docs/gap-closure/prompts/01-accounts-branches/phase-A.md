# Claude Code task: Module 1 — Accounts, Branches & Team/Role UI — Phase A: Permission hook + nav filtering

You're implementing one phase of the Freightbase **frontend** gap-closure program: bringing `freightbase-frontend` to feature parity with `thosmamis_frontend` (the proven UI already running Kezmak's first client). This repo is `freightbase-frontend`. All governance lives in `docs/gap-closure/RULES.md` — **read it in full before doing anything else if you haven't already this session.**

## Your assignment

- Module: 1 — Accounts, Branches & Team/Role UI
- Phase: A — Permission hook + nav filtering
- Docs: `docs/gap-closure/modules/01-accounts-branches/phases.md` (this phase's checklist), plus `architecture.md`, `design.md`, `prd.md`, `rules.md`, `memory.md` in the same folder
- Depends on: backend Module 1 Phase A (role-permission layer) — complete since 2026-08-09. **Backend has since progressed much further** (Module 1 Phases A–D, Module 8 Cash Management, Module 3 Clearance, Module 4 Fleet/Transportation, and Module 5 Finance/Payroll are all now feature-complete for their documented scope, as of 2026-08-11 — see `../../../../Backend/freightbase-backend/docs/gap-closure/README.md`'s master tracker for the current state before assuming anything about what's available). This phase itself still only needs the role/archetype endpoint from Module 1 Phase A, but don't let this file's date make you think less backend work exists than actually does.

**Why this phase matters more than its module number suggests:** every other frontend module's action buttons and route access depend on the hook this phase builds. Nothing else in this program can correctly gate a permission-sensitive action until this exists.

## Before writing any code

1. Read `docs/gap-closure/RULES.md` §1 and follow it: check `git log -- src/` in this repo since 2026-08-09; spot-check `lib/auth.ts` and `components/AppShell.tsx` against what `design.md` and `architecture.md` claim about them.
2. **Open the backend repo's `docs/gap-closure/modules/01-accounts-branches/phases.md` and `memory.md` directly** — don't trust this file's claim that Phase A is complete without reading the backend's own record of it. Confirm the exact current shape of `/api/v1/auth/team/` (or whatever endpoint actually exposes the current user's `role`/`archetype` — `design.md` §2 flags this as unconfirmed, resolve it here as your first real task) before building the hook against an assumed shape.
3. Read `docs/gap-closure/modules/01-accounts-branches/{phases,design,architecture}.md` in full.
4. Record what you checked in `memory.md` **before** writing code.
5. If re-verification finds any doc wrong (this file's assumptions about the backend included), fix it in this same pass.

## Environment

Confirm the backend is reachable — this phase is meaningless against a mocked or unreachable API:

```
curl -s http://<tenant-subdomain>.localhost:<api-port>/api/v1/auth/team/ -H "Authorization: Bearer <token>" | head
```

If that's not reachable, bring up `freightbase-backend` locally first (see that repo's own setup) or point `.env.local`'s `NEXT_PUBLIC_*` vars at a reachable dev/test API. Then:

```
npm install
npm run dev
```

## Implementation

Work `phases.md` Phase A's checklist top to bottom:
- Resolve the self-role-lookup endpoint question (checklist item 1)
- `usePermissions` Zustand store (`role`, `archetype`, derived booleans) — follow the naming in `design.md` §2's `PermissionState` interface
- `<RequirePermission>` route-guard component
- `AppShell.tsx` `NAV`/`NAV_TEAM` filtered through the hook — hide, don't disable, matching the design decision in `architecture.md` §5

## Tests and fixing errors

The testing harness may not exist yet (`cross-cutting/01-testing-quality.md` Phase A) — if so, do a thorough documented manual pass instead (per `RULES.md` §5): check each role/archetype combination's derived booleans, confirm nav hides correctly for each, and confirm direct navigation to a gated route redirects even with no visible nav link (test this specifically — it's the case a hidden link alone doesn't cover). Either way, `npx tsc --noEmit` and `npm run build` must pass clean.

## Phase completion gate (`RULES.md` §3)

1. Every checkbox in `phases.md` Phase A is checked, honestly.
2. Tests or documented manual pass complete, covering every role/archetype combination and the direct-navigation case.
3. The nav-filtering data flow documented in `architecture.md` §3 is updated to reflect the actual resolved endpoint and any implementation deviation.
4. `prd.md`'s status header updated.
5. `docs/gap-closure/README.md`'s master tracker row for Module 1 updated.
6. Dated entry added to `memory.md`.

## Commit policy

Commit locally with clear, incremental messages (e.g. `frontend/accounts: add usePermissions hook and nav filtering`). **Do not run `git push`. Do not open a pull request. Do not merge to `main`.** Branch: `git checkout -b module/01-accounts-branches/phase-a`.

## When you're done — and what happens next

Summarize: what you built, what you verified (including the resolved endpoint question), what tests/manual checks you ran, anything needing a human decision.

**If the phase completion gate is fully cleared and nothing needs a human call:** continue straight into `docs/gap-closure/prompts/01-accounts-branches/phase-B.md` in this same session — branch screens and the branch picker, next in the build order.

**If you hit a genuine blocker** — e.g. the backend's role/archetype endpoint doesn't exist in the shape assumed, or a permission rule needs a business decision — stop, write it into `memory.md`, and end with a clear summary of what needs deciding before anything continues.
