# Module 6: Fuel Management UI

**Status:** 🔴 Thin — 2/11 Thosmamis screens present
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/FuelManagement/*` — 11 files: `Providers`, `ProviderDetails`, `PriceSnapshots`, `Ledger`, `FuelOrders`, `FuelOrderCreate`, `FuelOrderDetails`, `FuelOrderEditModal`, `FuelDepositCreate`, `FuelInsights`, `index`
**Freightbase location:** `src/app/(app)/fuel/{page.tsx (53 lines), [id]/page.tsx (58 lines)}`
**Verification:** route trees read directly in both frontends; cross-checked against backend gap-closure `modules/06-fuel-management.md` and the README's cross-module finding that trip fuel-checkpoint planning spans this module and Module 4, and tire-to-fuel-provider settlement spans this module and Module 13

## Current state in Freightbase

Two flat screens against Thosmamis's eleven. No dedicated provider list/detail (fuel providers appear to be handled inline, if at all), no price-snapshot history, no ledger view, no deposit-creation flow, no insights dashboard. The `[id]/page.tsx` at 58 lines is almost certainly a single fuel-order detail, not the provider-account depth `ProviderDetails.tsx` represents in Thosmamis.

**Cross-module note, carried forward from the backend README:** trip fuel-checkpoint planning is one feature split across this module and Module 4 in Thosmamis's own code — build the checkpoint-planning UI once, reference it from both modules' docs, don't let it get built twice. Tire-inventory-to-fuel-provider settlement similarly connects this module and Module 13 (Inventory) — same rule applies once Module 13 exists.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Provider list/detail | `Providers.tsx`, `ProviderDetails.tsx` — account-level view per provider | Unclear/likely absent — verify in Phase A | P1 |
| Price snapshots | `PriceSnapshots.tsx` — historical price tracking | None | P2 |
| Ledger | `Ledger.tsx` — provider account transaction history | None | P1 |
| Fuel order creation/edit | `FuelOrderCreate.tsx`, `FuelOrderEditModal.tsx` | Present in some form via `[id]/page.tsx` — verify depth | P1 — needs closer read before scoping |
| Deposit creation | `FuelDepositCreate.tsx` | None | P1 |
| Fuel-checkpoint planning (shared with Module 4) | Trip-linked checkpoint planning | None | P1 — build once, shared component |
| Insights dashboard | `FuelInsights.tsx` | None | P2 |

## Implementation checklist

**Phase A — Re-verify current screen depth (this doc stopped at line-count level)**
- [ ] Full read of `fuel/page.tsx` and `fuel/[id]/page.tsx` against Thosmamis's `FuelOrders.tsx`/`FuelOrderDetails.tsx` before assuming what's missing beyond screen count
- [ ] Confirm backend Module 6's current API surface (its own tracker: 🟡 Partial) before scoping further

**Phase B — Provider + ledger screens**
- [ ] Provider list/detail with account balance and ledger tab (use Module 1's `DetailTabs` shell)
- [ ] Deposit-creation modal
- [ ] Tests/manual pass: ledger entries reconcile against provider balance shown

**Phase C — Fuel-checkpoint planning (coordinate with Module 4)**
- [ ] Shared checkpoint-planning component, referenced from both this module's fuel-order flow and Module 4's trip detail
- [ ] Tests/manual pass: a checkpoint added from either entry point shows consistently in both places

**Phase D — Insights + price history**
- [ ] `FuelInsights.tsx` equivalent, reusing Module 4's KPI-card/top-tables pattern
- [ ] Price-snapshot history view

## Acceptance criteria
- [ ] A fuel provider's account balance and full ledger are visible and reconcile
- [ ] Checkpoint planning built once and correctly shared between this module and Module 4's trip screens, not duplicated
