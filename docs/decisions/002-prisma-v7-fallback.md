# 002 — Prisma version: v7 latest instead of v8 RC

**Date:** 2026-08-24
**Status:** Accepted (fallback per Implementation Guide §0 caveat)

## Context

The guide specifies Prisma 8 RC (`prisma@rc`). Live registry check on
2026-08-24 found:

- No `rc` dist-tag exists; `next` = `8.0.0-rc.9`.
- `@prisma/client` has **no 8.x releases at all** (latest `7.9.1`) — only the
  CLI ships 8.x RC builds. A v8 application stack is currently impossible.
- `latest` for both packages = `7.9.1`, which the guide itself names as the
  production-recommended fallback.

## Decision

Pin `prisma@^7.9.1` (dev) and `@prisma/client@^7.9.1`. Re-evaluate v8 when
`@prisma/client@8` reaches stable; migration notes then per the standing
phase protocol.

## Consequences

- Phase 0 uses Prisma 7 conventions: `prisma-client` generator with explicit
  output path, driver adapters (`@prisma/adapter-pg`), `prisma.config.ts`
  with explicit dotenv loading (v7 removed implicit `.env` autoload).
- Accepted risk from the guide's v8 plan does not apply while on v7 stable.
