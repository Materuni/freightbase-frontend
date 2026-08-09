# Template — six-file module, one phase

> Reusable pattern for every prompt in `01-accounts-branches/`. Copy and fill in bracketed values for a new phase, or once a flat-file module gets scaffolded (see `_template-flat-file.md` for that first step).

---

# Claude Code task: Module [N] — [Module Name] — Phase [ID]: [Phase Name]

You're implementing one phase of the Freightbase **frontend** gap-closure program: bringing `freightbase-frontend` to feature parity with `thosmamis_frontend` (the proven UI already running Kezmak's first client). This repo is `freightbase-frontend`. All governance lives in `docs/gap-closure/RULES.md` — **read it in full before doing anything else if you haven't already this session.**

## Your assignment

- Module: [N — Module Name]
- Phase: [ID — Phase Name]
- Docs: `docs/gap-closure/modules/[module-slug]/phases.md` (this phase's checklist), plus `architecture.md`, `design.md`, `prd.md`, `rules.md`, `memory.md` in the same folder
- Depends on: [dependency phases/modules — frontend and/or backend, be explicit]

## Before writing any code

1. Read `docs/gap-closure/RULES.md` §1 and follow it: check `git log` in this repo (and `thosmamis_frontend` if you have access to it) since the doc's last-verified date; spot-check 2–3 files against the doc's claims; and **open the corresponding backend module's `phases.md`/`memory.md` directly** (not just its `README.md` tracker cell) to confirm the specific endpoint/response shape this phase depends on actually exists today, in the shape assumed.
2. Read this module's `phases.md`, `design.md` (screen breakdown, component contracts, permission matrix), and `architecture.md` (data flow maps).
3. Record what you checked in `memory.md` **before** writing code.
4. If re-verification finds the docs wrong (frontend or backend assumption), fix the doc in this same pass.

## Environment

Confirm the backend API is reachable before starting — a phase built against a wrong or unreachable API is dead work:

```
curl -s http://<tenant-subdomain>.localhost:<api-port>/api/v1/health/ || echo "API not reachable — check docker compose in freightbase-backend or NEXT_PUBLIC_* env vars"
```

Then:

```
npm install
npm run dev
```

Confirm the dev server actually starts cleanly (`npm run dev`, check for compile errors) before implementing — don't assume it's fine because the command didn't obviously crash.

## Implementation

Work this phase's checklist in `phases.md` top to bottom. Reuse existing shared primitives (`ResourcePage.tsx`, `Modal.tsx`, `primitives.tsx`, and anything built in earlier phases of this program — check `cross-cutting/02-design-system-consistency.md` for what's supposed to exist by now) rather than building a parallel version. Check `design.md`'s "Reused patterns" section for anything explicitly flagged.

## Tests and fixing errors

Once the testing harness exists (`cross-cutting/01-testing-quality.md` Phase A) run it after every meaningful change. Until it exists, do a documented manual pass instead — see `RULES.md` §5. Either way:

- Every permission-gated element gets verified for the negative case (doesn't render for a role that shouldn't see it), not just the positive case.
- Every new form/interaction gets a success-path and error-path check.
- `npx tsc --noEmit` and `npm run build` must both pass clean — this is the current CI gate and a real regression signal even before behavioral tests exist.

## Phase completion gate (`RULES.md` §3)

1. Every task checkbox for this phase in `phases.md` is checked, honestly.
2. Tests (or documented manual pass) pass, and nothing existing regresses.
3. Every new/changed data flow is documented in `architecture.md` per `RULES.md` §4, including the permission-gate line.
4. This module's `prd.md` status header reflects reality.
5. `docs/gap-closure/README.md`'s master tracker row is updated to match.
6. A dated entry is added to `memory.md`.

## Commit policy

Commit locally with clear, incremental messages (e.g. `frontend/branches: add branch picker component`). **Do not run `git push`. Do not open a pull request. Do not merge to `main`.** Create a branch first if not already on one: `git checkout -b module/[module-slug]/[phase-id]`.

## When you're done

Summarize what you built, what you verified against live frontend and backend code, what tests/manual checks you ran, and anything needing a human decision.
