# Agent playbook

Each file here is a self-contained brief for one AI coding agent. Paste the relevant file, plus `docs/product/PRD.md` and `docs/architecture/TRD.md`, into the agent. Every agent also follows the shared rules below.

| Agent | File | Owns |
| --- | --- | --- |
| Design | `design-agent.md` | Design system, screens, tokens, Figma/canvas |
| Frontend | `frontend-agent.md` | `apps/*`, `packages/ui`, `packages/api-client` consumption |
| Backend | `backend-agent.md` | `services/api`, `packages/contracts`, database |
| AI | `ai-agent.md` | `services/ai`: extraction, RAG, agent loop, MCP, evals |
| Infra and DevOps | `infra-agent.md` | `infra/`, CI/CD, environments, observability |
| QA | `qa-agent.md` | Tests, fake Gmail, e2e, accessibility, evals gate |
| Security and privacy | `security-privacy-agent.md` | Threat model, access control, privacy, audit |
| Content | `content-agent.md` | `apps/product` and `apps/support` content, landing copy, wording |

## Build order
`docs/ROADMAP.md` is the build order, with each stage's dependencies. Every PRD feature is in launch scope (ADR 0010). The PRD phases (0 Validate, 1 Thin slice, 2 Test users, 3 Decide) are validation gates; use only those names for phases, and the roadmap's stage numbers for build work.

0. Audit of the existing screens (D.1) comes before any new screen in the user app. The portfolio site does not wait for it. API work with no screen may start.
1. Portfolio site (F13): its own track.
2. Make the thin slice real (Gate 1: a real send from the owner's inbox).
3. Side by side: design alignment of the built screens (stage D), value features (stage 2), and contacts intelligence (3A)
   with the admin items it needs. Build the legal pages early.
4. Staging deployment, admin app included, then test users (Gate 2; needs D, 2.2, admin 3.1, 3.3, 3.5, 3.6, 3.8, 3A, the legal pages and Gate 0). The value
   features continue while they test.
5. While test users run: the rest of the value features, aliases and leak trace, the rest of admin and CMS, support, landing
   page, notifications, proof pack, bounce detection, AI service (may start at Gate 1), registry and methodology.

6. Success metrics, hardening and production deployment, results published (Gate 3), then launch.

## Screen rule (ADR 0014, PRD 4.5)
1. Every screen task starts from its board in `docs/design/source/` (it wins over `screens/` and any Figma file; index: `docs/design/BOARDS.md`). Boards for planned screens are drawn before their stage starts. A missing, wrong or outdated board is fixed first (`docs/design/BOARD-UPDATES.md`).
2. The pull request shows board against built, at phone and desktop widths, with fictional data.
3. A screen is not done until it matches, or the difference is recorded as an ADR.
4. Screenshots are never committed; attach to the pull request only those it shows.

## Shared rules for every agent
1. Read `docs/product/PRD.md` and `docs/architecture/TRD.md` first. If a brief and those documents disagree, stop and report the conflict.
2. Stay inside the folders you own. Cross-boundary needs go through the API contract (`services/api/openapi`) or an issue.
3. No request is ever sent without a recorded user approval (PRD F6). No email bodies are stored (PRD section 8).
4. Wording rules (PRD 4.4) apply to all user-facing text, code comments in UI strings and docs.
5. Sample data is fictional and labelled "sample data". Never use real company names for fake findings; use fictional names.
6. TypeScript strict. Python typed with `ruff` and `mypy`. No `any` without a comment. No new dependency without a one-line reason in the PR.
7. Small PRs, Conventional Commits, tests with every change, update docs and the OpenAPI file with every API change.
8. Never commit secrets. Use `.env.example` for names only.
9. Log without personal data. Never log email addresses, tokens, draft text or reply text.
10. Definition of done is listed in each brief. Finish with a short summary: what changed, how it was tested, what is left.
