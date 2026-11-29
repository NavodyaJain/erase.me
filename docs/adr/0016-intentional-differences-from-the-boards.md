# 0016 Intentional differences from the boards
Status: accepted · 2026-11-29 · Owner decision · ADR 0014 · `docs/audit/DESIGN-ALIGNMENT.md`

## Context
ADR 0014 says a screen is done when it matches its board, or the difference is recorded as an ADR. The design audit found
differences that have a product reason.

## Decision
These differences are kept. Row numbers are the audit's. "Board fix" means the board is the thing that is wrong, and is
changed in the pull request that fixes that screen group.

| Row | Screen | Kept | Why | Board fix |
| --- | --- | --- | --- | --- |
| G1.1 | Every signed-in screen | No app bar, as on the boards; **"Sign out" is on "Your data"**, in its header, at most two taps from any screen | No board has a place to sign out, and a bar for it cost about 100 pixels on every phone screen | No |
| G2.2 | Connect | **"Scan again"**, as a quiet link | Rescanning is a feature the board does not show | No |
| G2.3 | Connect | The connect button stays **after the consent panel**; the panel is shortened | Consent must be seen before Google's screen (PRD F1-AC2) | Yes (`fix/design-connect`) |
| G3.2 | Overview | **Four** compact figures, including Companies | PRD F3 asks for four | Yes (`fix/design-overview`) |
| G4.4 | Review and send | The **full draft** in each card, with tighter cards | The person approves the exact draft after seeing it (PRD F6) | No |
| G4.8 | Review and send | The approval bar is laid out as on the board and **keeps its meaning**: what approving does and when it unlocks | The words state the approval rule | No |
| G4.13 | Request page | The approve button stays **below the editor** | To, Subject and Body are seen before approving (PRD F6) | No |

## Not changed by this
Approval logic, safety rules and wording gates.
