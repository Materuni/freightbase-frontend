# Module 5: Finance (Payroll) UI — Design

## 1. Screen-by-screen breakdown

### Salaries list
- **Thosmamis reference:** `src/pages/FinanceManagement/Salaries.tsx`
- **Route:** `/app/(app)/finance/salaries/page.tsx`
- **Purpose:** monthly payroll queue — filter by period, bulk approve/pay, bank TXT
- **Key components:** `ListFilterBar`, `PaySalaryModal`, `ConfirmModal`, `can_*` flags
- **Loading / empty / error:** empty table copy for the period; API errors via `errText`

### Salary detail
- **Thosmamis reference:** salary row actions embedded in the list (Freightbase uses a dedicated detail, matching Cash)
- **Route:** `/finance/salaries/[id]`
- **Purpose:** approve/reject/pay/cancel/recalculate one salary
- **Loading:** centered `Spinner` until GET returns

### Projected EOM
- **Thosmamis reference:** `src/pages/FinanceManagement/ProjectedEOM.tsx` + preview PDF view
- **Route:** `/finance/projected-eom`
- **Purpose:** primary monthly workflow — select employees, PDF, generate pre-approved unpaid salaries
- **Notes:** deductions come from `Salary.calculate_deductions()` on the backend, not a copied Thosmamis EOM loan filter

### Loans / fines / advances / payroll profiles
- **Thosmamis reference:** `Loans.tsx`, `StaffFines.tsx`, `Advances.tsx`; compensation fields lived on User there
- **Routes:** `/finance/loans`, `/finance/fines`, `/finance/advances`, `/finance/payroll-profiles`
- **Purpose:** finance operations queue; profiles are the compensation source for EOM and TXT

### Self-service
- **Thosmamis reference:** `src/pages/MyAccount/{MyLoans,GuarantorLoans,CreateLoanRequest,EditLoanRequest,LoanDetails}`
- **Routes:** `/account/salaries`, `/account/loans`, `/account/loans/new`, `/account/loans/[id]`, `/account/guarantor-loans`, `/account/advances`

## 2. Component contracts

```ts
interface EmployeeSelectProps {
  label?: string;
  value: string;          // accounts.User UUID (TeamMember.user_id)
  onChange: (userId: string) => void;
  hint?: string;
}

interface PaySalaryModalProps {
  open: boolean;
  onClose: () => void;
  salary: Salary | null;
  bulkIds?: string[];
  onDone: () => void;
}

interface LoanDetailProps {
  backHref: string;
  backLabel: string;
}
```

`Salary`, `Loan`, `Fine`, `Advance`, `PayrollProfile`, `EomPayload` live in `src/components/finance/types.ts` and mirror the live serializers.

## 3. Form validation & business rules

- Amounts are posted as strings; backend Decimal validation surfaces via `errText`.
- TXT export: UI requires selected unpaid rows; backend still 400s missing account / non-bank / mixed month.
- Generate: empty selection means "all currently listed preview rows"; backend skips zero salary and collects duplicate errors.
- Loan create (self-service) sets `employee` to the resolved caller UUID; guarantor is required by the form.
- Payroll profile `employee` is unique per tenant — duplicate POST shows the backend error.

## 4. Permission matrix

| Action | Owner/Admin | HOD | Finance (incl. cashier) | Head of Finance | Other member |
|---|---|---|---|---|---|
| List salaries / EOM / loans | ✅ | ✅ | ✅ | ✅ | ✅ (self-service endpoints) |
| Approve salary | ✅ (`can_approve`) | ✅ | ❌ | ❌ | ❌ |
| Pay salary / generate EOM / TXT | ❌ | ❌ | ✅ (`can_pay` / `isFinance`) | ✅ | ❌ |
| Recalculate deductions | via detail (Finance endpoint) | | ✅ | ✅ | ❌ |
| Loan approve at guarantor | only if named | only if named | only if named | only if named | only if named |
| Loan disburse | ❌ | ❌ | ✅ `can_pay` | ✅ | ❌ |
| Fine write / profile write | ✅ profiles | ❌ profiles | ❌ cashiers on profiles | ✅ | ❌ |
| Advance approve | ✅ | ❌ | ❌ | ❌ | ❌ |
| Advance mark-paid | ❌ | ❌ | ✅ | ✅ | ❌ |

UI gating is a convenience. Backend classes: `IsOwnerOrHOD` (salary approve), `IsFinance` (pay/generate/TXT/recalculate), `is_accountant`/`is_management` (profile write), object-level guarantor FK.

## 5. Edge cases & error handling

- PDF/TXT blob endpoints may return JSON on 400/503 — pages sniff `blob.type` for `json` and parse `detail`.
- WeasyPrint missing → 503; UI shows that detail.
- `/auth/me/` has no `id`; `resolveMyUserId` can fail if the team roster lacks the current email — create forms show an error instead of posting a blank employee.
- Stale `can_*` after another user's concurrent approve: re-fetch after every mutation; a 400/403 still surfaces.

## 6. Reused patterns

- `BranchPicker` from Module 1 for pay/disburse/mark-paid
- `ConfirmModal` / bulk-select from Cash
- `money()` from `src/components/cash/money.ts`
- Do not invent a parallel `/finance/` API prefix — all calls stay on `/api/v1/{salaries,loans,...}/`
