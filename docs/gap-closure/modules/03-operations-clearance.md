# Module 3: Operations (Clearance) UI

**Status:** 🟡 Partial, thin — but structurally ahead in one respect
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/Clearance/{ClearanceFiles,ClearanceFileDetails,CreateClearanceFile}.tsx`, `src/services/clearanceService.ts` (~19KB — substantial business logic)
**Freightbase location:** `src/app/(app)/clearance/{page.tsx (69 lines), [id]/page.tsx (191 lines), workflow-types/{page.tsx, [id]/page.tsx}}`
**Verification:** both frontends' clearance screens read directly; cross-checked against backend gap-closure `modules/03-operations-clearance.md`, which flags a confirmed P0 authorization gap on the API side (status updates callable by any tenant member, no role/ownership check)

## Current state in Freightbase

`clearance/[id]/page.tsx` (191 lines) is one of the richer detail pages in the app already — this module isn't as thin, relatively, as Fleet or Fuel. More notably, **Freightbase has a `workflow-types` screen with no Thosmamis equivalent at all** — Thosmamis hardcodes a fixed clearance-file status sequence; Freightbase exposes per-tenant-configurable workflow stages through a dedicated admin UI. This matches the backend audit's own finding that clearance is "the one module where Freightbase's rebuild is architecturally ahead of Thosmamis." Don't treat this module as a straight port — the workflow-types screen is a genuine improvement worth keeping and extending, not a gap to close against Thosmamis.

**The real frontend gap here is a mirror of the backend's authorization gap, not a missing screen:** the clearance detail page's status-update action has no visible role gating — any authenticated tenant member who can view the file appears able to trigger a status change. Once backend Module 3 closes its P0 authorization gap (status update requires a role/ownership check), this screen's status-update control needs the same gating Module 1 is building generally (hide the control, and don't rely on it alone — the backend check is the real boundary).

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Status-update authorization | Role-gated in Thosmamis's own UI (matches its backend role checks) | No visible role gating on the frontend control — mirrors the backend's confirmed P0 authorization gap | P0 — sequence with backend Module 3's fix, use Module 1's permission hook once both land |
| Configurable workflow stages | Fixed sequence, no admin UI (hardcoded) | **Ahead of Thosmamis** — `workflow-types` screens exist | — (keep, extend, don't regress) |
| File creation wizard depth | `CreateClearanceFile.tsx` — dedicated multi-step creation flow | Creation appears to be handled inline (verify: single form vs. wizard) | P2 — verify actual current behavior before assuming a gap; re-check in Phase A |
| Document/charges depth on detail page | Deep — clearance-specific charge line items, document requirements per stage | Verify against `clearance/[id]/page.tsx`'s actual 191 lines before assuming parity or gap — flagged for the re-verification pass, not yet fully audited line-by-line | P1 — needs a closer read before scoping |

## Implementation checklist

**Phase A — Re-verify current depth, then close the authorization gap**
- [ ] Full read-through of `clearance/[id]/page.tsx` and `CreateClearanceFile.tsx` (Thosmamis) side by side — this doc's audit stopped at line-count/structure level for this module, not full parity detail, because the workflow-types finding was the headline result; a proper phase kickoff needs the fuller comparison RULES.md §1 requires anyway
- [ ] Gate the status-update control behind Module 1's permission hook once backend Module 3's authorization fix ships
- [ ] Tests/manual pass: a role without clearance status-update rights never sees the control; a direct API call still 403s

**Phase B — Workflow-types screen hardening (this module's genuine lead over Thosmamis — invest here, not just parity-chasing)**
- [ ] Audit `workflow-types/page.tsx` and `[id]/page.tsx` for completeness against what a tenant admin actually needs (add/reorder/deactivate a stage, not just list)
- [ ] Tests/manual pass: reordering/deactivating a stage doesn't orphan clearance files currently sitting in that stage

## Acceptance criteria
- [ ] Status-update control matches the backend's actual authorization rule once both sides ship, verified by both a permitted and a denied test case
- [ ] Workflow-types admin screen supports the full lifecycle of a custom stage (create, reorder, deactivate) without manual database intervention
