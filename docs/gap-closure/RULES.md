# Frontend Gap-Closure Program — Rules of Engagement

These rules govern how any module in this program gets implemented — by the frontend developer, or by an AI agent working on their behalf. They mirror `freightbase-backend/docs/gap-closure/RULES.md` closely — same failure mode being guarded against (a doc that looks authoritative but is stale relative to live code), plus one addition specific to a frontend that consumes an API being built in parallel by a separate track: **a frontend gap doc can be accurate about the frontend and still wrong about what's safe to build, if the backend endpoint it assumes has since changed shape or doesn't exist yet.**

**This file is the source of truth for process. `README.md` is the source of truth for status. Each module's own `rules.md` may add module-specific exceptions but never weakens what's here.**

---

## 1. Before implementation starts on a module: mandatory re-verification

1. **Check what changed since the doc was written.** `git log --oneline -- src/` in `thosmamis_frontend` and `git log --oneline -- src/app,src/components,src/lib` in `freightbase-frontend`, since the doc's last-verified date (see the module's `memory.md`).
2. **Spot-check, don't just trust.** Re-open at least 2–3 files the doc characterizes as "confirmed absent" or "confirmed present" — a page, a shared component, a service/API-call file — and verify against the actual current code.
3. **Check the corresponding backend module, not just its status cell.** Open the backend gap-closure `README.md` tracker row for the module this frontend work depends on, then open that backend module's own `phases.md`/`memory.md` to confirm which specific endpoints and response shapes actually exist today — a tracker cell that says "Partial" doesn't tell you *which* endpoints are the partial part. Building a screen against an endpoint's assumed-but-unverified shape is the single most likely way frontend work gets thrown away on this program.
4. **Re-check cross-module coupling** the same way the backend rules require — a "coordinate with Module X" note may be stale.
5. **Record the re-verification** in the module's `memory.md`: what was checked (frontend files, and the specific backend endpoint/shape verified), what changed, whether the gap list still holds.

Not skippable because "the doc looks recent" — recency isn't correctness.

---

## 2. Required files before implementation starts on a module

Same six files as the backend program, same purpose, templates in `_templates/`:

| File | Purpose |
|---|---|
| `prd.md` | What "done" means in business/user terms — which Thosmamis screens and workflows this module needs to reach parity with, and why they matter to whoever uses them day to day. |
| `architecture.md` | How this module's screens fit the app: route tree, shared components reused vs. new, **data flow maps** (§4 below — API calls in, state changes, what re-renders), multi-tenancy/permission considerations. |
| `design.md` | How it's actually built: screen-by-screen breakdown, component props/state shape, form validation rules, permission-gated UI elements, loading/empty/error states, edge cases. |
| `phases.md` | The authoritative, checkbox-driven implementation plan. |
| `rules.md` | Module-specific process exceptions. Most modules: "no exceptions, follow RULES.md." |
| `memory.md` | Dated running log — what makes re-verification fast instead of a full re-audit. |

`modules/01-accounts-branches/` is the fully instantiated worked example — read it before generating a new module's kit so tone and depth match.

---

## 3. Phase completion gate

A phase in `phases.md` is not done until **all** of the following are true:

- [ ] Every task checkbox for the phase is checked.
- [ ] Every new interactive component/form has a test (see `cross-cutting/01-testing-quality.md` for what "a test" means at this program's current maturity — it starts smaller than the backend's bar and ratchets up), and nothing existing that had test coverage regresses.
- [ ] Every screen that's permission-gated has been verified to actually hide/disable for a role that shouldn't see it — not just show correctly for the role that should. Test this by hand (or by test, once the harness exists) as the last-owner-in-org and cross-tenant-role checks on the backend do.
- [ ] Every new or changed data flow (API calls, what triggers a re-fetch, what local state changes as a result) is documented in `architecture.md` per §4.
- [ ] The module's own status line is updated to reflect the new state.
- [ ] `README.md`'s master tracker row for this module is updated in the same PR.
- [ ] `memory.md` has a dated entry.

Do not start the next phase until the current one clears this gate.

---

## 4. Data flow documentation — required for every phase

For every new or materially changed screen/interaction in a phase, document in `architecture.md` using this shape:

```
### <Screen/interaction name, e.g. "Cash request bulk payment">
- **Source**: where the interaction starts (e.g. "Bulk-select rows on /cash, click 'Pay selected' in the toolbar")
- **Reads from**: which endpoint(s) populate the screen/modal, and what params (e.g. "GET /api/v1/cash-requests/?approval_status=approved&payment_status=unpaid — only requests eligible for payment are selectable")
- **Writes to**: every API call triggered, in order, and what each does (e.g. "1. POST /api/v1/cash-requests/bulk-pay/ with the selected IDs + amounts.  2. On success, re-fetch the list (or optimistically update rows) and close the modal.")
- **State affected**: what local/global state changes as a result (e.g. "selectedIds cleared, list re-fetched, notification bell badge count may change if the payer is also the requester")
- **Permission gate**: which role(s) can see/trigger this, and how that's enforced (e.g. "Pay button only rendered if usePermissions().isFinance; also re-checked server-side by the endpoint's IsFinance permission class — UI gating is a UX convenience, never the only enforcement")
```

The last line matters specifically for this program: **UI-level permission gating is never a substitute for the backend's own permission check.** A hidden button is not a security boundary. Document both, and never build a screen whose only protection is "the button isn't shown."

---

## 5. Testing requirements (see also `cross-cutting/01-testing-quality.md`)

Because neither frontend currently has any test tooling, this section starts at a more modest bar than the backend's and is expected to ratchet up as the harness matures (track that in `cross-cutting/01-testing-quality.md`, not here):

- Once the harness exists (Testing Library + a runner — see cross-cutting doc for the pending tooling choice): every new shared component (anything in `src/components/`) gets a render test plus a test for its interactive behavior (form submit, modal open/close, bulk-select), not just a snapshot.
- Every new permission-gated UI element gets a test proving it does *not* render for a role that shouldn't see it, not just that it renders for one that should — this is the frontend mirror of the backend's negative-case testing rule, and it's the check most likely to get skipped under time pressure.
- Every new data-flow interaction gets at least one test mocking the API call and asserting the resulting UI state (loading → success and loading → error, at minimum).
- Until the harness exists: a phase's completion gate substitutes a documented manual test pass (steps taken, roles checked, screen recording or screenshots if practical) recorded in `memory.md` — this is a stopgap, not a long-term substitute, and `cross-cutting/01-testing-quality.md` Phase A should be prioritized specifically to remove the need for it.

---

## 6. Master status update protocol

Same as the backend program — update `README.md`'s tracker row in the same PR that changes a module's state, use a compound status note when a module is unevenly done, correct a stale status immediately if a re-verification pass finds it wrong and note why in `memory.md`.

---

## 7. When in doubt

If a frontend module's doc, the corresponding backend module's doc, and either codebase's live code disagree, **the live code wins** — backend live code for what the API actually returns, frontend live code for what's actually rendered. Docs get corrected as part of whatever PR discovered the disagreement, not filed as a follow-up.
