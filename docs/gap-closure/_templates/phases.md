# <Module Name> — Phases

> The authoritative, checkbox-driven implementation tracker for this module. See `RULES.md` §3 for what "done" requires, and `modules/01-accounts-branches/phases.md` for a worked example.

## Phase A — <name>
**Status:** <not started / in progress / blocked on <what> / done>
**Depends on:** <backend module/phase this needs, and/or other frontend modules — be explicit>
**Exit criteria (per RULES.md §3):** all checkboxes checked · new interactive elements tested (or manual pass documented per RULES.md §5) · permission gating verified to actually hide, not just show · data flow documented in `architecture.md` · this file + `prd.md` status line + `README.md` tracker row updated · `memory.md` entry added

- [ ] <task>
- [ ] Tests / manual verification pass: <what, specifically>

## Phase B — <name>
**Status:** <...>

- [ ] <task>

---

## Verification checklist (fill in once, before Phase A starts — see RULES.md §1)

- [ ] Re-checked `git log` for both frontends since this doc's `prd.md` "last verified" date
- [ ] Spot-checked 2–3 files against the doc's claims, not just trusted them
- [ ] Checked the corresponding backend module's `phases.md`/`memory.md` for the actual current shape of every endpoint this module will call — not just its tracker-cell status
- [ ] Re-checked every "coordinate with Module X" note against that module's actual current state
- [ ] Logged this verification pass in `memory.md`
