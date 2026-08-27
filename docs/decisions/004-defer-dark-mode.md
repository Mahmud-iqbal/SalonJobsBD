# Decision 004 — Defer Dark Mode

**Date:** 2026-08-27
**Status:** Accepted
**Context:** Phase 1 design system setup

## Decision

Dark mode is explicitly deferred beyond MVP.

## Rationale

1. The product targets Bangladesh salon/barber market — mobile-first usage
   in well-lit environments; dark mode is not a priority for the target audience.
2. Dark mode tokens are already defined in `app/styles.css` (from the shadcn
   preset) so the infrastructure is in place if needed later.
3. Building and QA-ing a full dark mode doubles the visual QA surface at a
   stage where no feature UI exists yet.

## Consequence

- Dark mode CSS variables remain in place for future use.
- The `/dev/design-system` route tests only light mode.
- If dark mode is requested later, only a toggle component and per-component
  dark: classes need review — the token system is already correct.
