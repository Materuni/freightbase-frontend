# <Module Name> — Architecture

> Template. See `RULES.md` §4 for the data-flow documentation requirement, and `modules/01-accounts-branches/architecture.md` for a worked example.

## 1. System context

<Where this module's screens sit in the app. What nav entries route here, what other modules' screens link into this one (and vice versa).>

| Relationship | Module | Nature |
|---|---|---|
| Blocked by | <Module N, frontend or backend> | <e.g. "needs backend Branch API to exist to populate the branch picker"> |
| Blocks | <Module N> | <e.g. "Cash Management's request form needs this module's branch picker component"> |
| Reads from (API) | <backend module> | <which endpoints> |
| Shared components used | <component> | <from where, e.g. "ResourcePage.tsx, reused as-is for the simple list screens"> |

## 2. Route tree

<The actual Next.js route segments this module owns, and which are new vs. existing.>

| Route | Purpose | Status |
|---|---|---|
| `/app/(app)/<segment>/page.tsx` | <list/detail/etc> | <new/existing/needs rework> |

## 3. Data flow maps

<One block per significant screen/interaction, using the exact template from RULES.md §4. Grows over the module's life — don't just write it once at the start.>

### <Screen/interaction name>
- **Source**:
- **Reads from**:
- **Writes to**:
- **State affected**:
- **Permission gate**:

## 4. Multi-tenancy & permission considerations

<Anything beyond the default (subdomain routing + JWT already scope every request to the tenant). E.g. "this screen shows data from another module — confirm its query params can't be manipulated to reach across a boundary the backend doesn't already enforce.">

## 5. Known decisions & trade-offs

<Anything decided during design a future reader would otherwise reverse-engineer — e.g. "used the generic ResourcePage for X despite Y limitation because Z; revisit when the shared detail-tab shell exists.">
