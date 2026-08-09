# Module 9: Letters UI

**Status:** 🟡 Partial — closest to parity alongside Bond
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/LettersManagement/{Letters,CreateLetter,Organizations,LetterCategories,LetterDetail,OrganizationDetails,index}.tsx` — 7 files
**Freightbase location:** `src/app/(app)/letters/{page.tsx (206 lines — the single richest list page in the app), [id]/page.tsx (113 lines), organizations/page.tsx}`
**Verification:** route trees and line counts read directly in both frontends; cross-checked against backend gap-closure `modules/09-letters.md` (🟢 Near-complete on the API side)

## Current state in Freightbase

`letters/page.tsx` at 206 lines is the richest single list-type screen in Freightbase's frontend — almost certainly includes create-letter logic inline rather than needing a separate `CreateLetter.tsx`-equivalent route, consistent with the backend's near-complete finding for this module. Three screens exist against Thosmamis's seven. Confirmed missing: a dedicated `LetterCategories.tsx` admin screen and a dedicated `OrganizationDetails.tsx` (organizations currently appear to be a flat list only, no per-organization detail view with letter history).

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Letter categories admin | `LetterCategories.tsx` | None visible | P2 |
| Organization detail view | `OrganizationDetails.tsx` — presumably shows an org's letter history | Flat list only (`organizations/page.tsx`) | P1 |

## Implementation checklist

**Phase A — Verify current depth before building**
- [ ] Read `letters/page.tsx` in full (206 lines, not yet read line-by-line in this audit) to confirm what's inline vs. genuinely missing
- [ ] Confirm whether letter categories are handled via a lookups pattern similar to the unconfirmed `cash/lookups/page.tsx` in Module 8

**Phase B — Organization detail**
- [ ] `organizations/[id]/page.tsx` — org info + letter history, reusing Module 1's `DetailTabs` shell if it has more than one logical section
- [ ] Tests/manual pass: an organization's letter history correctly filters to that org only

**Phase C — Category admin (if confirmed absent in Phase A)**
- [ ] Letter categories CRUD screen

## Acceptance criteria
- [ ] Every organization has a detail view showing its correspondence history, not just a name in a flat list
