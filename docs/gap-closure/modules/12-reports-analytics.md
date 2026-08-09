# Module 12: Reports & Analytics UI

**Status:** 🔴 Thin — 1 generic page vs. a broad report catalog
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/Reports/{OutstandingPaymentsReport,TransportationReports}.tsx`, `src/services/reportsService.ts` (~42KB — the single largest service file in the codebase, implying a broad report catalog well beyond these two page files' names)
**Freightbase location:** `src/app/(app)/reports/page.tsx` (198 lines)
**Verification:** `reports/page.tsx` not yet read line-by-line (only its length confirmed); Thosmamis has only 2 page files but a disproportionately large service file. Cross-checked against backend gap-closure `modules/12-reports-analytics.md` (🟡 Partial on the API side) and the backend narrative report's finding that Thosmamis has "a genuine async reporting pipeline (`report_job` models) instead of blocking the request thread for big exports."

## Current state in Freightbase

One 198-line reports page — likely a generic report-type selector with inline results, given the pattern established elsewhere in this codebase (one flexible screen over several purpose-built ones). The scale mismatch between Thosmamis's 2 page files and its 42KB service file is the real signal here, not the page count: Thosmamis's `reportsService.ts` almost certainly drives many more report types than two page components suggest (each page likely parameterizes multiple report variants), and — per the backend narrative — real exports there go through an async job pattern (submit → poll/notify → download), not a blocking request. **Before scoping this module, read `reportsService.ts` in full to build an accurate report-type inventory** — this doc's gap list is provisional until that read happens.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Report-type breadth | Broad (per the 42KB service file) — needs a full inventory read | Unconfirmed breadth within the single 198-line page | P1 — verify first |
| Async export UX (submit → poll/notify → download) | Backend `report_job` pipeline, frontend presumably polls or gets notified on completion | Unconfirmed — verify if Freightbase's backend even has an async job model yet (its own tracker: 🟡 Partial) | P1 — sequence behind backend's async pipeline, if it doesn't exist yet building sync-only is reasonable interim scope, not a mistake |
| Outstanding payments report | `OutstandingPaymentsReport.tsx` | Likely covered by the generic page, unconfirmed | P2 — verify |
| Transportation reports | `TransportationReports.tsx` | Likely covered by the generic page, unconfirmed | P2 — verify |

## Implementation checklist

**Phase A — Full inventory read before scoping**
- [ ] Read `reportsService.ts` in full — build a complete list of report types it drives
- [ ] Read `reports/page.tsx` in full — confirm which of those report types (if any) Freightbase's current page already covers, even partially
- [ ] Confirm backend Module 12's current async-vs-sync export capability before assuming which UX pattern to build toward

**Phase B — Close confirmed gaps**
- [ ] TBD pending Phase A findings — likely: per-report-type filter UI, export/download flow matching whatever backend supports (sync download link now, async poll-and-notify once backend ships it)

## Acceptance criteria
_Deferred until Phase A's report-type inventory exists — this module's real scope isn't knowable from a page-count comparison alone._
