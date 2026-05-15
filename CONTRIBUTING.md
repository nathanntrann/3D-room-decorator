# Contributing

## Setup

```bash
npm install
npm run dev
```

## Before opening a PR

```bash
npm run typecheck && npm run lint && npm run test && npm run build
```

All four must pass.

## Branch naming

`feat/<short-desc>`, `fix/<short-desc>`, `chore/<short-desc>`, `docs/<short-desc>`.

## Commit style

Imperative, ≤ 72 chars first line. Body explains *why*, not *what*.

```
feat(scene): add rotation gizmo

Users could only rotate via the Inspector input, which is awkward for
quick adjustments. Wire drei TransformControls rotate mode behind an
R/T toolbar toggle.
```

## PR checklist

- [ ] Typecheck, lint, test, build all green
- [ ] [HANDOFF.md](HANDOFF.md) updated (Done / Next up / Known issues)
- [ ] If you changed architecture or added a runtime dep, add an ADR in
      [docs/decisions/](docs/decisions/)
- [ ] If you changed the wire schema, bumped `SCHEMA_VERSION` and added a migrator
- [ ] No code copied from the reference company repo (see [CLAUDE.md](CLAUDE.md))

## ADR template

New file at `docs/decisions/NNNN-short-title.md`:

```md
# NNNN. Title

Date: YYYY-MM-DD
Status: Accepted | Superseded by NNNN

## Context
What's the problem?

## Decision
What did we choose?

## Alternatives considered
- A — rejected because ...
- B — rejected because ...

## Consequences
What changes downstream? Anything to revisit later?
```
