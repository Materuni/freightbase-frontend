# <Module Name> — Design

> Template. Written for the developer about to write the code. See `modules/01-accounts-branches/design.md` for a worked example.

## 1. Screen-by-screen breakdown

<For every screen: purpose, which Thosmamis screen(s) it's based on (name the file), what's the same, what's deliberately different (e.g. simplified for launch scope).>

### <Screen name>
- **Thosmamis reference:** `src/pages/<...>.tsx`
- **Route:** `/app/(app)/<...>/page.tsx`
- **Purpose:**
- **Key components used/new:**
- **Loading / empty / error states:**

## 2. Component contracts

<For any new shared component this module introduces (not a one-off page component) — props, state shape, what it emits. Mirror the level of detail `ResourcePage.tsx`'s own prop interface gives.>

```ts
interface <ComponentName>Props {
  // ...
}
```

## 3. Form validation & business rules

<Every validation rule that isn't obvious from the field list alone — required combinations, cross-field rules, currency/amount formatting, what the backend rejects and how that error surfaces in the UI. If ported from a Thosmamis screen, cite the source file.>

## 4. Permission matrix

| Action | Owner/Admin | <role> | <role> | Other tenant |
|---|---|---|---|---|
| <action, e.g. "See Approve button"> | ✅ | ✅ | ❌ (not rendered) | ❌ (route redirects) |

Remember: this table describes **UI** gating. The backend enforces the real boundary — cite the backend permission class each row maps to.

## 5. Edge cases & error handling

<What happens on a slow network, a 403 from an action whose button shouldn't have been visible (defense in depth), a stale list after another user's concurrent edit, a form re-submit on double-click, empty states for a brand-new tenant with no data yet.>

## 6. Reused patterns

<Note explicitly where this screen should reuse a shared component/hook rather than reinventing it — e.g. "use the branch picker from Module 1, don't build a second one." This is how UI consistency stays intact across a program built module by module.>
