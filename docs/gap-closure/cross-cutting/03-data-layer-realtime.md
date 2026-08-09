# Cross-Cutting: Data-Fetching & Real-Time Layer

**Status:** 🔴 Not started
**Owner:** _unassigned_

## Why this is worth doing once, now, rather than deferring

This is not a Freightbase-behind-Thosmamis gap — neither codebase uses a data-fetching library (React Query/SWR) or a form library (`react-hook-form`/Zod/Formik). Thosmamis hand-rolls loading/error/refetch state per page via `axios` + local `useState`/`useEffect`; Freightbase does the same through a shared 17-line `useList.ts` hook, which is a smaller version of the identical pattern. Every module in this program is about to write more of exactly this hand-rolled code, multiplied across thirteen modules' worth of lists, forms, and detail pages. Adopting a real data layer now — while the surface area is still small — is meaningfully cheaper than migrating thirteen modules' worth of hand-rolled fetch logic later.

This finding also appears in `Thosmamis_to_Freightbase_Frontend_Analysis.docx` §3.3 as a concrete, non-parity gap (i.e., not "Freightbase is behind Thosmamis," but "both are behind where a codebase like this should be").

## Gap list

| Area | Current state (both frontends) | Needed |
|---|---|---|
| Data fetching / caching / refetch | Hand-rolled per hook/page (`useList.ts` in Freightbase) | React Query or SWR — automatic caching, refetch-on-focus, request dedup, optimistic updates for actions like approve/reject |
| Form state / validation | Native HTML `required` attributes + manual `useState` per field | `react-hook-form` + a schema validator (Zod) — reduces the boilerplate every module's forms are about to repeat, and gives consistent validation-error rendering |
| Real-time updates | Polling (Freightbase notification dropdown, 60s interval); Thosmamis has Channels/WebSockets per the backend narrative, but frontend transport specifics unconfirmed on either side pending Module 10's own investigation | Confirm what backend Module 10 actually supports (see `modules/10-notifications.md` Phase A) before choosing a frontend transport — don't default to WebSockets just because Thosmamis has them, the previous audit pass on that specific point was wrong once already (see backend README's note on Module 10) |

## Implementation checklist

**Phase A — Pick and adopt a data-fetching library (do this before Module 2 onward builds much more hand-rolled fetch logic)**
- [ ] Evaluate React Query vs. SWR against this app's actual needs (mutation-heavy — approve/reject/pay actions — favors React Query's mutation + cache-invalidation model)
- [ ] Migrate `useList.ts` and `ResourcePage.tsx` to the chosen library first — highest-leverage single change, since most modules consume `ResourcePage` directly
- [ ] Tests/manual pass: existing screens using `ResourcePage` behave identically after migration (no regression) before any new module builds on the new pattern

**Phase B — Pick and adopt a form library**
- [ ] Evaluate `react-hook-form` + Zod against the existing `Field`/`Select` primitives — aim to keep the visual components, replace only the state/validation plumbing
- [ ] Migrate `ResourcePage`'s generic form modal first, same reasoning as Phase A

**Phase C — Real-time transport (sequence behind Module 10's backend-capability confirmation)**
- [ ] Implement whatever transport backend Module 10 actually supports, confirmed not assumed
- [ ] Replace the 60s poll once real-time is live

## Acceptance criteria
- [ ] `ResourcePage.tsx` and its form modal run on the new data-fetching and form libraries with no behavior regression, verified before any new module's phase depends on the new pattern
- [ ] No module built after this workstream's Phase A completes hand-rolls its own fetch/loading/error state from scratch
