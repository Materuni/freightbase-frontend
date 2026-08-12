# Cross-Cutting: Design-System & Shared-Primitives Consistency

**Status:** 🟡 Foundational gap — not urgent today, becomes expensive if deferred too long
**Owner:** _unassigned_

## Why this matters now, not later

Freightbase's frontend currently has a small, clean primitive set (`primitives.tsx`, `Modal.tsx`, `ResourcePage.tsx`, `icons.tsx`, `charts.tsx`) and one visual language, built from scratch rather than inherited from Thosmamis's TailAdmin template — which is itself a genuine advantage (Thosmamis carries a heavy, general-purpose admin-template dependency surface — TinyMCE, TipTap, FullCalendar, jVectorMap, Swiper — most of it unused by the actual logistics screens, per the backend narrative report). The risk isn't the starting point, it's what happens across thirteen modules built by however many developers over however long: every module in this program (per its own doc) is about to ask for the same handful of new primitives — a tabbed detail-page shell, a bulk-select table, a multi-step form, an insights KPI-card/top-table pattern. If each module builds its own version because there's no single place to look first, this program produces thirteen slightly-different tab implementations instead of one good one.

## Gap list

| Primitive needed | First requested by | Also needed by |
|---|---|---|
| Tabbed detail-page shell (`DetailTabs`) | Module 1 (Branch detail) | Module 4 (Vehicle/Trip detail), Module 6 (Provider detail), Module 9 (Org detail) — ✅ also now used by Module 8's `cash/lookups` (categories/providers/shipping lines) |
| Bulk-select table | Module 8 (bulk cash payment) | Module 4 (fleet), Module 5 (future payroll) |
| Multi-step form | Module 4 (Create Trip) | Module 8 (Create Request Bulk equivalent) |
| KPI-card / top-N-table insights pattern | Module 4 (Transportation Insights) | Modules 6, 8, 13 (each has an `*Insights.tsx` equivalent in Thosmamis) |
| Branch/entity picker pattern | Module 1 (`BranchPicker`) | Module 4 (driver picker), Module 6 (provider picker) — ✅ also now used by Module 8's Pay/Bulk-pay modals |
| Semantic status color scale (success/warning/error) | Module 8 (Badge tones for `not_paid`/`partially_paid`/`paid`/`pending`/etc. weren't precise enough) | Every module using `Badge` — added to `globals.css` @theme, not module-specific |
| Rich modal (icon/subtitle header, size variants) | Module 8 (bulk-pay needed a wider modal; decision modals needed a summary header) | Any module whose action needs more than a bare form — `Modal.tsx` now takes `size`/`icon`/`subtitle`, backward compatible |
| Row-action pill button, form error/hint states, avatar, inline tag | Module 8 (approve/pay row actions, requester avatar, classification tags) | Any module's table/detail screens — `RowActionButton`, `Field`/`Select`/`TextArea` `error`/`hint` props, `Avatar`, `Tag`, `SummaryItem` added to `primitives.tsx` |
| Type-to-search combobox (`SearchableSelect`) | Module 8 (create-request's clearance-file/trip/vehicle pickers — `BranchPicker`'s full-list-in-a-`<select>` pattern doesn't scale to those tables) | Any module linking to a large list — fleet, clearance, trips, directory clients |

## Implementation checklist

**Phase A — Build the first instance of each primitive where it's first needed, not speculatively ahead of time**
- [x] `DetailTabs` — built in Module 1 Phase B, per that module's `design.md` §1; second real usage landed in Module 8 (2026-08-12, `cash/lookups`)
- [x] `BranchPicker` — built in Module 1 Phase B; reused as-is (no fork) in Module 8's Pay/Bulk-pay modals (2026-08-12)
- [x] Semantic color scale, rich `Modal`, `RowActionButton`, form error states, `Avatar`/`Tag`/`SummaryItem` — built in Module 8 (2026-08-12), app-wide from day one since they live in `globals.css`/`primitives.tsx`/`Modal.tsx`, not a module-local file
- [x] `SearchableSelect` — built in Module 8 (2026-08-12, create-request rebuild), `src/components/SearchableSelect.tsx`, app-wide from day one
- [ ] Bulk-select table — Module 8 (2026-08-12) built bulk-select directly in `cash/page.tsx` rather than as a standalone shared component, since it's the first real usage and extracting a generic version before a second consumer exists risks guessing the wrong contract (see this file's own "build where first needed" rule). **Next module that needs bulk-select (Module 4 or 5) should extract the shared version from `cash/page.tsx`'s implementation, not build a second one from scratch.**
- [ ] Multi-step form — not yet built
- [ ] KPI-card/top-table pattern — not yet built (Module 8's own insights page, deferred per its module doc's Phase E, would be a second reasonable place to build this instead of waiting for Module 4)

**Phase B — Consolidate once 2–3 modules have each pattern in place**
- [ ] Do a pass ensuring every module reusing a primitive is actually importing the shared component, not a copy-pasted variant — this is the point where scope creep across a multi-developer program is easiest to catch
- [ ] Document each shared primitive's contract in one place (a `src/components/README.md` or similar) so a new module's `design.md` §6 ("Reused patterns") has something concrete to cite

**Phase C — Ongoing discipline**
- [ ] Every module's `design.md` §6 must name which shared primitives it reuses before a PR touching a new screen is approved — this is a review-checklist item, not a one-time task

## Acceptance criteria
- [ ] No second, independently-built tabbed-detail-page implementation exists anywhere in the codebase after Module 4 ships
- [ ] Every module's insights page (once built) visibly shares the same KPI-card component, not a lookalike
