# Module 8: Cash Management UI

**Status:** 🟢 Redesigned — table, approve/reject, pay, bulk-pay, cancel-payment, and create-request now match the real backend API; insights dashboard still deferred; **not yet verified in a live browser** (see Verification note)
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/CashManagement/{CashRequests,CreateRequest,CreateRequestBulk,RequestDetail,Categories,CashRequestInsights}.tsx`, `src/components/cash-management/{AdminManagementModal,ApprovalModal,BulkPaymentModal,CategoryModal,EditRequestModal,FormattedCashCategoryName,PaymentModal,ReadMoreModal}.tsx`
**Freightbase location:** `src/app/(app)/cash/{page.tsx, [id]/page.tsx, deposits/page.tsx, lookups/page.tsx}`, `src/components/cash/{ApprovalModal,PayModal,BulkPayModal,CancelPaymentModal,CreateRequestModal,types,money}.tsx`, `src/components/SearchableSelect.tsx`
**Verification:** re-verified 2026-08-12 against the live backend source (`apps/cash/{views,models,serializers,permissions}.py` in `freightbase-backend`, read directly — not assumed from the earlier gap doc's "fund-validation not started" note, which turned out to be stale). **`npx tsc --noEmit` passes clean; `npm run build` could not be completed in this session's sandbox** — Next.js's SWC binary segfaults in this environment (`Bus error (core dumped)`, reproducible on both `next build` and `next lint`, unrelated to this change — a sandbox/native-binary limitation, not a code defect). Run `npm run build` and a real click-through in a normal dev environment (or via Claude Code locally, per `docs/gap-closure/prompts/README.md`) before merging — this doc's own type-check pass is necessary but not sufficient.

## What changed 2026-08-12 — re-verification found the backend moved far past this doc's last read

The backend's Cash Management module is no longer "CRUD near-complete, fund-validation not started" — direct reads of `apps/cash/views/request.py`, `models/request.py`, `models/system_config.py`, `permissions.py`, and `apps/cash/tests/test_bulk_payment.py` show:

- **Real, tested fund-validation and bulk-pay.** `POST /cash-requests/<id>/pay/` validates the named branch's balance and debits it atomically (`InsufficientBalance` → `error_code: INSUFFICIENT_FUNDS` with `available_amount`/`max_payable_amount`); `POST /cash-requests/bulk-pay/` does the same across a batch, atomically, and — unlike Thosmamis's own bulk-pay — genuinely debits each request's principal, not just the batch shell.
- **A previously undocumented advisory endpoint**, `GET /cash-requests/<id>/validate-payment/`, that pre-checks affordability (branch balance, required amount, max payable) without mutating anything. No Thosmamis equivalent exists for this specifically — it's a genuine improvement opportunity, not a port.
- **Real multi-level approval**, config-driven (`CashSystemConfiguration`: 1 or 2 levels, per-level approver role, per-level amount threshold) and actually enforced (`can_approve_at_level`), unlike Thosmamis's equivalent fields, which the backend's own audit found were stored and displayed but never consulted by the real eligibility check.
- **A `cancel` action** (`POST /cash-requests/<id>/cancel/`) reversing an already-paid request and crediting the branch back — no direct Thosmamis UI reference (it was corrected against Thosmamis's live code, not its UI), so the frontend for this is new, not a port.
- **The previous frontend's payment action called `/record_payment/`, which does not exist on the live backend** (the real action is `/pay/`, with a different request shape — `branch`, `payment_method`, `amount`, `transaction_charges`, `notes`, not just `amount`). This was a live bug — every "Record payment" click was silently 404ing before this session's fix.

Full endpoint/field detail behind every design decision below: `apps/cash/{views/request.py, serializers/{request,bulk_payment,request_approval}.py, models/{request,system_config,lookups}.py, permissions.py}` in `freightbase-backend`.

## What changed 2026-08-12 (second pass) — create-request rebuilt against Thosmamis's `CreateRequest.tsx`

The list/detail/pay/bulk-pay/cancel work above was the first pass. A direct read of Thosmamis's `CreateRequest.tsx` (887 lines) against Freightbase's create modal (which was still the original flat form — description/category/service_provider/amount/urgency/method, no type, no linking, no documents, **no currency field at all**, every request silently defaulting to TZS) found real gaps worth closing, and one place where Freightbase's own backend is actually a better fit than a literal Thosmamis port:

- **Request type.** Thosmamis has a single `request_type` enum (OFFICE/CLEARANCE/TRANSPORTATION). Freightbase's `CashRequest` model has four *independent* booleans instead (`is_office_request`/`is_file_request`/`is_transportation_request`/`is_iou_request` — the model's own comment explains why: "a request can reference [a trip] and still not be about it"). `CreateRequestModal` asks for one primary type via a 3-option segmented control (clearer UX, matches how the flags are actually consumed elsewhere in the UI) and keeps IOU as a separate checkbox — closer to the backend's real data model than Thosmamis's own UI is, not just a port of it.
- **Linked record pickers.** New `SearchableSelect` component (`src/components/SearchableSelect.tsx`) — a debounced type-to-search combobox, ported from Thosmamis's own `SearchableSelect` pattern, since the existing `BranchPicker` only works because the branch list is always small; clearance files and trips are not. Wired to the real search-enabled endpoints (confirmed via `apps/{transportation,clearance,fleet}/views/*.py`: all three (`trips`, `clearance-files`, `vehicles`) already have `SearchFilter` + `search_fields` configured, so `?search=` works out of the box, no backend change needed).
  - Clearance type → searches `/api/v1/clearance-files/` (by file number, BL, origin/destination).
  - Transportation type → searches `/api/v1/trips/` (by reference, origin, destination) **and** an independent optional `/api/v1/vehicles/` picker — Freightbase links a vehicle directly via a `vehicle` FK on the request itself, not via a separate "truck assignment" record the way Thosmamis's two-step trip→assignment flow does, so this is a one-step picker, not two.
- **Currency.** Added a TZS/USD/ZMW select (the backend's `CashRequest.CURRENCY` choices) — genuinely missing before, not a Thosmamis-inspired addition so much as a plain bug fix once the model was actually read.
- **Fields deliberately not ported:** Thosmamis's `shipping_line`/`container_size`/`is_container_deposit` (container-deposit sub-form) and `expense_incurred_at` have no equivalent field on Freightbase's `CashRequest` model — adding them would be a backend change, out of scope here. Noted as a real gap below, not silently dropped.
- **Document attachment.** Uses the existing generic `POST /api/v1/documents/` endpoint (the same one `DocumentsPanel` already calls on the detail page) — create the request, then upload each selected file with `app_label=cash&model_name=cashrequest&object_id=<new id>`. If any upload fails, the modal stays open with a retry action instead of silently losing the failure the way a fire-and-forget toast would.
- **Validation** mirrors Thosmamis's conditions (description required, amount > 0, clearance file required when type=clearance, trip required when type=transportation) with one deliberate deviation: category is left optional, since the backend field itself is `null=True, blank=True` — Thosmamis requires it client-side even though its own backend doesn't, which was a stricter-than-necessary rule not worth copying.
- On success, navigates to `/cash/<id>` (Thosmamis's own post-create behavior) instead of just closing the modal, so a freshly created request's approval/payment/document state is immediately visible.

## What was built

- **`components/cash/types.ts`** — shared `CashRequest`/`Approval` interfaces matching `CashRequestSerializer` exactly (previously each cash screen had a hand-rolled, slightly different subset), plus `nextRequiredLevel()` (client-side mirror of the backend's own method, display-only) and the four classification-flag tags.
- **`components/cash/ApprovalModal.tsx`** — one modal for both approve and reject (Thosmamis's pattern), calling the real level-aware `/approve/`/`/reject/` actions. Shows which level is being decided when a tenant's config has two.
- **`components/cash/PayModal.tsx`** — branch picker (reusing Module 1's `<BranchPicker>`), payment method, amount, optional charges, and a **live debounced affordability check** against `/validate-payment/` — shows available balance / a "pay max payable instead" shortcut before the real submit can fail. Fixes the `/record_payment/` 404 bug by calling the real `/pay/` action with the right shape.
- **`components/cash/BulkPayModal.tsx`** — selected-requests summary + subtotal (Thosmamis `BulkPaymentModal` pattern), branch picker, shared charges, bank reference, calling the real `/bulk-pay/` action.
- **`components/cash/CancelPaymentModal.tsx`** — new, no direct Thosmamis UI to port from; reverses a paid request with a required reason.
- **`cash/page.tsx`** — table rewritten with real bulk-select (checkbox column, currency-matched selection, a selection toolbar with a permission-gated "Pay selected"), classification/urgency tags per row, an avatar for the requester, and a level indicator on multi-level pending requests. Approve/Reject/Pay row actions are gated on `usePermissions()` (`isOwner || isHOD || isFinance` for decisions; `isFinance || (isOwner && preferred_payment_method === "bank")` for pay, mirroring the backend's `can_approve_at_level`/`can_process_payment` exactly) — UI convenience only, the backend endpoints enforce the real boundary regardless.
- **`cash/[id]/page.tsx`** — rebuilt on the same three modals (no duplicate logic between list and detail), plus a new approval-history timeline rendering the `approvals` array, and a Cancel-payment action for paid requests.
- **`cash/lookups/page.tsx`** — the three flat `ResourcePage` tables (categories/providers/shipping lines) now live under `<DetailTabs>` instead of stacked vertically — same underlying components, less scroll, matches Thosmamis's tabbed `Categories.tsx` pattern.
- **`components/SearchableSelect.tsx`** (new, app-wide primitive) — debounced type-to-search combobox against any DRF `SearchFilter`-enabled endpoint; first used by `CreateRequestModal`'s clearance-file/trip/vehicle pickers, reusable by any future module linking to a large list (fleet, clearance, trips themselves).
- **`components/cash/CreateRequestModal.tsx`** (new) — replaces the flat inline form that used to live in `cash/page.tsx`: request-type segmented control (office/clearance/transportation) driving the four classification flags, conditional clearance-file/trip+vehicle `SearchableSelect` pickers, IOU toggle, currency select, inline field-level validation errors, and document attachment (uploaded via `/api/v1/documents/` after creation, with a retry path if an upload fails). Navigates to the new request's detail page on success.
- **`cash/deposits/page.tsx`** — row actions switched to the new shared `RowActionButton`, icon added to the header/modal, error banner restyled — otherwise unchanged (it was already reasonably built).
- **Cross-cutting, done in the same pass because every module in this list benefits and cash was the first to actually need them:** `globals.css` gained a semantic success/warning/error color scale (Thosmamis-inspired shape, own values, sitting next to the existing brand/navy/accent palette rather than replacing it); `primitives.tsx` gained `TextArea`, `SummaryItem`, `Avatar`, `Tag`, `RowActionButton`, a `danger` `Button` variant, and `error`/`hint` support on `Field`/`Select`/`TextArea`; `Badge` now uses the semantic tokens plus a leading status dot; `Modal` gained `size`/`subtitle`/`icon` props (backward compatible — untouched callers keep their previous size and plain title). These are documented here because cash is where they were introduced, but they're app-wide and every later module should reuse them rather than re-inventing — see `cross-cutting/02-design-system-consistency.md`.

## Gap list — updated

| Item | Status |
|---|---|
| Bulk payment | ✅ Built (`BulkPayModal`, wired to the real `/bulk-pay/`) |
| Multi-level approval UI | ✅ Built (`ApprovalModal` is level-aware; the actual per-level eligibility is still the backend's `can_approve_at_level` call, not re-implemented client-side) |
| Category / provider / shipping-line admin | ✅ Was already present via `ResourcePage`; now tabbed instead of stacked |
| Cancel / reverse a paid request | ✅ Built (`CancelPaymentModal`) — a real capability this doc hadn't previously scoped in, found during backend re-verification |
| Fund-validation error surfacing | ✅ Built — `INSUFFICIENT_FUNDS` shown with the specific available/max-payable amounts, both in the live precheck and the submit-time error path |
| Create-request type/linking/currency/documents | ✅ Built (`CreateRequestModal`) — request type → classification flags, clearance-file/trip/vehicle linking via `SearchableSelect`, currency, document attach |
| Container-deposit sub-form (`shipping_line`/`container_size`/`is_container_deposit`) | 🔴 Not built — no equivalent field on `CashRequest` backend model; needs a backend migration first (see Thosmamis's `CreateRequest.tsx` container-deposit block for the reference shape) |
| Expected-incurred-date (`expense_incurred_at`) | 🔴 Not built — same reason, no backend field |
| Insights dashboard (`CashRequestInsights.tsx` equivalent) | 🔴 Still not built — the existing `FeatureAnalytics` strip (shared `/api/v1/analytics/` KPIs) was left as-is rather than replaced; a dedicated page using the backend's `/cash-requests/stats/` endpoint (by-payment-status, by-approval-status, by-classification, top requesters) is the next real gap, see Phase E below |
| Live visual/interaction verification | 🔴 Not done this session — sandbox couldn't run `next build`/`next dev` (native SWC binary crashes here); only `tsc --noEmit` ran clean. Needs a real click-through before merge. |

## Implementation checklist

**Phase A–D** (bulk payment, multi-level approval, fund-validation surfacing, category admin) — ✅ done 2026-08-12, see "What was built" above.

**Phase D.5 — Create-request rebuild** — ✅ done 2026-08-12 (second pass), see "What changed 2026-08-12 (second pass)" above.

**Phase E — Insights dashboard (still open)**
- [ ] `cash/insights/page.tsx` (or a section on the list page) built against `GET /cash-requests/stats/` — `{overall, by_payment_status, by_approval_status, by_classification, by_user}` — reusing the KPI-card/top-table pattern the program's `cross-cutting/02-design-system-consistency.md` calls for once Module 4 builds the first instance of it
- [ ] Tests/manual pass

**Phase F — Live verification (blocks calling this module 🟢 in `README.md`)**
- [ ] Run `npm run build` and `npm run dev` in a real environment; click through create (each of the three types, including the clearance-file/trip `SearchableSelect` pickers and a document attachment) → approve (single and two-level config) → pay (with an intentionally-too-small branch balance, to see the insufficient-funds path) → bulk-pay → cancel, as each of owner/hod/finance/plain-staff, confirming row/button gating matches the permission matrix above
- [ ] Confirm the new semantic Badge colors and Modal sizes render as intended (this session verified the Tailwind class names exist and compile via `tsc`, not their actual rendered appearance)

## Acceptance criteria
- [ ] A bulk payment run correctly reports per-request success/failure, never a false "all succeeded" — **logic built, not yet exercised against a live backend**
- [ ] Payment failure due to insufficient branch balance shows the specific reason and available amount — **built, not yet exercised live**
- [ ] Insights dashboard exists and matches the backend's `/stats/` breakdown — **not built (Phase E)**
- [ ] A non-decision-eligible role never sees Approve/Reject/Pay controls, and a direct API call from that role still gets rejected by the backend regardless — **UI gating built; backend-side rejection was already true before this session's changes (`can_approve_at_level`/`can_process_payment`), re-confirmed by reading, not by a live 403 test**
