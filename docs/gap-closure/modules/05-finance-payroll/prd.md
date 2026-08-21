# Module 5: Finance (Payroll) UI — PRD

**Status:** 🟢 Phases A–B done (salaries + projected EOM + loans/fines/advances/profiles + self-service)
**Last verified against live code:** 2026-08-20 — screens built against backend Module 5 Phases A–D (live endpoints in `apps/finance/views/`, not the stale frontend flat file).
**Depends on backend module:** Backend Module 5 (Finance / Payroll) — Phases A–D complete as of 2026-08-20. Leave-request UI, invoice aging polish, and Module 2 Client 360 payroll widgets are out of this pass.

## 1. Why this module matters

Payroll is a monthly, money-moving workflow: Finance previews the end-of-month run from compensation profiles, prints a PDF for physical sign-off, generates salary rows, pays them (or exports a bank TXT), and employees watch loans, advances, and fines land as deductions. Freightbase already had invoices under Finance Management; it had no salaries, no EOM, and no self-service. Thosmamis already runs this every month. Without these screens the backend Phase D APIs have no operator.

## 2. Scope

**In scope for this round of work:**
- Finance nav: Salaries, Projected EOM, Loans, Advances, Staff fines, Payroll profiles (invoices stay)
- Salaries list/detail: tabs All/My/Unpaid/Pending; approve/reject/bulk; pay/bulk-pay; cancel payment; recalculate deductions; bank TXT for unpaid bank salaries
- Projected EOM: month/year, selection, live summary, PDF in a new tab, generate with optional attributed approver + notes
- Loans (finance queue + detail with 4-level approve/reject/disburse) and self-service create/edit/mine/guarantor
- Fines CRUD + deduction-status chips; advances CRUD + approve/reject/mark-paid
- Payroll profiles for base salary / payment method / account number
- Account self-service: My salaries, My loans, Create loan, Guarantor loans, My advances

**Explicitly out of scope (and why):**
- Leave-request UI — Module 1 Phase E, already in `apps.finance`, not salaries/loans/EOM
- Invoice aging / InvoicePreviewView polish
- Module 2 Client 360 payroll widgets
- Porting Thosmamis `_THREE_NAME_EMAILS` (another tenant's staff emails)

## 3. User stories

- As a payroll accountant, I need to preview next month's salaries from profiles and live deductions, get a PDF signed off, then generate the batch.
- As a cashier, I need to pay approved salaries (single or bulk) and export a bank TXT the bank already accepts.
- As an Owner/HOD, I need to approve pending salaries before they can be paid.
- As an employee, I need to request a loan with a named guarantor and see my own salaries, loans, and advances.
- As a named guarantor, I need to approve or reject only the loans that named me.
- As Finance, I need to maintain each employee's base salary and bank details so EOM and TXT have a source of truth.

## 4. Acceptance criteria

- [x] Generate and pay buttons are not rendered for non-Finance; salary approve is not rendered unless `can_approve`; loan guarantor actions only when `can_approve_at.guarantor`. Backend remains the authority (403 on a direct call).
- [x] Projected EOM generate uses the live `POST /api/v1/salaries/generate-from-projected/` body (`month`, `year`, `employee_ids`, `approved_by_user_id`, `approval_notes`).
- [x] TXT export uses `POST /api/v1/salaries/bulk-export-txt/` and is Finance-only in the UI.
- [x] Self-service lists call `/salaries/mine/`, `/loans/mine/`, `/loans/as-guarantor/` rather than client-filtering the finance queue (advances have no `mine` endpoint — filtered client-side after resolving the caller's user id).
- [x] Payroll profile writes are Head-of-Finance or Owner/Admin only, matching backend Finance-or-Management (cashiers are `isFinance` in the store but not `is_accountant`).

## 5. Dependencies

| Depends on | Why | Status |
|---|---|---|
| Backend Module 5 Phases A–C | Salary/loan/fine/advance lifecycle + self-service | ✅ Complete |
| Backend Module 5 Phase D | PayrollProfile, projected EOM, PDF, bank TXT, `can_*` flags | ✅ Complete (this pass) |
| Frontend Module 1 Phase A | `usePermissions`, nav filtering | ✅ Complete |
| Frontend Cash screens | Tabs, bulk select, `ConfirmModal`, `BranchPicker`, `PaySalaryModal` pattern | ✅ Reused |

## 6. Success metrics

A Finance user can complete a monthly run without leaving the app: profiles → projected EOM PDF → generate → pay or TXT. An employee can request a loan and see their estimate without using the finance queue. No permission-gate reports of generate/pay showing to a non-Finance user in the first two weeks.
