# Freightbase Frontend Gap-Closure Program

**Purpose.** This is the frontend counterpart to the backend gap-closure program at `freightbase-backend/docs/gap-closure/`. Thosmamis's frontend (`thosmamis_frontend`, a TailAdmin-based React/Vite SPA) is the proven UI already running Thosma Logistics (Thosma is the client; Freightbase/Shehena is Muniko's own independent venture, not Kezmak's) — every screen, workflow, and permission rule in it earns money today. Freightbase's frontend (`freightbase-frontend`, a Next.js app) has the right architectural shape for a SaaS product (tenant subdomain routing, workspace switcher, self-serve billing) but is, screen for screen, far thinner than Thosmamis. This folder is the working plan to close that gap, structured the same way as the backend program: per-module docs, a phased checklist, tenant-configuration decisions, and acceptance criteria that get checked off as work lands.

**Workflow rules live in `RULES.md` — read it before starting any module.** It mirrors `freightbase-backend/docs/gap-closure/RULES.md` almost exactly, with one frontend-specific addition: **before building a screen, check what the backend endpoint it depends on actually returns today** — the backend program is being built in parallel by a different track, and a frontend page for a feature whose API isn't there yet is dead work. Cross-repo dependency checks aren't optional here the way they might be on a single-repo project.

Reference material: `Thosmamis_to_Freightbase_Frontend_Analysis.docx` and `Freightbase_Frontend_Parity_Gap_Report.docx` in the `Logistics` project root are the narrative reports this plan was built from — read those first for the "why," this folder is the actionable "what, in what order."

## Key cross-module findings from the audit

- **A role/permission-aware UI layer is the universal blocker, same as the backend.** Every page in Freightbase's frontend renders and every nav item shows to every authenticated user regardless of role — there is no equivalent of Thosmamis's `usePermissions` hook, `PermissionStore` (Zustand), or `PermissionGuard` component, which gate entire routes and individual buttons on `MD`/`HOD`/`Accountant`/`Transportation Manager`-style roles. The good news: the backend already shipped the data this needs. Backend Module 1 Phase A (role-permission layer) and Phase B (Branch + `accessible-branches`) are both marked complete as of 2026-08-09 — `Membership.role` and `Membership.archetype` (`hod`/`finance`/`none`) are live API fields today via `/api/v1/auth/team/`. Frontend Module 1 Phase A can build the real thing against real data, not a stub, starting now.
- **One generic component (`ResourcePage.tsx`) is standing in for eleven modules' worth of purpose-built screens.** It's a genuinely good, reusable list+create+row-action pattern (search, quick filters, inline analytics slot, generic form modal) and should stay the default for simple CRUD resources. But it structurally cannot express what Thosmamis's richer pages do: multi-step wizards (`CreateRequestBulk`, `CreateTrip`), bulk selection + bulk actions (`BulkPaymentModal`, `BulkUserUpdates`), tabbed detail views with sub-resource panels (`BranchDetails`, `TripDetails`), an insights/analytics sub-page per module (`*Insights.tsx` — six of them in Thosmamis), or drag-and-drop/calendar views. Closing the gap module by module will keep re-hitting this ceiling. **Build the next tier of shared primitives once (detail-page shell with tabs, bulk-select table, multi-step form), reused across modules** — the same "build shared infrastructure before module-by-module work" lesson as the backend's role-permission layer, just for UI instead of API.
- **Every Freightbase detail page hand-aggregates related records with 3–4 separate API calls instead of one aggregation endpoint.** `ClientDetail` fetches the client, then trips, then invoices, then clearance files, separately, client-side. This is the exact same gap as backend Module 2's missing `ClientOverviewView`/Client 360 endpoint, seen from the other side — closing backend Module 2's aggregation endpoint and rebuilding this frontend page against it in the same phase avoids building (and then re-building) a worse version twice.
- **Testing is a bigger blind spot on the frontend than the backend.** The backend at least has Thosmamis's own test files to port from module by module. Neither frontend codebase has a single test file, no Jest/Vitest/Playwright/Testing-Library dependency exists in either `package.json`, and CI (`ci-cd.yml`) only runs `tsc --noEmit` + `next build` — a type-check and a successful build, not a behavior check. There is no frontend reference test suite to draw from at all; this has to be built from zero on both the harness and the test-writing side. See `cross-cutting/01-testing-quality.md`.
- **Not every Thosmamis screen is worth porting.** Thosmamis's frontend is a general-purpose "TailAdmin" admin template with the logistics business bolted on — `Chat`, `Email`, `Task`(Kanban), `Ecommerce`, `Ai` (text/image/video generators), `Support` (ticketing), `Charts`/`UiElements` demo pages, and the alternate `Ecommerce`/`Crm`/`Marketing`/`Saas`/`Stocks` dashboards are all unused template boilerplate, not real business features — several are already commented out of Thosmamis's own `App.tsx` routing. Don't port these; flag them explicitly as out-of-scope in each relevant module doc so nobody spends a day rebuilding a chat UI nobody asked for.
- **Neither codebase uses a data-fetching or form library.** Thosmamis hand-rolls fetch/loading/error state per page (`axios` + local `useState`/`useEffect`), and Freightbase does the same, just via a shared 17-line `useList` hook. Neither has React Query/SWR or `react-hook-form`/Zod. This isn't a Freightbase-behind-Thosmamis gap — it's a shared weakness worth fixing once, during the port, rather than perpetuating a third time. See `cross-cutting/03-data-layer-realtime.md`.

