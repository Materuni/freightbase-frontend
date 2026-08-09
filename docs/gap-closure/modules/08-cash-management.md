# Module 8: Cash Management UI

**Status:** 🟡 Partial — single-level approve/pay works, bulk and admin depth missing
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/CashManagement/{CashRequests,CreateRequest,CreateRequestBulk,RequestDetail,Categories,CashRequestInsights}.tsx`, `src/components/cash-management/{AdminManagementModal,ApprovalModal,BulkPaymentModal,CategoryModal,EditRequestModal,FormattedCashCategoryName,PaymentModal,ReadMoreModal}.tsx`
**Freightbase location:** `src/app/(app)/cash/{page.tsx (230 lines — second-richest page in the app), [id]/page.tsx (112 lines), deposits/page.tsx, lookups/page.tsx}`
**Verification:** `cash/page.tsx` read in full; other cash routes confirmed to exist by path but not yet read line-by-line. Cross-checked against backend gap-closure `modules/08-cash-management.md`, which flags this as the platform's funding chokepoint — its backend fund-validation piece was found non-functional despite a "near-complete" tracker status, which is exactly the kind of miss `RULES.md` §1's re-verification pass exists to catch. **Treat this frontend module doc with the same caution: confirm what the backend actually validates today before assuming its approve/pay UI is safe to extend.**

## Current state in Freightbase

`cash/page.tsx` already implements a real create → approve/reject → record-payment flow with inline KPI cards (approved total, etc.) and a single-level approval modal — this is genuinely more built than most modules in this program. What's confirmed missing by direct comparison: no bulk-payment flow (`BulkPaymentModal.tsx` in Thosmamis — paying multiple approved requests in one action), no visible admin category-management modal (`CategoryModal.tsx`/`AdminManagementModal.tsx` — `cash/lookups/page.tsx` may cover this, unconfirmed), no dedicated insights page (`CashRequestInsights.tsx`), and no multi-level approval UI (Thosmamis's `ApprovalModal` and the backend's own design docs describe multi-level approval by request size — the current Freightbase modal is a flat single-step approve).

**Backend coordination note:** backend Module 8's own tracker status is a compound one — "CRUD near-complete, core fund-validation not started." The frontend's `record_payment` action currently surfaces only a generic error message on failure (`err.response?.data` joined into one string) — once backend Module 8 ships real fund-validation (branch balance check, atomic debit), this screen needs the same specific-error-surfacing treatment Module 1's `design.md` calls for on branch transactions (insufficient-balance shown as an actionable message, not a generic failure).

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Bulk payment | `BulkPaymentModal.tsx` — pay multiple approved requests at once | None — one-at-a-time only | P1 |
| Multi-level approval UI | Approval modal reflects a request-size-dependent approval chain | Flat single-step approve | P1 — sequence behind backend's multi-level approval work |
| Category admin | `CategoryModal.tsx`, `AdminManagementModal.tsx` | Possibly `cash/lookups/page.tsx` — unconfirmed, needs a direct read | P2 — verify first |
| Insights dashboard | `CashRequestInsights.tsx` | Inline KPI cards only, no dedicated page | P2 |
| Specific fund-validation error surfacing | N/A directly, but this is where backend's real debit logic will need reflecting | Generic error-string join | P1 — do this in the same phase backend ships fund-validation, not before (nothing to surface yet) |

## Implementation checklist

**Phase A — Verify current depth of `deposits/` and `lookups/` routes**
- [ ] Read both files in full — this doc flags them as unconfirmed, not absent
- [ ] Confirm whether category admin already exists under `lookups/` before scoping a new build

**Phase B — Bulk payment (sequence behind Module 1 Phase B's branch picker if bulk-pay needs branch selection)**
- [ ] Bulk-select on the request list (new shared bulk-select-table primitive — reusable by Module 4's fleet screens and Module 5's future payroll screens too)
- [ ] Bulk-payment modal
- [ ] Tests/manual pass: partial failure in a bulk batch (one request fails validation) reports per-row, doesn't silently fail the whole batch or falsely report full success

**Phase C — Multi-level approval + fund-validation error surfacing (sequence behind backend Module 8's fund-validation phase)**
- [ ] Approval UI reflects the actual approval-chain rule backend implements — re-verify the exact rule before building, don't assume it matches Thosmamis's chain unmodified
- [ ] Specific insufficient-balance / branch-inactive error messages on payment failure

**Phase D — Insights dashboard**
- [ ] `CashRequestInsights.tsx` equivalent

## Acceptance criteria
- [ ] A bulk payment run correctly reports per-request success/failure, never a false "all succeeded"
- [ ] Payment failure due to insufficient branch balance shows the specific reason and available amount, once backend supports it
