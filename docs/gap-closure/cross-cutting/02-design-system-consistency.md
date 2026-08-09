# Cross-Cutting: Design-System & Shared-Primitives Consistency

**Status:** 🟡 Foundational gap — not urgent today, becomes expensive if deferred too long
**Owner:** _unassigned_

## Why this matters now, not later

Freightbase's frontend currently has a small, clean primitive set (`primitives.tsx`, `Modal.tsx`, `ResourcePage.tsx`, `icons.tsx`, `charts.tsx`) and one visual language, built from scratch rather than inherited from Thosmamis's TailAdmin template — which is itself a genuine advantage (Thosmamis carries a heavy, general-purpose admin-template dependency surface — TinyMCE, TipTap, FullCalendar, jVectorMap, Swiper — most of it unused by the actual logistics screens, per the backend narrative report). The risk isn't the starting point, it's what happens across thirteen modules built by however many developers over however long: every module in this program (per its own doc) is about to ask for the same handful of new primitives — a tabbed detail-page shell, a bulk-select table, a multi-step form, an insights KPI-card/top-table pattern. If each module builds its own version because there's no single place to look first, this program produces thirteen slightly-different tab implementations instead of one good one.

## Gap list

| Primitive needed | First requested by | Also needed by |
|---|---|---|
| Tabbed detail-page shell (`DetailTabs`) | Module 1 (Branch detail) | Module 4 (Vehicle/Trip detail), Module 6 (Provider detail), Module 9 (Org detail) |
| Bulk-select table | Module 8 (bulk cash payment) | Module 4 (fleet), Module 5 (future payroll) |
| Multi-step form | Module 4 (Create Trip) | Module 8 (Create Request Bulk equivalent) |
| KPI-card / top-N-table insights pattern | Module 4 (Transportation Insights) | Modules 6, 8, 13 (each has an `*Insights.tsx` equivalent in Thosmamis) |
| Branch/entity picker pattern | Module 1 (`BranchPicker`) | Module 4 (driver picker), Module 6 (provider picker) |

## Implementation checklist

**Phase A — Build the first instance of each primitive where it's first needed, not speculatively ahead of time**
- [ ] `DetailTabs` — built in Module 1 Phase B, per that module's `design.md` §1
- [ ] `BranchPicker` — built in Module 1 Phase B, generalize its pattern (not necessarily its code) for Module 4's driver picker
- [ ] Bulk-select table — built in Module 8 Phase B
- [ ] Multi-step form — built in Module 4 Phase B
- [ ] KPI-card/top-table pattern — built in Module 4 Phase D, reused as-is (not rebuilt) by Modules 6, 8, 13

**Phase B — Consolidate once 2–3 modules have each pattern in place**
- [ ] Do a pass ensuring every module reusing a primitive is actually importing the shared component, not a copy-pasted variant — this is the point where scope creep across a multi-developer program is easiest to catch
- [ ] Document each shared primitive's contract in one place (a `src/components/README.md` or similar) so a new module's `design.md` §6 ("Reused patterns") has something concrete to cite

**Phase C — Ongoing discipline**
- [ ] Every module's `design.md` §6 must name which shared primitives it reuses before a PR touching a new screen is approved — this is a review-checklist item, not a one-time task

## Acceptance criteria
- [ ] No second, independently-built tabbed-detail-page implementation exists anywhere in the codebase after Module 4 ships
- [ ] Every module's insights page (once built) visibly shares the same KPI-card component, not a lookalike