---

## Document structure: mirrors the backend program

Module **1 (Accounts, Branches & Team/Role UI)** is converted to the full six-file structure — `prd.md`, `architecture.md`, `design.md`, `phases.md`, `rules.md`, `memory.md` — in `modules/01-accounts-branches/`. It's the single worked example, for the same reason the backend picked it first: every other module's frontend work (branch pickers, role-gated buttons, a real team/user management screen) is blocked on it. Unlike the backend track (two developers, two worked examples), the frontend track starts with one developer, so one fully-scaffolded module is the realistic starting point — scaffold the next one (Cash Management is the natural second pick, mirroring the backend's own sequencing) once Module 1 clears its phase gate.

The remaining modules are flat files (`modules/NN-name.md`) pending just-in-time scaffolding, except Module 5 which was scaffolded for this pass — don't start implementation code against a flat file without scaffolding and re-verifying it first.

**Verification note.** Findings in this folder come from a direct read of both frontends' routing (`App.tsx` in Thosmamis, the `app/(app)/` route tree in Freightbase), every `pages/` and `app/(app)/` file's line count and imports, the shared component/service layers (`ResourcePage.tsx`, `useList.ts`, `lib/api.ts`, `lib/auth.ts` in Freightbase; `hooks/usePermissions.ts`, `contexts/PermissionStore.ts`, `services/*.ts` in Thosmamis), and spot-checks of representative pages per module (list, detail, and the richest action flow — e.g. Cash's approve/reject/record-payment modal). Last verified against live code: **2026-08-09**.

## How to use this folder

1. Pick a module (respect the phase order below — Module 1 first, then closest-to-parity modules, to validate the pattern before the big lifts).
2. If it's Module 1, open `modules/01-accounts-branches/` and start with `phases.md`. Otherwise, scaffold the flat file into the six-file structure first (`_templates/` + `RULES.md` §2) before writing code.
3. Before touching code: run the pre-implementation re-verification pass (`RULES.md` §1) — **including checking the corresponding backend module's current status**, not just this doc's own last-verified date. A frontend phase that assumes a backend endpoint exists needs that checked, not assumed.
4. Branch: `git checkout -b module/<module-name>/<short-task>` (e.g. `module/cash-management/bulk-payment-ui`).
5. Work top to bottom in `phases.md`: shared primitives (if this phase needs a new one) → data layer (types, API calls) → screen(s) → permission gating → tests. Don't skip tests — see `cross-cutting/01-testing-quality.md`.
6. Clear the phase-completion gate in `RULES.md` §3 before starting the next phase.
7. Open a PR against `main`, referencing the module doc section completed. Tag the backend developer as reviewer if the phase depends on an endpoint that changed shape since this doc was written.
8. If working alongside the backend track: claim a module by name in the "Owner" column below; note in `memory.md` which backend module/phase this frontend work depends on, so a status check there is fast next time.

**Branch/PR conventions** — same as backend: `module/<module>/<task-slug>` branches, `<module>: <what changed>` commit style, every PR that adds a screen touches: types/API call → screen → permission gate → nav entry (if new) → test → module doc checkbox.

**Folder reference**
- `RULES.md` — workflow rulebook (re-verification, required files, phase gate, testing requirements, status-update protocol)
- `_templates/` — six blank per-module file templates
- `modules/01-accounts-branches/` — the worked example, fully built out
- `modules/NN-name.md` — the remaining 12 modules, condensed format pending scaffolding
- `cross-cutting/` — testing/quality, design-system/shared-primitives consistency, data-fetching & real-time layer

---

## Master tracker

| # | Module | Status | Owner | Doc |
|---|---|---|---|---|
| 1 | Accounts, Branches & Team/Role UI | 🟡 Phases A–B done (2026-08-11) — permission hook, nav filtering, branch list/detail/picker/deposit-transfer; Phases C–E remain, backend now complete through Phase E | _unassigned_ | [modules/01-accounts-branches/](modules/01-accounts-branches/phases.md) |
| 2 | Directory (Clients) UI | 🟡 Partial, thin | _unassigned_ | [modules/02-directory-clients.md](modules/02-directory-clients.md) |
| 3 | Operations (Clearance) UI | 🟡 Partial, thin | _unassigned_ | [modules/03-operations-clearance.md](modules/03-operations-clearance.md) |
| 4 | Fleet (Transportation) UI | 🔴 Thin — 1/19 Thosmamis screens ported | _unassigned_ | [modules/04-fleet-transportation.md](modules/04-fleet-transportation.md) |
| 5 | Finance (Payroll) UI | 🟢 Phases A–B done (2026-08-20) — salaries, projected EOM, loans/fines/advances/profiles, account self-service; leave-request UI and invoice aging remain out | _unassigned_ | [modules/05-finance-payroll/](modules/05-finance-payroll/phases.md) |
| 6 | Fuel Management UI | 🔴 Thin — 1/10 Thosmamis screens ported | _unassigned_ | [modules/06-fuel-management.md](modules/06-fuel-management.md) |
| 7 | Bond UI | 🟡 Partial, thin | _unassigned_ | [modules/07-bond.md](modules/07-bond.md) |
| 8 | Cash Management UI | 🟡 Redesigned (2026-08-12) — bulk-pay, level-aware approve/reject, pay w/ live affordability check, cancel-payment all built against the real backend API; insights dashboard still missing; **not yet verified in a live browser** (sandbox couldn't run `next build`) | _unassigned_ | [modules/08-cash-management.md](modules/08-cash-management.md) |
| 9 | Letters UI | 🟡 Partial, closest to parity | _unassigned_ | [modules/09-letters.md](modules/09-letters.md) |
| 10 | Notifications UI | 🔴 Dropdown only, no inbox/preferences page | _unassigned_ | [modules/10-notifications.md](modules/10-notifications.md) |
| 11 | Documents UI | 🟡 Partial — upload/list panel only | _unassigned_ | [modules/11-documents.md](modules/11-documents.md) |
| 12 | Reports & Analytics UI | 🔴 Thin — 1/2 report types, no export UI depth | _unassigned_ | [modules/12-reports-analytics.md](modules/12-reports-analytics.md) |
| 13 | Inventory (Tires) UI | 🔴 Not started | _unassigned_ | [modules/13-inventory.md](modules/13-inventory.md) |

**Status key:** 🟢 Near-complete (parity check only) · 🟡 Partial (core gaps to close) · 🔴 Not started / thin (net-new build)

**Cross-cutting workstreams:**

| Workstream | Status | Owner | Doc |
|---|---|---|---|
| Testing & quality | 🔴 Critical gap — zero tests, zero test tooling in either frontend | _unassigned_ | [cross-cutting/01-testing-quality.md](cross-cutting/01-testing-quality.md) |
| Design-system & shared-primitives consistency | 🟡 Foundational gap | _unassigned_ | [cross-cutting/02-design-system-consistency.md](cross-cutting/02-design-system-consistency.md) |
| Data-fetching & real-time layer | 🔴 Not started | _unassigned_ | [cross-cutting/03-data-layer-realtime.md](cross-cutting/03-data-layer-realtime.md) |

---

## Suggested phasing

**Phase 0 — Foundation (do first):** Module 1 Phase A (role-aware nav/route guards, built against the already-live backend role/archetype API) and Phase B (branch picker + branches screens, built against the already-live backend Branch API). Testing harness setup (`cross-cutting/01`) should start in parallel — every phase after this one should ship with tests, and the harness needs to exist before that's possible.

**Phase 1 — Fast wins, validates the pattern:** Letters and Bond (closest to parity), then Cash Management's remaining gaps (bulk payment, categories admin, insights) once Module 1's role gating exists to gate the approval actions correctly. This mirrors the backend's own Phase 1 sequencing closely — the two tracks should stay in step here.

**Phase 2 — Core operational parity:** Directory (Clients) — including the Client 360 page, sequenced against backend Module 2's aggregation endpoint — Operations (Clearance), Fleet (Transportation), Fuel Management, Documents, Reports & Analytics. Notifications' dedicated inbox/preferences page belongs here too; the dropdown is a stopgap, not the real feature.

**Phase 3 — The two big lifts:** Finance/Payroll UI is done through salaries/EOM/loans/profiles (2026-08-20); Inventory UI still needs its backend counterpart. Use this time to firm up shared primitives so Inventory lands faster once its API exists.

**Ongoing:** Keep this program's phase order loosely synced with the backend tracker's — a frontend phase for a module whose backend phase hasn't landed is either dead work or has to fake its data layer, neither of which is worth it. Check `../../../Backend/freightbase-backend/docs/gap-closure/README.md`'s master tracker before starting each phase.
