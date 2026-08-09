# Module 4: Fleet (Transportation) UI

**Status:** 🔴 Thin — the largest screen-count gap in the whole program
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/Transportation/*` — 20 files: `Vehicles`, `VehicleDetails`, `VehicleFinanceStats`, `VehicleInsurances`, `VehicleFines`, `VehicleNotes`, `VehicleServices`, `ServiceTypes`, `ServiceDetail`, `Drivers`, `Trips`, `CreateTrip`, `TripDetails`, `TripFinanceDetails`, `TripFuelDetails`, `TruckAssignmentDetails`, `AssignmentStatuses`, `FuelCheckpointCities`, `TransportationInsights`, `index`
**Freightbase location:** `src/app/(app)/{vehicles/page.tsx (58 lines), vehicles/[id]/page.tsx (98 lines), trips/page.tsx (58 lines), trips/[id]/page.tsx (83 lines)}` — 4 files
**Verification:** route trees and file lists read directly in both frontends; cross-checked against backend gap-closure `modules/04-fleet-transportation.md`, which flags the trip lifecycle state machine as the single largest hidden gap on the API side

## Current state in Freightbase

Four screens exist against Thosmamis's twenty. **There is no Drivers screen at all** — no driver list, no license-expiry tracking, no driver-trip assignment UI, despite Thosmamis treating driver management as a first-class screen. Vehicle detail (98 lines) has no tabs for insurance, fines, notes, or service history — all four are dedicated Thosmamis screens/sub-views with their own CRUD. Trip detail (83 lines) has no finance breakdown, no fuel-checkpoint detail, and — most importantly — no visible state-machine UI: the backend audit found Thosmamis's trip lifecycle (a genuine multi-stage state machine with checkpoints, assignment statuses, and fuel-checkpoint planning) was invisible from a models-only read and only surfaced by reading the actual view/service code; there's every reason to expect the frontend equivalent is just as easy to underestimate from a quick look, and the current 83-line detail page cannot be expressing much of it yet.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Driver management | Dedicated `Drivers.tsx` screen, license-expiry tracking | Nothing | P0 — blocks any trip-assignment workflow needing a driver picker |
| Trip lifecycle / state UI | Multi-stage trip state machine with checkpoints (`TripDetails`, `TruckAssignmentDetails`, `AssignmentStatuses`) | Flat 83-line detail page, state machine depth unverified | P0 — sequence directly behind backend Module 4's own state-machine work, since there's nothing correct to build a UI for until that's confirmed built |
| Trip finance breakdown | `TripFinanceDetails.tsx` | Not present as a distinct view | P1 |
| Trip fuel-checkpoint detail | `TripFuelDetails.tsx`, `FuelCheckpointCities.tsx` — shared feature with Module 6 (Fuel), per backend README's cross-module finding | Not present | P1 — build once, share with Module 6's frontend work, don't duplicate |
| Vehicle sub-screens (insurance/fines/notes/services) | Four dedicated screens/tabs | None — vehicle detail is flat | P1 — good candidate for Module 1's new `DetailTabs` shared shell |
| Vehicle finance stats | `VehicleFinanceStats.tsx` | Not present | P2 |
| Service types / service detail | `ServiceTypes.tsx`, `ServiceDetail.tsx` | Not present | P2 |
| Transportation insights dashboard | `TransportationInsights.tsx` | Not present | P2 |

## Implementation checklist

**Phase A — Driver management (unblocks trip assignment)**
- [ ] Driver list screen, license-expiry indicator
- [ ] Driver picker component (reusable in trip creation)
- [ ] Tests/manual pass: license-expiry warning renders correctly at the expected threshold

**Phase B — Trip detail depth (sequence directly behind backend Module 4's state-machine build)**
- [ ] Re-verify backend Module 4's actual current trip-state API before building — this is explicitly the module the backend README calls out as having the largest hidden-until-you-read-the-code gap; don't assume this doc's read of the frontend implies the backend is ready
- [ ] Trip detail rebuilt on Module 1's `DetailTabs` shell: Overview / Finance / Fuel checkpoints / Assignment status
- [ ] Trip creation wizard matching `CreateTrip.tsx`'s multi-step flow (new shared multi-step-form primitive, reusable by Module 8's bulk cash request creation too)
- [ ] Tests/manual pass: state transitions render only their valid next actions, matching backend's state machine exactly — a stale frontend that offers an invalid transition is worse than offering nothing

**Phase C — Vehicle detail depth**
- [ ] Vehicle detail on `DetailTabs`: Insurance / Fines / Notes / Service history
- [ ] Tests/manual pass: each sub-tab's CRUD round-trips correctly

**Phase D — Insights dashboard**
- [ ] `TransportationInsights.tsx` equivalent — KPI cards, top routes/vehicles/clients tables (Thosmamis has dedicated `KPICard`, `TopClientsTable`, `TopRoutesTable`, `TopVehiclesTable` components — port the pattern, it's reusable by other modules' insights pages too, see Modules 6, 8, 13)

## Acceptance criteria
- [ ] A driver can be created, assigned to a trip, and their license-expiry status is visible before assignment
- [ ] Trip detail shows only valid next-state actions, verified against backend's actual state machine, not assumed from this doc
- [ ] Vehicle detail's four sub-tabs each support full CRUD matching their Thosmamis equivalents
