# Module 1: Accounts, Branches & Team/Role UI — Module-Specific Rules

Adds to, never weakens, `../../RULES.md`.

## Sequencing rules specific to this module

Do not start Phase B's `<BranchPicker>` until Phase A's permission hook exists — the picker's `onlyAccessible` default depends on knowing the current user's role to decide whether to call `/branches/` or `/branches/accessible/`. Do not start Phase C until Phase B's branch detail screen and its transactions tab exist — approval UI has nowhere to live otherwise.

## Backend dependency notes

This module depends on backend Module 1 Phases A–C (all complete as of 2026-08-09). Before resuming work on this module after any gap, open backend `docs/gap-closure/modules/01-accounts-branches/memory.md` directly — don't trust this file's own "last verified" date to mean the backend hasn't changed shape since. The backend doc's own memory log is the authoritative record of what changed there and why (e.g. the destination-branch-lock-ordering fix noted in its Phase C entry) — read it, don't re-derive it from scratch.

## Exceptions to the default testing/verification rules

None — this module handles role gating and money-adjacent actions (branch balances), which is exactly the case `RULES.md` §5's negative-case testing rule is written for. No relaxation here even while the harness is immature; document manual passes thoroughly if the harness genuinely isn't ready yet (see `cross-cutting/01-testing-quality.md` for when it will be).
