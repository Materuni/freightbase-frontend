# Module 7: Bond UI

**Status:** 🟡 Partial — closest to parity alongside Letters
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/Bond/{BondFiles,BondFileDetails,CreateBondFile,BondInsights,BondExtensions}.tsx` — 5 files
**Freightbase location:** `src/app/(app)/bond/{page.tsx (72 lines), [id]/page.tsx (203 lines — the richest detail page in the app), accounts/page.tsx}`
**Verification:** route trees and line counts read directly in both frontends; cross-checked against backend gap-closure `modules/07-bond.md` (🟢 Near-complete on the API side)

## Current state in Freightbase

Bond detail (203 lines) is the single richest page in Freightbase's frontend today — consistent with the backend audit's finding that Bond is near-complete on the API side. Three screens exist against Thosmamis's five: list, detail, and an `accounts` screen with no direct Thosmamis file-name equivalent (likely covering bonded-warehouse account balances — verify). Missing: a dedicated insights dashboard (`BondInsights.tsx`) and explicit bond-extension handling (`BondExtensions.tsx`) — the latter may be present as a section within the 203-line detail page rather than a separate screen; needs a direct read to confirm before treating as a real gap.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Bond extensions | Dedicated `BondExtensions.tsx` screen | Possibly folded into detail page — verify before scoping | P2 — confirm first |
| Insights dashboard | `BondInsights.tsx` | None | P2 |
| Accounts screen | No direct equivalent | `bond/accounts/page.tsx` exists — verify purpose/depth (possibly ahead of Thosmamis here, similar to Module 3's workflow-types finding) | — (verify, may be a Freightbase-only addition worth documenting either way) |

## Implementation checklist

**Phase A — Verify before building (this module needs the least new work in the program — don't build blind)**
- [ ] Read `bond/[id]/page.tsx` in full against `BondFileDetails.tsx` and `BondExtensions.tsx` — confirm whether extension handling is present inline
- [ ] Read `bond/accounts/page.tsx` and document what it actually does (this doc doesn't yet know)

**Phase B — Close confirmed gaps only**
- [ ] Insights dashboard, reusing Module 4's KPI-card pattern, if genuinely absent
- [ ] Any extension-handling gap confirmed in Phase A

## Acceptance criteria
- [ ] Every action available on Thosmamis's `BondFileDetails`/`BondExtensions` screens has a confirmed equivalent in Freightbase, or is explicitly scoped as a new Phase B task — not assumed missing without a direct read
