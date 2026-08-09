# Claude Code Prompts — Frontend Gap-Closure Implementation

This mirrors `freightbase-backend/docs/gap-closure/prompts/README.md` — ready-to-paste prompts for running actual implementation work through **Claude Code** locally, where it can run `npm`, hit a real (or locally-run) backend, and actually fix errors it encounters, rather than through Cowork's sandbox.

## How to use a prompt

1. Be in the `freightbase-frontend` repo root, with the backend reachable (either a local `docker compose up` of `freightbase-backend`, or pointed at a shared dev/test API via `.env.local` — confirm which before starting; a frontend phase built against an unreachable or wrong-environment API is dead work).
2. Open a terminal and start Claude Code: `claude`
3. Copy the full contents of **`01-accounts-branches/phase-A.md`** and paste it as your first message.
4. Let it run. It reads the module's docs, re-verifies them against live frontend code **and the live backend API**, implements, runs the test suite (once it exists — see `cross-cutting/01-testing-quality.md`), updates the tracking docs, and commits locally.

## The auto-chain

Same model as the backend prompts folder: every prompt ends with an instruction to open the next prompt in the build order once its own phase-completion gate clears, in the same session. Suggested order, following `README.md`'s suggested phasing:

1. `01-accounts-branches/phase-A.md` — permission hook + nav filtering, blocks everything else
2. `01-accounts-branches/phase-B.md` — branch screens + branch picker
3. `01-accounts-branches/phase-C.md` — transaction approval UI
4. `01-accounts-branches/phase-D.md` — team/role management upgrade
5. `other-modules/09-letters.md` — closest to parity, fast validation of the pattern
6. `other-modules/07-bond.md` — same reasoning
7. `other-modules/08-cash-management.md` — bulk payment + insights, now that Module 1's role gating exists
8. `other-modules/02-directory-clients.md` — sequence against backend Module 2's aggregation endpoint status
9. `other-modules/03-operations-clearance.md`
10. `other-modules/04-fleet-transportation.md`
11. `other-modules/06-fuel-management.md`
12. `other-modules/10-notifications.md`
13. `other-modules/11-documents.md`
14. `other-modules/12-reports-analytics.md`
15. `01-accounts-branches/phase-E.md` — deferred, only once backend Module 1 Phase D lands
16. `other-modules/05-finance-payroll.md` — only once backend Module 5 has a real API
17. `other-modules/13-inventory.md` — only once backend Module 13 has a real API, and the tire-exchange deprecation question is resolved — the last one, ends the chain instead of opening another file

**Same off-ramp as the backend program:** a genuine blocker (a business rule needing a human call, or a backend dependency that turns out not to be ready despite what a doc says) stops the chain right there, gets written into that module's `memory.md`, and gets reported instead of guessed past.

**Nothing in this folder will ever push or open a PR.** That's always left to a human, same as the backend program.

For the 11 modules that start out in flat-file form, their prompt begins with a scaffolding step, same as the backend's `_template-flat-file.md` pattern.

## Files in this folder

- `_template.md` — reusable prompt for a module already in six-file format
- `_template-flat-file.md` — reusable prompt for a module still in flat-file format (scaffolds first)
- `01-accounts-branches/` — one prompt per phase (A–E)
- `other-modules/` — one scaffold-and-implement prompt per remaining module
