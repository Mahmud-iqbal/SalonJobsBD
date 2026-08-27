<<<<<<< HEAD
# SalonJobsBD
=======
# SalonJobsBD

A verified marketplace connecting barbers & beauticians with recruiters and
salons in Bangladesh. Trust-first: identity verification, in-person skill
tiers, two-way reviews, and structured public disputes.

**Planning documents:** `SalonJobsBD.md` (business), `PROJECT_BLUEPRINT.md`
(spec), `IMPLEMENTATION_GUIDE.md` (phase plan — governs where docs conflict).
Status per phase lives in `docs/implementation-status.md`; architecture
decisions in `docs/decisions/`.

## Stack

TanStack Start (React + Vite) · TypeScript (strict) · Prisma 7 +
PostgreSQL (Neon) · Better Auth · Resend · shadcn/ui (Base UI) +
Tailwind v4 · Biome · `bun test` + Playwright · Bun runtime throughout.

## Requirements

- [Bun](https://bun.sh) 1.4.x
- A Neon project (dev/staging branches) and a managed Redis instance
- No Docker — all backing services are remote

## Setup

```bash
bun install                # also runs prisma generate
cp .env.example .env       # then fill DATABASE_URL / REDIS_URL / auth secret
bun run verify-env         # validates env at boot
bun run db:migrate         # first migration
bun run db:seed            # connectivity check + fixtures
bun run dev                # http://localhost:3000
```

## Scripts

| Command | Purpose |
|---|---|
| `bun run dev` | Dev server on :3000 |
| `bun run build` | Production build |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run lint` | Biome check (lint + format) |
| `bun test` | Unit/integration tests |
| `bun run e2e` | Playwright E2E |
| `bun run db:migrate` | Prisma migrate dev |
| `bun run db:seed` | Seed script |
| `bun run verify-env` | Boot-time env validation |

## Layout

```
app/        routes, components, features, styles (presentation)
server/     auth, db, domain, policies, integrations, observability
shared/     schemas, types, constants, errors, permissions (no feature imports)
prisma/     schema, migrations, seed
tests/      unit | integration | e2e | fixtures | factories
docs/       decisions/, implementation-status.md
scripts/    operational scripts (verify-env)
```

Import aliases: `@/*` → app, `@server/*`, `@shared/*`. Presentation never
calls Prisma directly; providers hide behind interfaces.

## Conventions

- Every feature ships as a vertical slice (model → domain → policy →
  endpoint → UI → validation → audit event → tests → docs)
- All untrusted input validated with shared zod schemas at the boundary
- Server is authoritative for permissions, payments, ranking, verification,
  disputes, contact protection
- Never log raw NID data, secrets, or unredacted contact details
>>>>>>> 4837e9d (First commit)
