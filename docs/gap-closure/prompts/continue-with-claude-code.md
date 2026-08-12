# Prompt: continue gap-closure with Claude Code (local, full repo access)

Paste this into Claude Code, run from the `freightbase-frontend` repo root (it also needs sibling access to `freightbase-backend` and, read-only, `thosmamis_frontend` — adjust paths below if your local checkout differs).

---

You're continuing the Freightbase gap-closure program — the frontend rebuild of Thosmamis (`../../Thosma/Projects/Thosmamis/Frontend/thosmamis_frontend`, reference-only, never edit it) against Freightbase's real backend (`../freightbase-backend`, Django). The planning docs live in `docs/gap-closure/` in this repo. Before touching any code, invoke the `gap-closure-module-workflow` skill if it's available to you — it governs exactly this kind of continuation (phase gates, commit-and-advance, re-verification discipline). If it's not available, follow `docs/gap-closure/RULES.md` directly, especially §1 (re-verify live code before trusting a doc's stated status — Module 8's docs were themselves found stale mid-session once already) and §6 (update each module's own `.md` doc as you go, don't batch it at the end).

**Why this session exists:** a prior Cowork session built out Module 8 (Cash Management) — table, approve/reject/pay/bulk-pay/cancel, and a rebuilt create-request form (request-type picker, clearance-file/trip/vehicle linking via a new `SearchableSelect` combobox, currency field, document attachment) — comparing it field-by-field against Thosmamis's `CreateRequest.tsx`. That comparison surfaced a pattern worth generalizing: **several other modules likely have the same kind of gap** — forms that are a thin subset of what Thosmamis actually collects, missing linked-record pickers, missing validation, or missing whole sub-components — because earlier passes on this program prioritized getting *a* screen working over verifying it was complete. That Cowork sandbox also couldn't run `npm run build`, `npm run dev`, or the Django server (no Docker, SWC crashes on its native binary), so **nothing in Module 8 has been visually or functionally verified live** — only type-checked.

## What to do, in order

**1. Get the environment running and verify what's already there.**
Run both servers locally (`freightbase-backend`: `.venv` + `manage.py runserver 8010`, tenant-subdomain routing — see that repo's own docs if unsure; `freightbase-frontend`: `npm run dev`). Click through Module 8's Cash Management screens as each of owner/hod/finance/plain-staff: create a request of each type (office/clearance/transportation), approve, pay (including an intentionally-too-small branch balance to see the insufficient-funds path), bulk-pay, cancel. Fix anything that's actually broken (this is Module 8's own Phase F, already scoped in `docs/gap-closure/modules/08-cash-management.md`) before moving on — don't let a second module build on top of an unverified first one.

**2. Audit every other module's forms/screens against Thosmamis, the same way Module 8's create-request was just audited.**
For each module in `docs/gap-closure/modules/` (01 through 13), for every create/edit screen Freightbase has:
- Open the equivalent Thosmamis page/component (`thosmamis_frontend/src/pages/...`, `src/components/...`) and list every field, picker, validation rule, and sub-component it has.
- Open Freightbase's actual current form and the backend serializer it posts to (`freightbase-backend/apps/<app>/serializers/*.py` — read the serializer, not just the model, since that's what's actually writable).
- Classify each gap: (a) backend already supports the field/relation but the frontend form doesn't expose it — build it; (b) backend has no equivalent field — note it as a backend gap in that module's doc, don't fabricate a field the API will reject; (c) Thosmamis has a component pattern (multi-step form, searchable linked-record picker, document attach, bulk actions, insights/KPI page) Freightbase hasn't built yet for that module — build it, reusing what already exists first.
- Update that module's own `.md` doc's gap table and status as you find and fix things (RULES.md §6).

**3. Reuse before you build.**
Check `docs/gap-closure/cross-cutting/02-design-system-consistency.md` before adding any new UI primitive — it tracks what already exists app-wide (`Button`, `Card`, `Badge`, `Field`/`Select`/`TextArea` with `error`/`hint`, `Modal` with `size`/`icon`/`subtitle`, `RowActionButton`, `Avatar`, `Tag`, `SummaryItem`, `BranchPicker`, `SearchableSelect`, `DetailTabs`, `DocumentsPanel`) and what's still module-local pending extraction (bulk-select table, multi-step form, KPI/top-table pattern). If two modules need the same new pattern, extract it into a shared component and update that doc, don't let a third slightly-different copy appear.

**4. Design/interface pass alongside the field audit, not as a separate pass.**
Freightbase's current visual language (semantic success/warning/error tokens, `card-elevated`, the brand/navy/accent palette in `globals.css`) was set up during Module 8's work — carry it forward consistently as you touch each module's screens rather than leaving older modules on the pre-redesign look. Where a module's table/detail page still uses ad-hoc markup instead of the shared primitives, migrate it.

**5. Test the APIs for real, not just `tsc`.**
`npx tsc --noEmit` catches type mismatches but not runtime behavior — actually exercise each endpoint you touch (through the UI, or `curl`/httpie against the tenant subdomain with a real bearer token) and check the backend's test suite (`freightbase-backend`, likely pytest — check for a `tests/` layout per app) for coverage of what you're changing; add tests where a real gap in coverage blocks trusting a fix.

**6. Commit as you go.**
Commit after each phase gate clears (small, reviewable commits per module/phase, not one giant diff at the end) so a mid-stream interruption doesn't lose verified work. If you started from Module 8's Cowork-session commit and it wasn't committed yet (check `git status` — a prior session left it uncommitted, blocked on `.git/*.lock` files that a fresh local session shouldn't have), commit that first before starting anything new.

## Guardrails
- Don't invent backend fields/endpoints that don't exist — if Thosmamis has a field Freightbase's serializer doesn't, that's a backend-gap note, not a frontend workaround.
- Don't mark a module 🟢 in `README.md` until it's actually been clicked through live, per its own doc's verification section.
- Re-verify a module's documented status against live backend source before trusting it — several of this program's docs have been found stale mid-session already.
