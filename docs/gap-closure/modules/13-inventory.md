# Module 13: Inventory (Tires) UI

**Status:** 🔴 Not started
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/InventoryManagement/{InventoryInsights,StockTransactions,TireExchanges,TireLots,TireSales,TireSpecifications,WarehouseInventory,index}.tsx` — 8 files
**Freightbase location:** none — no `inventory` route exists anywhere in `src/app/(app)/`
**Verification:** confirmed via full route-tree listing of `freightbase-frontend`; cross-checked against backend gap-closure `modules/13-inventory.md`, also 🔴 Not started — one of the program's two "big lift" modules alongside Finance/Payroll

## Current state in Freightbase

Entire module doesn't exist, same situation as Module 5 (Finance/Payroll). **Important flag carried forward from the backend audit: `TireExchange` is explicitly marked deprecated in Thosmamis's own code**, in favor of a newer path the backend doc identifies. Don't port `TireExchanges.tsx` as-is when this module eventually starts — confirm with backend Module 13's doc (and, if needed, directly with whoever owns that Thosmamis code) what the current, non-deprecated flow actually is before building a frontend screen for a feature the source system itself has moved away from. This is exactly the "not everything in Thosmamis should be ported as-is" lesson the backend README calls out.

## What Thosmamis's version covers (for scoping reference, pending backend API)

- `WarehouseInventory.tsx` — stock levels per warehouse
- `TireSpecifications.tsx` — tire spec catalog (size, brand, tread pattern, etc.)
- `TireLots.tsx` — batch/lot tracking
- `TireSales.tsx` — sales out of inventory
- `StockTransactions.tsx` — inbound/outbound/adjustment transaction log
- `TireExchanges.tsx` — **deprecated in Thosmamis, do not port as-is** (see above)
- `InventoryInsights.tsx` — dashboard

## Implementation checklist

**Phase 0 — Wait for backend, use the time to resolve the deprecation question**
- [ ] Once backend Module 13 has a real API surface, confirm what replaced `TireExchange` in Thosmamis's current usage before scoping any exchange-related screen
- [ ] Full six-file scaffold per `RULES.md` §2 once there's a real backend to spec against — this flat file is intentionally provisional

## Acceptance criteria
_Not yet defined — write these against backend Module 13's actual shipped API and the confirmed non-deprecated tire-exchange flow, not against `TireExchanges.tsx` as it stands in Thosmamis today._
