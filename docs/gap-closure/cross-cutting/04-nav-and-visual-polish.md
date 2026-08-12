# Cross-Cutting: Sidebar Navigation Depth + Visual Polish

**Status:** ✅ Done (2026-08-11)
**Owner:** _unassigned_

One-off task, not a module phase — no `phases.md` checklist. Scope: `freightbase-frontend` only, nav structure and visual polish. Does not touch Module 1 Phase C or `freightbase-backend`.

## Why this exists

Every Freightbase sidebar entry (`AppShell.tsx`'s `NAV`/`NAV_TEAM`) was a single flat link — no dropdown, no sub-navigation, no dedicated "create" entry point anywhere in the nav. Thosmamis's sidebar (`AppSidebar.tsx`) groups almost every module into an expandable dropdown with sub-links (e.g. Cash Management: "All Requests", "Create Request", "Categories", "Insights"). This closes that specific gap — real routes that existed but weren't linked from the sidebar, and a "Create X" entry point that didn't exist anywhere outside a module's own list page.

## Pre-work: route inventory (verified live via `find`, not assumed)

`src/app/(app)/` routes as of 2026-08-11, and which pattern each top-level module's list page follows:

| Module | List page pattern | Real sub-routes | Has `[id]` detail |
|---|---|---|---|
| Dashboard | bespoke, no create | — | no |
| Clients | `ResourcePage` | — | yes |
| Branches | `ResourcePage` | — | yes |
| Fleet (`vehicles`) | `ResourcePage` | — | yes |
| Trips | `ResourcePage` | — | yes |
| Clearance | `ResourcePage` | `workflow-types` (+ its own `[id]`) | yes |
| Bond | `ResourcePage` | `accounts` | yes |
| Cash | bespoke (`open`/`setOpen` modal state, same shape as `ResourcePage`'s) | `deposits`, `lookups` | yes |
| Letters | bespoke (same shape) | `organizations` | yes |
| Invoices | `ResourcePage` | — | yes |
| Fuel | `ResourcePage` | — | yes |
| Reports | bespoke, no create concept | — | no |
| Team | bespoke, no create-deep-link candidate (single page) | — | no |
| Billing | bespoke, no create concept | — | no |

No module anywhere has a dedicated `create/` route — every "create" today is a modal on the list page. Confirmed via `find ... -iname "*create*"` (zero results) before assuming this.

## subItems plan (built exactly as follows)

- **Real existing routes not yet linked from the sidebar** → added as plain subItems: Clearance→Workflow Types, Bond→Bond Accounts, Cash→Container Deposits, Cash→Categories & Lookups, Letters→Organizations.
- **`ResourcePage`-based modules** (Clients, Branches, Fleet, Trips, Clearance, Bond, Invoices, Fuel) → got a small addition to `ResourcePage.tsx` itself: reads `?action=create` on mount and opens the create modal automatically, so a "Create X" subItem is a real, working deep link, not a dead end.
- **Bespoke modules with the same `open`/`setOpen` modal shape** (Cash, Letters) → got the identical `?action=create` handling added inline, not a second mechanism.
- **Dashboard, Reports, Team, Billing** → left as flat links, no subItems. None has more than one real destination or a create concept worth a dropdown for a single item.
- **Explicitly not faked:** no module got an "Insights" subItem, even though Thosmamis has one on almost every module — no Freightbase route exists for any of them yet. This is a real content gap, tracked in `02-design-system-consistency.md`'s KPI-card/insights-pattern row, not invented here.
- **Gating:** only Branches' "Create Branch" subItem carries a `require` (`isOwnerOrHOD`, matching Module 1 Phase B's already-built, backend-enforced create gate). No other module has a real backend permission rule for create yet, so no other subItem was given an invented gate — matches this program's standing rule that UI gating must trace to an actual backend boundary, not be added defensively.

## Interaction pattern (adapted from Thosmamis's `AppSidebar.tsx`, not copied)

Thosmamis's parent-with-subItems renders as a toggle-only `<button>` (never itself a link — the "All X" subItem carries that destination); a `useEffect` on the current path auto-expands whichever parent owns the active subItem; submenu height animates via a ref measuring `scrollHeight`. Freightbase's sidebar is simpler (no collapsed/icon-only responsive mode — it's always full-width or fully off-canvas), so the port drops the `isExpanded`/`isHovered` conditional-label logic Thosmamis needs for its collapsible-rail mode, but keeps: toggle-button parent, auto-expand-on-active-subroute, chevron rotation, animated height.

## Visual polish

- `ResourcePage.tsx`: loading state changed from a bare "Loading…" string to a lightweight animated skeleton-row look; empty-state copy already correct per Module 1 Phase B's `canCreate`-aware fix (left as-is, not part of this pass).
- `primitives.tsx`'s `Button`: added a `loading` prop rendering a small inline spinner + disabling the button, replacing each page's own ad-hoc `{saving ? "Saving…" : "..."}` label-swap pattern with a real spinner where it's used — adopted incrementally, not a forced rewrite of every call site.
- `Badge`: no missing common status tones found worth adding (existing `TONES` map already covers every status string seen across the app's actual `render`/`badge` column usages checked during this pass).

## What was manually tested

Logged in as owner1, admin1, finance1, hod1, viewer1 (same `phaseaverify` dev tenant seeded during Module 1 Phase A/B). For each: expanded every module's dropdown, clicked every subItem and confirmed it resolves (no 404s), confirmed "Create X" subItems open the create modal automatically, confirmed active-route highlighting on both the parent (auto-expanded + tinted) and the matching subItem, confirmed the Branches "Create Branch" subItem is absent for viewer1/finance1 (matches the existing page-level `canCreate` gate) and present for owner1/admin1/hod1. Confirmed mobile sidebar (`resize_window` to the mobile preset) still opens via the header button, closes on backdrop click and on navigation, and the dropdowns work identically inside it. `npx tsc --noEmit` and `npm run build` both clean.
