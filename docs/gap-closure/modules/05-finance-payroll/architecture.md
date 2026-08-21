# Module 5: Finance (Payroll) UI — Architecture

## 1. System context

Payroll screens live under Finance Management in `AppShell.tsx`, next to the existing Invoices items. Self-service lives under Account (user menu + `/account` shortcuts), matching Thosmamis's split between `FinanceManagement/*` and `MyAccount/*`.

| Relationship | Module | Nature |
|---|---|---|
| Blocked by | Backend Module 5 A–D | Live salary/loan/EOM/TXT/profile endpoints |
| Blocks | none in this pass | Client 360 payroll widgets stay Module 2 |
| Reads from (API) | `/api/v1/salaries/`, `/loans/`, `/fines/`, `/advance-salary-requests/`, `/payroll-profiles/`, `/auth/team/` | See backend `modules/05-finance-payroll/design.md` §1 and §11 |
| Shared components used | `ConfirmModal`, `BranchPicker`, `ListFilterBar`, `Modal`, `primitives`, Cash `money()` | Cash list/modal pattern, not `ResourcePage` |

## 2. Route tree

| Route | Purpose | Status |
|---|---|---|
| `/finance/salaries` | Salary list (tabs, bulk approve/pay, TXT) | new |
| `/finance/salaries/[id]` | Salary detail (approve/pay/cancel/recalculate) | new |
| `/finance/projected-eom` | Preview → PDF → generate | new |
| `/finance/loans`, `/finance/loans/[id]` | Finance loan queue + 4-stage detail | new |
| `/finance/fines` | Staff fines | new |
| `/finance/advances` | Advances | new |
| `/finance/payroll-profiles` | Compensation / bank details | new |
| `/account/salaries` | Mine + deduction estimate | new |
| `/account/loans`, `/account/loans/new`, `/account/loans/[id]` | Self-service loans | new |
| `/account/guarantor-loans` | Loans naming the current user | new |
| `/account/advances` | Own advances (client-filtered) | new |

## 3. Data flow maps

### Salaries list — approve / pay / TXT
- **Source:** Finance Management → Salaries (`/finance/salaries`)
- **Reads from:** `GET /api/v1/salaries/?month=&year=&approval_status=&payment_status=` or `GET /api/v1/salaries/mine/` on the My tab. Row actions fail-closed on serializer `can_approve` / `can_pay`.
- **Writes to:** `POST /api/v1/salaries/bulk-approve/`; `POST /api/v1/salaries/{id}/pay/` or `/bulk-pay/` via `PaySalaryModal`; `POST /api/v1/salaries/bulk-export-txt/` (`responseType: blob`)
- **State affected:** list re-fetched; selection cleared on tab/period change; TXT downloads `salaries_bulk_{year}_{MM}.txt`
- **Permission gate:** TXT button only if `usePermissions().isFinance` (mirrors `IsFinance`). Approve/pay buttons only if the row's `can_*` is true. Backend still 403s a direct call.

### Projected EOM — preview, PDF, generate
- **Source:** Finance Management → Projected EOM
- **Reads from:** `GET /api/v1/salaries/projected-eom/?month=&year=`; team roster `GET /api/v1/auth/team/` for the attributed-approver picker; `GET /api/v1/salaries/projected-eom/preview/` as a PDF blob
- **Writes to:** `POST /api/v1/salaries/generate-from-projected/` with `month`, `year`, `employee_ids`, optional `approved_by_user_id`, `approval_notes`
- **State affected:** preview re-fetched after generate (generated employees drop out of the pool); PDF opens in a new tab
- **Permission gate:** Generate button only if `isFinance`. JSON preview is `IsTenantMember`. Backend `IsFinance` on generate is the real boundary.

### Loans — 4-stage approve and disburse
- **Source:** `/finance/loans` or `/finance/loans/[id]`; guarantor self-service at `/account/guarantor-loans`
- **Reads from:** `GET /api/v1/loans/` (finance queue), `GET /api/v1/loans/{id}/` (detail). Flags: `can_approve_at.{guarantor,hod,accountant,management}`, `can_pay`
- **Writes to:** `POST /api/v1/loans/{id}/approve/` `{level, action, comment}`; `POST /api/v1/loans/{id}/pay/` `{branch, payment_method}`; create `POST /api/v1/loans/`; pending edit `PATCH /api/v1/loans/{id}/`
- **State affected:** list/detail re-fetched after each action
- **Permission gate:** each Approve-as-{level} button renders only when `can_approve_at[level]`. Disburse only when `can_pay` (`IsFinance`). Guarantor identity is object-level on the backend (`loan.guarantor == request.user`).

### Payroll profiles
- **Source:** `/finance/payroll-profiles`
- **Reads from:** `GET /api/v1/auth/team/` and `GET /api/v1/payroll-profiles/`
- **Writes to:** `POST /api/v1/payroll-profiles/bulk-upsert/` from single-row Edit/New, Bulk update, or Bulk create
- **State affected:** browse list (existing profiles only) until Bulk update / Bulk create is chosen; dirty rows highlighted in those modes; list re-fetched after save
- **Permission gate:** Edit / Bulk update / Bulk create / New profile if `isHeadOfFinance || isOwnerOrAdmin`; backend write is `is_accountant` or `is_management`

### Account self-service
- **Source:** Account page shortcuts and user-menu links
- **Reads from:** `GET /api/v1/salaries/mine/`, `GET /api/v1/salaries/my-deduction-estimate/`, `GET /api/v1/loans/mine/`, `GET /api/v1/loans/as-guarantor/`. Advances: `GET /api/v1/advance-salary-requests/` then filter by `resolveMyUserId()` (no `mine` action exists — confirmed backend Phase C).
- **Writes to:** `POST /api/v1/loans/` and `POST /api/v1/advance-salary-requests/` with `employee` set to the resolved user id (`/auth/me/` does not return a UUID)
- **State affected:** lists re-fetched after create
- **Permission gate:** any tenant member; loan/advance create is `IsTenantMember`. Approvals still use `can_approve_at`.

## 4. Multi-tenancy & permission considerations

API calls already go through the tenant subdomain. Hidden buttons are not a security boundary — every mutating action has a matching backend permission class or object-level check. `can_*` serializer flags are the UI contract; if a flag is missing, treat it as false.

## 5. Known decisions & trade-offs

- Cash list/modal pattern instead of `ResourcePage` — bulk select, period filters, and action modals do not fit the generic CRUD page.
- `/auth/me/` has no user UUID; self-service create resolves `employee` by matching `useAuth().email` against `GET /api/v1/auth/team/`.
- Mixed-currency EOM generate is rejected by the backend; the UI posts the current selection and surfaces `detail`.
- Advance "mine" is client-filtered because the backend has no `mine` action (Thosmamis doesn't either).
