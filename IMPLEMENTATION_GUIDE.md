# Salon Jobs BD — Phased Implementation Guide (Expanded)

**Source document:** `PROJECT_BLUEPRINT.md`
**Purpose:** A build-ready, granular, phase-by-phase execution plan. Each phase is small enough to ship, test, and demo on its own.
**Rule:** Do not start a phase until the previous phase's exit criteria are met. Every phase ships as a complete vertical slice (DB model → domain logic → authorization → server endpoint → UI states → validation → audit event → tests → docs) — a rendered screen alone is not "done."

Versions below were checked live against npm/vendor registries on **August 24, 2026**. Package ecosystems move fast — before each phase, run `bunx npm-check-updates` and re-verify rather than trusting this table blindly for anything beyond the current sprint.

**Runtime note:** this project runs entirely on **Bun** — no Node.js runtime, no npm/pnpm/yarn, no separate ESLint/Prettier, no Vitest. Bun is the package manager, the runtime (dev and production), and (via `bun test`) the unit/integration test runner. Playwright still drives real browsers for E2E — it isn't a thing `bun test` replaces — but it's invoked through `bun x playwright test` / `bun --bun playwright test` rather than `npx`.

**Infrastructure note:** no Docker and no locally-run Postgres. Every environment (dev, staging, prod) connects to **Neon** over its own branch/project — dev and staging use Neon's branching feature off the same project so schema drift is caught early, prod is a separate Neon project. The app itself runs as a plain Bun process (no container image) — see Phase 25 for the process-manager-based deploy instead of a Dockerized one.

---

## 0. Locked Stack & Current Package Versions

