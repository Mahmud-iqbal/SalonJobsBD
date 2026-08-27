# 001 — Implementation Guide precedence and stack corrections

**Date:** 2026-08-24
**Status:** Accepted

## Context

Three planning documents exist: `SalonJobsBD.md` (business proposal),
`PROJECT_BLUEPRINT.md` (canonical spec, §18 phases 0–10), and
`IMPLEMENTATION_GUIDE.md` (expanded phases 0–27, registry-checked
2026-08-24). They conflict on infrastructure details:

| Topic | Blueprint / Proposal | Implementation Guide |
|---|---|---|
| Database | Docker Postgres dev + DO Managed prod | Neon only (branch-per-environment) |
| Containers | Dockerfile + docker-compose + Dockerized deploy | None — bare Bun process on droplet |
| Test runner | Vitest (+ pnpm references) | `bun test` |
| Lint/format | ESLint/Prettier implied by template | Biome |

## Decision

`IMPLEMENTATION_GUIDE.md` governs where conflicts exist. Concretely for
Phase 0: no Docker artifacts are created; Neon is the database provider in
every environment; `bun test` is the unit/integration runner; Biome replaces
ESLint/Prettier.

## Consequences

- Blueprint folder-structure leftovers (`Dockerfile`, `docker-compose.yml`,
  `pnpm-lock.yaml`, `vitest.config.ts`) are intentionally not created.
- The blueprint should be updated to match at the next documentation pass.
