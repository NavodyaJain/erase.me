# 0008 A CMS for managed content; static Markdown for help and site pages
Status: accepted · 2026-11-29 · PRD F11, F12, F13 · TRD 9

## Context
Request templates and legal wording are constants in code, and the company directory is a hand-edited JSON file. Changing any
of them needs a developer. Help and product pages change rarely and benefit from review in git.

## Decision
- A **CMS**, in the admin platform, manages: request templates, legal wording, and the company directory.
- **Help centre and product site content stay static Markdown** in the repository.

## Consequences (proposed, [ASSUMPTION] until built)
- Managed content is versioned; a draft records the version it was made from, and an approved draft never changes underneath
  the person.
- Legal wording keeps its gate: unverified wording cannot be sent, and publishing it is an owner-only action that is logged.
- The directory keeps its rules: every contact has a source and a verification date; fictional entries use example.com.
- Until it is built, code constants and `catalog.json` plus the local catalog file remain the source.
