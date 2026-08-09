# Module 5: Finance (Payroll) UI

**Status:** 🔴 Not started
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/FinanceManagement/{Salaries,Loans,StaffFines,Advances,ProjectedEOM,index}.tsx` — 6 files
**Freightbase location:** none — no `finance` or `payroll` route exists anywhere in `src/app/(app)/`
**Verification:** confirmed via full route-tree listing of `freightbase-frontend`; cross-checked against backend gap-closure `modules/05-finance-payroll.md`, also 🔴 Not started

## Current state in Freightbase

Entire module doesn't exist — no route, no nav entry, nothing. This matches the backend exactly: Module 5 is one of the two "big lift" modules flagged in the backend README's suggested phasing (alongside Inventory), meaning there's no backend API to build against yet either. **Do not start frontend work on this module until backend Module 5 has real endpoints** — there's nothing here to scaffold against today beyond design/planning.

## What Thosmamis's version covers (for scoping reference)

- `Salaries.tsx` — salary records per employee, likely tied to department/job category
- `Loans.tsx` — staff loan requests, presumably with an approval workflow (mirrors `MyAccount/MyLoans`, `GuarantorLoans`, `LoanDetails` on the self-service side)
- `StaffFines.tsx` — disciplinary/payroll deduction fines
- `Advances.tsx` — salary advance requests
- `ProjectedEOM.tsx` — projected end-of-month payroll figure, likely an aggregation/report view

Note also that Thosmamis has a **self-service mirror** of part of this module under `pages/MyAccount/` (`MyLoans`, `GuarantorLoans`, `CreateLoanRequest`, `EditLoanRequest`, `LoanDetails`) — staff requesting/viewing their own loans, distinct from the finance-team management screens above. Scope both sides when this module starts; they're two different permission levels of the same feature, not duplicates.

## Implementation checklist

**Phase 0 — Wait for backend, use the time to design**
- [ ] Once backend Module 5 has a real API surface, do the full six-file scaffold for this module (per `RULES.md` §2) before writing any code — this flat file is intentionally not yet a full spec, there's nothing concrete to spec against
- [ ] In the meantime: sketch the self-service vs. management-screen permission split against Module 1's role/archetype model, so Phase A isn't starting from zero on that design question

## Acceptance criteria
_Not yet defined — write these when the six-file scaffold happens, against backend Module 5's actual shipped API, not against Thosmamis's UI alone._