| Package | Latest checked (Aug 24, 2026) | Install |
|---|---|---|
| `@tanstack/react-start` | 1.168.48 | `bun add @tanstack/react-start` |
| `@tanstack/react-router` | 1.170.31 | `bun add @tanstack/react-router` |
| `@tanstack/react-query` | 5.102.2 | `bun add @tanstack/react-query` |
| `@tanstack/react-query-devtools` | 5.101.2 | `bun add -D @tanstack/react-query-devtools` |
| `prisma` / `@prisma/client` | **8.0.0-rc.5** (see caveat below) | `bun add -D prisma@rc && bun add @prisma/client@rc` |
| `better-auth` | 1.7.1 | `bun add better-auth` |
| `tailwindcss` / `@tailwindcss/vite` | 4.3.3 | `bun add -D tailwindcss @tailwindcss/vite` |
| `resend` (Node-compatible SDK, runs fine under Bun) | 6.22.0 | `bun add resend` |
| `zod` | 4.4.3 | `bun add zod` |
| `@biomejs/biome` (lint + format, replaces ESLint/Prettier) | 2.5.9 | `bun add -D -E @biomejs/biome` |
| `bun test` (built into Bun, no install) | ships with Bun 1.4.x | n/a — `bun test` |
| `@playwright/test` (E2E only — `bun test` doesn't drive browsers) | 1.62.1 | `bun add -D @playwright/test` |
| `sharp` (image processing) | latest on install | `bun add sharp` |
| Bun runtime | **1.4.0** (Aug 19, 2026) | `curl -fsSL https://bun.sh/install \| bash` locally; same version installed directly on the staging/prod server, no container image |
| shadcn/ui CLI | always `@latest` (rolling) | `bunx --bun shadcn@latest init --preset bInDv2u --template start` |

**Prisma 8 caveat:** as of this check, Prisma ORM 8 is still at the **Release Candidate** stage (`8.0.0-rc.x`, install tag `@rc`) — Prisma's own docs still list v7 as the recommended production version, with 8 as "explore the next workflow." Since you've asked to build on v8, treat every phase touching Prisma as running against a moving RC: re-check `prisma/prisma` releases before each phase, watch for breaking changes between RC builds (the RC counter does **not** reset to `.1` for the final release), and keep a documented fallback plan to pin back to `prisma@7` if a specific RC blocks a release. Record this as an accepted risk in `docs/decisions/`.

**Pinning rule:** commit exact resolved versions via lockfile (`bun.lock`), but reference `^latest-checked` ranges in `package.json` (and `@rc` explicitly for Prisma) so patch/minor security fixes flow in. Re-run the version check above at the start of every phase — do not silently drift onto whatever `bunx`/`bun add` installs mid-project.

**Architecture (unchanged from blueprint):** modular monolith, layered presentation → application (use cases) → domain → infrastructure → shared. Payments and identity verification always sit behind internal provider interfaces.

---

## Phase 0 — Repository & Tooling Foundation

**Goal:** reproducible empty-but-correct codebase.

1. Scaffold: `bunx --bun shadcn@latest init --preset bInDv2u --template start`.
2. Pin/verify versions from the table above; commit `bun.lock`.
3. Create folder skeleton (`app/`, `server/`, `shared/`, `prisma/`, `tests/`, `docs/`, `scripts/`) exactly per the blueprint's repo layout.
4. Strict `tsconfig.json`, `biome.json` (`bun add -D -E @biomejs/biome`, run `bunx biome init` then configure lint + format rules), `bun test` config (`bunfig.toml` test section), Playwright config, production build script (`bun build`).
5. Create a Neon project with `dev` and `staging` branches (no local Postgres, no `docker-compose.yml`); pick a managed Redis for cache/rate-limits/pub-sub (e.g. Upstash Redis, which needs no local install either) and create matching dev/staging instances; `.env.example` with placeholder names only.
6. Prisma init: base `schema.prisma`, first migration, `seed.ts` with obviously-fake data.
7. Request IDs, structured logging with redaction, boot-time env validation, generic `Result<T>` envelope.
8. `README.md` with setup/scripts/env-var docs.

**Exit criteria:** `install → run → migrate → seed → test → build` all succeed on a clean machine.

---

## Phase 1 — Design System & Component Library

**Goal:** a real green design system before any feature UI is built, so nothing gets rebuilt later.

1. Define semantic CSS variables (color, spacing, radius, typography scale) in Tailwind v4 CSS-first config.
2. Build/verify shadcn primitives: button, input, select, badge, card, table, dialog, tabs, toast, form, alert, avatar, skeleton, pagination.
3. Define status-color conventions (success/warning/danger/info) reused across job states, verification badges, dispute statuses.
4. Accessible contrast check (WCAG AA) on all semantic colors.
5. Build a `/dev/design-system` internal route rendering every component + state for visual QA (remove or gate before production).
6. Add dark-mode toggle only if product wants it — otherwise explicitly defer and note as deferred.

**Exit criteria:** every component needed by later phases exists, is documented in Storybook-lite (`/dev/design-system`), and passes contrast checks.

---

## Phase 2 — Auth Spine (Better Auth Wiring)

**Goal:** working authentication mechanics, no business roles yet.

1. Configure Better Auth: email/password, Google OAuth, email verification, password reset, session handling, secure cookies.
2. Generate/apply Better Auth's Prisma schema via `bunx auth@latest generate` / `migrate`.
3. Protected-route helpers for TanStack Router (loader-level auth checks, not just UI hiding).
4. Resend wired behind a `NotificationService` interface; dev mode logs instead of sending.
5. E2E tests: sign-up, sign-in, invalid credentials, unverified email, OAuth callback failure, sign-out.

**Exit criteria:** a user can register, verify email, sign in via password or Google, and hit a protected route; unauthenticated access is blocked server-side, not just client-side.

---

## Phase 3 — Roles, Onboarding & RBAC

**Goal:** correct account types and airtight authorization before any private dashboard exists.

1. Model `Role`, `Consent`, `AuditLog`; roles `PROFESSIONAL`, `RECRUITER`, `MODERATOR`, `ADMIN`, `SUPER_ADMIN`.
2. Role-selection onboarding flow (professional: barber/beautician + segment; recruiter: business type).
3. Normalized Bangladesh location fields (division, district, area, address, optional coordinates) as a shared component reused everywhere location is needed.
4. Consent capture (terms, privacy, communications, background verification, placement terms) with timestamped records.
5. Server-side RBAC + resource-ownership policy layer (`shared/permissions/`) — implement and unit-test the full §3.2 permission matrix now, before it's needed.
6. Authorization bypass test suite: attempt cross-role and cross-user access to every planned private route pattern.

**Exit criteria:** correct account type created, role-appropriate dashboard reached, and no role/user can access another's private data — proven by automated tests, not manual spot-checks.

---

## Phase 4 — Media & Storage Pipeline

**Goal:** a validated, reusable upload system before any feature needs it (profiles, disputes, assessments all depend on this).

1. R2 client wrapper behind a `StorageProvider` interface.
2. Image path: validated server action → `sharp` processing → WebP variants (thumbnail/medium/full) → checksum + metadata stored.
3. Video path: presigned direct-to-R2 upload, size/type limits, upload expiry, async metadata/processing job, virus/malware scan hook (even if stubbed initially).
4. Private object access via short-lived signed URLs; public profile media via stable app-controlled routes (never raw bucket credentials).
5. Generic `MediaAsset` model: object key, type, size, checksum, dimensions/duration, processing status, owner, visibility, deletion timestamp.
6. Upload abuse controls: rate limits, max file count, content-type allowlist, size caps.

**Exit criteria:** any feature can request "upload an image/video for entity X" and get a validated, processed, access-controlled asset back — proven with a throwaway test route before real features consume it.

---

## Phase 5 — Professional Profiles

**Goal:** the portable professional record.

1. Profile fields: name, display name, photo (via Phase 4 pipeline), bio, category, service segment, location, languages, experience, specialties, employment preference, salary expectation, contact-safe public fields.
2. Controlled skills taxonomy + `ProfessionalSkill` join with experience metadata.
3. Work history, education/certificates, portfolio images/videos.
4. Server-computed profile completion % (weighted sections) with "what improves this" guidance.
5. Visibility settings and public/private field policy — private fields never serialize into public API responses.
6. `openToWork` toggle.

**Exit criteria:** a professional can publish a complete, accurate public profile; completion % is correct; private fields never leak (test by inspecting the actual public API payload, not just the UI).

---

## Phase 6 — Recruiter Profiles

**Goal:** the credible business record. (Split from professional profiles — different fields, different verification path, different UI.)

1. Business name, type, logo, description, location, operating hours, team size, hiring history summary, verification state.
2. `vacancyStatus` + vacancy summary display.
3. Recruiter-specific completion/trust indicators (distinct from professional completion logic).
4. Public recruiter profile page with published jobs list.

**Exit criteria:** a recruiter can publish a credible business profile; vacancy status is accurate and visible publicly.

---

## Phase 7 — Jobs & Vacancy Lifecycle

**Goal:** recruiter-side job management, decoupled from the application flow (Phase 8) to keep each slice reviewable.

1. Job creation: title, category, required skills, preferred tier, location, salary/budget, employment type, schedule, benefits, description, deadline, contact-safe application instructions.
2. Job state machine: `DRAFT → PUBLISHED → PAUSED → FILLED → CLOSED`, with audited `CANCELLED` from any non-terminal state.
3. Job edit rules per state (e.g., no silent edits to a published job's core terms without an audit entry).
4. Vacancy Brief System: recruiter submits role/skills/headcount/location/timeline/budget/notes; staff converts an approved brief into one or more job posts.

**Exit criteria:** a recruiter can create, publish, pause, and close a job; briefs can be reviewed and converted; state transitions are audited.

---

## Phase 8 — Applications

**Goal:** the professional-side application flow and status tracking.

1. Professional job discovery with filters: category, location, skills, tier, identity verification, compensation, schedule, recruiter type. (Ranking itself is Phase 10 — this phase is filter-only search.)
2. Saved jobs.
3. Application submit/withdraw; recruiter status flow: `SUBMITTED → REVIEWING → SHORTLISTED → INTERVIEWING → OFFERED → ACCEPTED`, alternate terminals `REJECTED` / `WITHDRAWN` / `EXPIRED`.
4. Application profile snapshot at submission time — later profile edits don't rewrite history.
5. Duplicate-application prevention (unique constraint + UX guard).
6. Notifications for new applications, status changes, saved-job reminders (via the Phase 4-adjacent notification interface — full notification system is Phase 12).

**Exit criteria:** publish → discover → apply → track works end to end both directions; duplicate applications are blocked at the DB layer, not just the UI.

---

## Phase 9 — Conversations & Contact Protection

**Goal:** safe, protected messaging. (Split from ranking/search — this is its own security-critical slice.)

1. `Conversation` scoped to a job/application; `ConversationParticipant` with read state, unread counts.
2. Message send/receive with timestamps, report, mute, block controls.
3. Server-side scan of every outbound message for phone numbers, emails, URLs, social handles, obfuscation patterns.
4. Three outcomes — `DELIVER`, `REDACT_AND_DELIVER`, `BLOCK_AND_REVIEW` — with `ContactScanResult`, moderation case creation, and audit events.
5. Original unredacted content stored only in restricted, access-controlled moderation storage; normal staff views show redacted text.
6. Rate limits and abuse controls on messaging endpoints.

**Exit criteria:** no raw contact detail reaches the client in a message payload under any tested bypass attempt; flagged content correctly reaches a moderation queue; redaction is provably server-side (verify via raw network inspection, not the rendered UI).

---

## Phase 10 — Search & Explainable Ranking

**Goal:** relevant discovery layered on top of the working filters from Phase 8.

1. Server-side ranking combining: open-to-work boost, identity-verified boost, skill-tier weight, location relevance, profile-completion weight, recent-activity weight, quality-signal weight, minus moderation/stale-profile penalties.
2. Cursor-based pagination; allowlisted sort/filter fields.
3. Human-readable "why this result" reason chips (e.g., "Open to work," "Identity verified") without exposing exact weights.
4. Saved searches (optional, if time allows — otherwise explicitly deferred).
5. Guardrail tests: payment/plan status must never move a result above a verification or moderation penalty.

**Exit criteria:** search is server-ranked and explainable; a documented test proves payment cannot override safety/verification/moderation signals.

---

## Phase 11 — Identity Verification & Background Checks

**Goal:** trustworthy identity/safety signals with minimal sensitive-data footprint.

1. `IdentityVerification`: provider, reference ID, status, timestamps, expiry, failure category — never raw NID number/image.
2. Separate background-check workflow: consent → request → pending → in-review → cleared / needs-info / failed / expired / revoked / cancelled.
3. `IdentityVerificationProvider` interface so vendors are swappable without touching domain code.
4. Staff review UI: controlled evidence access, decision reason, audit trail.
5. Two distinct public badges (identity vs. background) — never merged.
6. Status-change notifications.

**Exit criteria:** consent-gated request → staff review → decision works; provider is swappable via config, not code changes; a data audit confirms no raw NID storage anywhere (DB, logs, or object storage).

---

## Phase 12 — In-App & Email Notification System

**Goal:** a real, centralized notification system (previous phases stubbed this — this phase makes it production-grade).

1. `Notification` model: type, recipient, payload, channels (in-app/email), read state, delivered state.
2. Notification preference settings per user (which events trigger email vs. in-app only).
3. Templated Resend emails for: verification, password reset, new application, status change, assessment invitation, dispute update, staff alerts.
4. In-app notification center UI with unread badges, mark-as-read.
5. Background delivery worker/queue so notification sends don't block request/response cycles.
6. Bounce/failure handling and retry policy for email delivery.

**Exit criteria:** every event type defined in earlier phases now fires a real notification through this system (not the ad-hoc stubs used earlier); failures are retried and visible to staff.

---

## Phase 13 — Practical Skill Verification & Assessment Scheduling

**Goal:** verify real skill through a staffed, in-person process.

1. Application submission: category, specialties, experience level, preferred location.
2. Staff review: reject (reason) / request info / approve for scheduling.
3. On approval: Resend invitation (address, slots, prep instructions, required docs, cancellation policy, secure acceptance link).
4. Slot confirmation; staff assigns assessor + room/location; assessor conflict-of-interest checks.
5. Rubric: criteria, score, notes, evidence, attendance, final tier.
6. Outcomes: `BASIC` / `INTERMEDIATE` / `EXPERT` / `FAILED` / `NO_SHOW`. Training attendance alone never grants a tier.
7. Rescheduling, cancellation, refund/credit, expiry, reassessment, decision audit logs.
8. Tier badge feeds into Phase 10 ranking via server policy only.

**Exit criteria:** the full application → review → invitation → scheduling → assessment → tier pipeline works end-to-end for both categories.

---

## Phase 14 — Training Bookings

**Goal:** paid upskilling sessions, kept explicitly separate from certification. (Split out because the blueprint is emphatic that training must never imply a tier.)

1. `TrainingBooking` model: session type, date/time, fee, payment link (depends on Phase 16 payments), attendance state.
2. Booking flow, reminders, cancellation policy.
3. Explicit UI/copy guardrail: training completion never displays as, or contributes to, a skill tier.

**Exit criteria:** a professional can book and attend training; nothing about training bookings touches the tier system.

---

## Phase 15 — Two-Way Reviews & Engagement History

**Goal:** durable reputation for both sides.

1. `Engagement`: recruiter, professional, job, application, start/end date, placement status.
2. Reviews allowed only after engagement reaches its configured completion point; one review per party per engagement.
3. Review window, moderation/reporting, edit restrictions.
4. Public aggregates: overall rating, count, category ratings, verified-engagement markers.
5. Anti-retaliation via blind release or delayed publication.
6. Clear UX separation between "review" and "dispute."

**Exit criteria:** both-direction reviews work, require a real engagement, aggregates are correct, moderation/audit hooks function.

---

## Phase 16 — Payments Infrastructure (Core)

**Goal:** the provider-agnostic payment core, before any specific gateway integration.

1. `PaymentProvider` interface: `createPayment`, `verifyCallback`, `refund`.
2. `Payment` model: intent, provider reference, idempotency key, amount, currency, state (`CREATED → PENDING → SUCCEEDED`/`FAILED`), receipts.
3. Refunds as separate records/explicit state — never delete the original transaction.
4. Idempotent, authenticated, replay-safe callback handling (signature verification, dedupe by idempotency key).
5. Manual/cash payment confirmation path requiring staff identity + evidence.
6. Provider outage handling: recoverable pending state, never a false success.

**Exit criteria:** the payment core works against a mock/sandbox provider with full idempotency and replay-safety tests, before any real gateway is wired in.

---

## Phase 17 — bKash/Nagad/Card Gateway Integration

**Goal:** plug real Bangladesh payment rails into the Phase 16 core.

1. Implement `PaymentProvider` for the chosen primary gateway (per the "Open Decisions" table — start with one reliable local gateway).
2. Wire skill-verification fees and training fees (Phases 13–14) to real payment intents.
3. Sandbox → staging → production credential rotation process, kept out of version control.
4. Reconciliation job comparing provider records against internal `Payment` records.

**Exit criteria:** a real payment can be made, confirmed via webhook, and reconciled, in a staging environment, with a documented rollback if the gateway misbehaves.

---

## Phase 18 — Public Disputes & Right of Reply

**Goal:** transparent accountability without presenting unproven allegations as fact.

1. Dispute tied to a real job/application/placement/engagement.
2. Issue type, event date, description, evidence refs, requested resolution, affected party.
3. States: `OPEN → UNDER_REVIEW → RESOLVED` / `DISMISSED`, each transition audited.
4. Neutral public dispute summary on the relevant profile.
5. Right-of-reply workflow, moderated before publication.
6. Internal notes/evidence/deliberations stay private; reports, appeals, conflict-of-interest assignment rules, immutable audit logs.

**Exit criteria:** disputes always link to a real relationship; public record is neutral/status-based; right of reply works; staff decisions are auditable.

---

## Phase 19 — Placements & Commission

**Goal:** monetize successful hires without client-trusted math.

1. `Placement`: agreed salary, commission %, calculated commission (server-side only), currency, payment status, source application/job, dispute/adjustment history.
2. Placement created only on recruiter confirmation or authorized staff-verified evidence.
3. Commission calculated from stored terms + approved salary data — never from client input.
4. Recruiter-facing terms: trigger, %, deadline, exemptions, dispute handling — surfaced and accepted before confirmation.

**Exit criteria:** commission cannot be manipulated via client-side data in any tested attack; placements are fully auditable.

---

## Phase 20 — Staff & Admin Console

**Goal:** operational tooling across everything built so far.

1. Dashboards: users, profiles, jobs, applications, verification, assessments, background checks, moderation, disputes, reviews, payments, placements, reports, audit logs.
2. Configurable taxonomies, launch-area locations, assessment rubrics, ranking weights, email templates, feature flags.
3. Role-scoped staff permissions (moderator vs. admin vs. super admin) enforced server-side, matching the §3.2 matrix exactly.
4. Bulk actions with confirmation + reason capture for destructive/reputation-affecting operations.

**Exit criteria:** staff can find, review, and act on every entity type with full audit trail; a moderator genuinely cannot perform admin-only actions (tested, not assumed).

---

## Phase 21 — Analytics & Success Metrics

**Goal:** measure what matters — verified employment connections, not just signups.

1. Privacy-redacted event tracking with actor type and anonymized identifiers.
2. Funnels: sign-up completion, profile completion, verification conversion, assessment booking, search-to-profile-view, profile-to-contact, job publication, application conversion, response time, placement conversion, dispute rate, message redaction rate, repeat recruiter activity, verification revenue.
3. North-star dashboard: verified, successful employment connections in the launch area.
4. Staff-facing reporting views feeding into the Phase 20 console.

**Exit criteria:** the north-star metric and each funnel stage are queryable and correct against seeded test data.

---

## Phase 22 — Localization & Bangla Content

**Goal:** the product actually works for its market, not just in English placeholder copy.

1. i18n infrastructure (message catalogs, locale routing/detection) even if only one locale ships at MVP.
2. Bangla-first copy for all user-facing text; English retained for technical identifiers/logs only.
3. Locale-aware formatting: currency (BDT), dates, phone number formats.
4. Content review pass with a native Bangla speaker/reviewer before launch — do not rely on machine translation alone for legal or trust-critical copy (verification consent, dispute policy, terms).

**Exit criteria:** a Bangla-reading user can complete onboarding, post/apply to a job, and read all trust-critical copy (verification, disputes, terms) without switching to English.

---

## Phase 23 — SEO, Public Pages & Performance

**Goal:** the public-facing marketing/discovery surface performs and gets found.

1. Public routes (`/`, `/professionals`, `/jobs`, `/how-it-works`, `/trust-and-safety`, `/pricing`, `/help`, `/terms`, `/privacy`) with proper metadata, structured data (JobPosting schema), sitemap, robots.txt.
2. Core Web Vitals budget (LCP/CLS/INP) enforced in CI via Lighthouse CI or similar.
3. Image optimization audit (confirm Phase 4's WebP pipeline is actually used on all public-facing media).
4. Basic analytics for public-page conversion into sign-up (feeding Phase 21).

**Exit criteria:** public pages pass a Lighthouse performance/SEO budget and job postings are indexable with correct structured data.

---

## Phase 24 — Security Hardening & Compliance Review

**Goal:** a dedicated pass across everything built, before touching production.

1. Full review against blueprint §13: data minimization, least privilege, encryption in transit, encrypted secrets, secure cookies, CSRF protection, rate limiting, brute-force protection, input validation, output encoding, dependency scanning.
2. Targeted checks: IDOR, client-trusted permissions, raw NID storage, secret exposure, unvalidated uploads, message-scan bypasses, payment callback replay, missing audit logs, personal-data leakage in logs.
3. Dependency vulnerability scan (`bun audit` / Socket / Snyk) across the full package table in §0 — resolve or explicitly accept any high-severity findings.
4. Publish/finalize: privacy policy, terms of service, recruiter placement terms, verification consent, dispute policy, review policy, moderation policy, retention/deletion policy, incident-response runbook — reviewed by qualified Bangladesh counsel.

**Exit criteria:** no unresolved high-severity finding; all required legal/policy documents are published and linked from the app; the runbook has been read by whoever is on call.

---

## Phase 25 — CI/CD, Observability & Deployment

**Goal:** ship safely, repeatedly.

1. CI pipeline on every PR: `tsc --noEmit` (typecheck), `biome ci` (lint + format check), `bun test` (unit/integration), `bun x playwright test` (E2E), `bun build` (production build), `bun audit` (dependency scan).
2. Deploy target: a DigitalOcean Droplet (Singapore) running Bun **directly** — no containers. Install Bun on the droplet, run the app under a process manager (`pm2` under Bun, or a `systemd` unit invoking `bun run start`) with auto-restart, log rotation, and zero-downtime reload on deploy. Neon (Postgres) and Upstash or equivalent managed Redis are external services reached over their connection strings — nothing database-related runs on the droplet itself. R2 buckets and separate dev/staging/prod credentials as before.
3. Migration-as-release-step with backup verification before each production migration.
4. Monitoring: uptime, error rate, latency, DB health, Redis health, storage failures, payment failures.
5. Structured logging with request IDs and privacy redaction shipped to a log aggregator.
6. Alerts: auth abuse, payment mismatch, verification failure spikes, queue backlog, disk pressure.
7. Automated Postgres backups + scheduled restore-test job.
8. SSH key management, minimal staff accounts, access rotation/revocation process.

**Exit criteria:** a PR cannot merge without passing the full pipeline; a restore-from-backup has been rehearsed successfully; alerts fire correctly against a simulated incident.

---

## Phase 26 — QA, UAT & Launch Rehearsal

**Goal:** prove the whole system works together, under real-shaped conditions, before real users touch it.

1. Staging rehearsal covering all five roles end-to-end with fake users (professional, recruiter, moderator, admin, super admin).
2. Full run-through of the MVP Acceptance Criteria (below) on staging, with evidence captured.
3. Load/smoke test on search, messaging, and payment callback endpoints.
4. Named operational owners for verification, moderation, disputes, payment reconciliation, and on-call incident response.
5. Rollback rehearsal: deliberately trigger a bad migration/deploy on staging and execute the documented rollback.

**Exit criteria:** the MVP release gate (below) passes; every unresolved risk has a named owner and due date.

---

## Phase 27 — Launch & Post-Launch Stabilization

**Goal:** go live and hold the line for the first weeks.

1. Production launch in the chosen single city/district (per the Open Decisions table).
2. Daily monitoring of the Phase 21 north-star metric and error/alert dashboards for at least the first two weeks.
3. Fast-follow bug-triage process: severity levels, response-time targets, hotfix deploy path separate from the normal release cadence.
4. Structured feedback intake from early professionals and recruiters, fed back into a prioritized backlog (not ad hoc changes to production).
5. First retrospective: what deferred-to-V1 items are now clearly needed sooner, based on real usage.

**Exit criteria:** the platform has run in production for the agreed stabilization window with no unresolved critical incidents, and a prioritized V1 backlog exists based on real data rather than assumptions.

---

## Post-MVP Roadmap (do not pull forward into MVP phases)

| Release | Adds |
|---|---|
| V1 | Tier-based search filters refinement, complete admin dashboard maturity beyond Phase 20 baseline |
| V2 | Mature in-house recruitment pipeline, partner assessment sites, deeper structured-dispute tooling, stronger analytics, placement-tracking maturity |
| V3+ | Recruiter subscriptions, featured profiles, new areas/service categories, more payment integrations, job briefs automation, mobile apps, LiveKit calling, multilingual expansion, recommendations |

---

## Standing Phase Execution Protocol (repeat every phase)

1. Produce a task checklist: affected models, routes, permissions, integrations, tests, docs.
2. Re-check package versions against the live registries (§0 table goes stale fast) before adding new dependencies.
3. Implement the smallest complete vertical slice.
4. Run `tsc --noEmit`, `biome check`, `bun test`, `bun build`.
5. Quick security pass (authz, input validation, data exposure).
6. Update `docs/implementation-status.md`.
7. Ship with: demo script, migration notes, env-var notes, test evidence, known limitations, rollback plan.

---

## MVP Acceptance Criteria (release gate)

- A fake **professional** can sign up, complete a profile, upload portfolio media, toggle open-to-work, browse jobs, apply once per job, and message a recruiter — with no raw contact info exposed.
- A fake **recruiter** can sign up, publish a job, filter/search professionals, review applications, update status, and see vacancy status on their public profile.
- **Staff** can find users/profiles/jobs/flagged messages/verification records, take authorized actions, and see audit history.
- Unauthorized users **cannot** access private records; invalid uploads are rejected; duplicate applications, stale/closed job applications, and message-scan bypasses are all blocked; all critical state changes are tested.

---

## Open Decisions to Lock Before Production

| Decision | Default if undecided |
|---|---|
| Launch city/district | The area with existing salon + training-center activity |
| Primary language | Bangla-first copy, English technical identifiers |
| Sign-in method | Phone OTP if a reliable provider exists, else email + verified phone |
| Identity provider | Pick only after legal/residency/retention/reliability review |
| Payment order | One reliable local gateway + manual cash reconciliation first |
| Assessment rubric | Approve category-specific scoring before accepting paid bookings |
| Dispute wording | Legal review; neutral status + reviewed facts only |
| Commission terms | Publish trigger, %, deadline, exceptions, dispute rules |
| Media policy | Define max size, retention, moderation, takedown |
| Staffing | Named owner for verification, moderation, disputes, reconciliation |

---

## Ready-to-Use AI Build Prompts

**Per-phase execution:**
> Read `PROJECT_BLUEPRINT.md` and this implementation guide, focusing on the current phase. Inspect the repository before making changes. Verify the current versions of any new packages against their registries before installing. Implement only that phase as a complete vertical slice using the locked stack. Preserve the green design tokens and folder structure. Include server-side validation, authorization, Prisma persistence, query/mutation integration, loading/error/empty states, audit events, tests, and docs. Do not implement later-phase features. Report changed files, commands run, test results, migrations, env vars, package version changes, risks, and exit-criteria status.

**Feature slice:**
> Implement the `[FEATURE NAME]` vertical slice per the blueprint and this guide. Inspect existing conventions first. Add/modify the Prisma model + migration, shared validation schemas, domain use case, authorization policy, repository/integration code, route/server function, UI states, audit event, tests, and docs. Enforce business rules server-side. Return a summary, changed files, tests run, unresolved risks.

**Security review (run after every phase touching auth/payments/data):**
> Review the current implementation against the security, privacy, RBAC, contact-protection, upload, payment, and audit requirements in `PROJECT_BLUEPRINT.md`. Check specifically for IDOR, client-trusted permissions, raw NID storage, secret exposure, unvalidated uploads, message-scan bypasses, payment callback replay, missing audit logs, personal-data leakage in logs. Report findings by severity; propose fixes before applying them.

**Dependency freshness check (run at the start of any phase adding packages):**
> Check the current published versions of every package this phase will add or touch, compare against what's in `package.json`, and flag any major-version jumps, deprecations, or security advisories before installing. Do not assume versions from training data — verify live.

**Release readiness (before launch):**
> Evaluate the repository against the MVP acceptance criteria and release gate. Run `tsc --noEmit`, `biome ci`, `bun test`, `bun x playwright test`, migration checks, `bun build`. Report pass/fail evidence, blockers, deferred risks, rollback requirements, smallest next actions.
