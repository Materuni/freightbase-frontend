# <Module Name> — PRD

> Template. Delete this line and everything in angle brackets once filled in. See `RULES.md` §2 and `modules/01-accounts-branches/prd.md` for a worked example.

**Status:** <🔴 Not started / 🟡 Partial / 🟢 Near-complete / ✅ Complete>
**Last verified against live code:** <date> by <who/what>
**Depends on backend module:** <e.g. "Module 8 (Cash Management), currently 🟢 CRUD near-complete — check its `phases.md` before assuming the bulk-pay endpoint exists">

## 1. Why this module matters

<One or two paragraphs, in terms of who uses this screen and what they're trying to get done — a cashier processing payments, an HOD approving requests, a driver-facing coordinator planning a trip. Not "this module needs a CRUD UI for model X.">

## 2. Scope

**In scope for this round of work:**
- <bullet list, screen by screen>

**Explicitly out of scope (and why):**
- <e.g. "Chat/Kanban/Email — unused TailAdmin template boilerplate in Thosmamis, not a real business feature, don't port">

## 3. User stories

<From the perspective of the actual role that uses the screen.>

- As a <role>, I need to <action>, so that <business outcome>.

## 4. Acceptance criteria

- [ ] <criterion — testable and specific, e.g. "A user without the Finance archetype never sees the Approve button, and hitting the endpoint directly still gets a 403">

## 5. Dependencies

| Depends on | Why | Status |
|---|---|---|
| <Module N (frontend or backend — specify which)> | <reason> | <status> |

## 6. Success metrics

<How you'd know this actually worked after shipping — not "build passes" but e.g. "a cashier can complete a bulk payment run in under N clicks" or "zero permission-gate bug reports in the first two weeks.">
