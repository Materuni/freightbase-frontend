# Module 5: Finance (Payroll) UI — Phases

> Authoritative implementation tracker. See `../../RULES.md` §3 for the phase-completion gate.

## Phase A — Nav, salaries, projected EOM
**Status:** ✅ Done (2026-08-20)
**Depends on:** Backend Module 5 Phases A–D (salary lifecycle + projected EOM + TXT) — met
**Exit criteria (per RULES.md §3):** all checkboxes checked · new interactive elements tested (or manual pass documented per RULES.md §5) · permission gating verified to actually hide, not just show · data flow documented in `architecture.md` · this file + `prd.md` status line + `README.md` tracker row updated · `memory.md` entry added

- [x] Types + money helpers in `src/components/finance/`
- [x] Finance Management nav: Salaries, Projected EOM (plus later Phase B items)
- [x] Salaries list/detail — tabs All/My/Unpaid/Pending; approve/bulk-approve; pay/bulk-pay; cancel; recalculate; TXT (Finance-only)
- [x] Projected EOM — month/year, selection, summary, PDF, generate modal
- [x] Data-flow maps in `architecture.md`
- [x] Tests / manual verification pass: documented in `memory.md` (no frontend test harness yet — see `cross-cutting/01-testing-quality.md`)

## Phase B — Loans, fines, advances, profiles, self-service
**Status:** ✅ Done (2026-08-20)
**Depends on:** Phase A (this module) + Backend Module 5 B–D — met

- [x] Loans finance queue + `LoanDetail` (4-level approve/reject, disburse, pending edit)
- [x] Fines CRUD + deduction-status chips
- [x] Advances CRUD + approve/reject/mark-paid
- [x] Payroll profiles UI (Head-of-Finance or Owner/Admin write)
- [x] Account self-service: My salaries, My loans, Create loan, loan detail, Guarantor loans, My advances
- [x] Data-flow maps in `architecture.md`
- [x] Tests / manual verification pass: documented in `memory.md`

---

## Verification checklist (fill in once, before Phase A starts — see RULES.md §1)

- [x] Re-checked `git log` for both frontends since the stale flat file's implied 2026-08-09 audit
- [x] Spot-checked `AppShell.tsx` (Finance was invoices-only before this pass), `src/app/(app)/` (no finance payroll routes), backend `apps/finance/urls.py` + salary/loan views
- [x] Checked backend Module 5 `phases.md`/`design.md` §11 for live endpoint shapes (PayrollProfile, projected-eom, generate-from-projected, bulk-export-txt, `can_*`)
- [x] Re-checked "coordinate with Module X" — leave requests and Client 360 stay out
- [x] Logged this verification pass in `memory.md`
