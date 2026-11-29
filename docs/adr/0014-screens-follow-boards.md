# 0014 Every screen starts from its board
Status: accepted · 2026-11-29 · Owner decision · PRD 4.5 · docs/agents/README.md

## Context
The built web app does not match the design boards. Differences were found only after the fact.

## Decision
1. Every screen task **starts from its board**. If there is no board, or the board is wrong or outdated, **the board is fixed
   first** (`docs/design/BOARD-UPDATES.md`).
2. The pull request **shows board against built**, at phone and desktop widths, using fictional data.
3. A screen is **not done** until it matches its board, or the difference is **recorded as an ADR**.
4. Screenshots are **not committed**. Those a pull request shows are attached to it; working screenshots stay git-ignored.

## What "matches" means [ASSUMPTION]
Same layout, hierarchy, components, wording and states at 390 and 1440 wide, using the design tokens. Differences forced by
real data (lengths, counts) are not differences. One ADR may record several differences for a screen group.

## Consequences
- Roadmap stage D audits and aligns the screens already built; every later screen item follows this rule.
- Boards that do not exist yet must be drawn before their screens are built.

## Open
- Which boards are authoritative. The owner names `Erase.me_Screens.html` and Figma boards; neither is in the repository.
  Until confirmed, `docs/design/source/` is treated as the source (docs/design/README.md).
