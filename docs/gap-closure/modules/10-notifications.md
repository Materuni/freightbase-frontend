# Module 10: Notifications UI

**Status:** 🔴 Dropdown only — no dedicated inbox, no preferences, no real-time transport
**Owner:** _unassigned_
**Thosmamis reference:** `src/pages/Notifications/NotificationInbox.tsx`, `src/components/notifications/{NotificationDetailModal,NotificationPreferences}.tsx`, `src/contexts/NotificationContext.tsx`, `src/services/{notificationsService.ts,notificationSound.ts}`
**Freightbase location:** notification bell dropdown embedded directly in `src/components/AppShell.tsx` (lines ~88–113, ~198–236) — polls `GET /api/v1/notifications/` every 60 seconds via `setInterval`
**Verification:** `AppShell.tsx` read in full; Thosmamis notification files confirmed to exist by name, not yet read line-by-line. Cross-checked against backend gap-closure `modules/10-notifications.md`, whose own verification note (per the backend README) is one of the two places a second audit pass changed a finding — check that module's `memory.md` for the corrected real-time-transport recommendation before assuming Freightbase's backend supports websockets today.

## Current state in Freightbase

A working notification dropdown exists — list, unread count badge, mark-as-read, mark-all-read, click-through to the linked resource. This is more than "nothing," but it's a stopgap: 60-second polling instead of real-time push, no dedicated inbox page for browsing/searching notification history, no preferences screen (per-category opt-in/out), and no sound alert. Thosmamis has a full `NotificationContext` (implying real-time transport — websockets or SSE, matching the backend audit's finding that Thosmamis has "a working, real-time notification system (Channels/WebSockets)") plus a dedicated inbox page and a sound service.

**Do not build real-time push on the frontend before confirming what backend Module 10 actually supports** — per the note above, backend's own real-time-transport recommendation changed between its first and second audit pass; read its current `design.md`/`memory.md` before assuming websockets are the target, not just inheriting the assumption from Thosmamis.

## Gap list

| Item | Thosmamis has | Freightbase has | Priority |
|---|---|---|---|
| Real-time transport | Channels/WebSockets, per backend audit | 60s polling | P1 — blocked on confirming backend Module 10's actual (corrected) recommendation first |
| Dedicated inbox page | `NotificationInbox.tsx` — browse/search/filter history | Dropdown only, no history view beyond recent items | P1 |
| Preferences screen | `NotificationPreferences.tsx` — per-category opt-in/out | None | P2 |
| Sound alert | `notificationSound.ts` | None | P3 |
| Detail modal | `NotificationDetailModal.tsx` | Dropdown click-through only (no separate rich detail view) | P2 |

## Implementation checklist

**Phase A — Confirm backend's real-time recommendation, then decide polling-vs-push here**
- [ ] Read backend Module 10's current `design.md`/`memory.md` in full before scoping this phase — do not default to "port websockets because Thosmamis has them"
- [ ] If push is confirmed available: replace the 60s poll with the appropriate transport; if not, tighten the poll interval and note it as a known interim limitation in this module's `memory.md`

**Phase B — Dedicated inbox page**
- [ ] `/notifications` route — full history, search/filter by category and read state
- [ ] Tests/manual pass: mark-all-read from the inbox stays in sync with the dropdown's unread count

**Phase C — Preferences + polish**
- [ ] Preferences screen (per-category opt-in/out)
- [ ] Sound alert (respecting a mute preference — don't ship an alert sound with no way to turn it off)

## Acceptance criteria
- [ ] Notification delivery latency and mechanism match what backend Module 10 actually ships, not an assumption carried over from Thosmamis unchecked
- [ ] A user can browse and search their full notification history, not just the most recent items in the dropdown
