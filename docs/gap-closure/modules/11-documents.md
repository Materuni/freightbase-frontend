# Module 11: Documents UI

**Status:** 🟡 Partial — generic panel exists, no standalone library
**Owner:** _unassigned_
**Thosmamis reference:** `src/components/documents/{DocumentList,DocumentUpload,index}.tsx`, `src/services/{documentService.ts (~5KB), documentsService.ts (~28KB)}`
**Freightbase location:** `src/components/DocumentsPanel.tsx` (92 lines), embedded in detail pages (clients, clearance, bond, etc.)
**Verification:** `DocumentsPanel.tsx` read in full; Thosmamis document services confirmed to exist by size, not read line-by-line. Cross-checked against backend gap-closure `modules/11-documents.md` (🟡 Present, thinner on the API side too)

## Current state in Freightbase

`DocumentsPanel.tsx` is a reasonable generic upload/list panel, reused across detail pages — this is the correct pattern (one shared component embedded contextually, matching how documents actually attach to records) rather than a gap in approach. The gap is depth: Thosmamis's `documentsService.ts` at ~28KB (vs. `documentService.ts` at ~5KB — two separate services, worth understanding why before assuming one supersedes the other) implies meaningfully more logic than a flat upload/list — likely categories, versioning, or permission-per-document-type. `DocumentsPanel.tsx` at 92 lines cannot be expressing that depth yet.

**This is flagged as needing a closer read before real scoping** — the backend audit's own note that "business logic in Django often lives in the view/service layer, not the model" applies just as much to reading a large frontend service file's actual behavior as it does to a Django service module. Don't assume the 28KB file's feature set from its size alone.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Standalone document library/search | Unconfirmed — verify if `DocumentList.tsx` is contextual-only or has a standalone browse view | Contextual panel only, no standalone route | P2 — verify first |
| Document categories/types | Likely, given service file size — unconfirmed | None visible in the 92-line panel | P1 — verify first |
| Versioning | Unconfirmed | None | P2 — verify first |

## Implementation checklist

**Phase A — Read both Thosmamis document services in full before scoping**
- [ ] Read `documentService.ts` and `documentsService.ts` in full, resolve why two services exist and what each actually covers
- [ ] Read `DocumentList.tsx`/`DocumentUpload.tsx` to confirm contextual-vs-standalone usage in Thosmamis
- [ ] Re-write this doc's gap list with confirmed items, not "unconfirmed — verify" placeholders, before scoping Phase B

**Phase B — Close confirmed gaps**
- [ ] TBD pending Phase A findings

## Acceptance criteria
_Deferred until Phase A's findings replace the "unconfirmed" placeholders above — writing acceptance criteria against unverified claims would just be guessing._
