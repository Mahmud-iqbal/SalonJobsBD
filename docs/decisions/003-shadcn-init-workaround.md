# 003 — shadcn CLI init workaround for registry bug

**Date:** 2026-08-24
**Status:** Accepted

## Context

`bunx --bun shadcn@latest init --preset bInDv2u --template start .` fails at
the "Checking registry" step across CLI versions 4.13–4.19: it requests
`https://ui.shadcn.com/r/styles/<style>/..json` (empty item name) and aborts.
The failure is registry-side, not client-side, and reproducible with and
without a preset.

The base TanStack Start project *is* created before the crash; only the
theme application and preset component installation are lost. The preset
code decodes via `shadcn preset decode bInDv2u` to: style `vega`,
baseColor `neutral`, theme **green**, icons `tabler`, font `inter`. The full
theme definition was recovered from the CLI's server-side `/init` endpoint.

## Decision

Reproduce the init result manually:

1. Base template files committed as generated (restructured `src/` → `app/`
   via the Start plugin's supported `srcDirectory` option).
2. Theme tokens from `/init` written into `app/styles.css` (`:root`, `.dark`,
   `@theme inline`, base layer).
3. Preset dependencies installed explicitly: `@base-ui/react`,
   `class-variance-authority`, `tw-animate-css`, `shadcn`,
   `@tabler/icons-react`, `@fontsource-variable/inter`.
4. Components added individually with `bunx shadcn add <name>` (verified
   working — only the init path is broken).

## Consequences

- `components.json` matches the intended preset exactly (base-vega/tabler).
- Future component additions use `bunx shadcn add`; if `init` is fixed
  upstream, nothing here needs rework.
