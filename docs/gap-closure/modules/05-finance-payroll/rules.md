# Module 5: Finance (Payroll) UI — Module-Specific Rules

Adds to, never weakens, `../../RULES.md`.

## Sequencing rules specific to this module

Do not build projected-EOM generate or TXT against guessed payload shapes — backend `design.md` §11 is the contract. Do not copy Thosmamis's `_build_projected_eom_data` loan filter into the UI; the backend already calls `Salary.calculate_deductions()`.

Leave-request screens are Module 1 Phase E, even though the model lives in `apps.finance`. Do not add them here.

## Backend dependency notes

Before resuming this module, open backend `docs/gap-closure/modules/05-finance-payroll/memory.md` and `design.md` §11. The frontend flat file `modules/05-finance-payroll.md` was stale (claimed backend not started) and must not be used as an API spec.

`/api/v1/auth/me/` does not return a user UUID. Self-service create must keep resolving `employee` via the team roster until that payload grows an `id`.

Payroll profile writes are Finance-archetype or Owner/Admin (`is_accountant` / `is_management`), not the broader frontend `isFinance` (which includes cashiers).

## Exceptions to the default testing/verification rules

None. Until the frontend harness exists, document a manual pass in `memory.md` per `RULES.md` §5 — this is a stopgap, not a waiver of permission-gating checks.
