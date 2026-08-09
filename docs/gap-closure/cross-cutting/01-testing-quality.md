# Cross-Cutting: Testing & Quality

**Status:** 🔴 Critical gap — worse than the backend's equivalent gap
**Owner:** _unassigned_

## Why this is worse than it looks

Neither frontend has a single test file. Neither `package.json` lists Jest, Vitest, Testing Library, Cypress, or Playwright as a dependency. `freightbase-frontend`'s CI (`.github/workflows/ci-cd.yml`) runs `npx tsc --noEmit` and `npm run build` — a type-check and a successful production build, neither of which catches a broken interaction, a permission gate that fails open, or a form that silently drops a field.

This is a harder starting position than the backend's own testing gap: the backend at least has Thosmamis's real test files to port and adapt module by module. There is no equivalent frontend reference suite anywhere to draw from — the harness and the actual tests both have to be built from zero, on both codebases.

## Gap list

| Area | Current state | Needed |
|---|---|---|
| Test runner/harness | None in either frontend | Vitest (matches the existing Vite setup in Thosmamis; works fine in Next.js too) + React Testing Library, chosen once and used by both frontends' component tests where applicable |
| Permission-gate testing | None | Every permission-gated UI element (Module 1 onward) needs a negative-case test: renders nothing for a role that shouldn't see it |
| Form/interaction testing | None | Every new form/modal gets a submit-success and submit-error test at minimum |
| E2E / critical-path testing | None | At minimum: login → view a permission-gated screen → attempt a gated action as the wrong role and confirm it's blocked, as an end-to-end smoke test once Module 1 ships |
| CI enforcement | Type-check + build only | Add the test command to CI once the harness exists; fail the build on red |

## Implementation checklist

**Phase A — Harness (do first, blocks the testing requirement in every module's phase gate)**
- [ ] Choose and install Vitest + React Testing Library in `freightbase-frontend` (mirror the choice in `thosmamis_frontend` once/if that codebase also gets test coverage — not this program's direct scope, but worth flagging to whoever owns Thosmamis long-term, since it has the same zero-test gap)
- [ ] Write one smoke test (render `AppShell` or a simple existing page) to prove the harness works end to end in CI, not just locally
- [ ] Add the test command to `.github/workflows/ci-cd.yml`, non-blocking at first (report only) until coverage is non-trivial

**Phase B — Retrofit critical existing screens**
- [ ] `ResourcePage.tsx` — the most-reused component in the app; a bug here breaks every module that uses it. Test its list/create/row-action paths first, before any new module work continues to build on it untested.
- [ ] `cash/page.tsx`'s approve/reject/record-payment flow — the highest-stakes existing interaction in the app today

**Phase C — Make it a standing requirement**
- [ ] Every module's `phases.md` going forward includes tests per `RULES.md` §5 as part of its own phase gate — this workstream's job past Phase B is enforcement (CI gate, PR template reminder), not writing every module's tests itself
- [ ] Once coverage is non-trivial, make CI block merge on test failure (branch protection on `main`), same as the backend's own Phase C

## Acceptance criteria
- [ ] A deliberately-broken permission gate introduced on a scratch branch is caught by a test before merge
- [ ] CI fails a PR that removes an existing passing test without replacing it
- [ ] Every module doc's own test checklist items are satisfied before that module is marked 🟢 in `README.md`
