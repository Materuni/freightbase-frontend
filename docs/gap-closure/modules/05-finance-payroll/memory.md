# Module 5: Finance (Payroll) UI — Memory Log

> Dated, append-only running log. Newest entry at the top.

---

### 2026-08-20 — Re-verification + Phases A–B implementation

**Who/what:** agent session implementing the confirmed Phase D + UI plan.

**What was checked:**
- Frontend `AppShell.tsx` Finance Management: invoices only before this pass; no `/finance/salaries` routes in `src/app/(app)/`.
- Stale flat file `docs/gap-closure/modules/05-finance-payroll.md` still said backend "Not started" / "do not start frontend" — false against live backend Phases A–C (and D built in the same session).
- Backend live: `PayrollProfileViewSet`, `SalaryViewSet` actions `projected-eom`, `projected-eom/preview`, `generate-from-projected`, `bulk-export-txt`, `recalculate-deductions`, `mine`, `my-deduction-estimate`; Loan `mine` / `as-guarantor`; serializers `can_approve` / `can_pay` / `can_approve_at`.
- Confirmed `/auth/me/` payload has no user `id` (`build_me_payload` in `apps/accounts/serializers/profile.py`).
- Confirmed no frontend test harness (`package.json` scripts: `next lint` / `next build` only) — manual pass substitutes per RULES.md §5.

**What was found:**
Backend A–C already done; remaining work was Phase D (profiles, EOM, PDF, TXT) plus this UI. Deduction math on EOM is `Salary.calculate_deductions()`, not Thosmamis's EOM helper.

**Decisions made:**
- Cash list/modal pattern, not `ResourcePage`.
- Self-service `employee` via `resolveMyUserId(email)` against `/auth/team/`.
- Profile write gated with `isHeadOfFinance || isOwnerOrAdmin`, not `isFinance` (cashiers).
- TXT button `isFinance` only.
- Advances self-service client-filters the list (no `mine` endpoint).

**Manual verification pass (stopgap, no harness):**
- Type-check: `./node_modules/.bin/tsc --noEmit` — no errors in new finance/account files. Pre-existing errors remain in `team/page.tsx`, `CreateTripForm.tsx`, `fxRates.ts` (unrelated dirty trip/fleet work, not this pass).
- Permission fail-closed by construction: generate/TXT require `isFinance`; salary approve requires `can_approve`; loan level buttons require `can_approve_at[level]`; profile/fine write requires Head-of-Finance or Owner/Admin (not cashiers). Direct API calls remain backend-enforced.
- Backend Phase D tests: 19 passed; full `apps/finance/tests` 114 passed.
- Not a live-browser pass in this session (same limitation as Cash UI's 2026-08-12 note).

**Next steps / open questions:**
Leave-request UI, invoice aging, Client 360 payroll widgets remain out. Adding `id` to `/auth/me/` would simplify self-service create.

---
