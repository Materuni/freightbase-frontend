# Module 2: Directory (Clients) UI

**Status:** 🟡 Partial, thin
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/ClientManagement/{Clients,ClientDetail}.tsx`, `src/services/clientOverviewService.ts`
**Freightbase location:** `src/app/(app)/clients/{page.tsx (52 lines), [id]/page.tsx (114 lines)}`
**Verification:** both frontends' client screens read directly; cross-checked against backend gap-closure `modules/02-directory-clients.md` for the matching API-side gap

## Current state in Freightbase

`clients/page.tsx` is a thin `ResourcePage` wrapper (7 fields: name, email, phone, tin_number, service_type, city, country) — clean, working, matches its backend model closely. `clients/[id]/page.tsx` hand-builds a client overview by firing three separate API calls on mount (`GET /clients/<id>/`, `GET /trips/?client=<id>`, `GET /invoices/?client=<id>`, `GET /clearance-files/?client=<id>`) and summing invoice totals client-side for a billed/outstanding figure.

**The bigger gap, same one backend Module 2 already identified from the API side:** Thosmamis's `ClientDetail` page renders against a single `ClientOverviewView` aggregation endpoint — paginated files/trips/invoices(split outstanding vs. paid)/bond-files, plus a financial summary broken out **by currency** (never summed across currencies). Freightbase's frontend is currently doing a weaker version of the same job by hand, client-side, without pagination on any of the four sub-lists and without currency-aware totals (the `totalBilled`/`totalOutstanding` sums in `[id]/page.tsx` add raw invoice amounts regardless of currency — a real correctness bug once a tenant has clients billed in more than one currency, not just a missing-feature gap). **Don't build a bigger version of this page until backend Module 2's `ClientOverviewView` equivalent exists** — rebuilding this screen against a real aggregation endpoint is strictly less work than patching the hand-rolled version's currency bug and then rebuilding it anyway later.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Client 360 aggregation | Single `ClientOverviewView` call, paginated sub-lists, currency-separated totals | Four separate unpaginated calls, currency-blind totals (real bug, not just thin) | P0 — blocked on backend Module 2's aggregation endpoint |
| Client personnel / contacts | Named contacts per client, manageable from the detail page | None | P1 |
| Business identity fields in the form | Registration number, import license, preferred bonded warehouse, payment terms, cargo types, logistics contact | Only `tin_number` | P1 — blocked on backend Module 2 Phase A field additions |
| Address detail | Physical + postal address | City/country only | P2 |
| Notes field | Free text | None | P2 |
| Client-scoped document panel | N/A distinct in Thosmamis (documents are per-module) | `DocumentsPanel` already reused generically here — no gap | — |

## Implementation checklist

**Phase A — Wait on backend, prep the form fields (can proceed in parallel)**
- [ ] Extend the client create/edit form fields to match backend Module 2 Phase A's new fields, once that phase lands (registration number, import license, bonded warehouse, payment terms, cargo types, logistics contact, physical/postal address, notes)
- [ ] Tests/manual pass: new fields save and round-trip correctly

**Phase B — Client 360 rebuild (sequence after backend Module 2 Phase B ships `ClientOverviewView`)**
- [ ] Replace the four-call hand-aggregation in `[id]/page.tsx` with one call to the new endpoint
- [ ] Render currency-separated financial summary (never sum across currencies — this is a deliberate correctness rule ported from Thosmamis, not a style choice)
- [ ] Paginate each sub-list (files/trips/invoices/bond-files) independently, matching the endpoint's own pagination shape
- [ ] Client personnel management (add/edit/remove named contacts) — reuse `Modal.tsx` pattern
- [ ] Tests/manual pass: financial summary correct against fixture data with mixed currencies; each sub-list paginates independently; a client with zero activity in one category renders that section's empty state, not an error

## Acceptance criteria
- [ ] Client detail financial totals never sum across currencies, matching Thosmamis's output on a parallel test case
- [ ] Client personnel can be added/edited/removed from the detail page
- [ ] Every field a clearance or transportation frontend screen might need from a client exists on the client form (no downstream screen forced to add a workaround field)
