# Template — flat-file module, scaffold + implement

> Reusable pattern for `other-modules/` prompts. Copy and fill in bracketed values for a module still in single-flat-file form.

---

# Claude Code task: Module [N] — [Module Name] — Scaffold + implement

You're implementing a phase of the Freightbase **frontend** gap-closure program: bringing `freightbase-frontend` to feature parity with `thosmamis_frontend`. This repo is `freightbase-frontend`. All governance lives in `docs/gap-closure/RULES.md` — **read it in full before doing anything else if you haven't already this session.**

## Your assignment

- Module: [N — Module Name], currently a flat file at `docs/gap-closure/modules/[NN-slug].md`
- This module hasn't been scaffolded into the six-file structure yet — that's step one, per `RULES.md` §2

## Step 1 — Re-verify the flat file's claims (RULES.md §1)

Before scaffolding, don't trust the flat file's gap list at face value:
- `git log` in both frontends' relevant directories since the flat file's stated verification date
- Spot-check 2–3 of its specific claims against the actual current code
- **Open the corresponding backend module's own `phases.md`/`memory.md`** (not just its `README.md` tracker cell) — several flat files in this program explicitly flag their gap lists as provisional pending a backend API that may not exist yet; confirm current backend state before scaffolding a spec around it

## Step 2 — Scaffold into the six-file structure

Using `docs/gap-closure/_templates/*.md` as the shape and `docs/gap-closure/modules/01-accounts-branches/` as the depth/tone reference:
- Create `docs/gap-closure/modules/[NN-slug]/{prd,architecture,design,phases,rules,memory}.md`
- Carry forward everything the flat file already established (gap list, screen-by-screen notes), correcting anything Step 1 found stale
- Write `memory.md`'s first entry documenting the scaffold + re-verification pass itself

## Step 3 — Implement

Work the resulting `phases.md` top to bottom, same process as `_template.md` describes: environment setup (confirm the backend API is reachable first), implementation reusing existing shared primitives, tests or a documented manual pass, the phase-completion gate in `RULES.md` §3.

## Commit policy

Commit locally with clear, incremental messages. **Do not run `git push`. Do not open a pull request. Do not merge to `main`.** Branch: `git checkout -b module/[NN-slug]/scaffold-and-phase-a`.

## When you're done

Summarize: what the re-verification pass found (and corrected, if anything), what got scaffolded, what got implemented, what tests/manual checks ran, and anything needing a human decision — including if the module turned out to be blocked on a backend API that isn't ready, in which case stop after scaffolding and report that clearly rather than building against something that doesn't exist.
