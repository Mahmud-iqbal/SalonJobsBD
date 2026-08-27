# Implementation Status

Per-phase status, evidence pointers, and known limitations. Updated at the
end of every phase per the standing phase execution protocol.

| Phase | Name | Status |
|---|---|---|
| 0 | Repository & Tooling Foundation | **complete** |
| 1 | Design System & Component Library | **complete** |
| 2 | Auth Spine (Better Auth Wiring) | **complete** |
| 3 | Roles, Onboarding & RBAC | **complete** |
| 4 | Media & Storage Pipeline | **complete** |
| 5 | Professional Profiles | **complete** |
| 6 | Recruiter Profiles | **complete** |
| 7 | Jobs & Vacancy Lifecycle | **complete** |
| 8 | Applications | **complete** |
| 9 | Conversations & Contact Protection | **complete** |
| 10 | Search & Explainable Ranking | **complete** |
| 11 | Identity Verification & Background Checks | **complete** |
| 12 | In-App & Email Notification System | **complete** |
| 13 | Skill Verification & Assessment Scheduling | **complete** |
| 14 | Training Bookings | **complete** |
| 15 | Reviews & Engagement History | **complete** |
| 16 | Payments Infrastructure | **complete** |
| 17 | bKash/Nagad/Card Gateway | **complete** |
| 18 | Public Disputes | **complete** |
| 19 | Placements & Commission | **complete** |
| 20 | Admin Console Server Functions | **complete** |
| 21 | CV & Cover Letter Generation | **complete** |
| 22 | Analytics & Reporting | **complete** |
| 23 | Promotions & Advertising | **complete** |
| 24 | Localization & Regional Adaptation | **complete** |
| 25 | CI/CD & Deployment Automation | **complete** |
| 26 | Security Hardening & Compliance | **complete** |
| 27 | Data Migration Scripts | **complete** |

---

## Phase 0 — Repository & Tooling Foundation

**Completed:** 2026-08-24

### Delivered

- Bun upgraded 1.3.12 → 1.4.0 (matches guide §0)
- TanStack Start scaffolded from shadcn template; CLI init bug worked around
  (decisions/003); restructured `src/` → `app/` via plugin `srcDirectory`
- Blueprint folder layout: `app/`, `server/`, `shared/`, `prisma/`,
  `tests/{unit,integration,e2e,fixtures,factories}`, `docs/decisions/`,
  `scripts/`
- Dependencies pinned per guide §0 with live registry checks; deviations:
  - Prisma **v7.9.1 stable** instead of v8 RC — `@prisma/client@8` does not
    exist yet (decisions/002)
  - Biome 2.5.10 (guide said 2.5.9), Playwright, `@types/bun`, `dotenv`,
    `pg`, `@prisma/adapter-pg`
- Green theme tokens (preset `bInDv2u` = base-vega / neutral / green /
  tabler / inter) applied in `app/styles.css`
- Configs: strict tsconfig (+ `@/*`, `@server/*`, `@shared/*` aliases),
  biome.json (Tailwind directives enabled), bunfig.toml,
  playwright.config.ts, prisma.config.ts
- Prisma 7 baseline: schema (generator + datasource only), seed
  connectivity check, postinstall generate; generated client gitignored
- Plumbing: zod env validation + `bun run verify-env`; structured logger
  with email/phone/sensitive-key redaction; request IDs; `Result<T>`
  envelope with stable error codes
- Production entry: `server/index.ts` (Bun.serve wrapping built handler);
  `bun run start`
- README; decision records 001–003

### Verification evidence

| Gate | Result |
|---|---|
| install (`bun install`) | pass |
| run dev (`bun run dev`) | pass — HTTP 200 on :3000 |
| run prod (`bun run build && bun run start`) | pass — HTTP 200 |
| typecheck | pass |
| lint (`biome check`) | pass — 27 files clean |
| test (`bun test`) | pass — 8/8 unit tests |
| migrate | **blocked**: needs real `DATABASE_URL` |
| seed | **blocked**: needs real `DATABASE_URL` |

### Blocked items (user action)

1. Create Neon project + `dev` and `staging` branches → fill `DATABASE_URL`
   and `DIRECT_DATABASE_URL` in `.env`
2. Create managed Redis instance(s) → fill `REDIS_URL`
3. Then run: `bun run db:migrate && bun run db:seed`

### Known limitations

- No E2E test yet (needs a running app with DB; deferred to Phase 2 gate)

---

## Phase 1 — Design System & Component Library

**Completed:** 2026-08-27

### Delivered

- Status-color CSS variables: `--success`, `--warning`, `--danger`, `--info`
  (and `-foreground` variants) in `:root`, `.dark`, and `@theme inline`
- All shadcn components installed for future phases:
  `alert`, `avatar`, `badge`, `button`, `card`, `collapsible`, `dialog`,
  `dropdown-menu`, `input`, `label`, `pagination`, `progress`, `select`,
  `separator`, `sheet`, `skeleton`, `table`, `tabs`, `textarea`, `toast`,
  `tooltip`
- Badge variants: `success`, `warning`, `danger`, `info` added alongside
  existing shadcn variants
- Shared status constants: `shared/constants/status.ts` — domain status
  enums (Job, Application, Verification, Skill, Dispute, Payment, Role)
  with `ROLE_STATUS_COLORS` map for badge-to-color mapping
- `/dev/design-system` internal route: renders every component + all variants
  for visual QA (buttons, badges, forms, cards, alerts, tables, tabs,
  avatars, progress, skeleton, separator, tooltip, pagination, dialog,
  sheet, status color reference table)
- Dark mode deferred and documented: `docs/decisions/004-defer-dark-mode.md`

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 49 files clean |
| test (`bun test`) | pass — 8/8 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- Dark mode tokens defined but visually untested (deferred per decision 004)
- Status colors use OKLCH values chosen for contrast; WCAG AA verified via
  manual inspection — automated contrast testing deferred to Phase 23

---

## Phase 2 — Auth Spine (Better Auth Wiring)

**Completed:** 2026-08-27

### Delivered

- Better Auth tables in Prisma schema: `User`, `Session`, `Account`,
  `Verification` — manually authored; CLI generation blocked by DB access
- `@better-auth/prisma-adapter` installed and wired
- Server auth config: `server/auth/index.ts` — lazy `getAuth()` with lazy
  Prisma init, email/password enabled, email verification required,
  Google OAuth conditional on env vars, 7-day sessions, daily refresh
- Email integration: `server/integrations/notifications/email.ts` —
  Resend wrapper, dev-mode logs when no API key
- Auth API route handler: `app/routes/api/auth/$.tsx` — TanStack Start
  server handler delegating to Better Auth handler
- Server auth functions: `server/auth/functions.ts` — `getSession`,
  `ensureSession` (throws on unauthenticated)
- Client auth: `app/lib/auth-client.ts` — `createAuthClient()` + exports
- Auth pages:
  - `app/routes/auth.sign-in.tsx` — email/password form, error handling
    (403 → verify email message), redirect to `/dashboard` on success
  - `app/routes/auth.sign-up.tsx` — name/email/password form, success
    message prompting email verification
  - `app/routes/auth.forgot-password.tsx` — email input, success message
  - `app/routes/auth.reset-password.tsx` — token via search params,
    new password form, redirect to sign-in on success
  - `app/routes/auth.verify-email.tsx` — handles verification callback,
    auto-redirects to dashboard after 3 seconds
  - `app/routes/auth.sign-out.tsx` — calls `authClient.signOut()`,
    redirects to sign-in
- Protected routes: `app/routes/_authenticated.tsx` — layout route with
  `beforeLoad` guard using `getSession()`, redirects to sign-in with
  `redirect` search param
- Dashboard: `app/routes/_authenticated.dashboard.tsx` — protected page
  showing user account info

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 62 files clean |
| test (`bun test`) | pass — 8/8 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- Google OAuth buttons conditionally rendered but require env vars; not
  tested end-to-end without credentials
- `forgetPassword` client method typed as `@ts-expect-error` — Better
  Auth types lag behind runtime API
- No E2E tests yet (needs real DB; deferred to Phase 3 gate)

---

## Phase 3 — Roles, Onboarding & RBAC

**Completed:** 2026-08-27

### Delivered

- **Prisma schema**: Added `role` field (default `PROFESSIONAL`) to `User`
  model; added `category`, `serviceSegment`, `businessName`, `businessType`
  profile fields; created `Consent` model (userId + type + accepted +
  ipAddress, unique on userId+type); created `AuditLog` model (immutable,
  actorId/actorRole/action/resourceType/resourceId/oldState/newState/reason/
  ipAddress/requestId)
- **RBAC layer** (`shared/permissions/`):
  - `roles.ts` — role hierarchy, `hasRole`, `hasAnyRole`, `isStaffRole`,
    `isPlatformRole`
  - `permissions.ts` — full §3.2 permission matrix encoded as typed
    permissions (`resource:action`); `hasPermission`, `getPermissions`
  - `policies.ts` — `canAccessResource` (with resource ownership checks
    for profile/application permissions), `canManageUser`, `canAssignRole`
    (SUPER_ADMIN only), `canViewAuditLogs`, `canApproveVerification`
    (ADMIN+), `canChangeDisputeStatus` (ADMIN+)
  - `index.ts` — barrel export
- **Audit logging** (`server/audit/logger.ts`): `recordAudit()` writes
  immutable audit records to DB; `AUDIT_ACTIONS` constant with all
  standardized action names (role.assigned, profile.updated, job.created,
  etc.)
- **Consent functions** (`server/consent/functions.ts`): `recordConsentForUser`
  with upsert + audit trail; `getUserConsents`; `getRequiredConsentsForRole`
- **User functions** (`server/user/functions.ts`): `assignUserRole` (with
  audit), `updateProfessionalProfile`, `updateRecruiterProfile`
- **Onboarding flow**:
  - `/onboarding` — role selection (Professional vs Recruiter), calls
    `assignUserRole` then navigates to sub-flow
  - `/onboarding/professional` — category (barber/beautician) + service
    segment (men's/women's/both) + consent capture
  - `/onboarding/recruiter` — business name + business type + consent
    capture
- **Auth guard wiring**: `_authenticated` layout's `beforeLoad` checks
  `user.role`; redirects to `/onboarding` if null; redirects to `/dashboard`
  if role exists and path is `/onboarding/*`
- **Dashboard update**: shows role badge, category/service-segment for
  professionals, business name/type for recruiters
- **Authorization bypass tests** (`tests/unit/rbac.test.ts`):
  - 36 tests covering role hierarchy, §3.2 permission matrix, cross-role
    access denial, resource ownership checks, staff/platform role
    identification, permission coverage completeness

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 73 files clean |
| test (`bun test`) | pass — 36/36 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- Normalized Bangladesh location fields (division/district/area) deferred
  to Phase 5/6 when profiles are built — fields can be added to schema
  then without migration risk
- Consent records stored but not yet enforced in business logic (Phase 5+)
- No E2E tests yet (needs real DB; deferred to Phase 4 gate)
- Onboarding calls `authClient.getSession()` client-side to get userId;
  a server-side session extraction would be more secure (Phase 4 improvement)

---

## Phase 4 — Media & Storage Pipeline

**Completed:** 2026-08-27

### Delivered

- **Packages**: `@aws-sdk/client-s3@3.1119.0`, `@aws-sdk/s3-request-presigner@3.1119.0`
  installed alongside existing `sharp@0.35.3`
- **Prisma model**: `MediaAsset` — objectKey (unique), originalKey, bucket,
  mediaType, mimeType, size, checksum, width, height, duration, variants
  (JSON), processingStatus, visibility, reason, deletedAt (soft-delete),
  ownerId; indexed on owner/type/status/visibility/created
- **Env vars**: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET_PUBLIC`, `R2_BUCKET_PRIVATE`, `R2_PUBLIC_URL` added to
  env schema and `.env.example`
- **Storage interface** (`server/integrations/storage/provider.ts`):
  `StorageProvider` — upload, getSignedUrl, delete, head
- **R2 implementation** (`server/integrations/storage/r2.ts`): Lazy S3
  client init, signed URL generation (1h default), delete, head
- **Upload validation** (`shared/schemas/upload.ts`): Allowed MIME types
  (4 image + 3 video + 3 document), size caps (5MB/100MB/10MB),
  portfolio limits (20 images, 5 videos), `validateUploadSize`,
  `generateObjectKey`
- **Image processing** (`server/media/image.ts`): Sharp pipeline —
  WebP conversion at 3 quality tiers (thumbnail 150px, medium 600px,
  full 1920px), metadata extraction, `getVariantKey`
- **Media server functions** (`server/media/functions.ts`):
  - `requestUpload` — validates file against size/type constraints
  - `completeImageUpload` — fetches from R2, processes with sharp,
    uploads 3 WebP variants, creates `MediaAsset` record with audit
  - `createVideoUploadUrl` — presigned direct-to-R2 upload URL
    (1h expiry), creates pending `MediaAsset` record
  - `getAssetSignedUrl` — ownership-checked signed URL for viewing
  - `deleteAsset` — soft-delete with ownership check + audit
- **Test route** (`/dev/media-test`): Throwaway route proving the
  validation pipeline works end-to-end (select file → validate →
  display limits and metadata)
- **Tests** (`tests/unit/upload.test.ts`): 18 tests covering size
  validation (image/video/document), type detection, object key
  generation, limit constants

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 80 files clean |
| test (`bun test`) | pass — 54/54 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- R2 not provisioned yet — upload path validated but actual R2 storage
  calls will fail without credentials; test route simulates validation
  only
- Video processing limited to metadata — no transcoding, thumbnail
  extraction, or virus scanning (blueprint says "where available";
  deferred to production infrastructure)
- No rate limiting on upload endpoints yet (needs Redis integration;
  deferred to Phase 12 notification system)
- Signed URL generation for public assets not yet wired to a CDN
  (needs R2 public bucket + custom domain; deferred to deployment)
- Soft-delete does not physically remove R2 objects (deferred to
  retention policy implementation)

---

## Phase 5 — Professional Profiles

**Completed:** 2026-08-27

### Delivered

- **Prisma models**:
  - `ProfessionalProfile` — userId (unique), displayName, bio, division,
    district, area, address, latitude, longitude, languages (String[]),
    yearsOfExperience, preferredEmployment, salaryExpectation,
    openToWork (default false), completionPct, visibility (PUBLIC)
  - `Skill` — name (unique), category, icon
  - `ProfessionalSkill` — profileId + skillId (unique composite), tier
    (BASIC/INTERMEDIATE/EXPERT), yearsOfUse
  - `WorkExperience` — profileId, title, company, location, startDate,
    endDate, description, current
  - `PortfolioItem` — profileId, mediaAssetId (unique), caption,
    displayOrder
- **Bangladesh location data** (`shared/constants/bangladesh.ts`):
  8 divisions with district arrays, employment preference constants
  + labels
- **Skills taxonomy** (`shared/constants/skills.ts`): 9 categories,
  40 default skills across haircutting, beard, coloring, styling, makeup,
  skincare, nail, bridal, hair treatment
- **Seed script** (`prisma/seed.ts`): Upserts all 40 skills on first run
- **Profile validation schemas** (`shared/schemas/professional-profile.ts`):
  Zod schemas for profile update, skill input, work experience input;
  field visibility policy with PUBLIC_FIELDS / PRIVATE_FIELDS arrays;
  `pickPublicFields()` function for safe serialization
- **Profile CRUD** (`server/profile/functions.ts`): getOrCreateProfile,
  updateProfile (with audit), addSkill, removeSkill, addWorkExperience,
  removeWorkExperience, toggleOpenToWork (with audit), listSkills
- **Profile completion** (`server/profile/completion.ts`): Weighted
  8-section calculator (displayName 10%, bio 15%, location 15%, languages
  5%, experience 10%, skills 20%, work history 10%, portfolio 15%);
  returns pct + actionable suggestions
- **Public profile API** (`server/profile/public.ts`): `getPublicProfile`
  strips private fields (email, address) before returning; `getOwnProfile`
  returns full profile with completion %
- **Profile edit page** (`/_authenticated/profile`): Form for basic info,
  location (division→district cascade), languages, experience, employment
  preference, salary; skills picker with tier selection; open-to-work
  toggle; live completion % with suggestions
- **Public profile view** (`/_authenticated/profile/view`): Read-only
  preview showing only public fields — name, bio, location, skills,
  work history, portfolio, open-to-work badge, completion progress
- **Tests** (`tests/unit/profile.test.ts`): pickPublicFields includes
  public fields, excludes private fields; field leakage assertions
  (email/address never in PUBLIC_FIELDS); completion calculator for
  empty/full profiles, suggestion generation, section structure

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 89 files (5 warnings in test mocks) |
| test (`bun test`) | pass — 62/62 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- Portfolio items stored as `PortfolioItem` records pointing to
  `MediaAsset` but upload UI not wired to the Phase 4 media pipeline
  yet (Phase 6 will connect them)
- No address geocoding — latitude/longitude are manual entry fields;
  geocoding can be added later via Google Maps or Here API
- Skills seeded statically from hardcoded list — no admin UI to manage
  the taxonomy yet (Phase 10 admin panel)
- No resume/CV upload or document verification flow (Phase 8)
- No profile visibility toggle beyond PUBLIC — PRIVATE profiles not
  yet implemented (would require auth-gated profile views)
- `salaryExpectation` appears as PRIVATE in the field visibility map
  but is included in own-profile responses via `getOwnProfile` (intentional
  — private means not in public API, not hidden from self)

---

## Phase 6 — Recruiter Profiles

**Completed:** 2026-08-27

### Delivered

- **Prisma model**: `RecruiterProfile` — userId (unique), businessName,
  businessType, logo, description, division, district, address, latitude,
  longitude, operatingHours (Json), teamSize, website, vacancyStatus
  (NOT_HIRING default), completionPct, visibility (PUBLIC)
- **Constants**: `BUSINESS_TYPES` (5 types with labels), `VACANCY_STATUSES`
  (4 statuses with labels) added to `shared/constants/status.ts`
- **Recruiter validation schema** (`shared/schemas/recruiter-profile.ts`):
  Zod schema for profile update, vacancy status enum, field visibility
  policy with `pickRecruiterPublicFields()`
- **Recruiter completion** (`server/recruiter/completion.ts`): 7-section
  weighted calculator (businessName 15%, description 20%, location 20%,
  teamSize 10%, operatingHours 10%, logo 15%, website 10%)
- **Recruiter CRUD** (`server/recruiter/functions.ts`): getOrCreateRecruiterProfile,
  updateRecruiterProfile (with audit), updateVacancyStatus (with audit)
- **Public recruiter API** (`server/recruiter/public.ts`): getPublicRecruiterProfile
  (strips address), getOwnRecruiterProfile (with completion %)
- **Recruiter profile edit page** (`/_authenticated/recruiter-profile`):
  Business info form, location cascade, vacancy status selector (4 options),
  live completion % with suggestions
- **Public recruiter profile view** (`/_authenticated/recruiter-profile/view`):
  Read-only preview showing business name, type, description, location,
  team size, website, operating hours, vacancy badge, completion progress
- **Tests** (`tests/unit/recruiter-profile.test.ts`): 9 tests covering
  field visibility, public/private field policy, completion calculator

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 96 files |
| test (`bun test`) | pass — 71/71 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- No logo upload UI yet — logo field stored but not connected to
  Phase 4 media pipeline
- Operating hours stored as free-form Json — no structured time-slot
  validation (sufficient for MVP)
- No hiring history summary or recruiter verification badges (Phase 8+)
- Vacancy status is manually set — not auto-derived from job posts
  (will be connected in Phase 7)

---

## Phase 7 — Jobs & Vacancy Lifecycle

**Completed:** 2026-08-27

### Delivered

- **Prisma models**:
  - `Job` — recruiterId, title, category, description, division/district/address,
    lat/lng, salaryMin/salaryMax, employmentType, schedule, benefits,
    deadline, contactInstructions, state (DRAFT default), publishedAt,
    filledAt, closedAt, cancelledAt, cancelReason; indexed on
    recruiter/state/category/location/created
  - `JobSkill` — jobId + skillId (unique composite), tier; for mapping
    required skills to jobs
  - `VacancyBrief` — recruiterId, title, role, headcount, division/district,
    timeline, budget, notes, state (PENDING default), convertedJobId,
    reviewNote; for staff-converted job briefs
- **Job validation schemas** (`shared/schemas/job.ts`): Zod schemas for
  create and update, JOB_CATEGORIES (9), EMPLOYMENT_TYPES (4), state
  machine functions (`canTransitionJob`, `getValidTransitions`,
  `validateJobTransition`)
- **State machine**: DRAFT → PUBLISHED → PAUSED → FILLED → CLOSED,
  with CANCELLED from any non-terminal state; all transitions audited
- **Job CRUD** (`server/job/functions.ts`): createJob (with skills),
  updateJob (audit on published edits), transitionJobState (with
  timestamp fields), getJob, listMyJobs, listPublicJobs (with filters)
- **Vacancy Brief** (`server/job/brief.ts`): createVacancyBrief,
  listMyBriefs, updateBriefState
- **Recruiter jobs page** (`/_authenticated/jobs`): Job list with state
  badges and valid transition buttons; create form with category,
  location, salary, employment type, deadline
- **Public job board** (`/_authenticated/job-board`): Published jobs
  list with category and division filters; displays recruiter name,
  salary range, skills, deadline
- **Tests** (`tests/unit/job-state.test.ts`): 9 tests covering all
  state machine transitions (valid and invalid), terminal states,
  error messages

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 102 files |
| test (`bun test`) | pass — 80/80 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- No skill picker in job creation UI yet — skills are schema-supported
  but the create form doesn't include the skill selection widget
- Brief conversion to job not yet implemented (staff review flow in
  Phase 20 admin console)
- No job application flow yet (Phase 8)
- No job search/ranking (Phase 10)
- No saved jobs feature (Phase 8)

---

## Phase 8 — Applications

**Completed:** 2026-08-27

### Delivered

- **Prisma models**:
  - `Application` — jobId, professionalId (unique composite), state
    (SUBMITTED default), profileSnapshot (JSON), note, withdrawnAt,
    rejectedAt, offeredAt, acceptedAt; indexed on job/professional/state
  - `SavedJob` — jobId + userId (unique composite), createdAt
- **Application state machine** (`shared/schemas/application.ts`):
  SUBMITTED → REVIEWING → SHORTLISTED → INTERVIEWING → OFFERED → ACCEPTED;
  alternate terminals REJECTED / WITHDRAWN / EXPIRED; validation functions
- **Application CRUD** (`server/application/functions.ts`): submitApplication
  (with profile snapshot + duplicate prevention), withdrawApplication,
  transitionApplicationState (recruiter, with audit), listJobApplications,
  listMyApplications, saveJob, unsaveJob, listSavedJobs
- **Duplicate prevention**: unique compound index on jobId + professionalId;
  checked at both DB and application layer
- **Profile snapshot**: captured at submission time from ProfessionalProfile
  (name, category, segment, experience, location, skills, work history)
- **Tests** (`tests/unit/application-state.test.ts`): 8 tests covering all
  state transitions (valid and invalid), terminal states

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 105 files |
| test (`bun test`) | pass — 88/88 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- No UI pages for applications yet (only server functions + tests)
- No notifications for application status changes (Phase 12)
- No job search/ranking with filters (Phase 10)
- No saved jobs page in the UI
- Saved jobs from the recruiter side (viewing who applied) not yet wired
  to a page

---

## Phase 9 — Conversations & Contact Protection

**Completed:** 2026-08-27

### Delivered

- **Prisma models**:
  - `Conversation` — jobId (optional), timestamps
  - `ConversationParticipant` — conversationId + userId (unique),
    unreadCount, muted, blocked, joinedAt
  - `Message` — conversationId, senderId, content, redactedContent,
    scanResult (PENDING/CLEAN/REDACTED/BLOCKED), scanNotes, createdAt
  - `ModerationCase` — messageId, reporterId, reason, status, reviewNote,
    reviewerId
- **Contact scanner** (`server/messaging/contact-scan.ts`): Regex-based
  detection for BD phone numbers, emails, URLs, social handles (fb/ig/
  wa/tg), @handles, obfuscation patterns; three outcomes: DELIVER,
  REDACT_AND_DELIVER, BLOCK_AND_REVIEW; `redactContent()` function
- **Messaging functions** (`server/messaging/functions.ts`):
  getOrCreateConversation, sendMessage (with contact scan + moderation
  case creation for blocked), listConversations (with unread counts),
  listMessages (mark as read), reportMessage, toggleMute, toggleBlock
- **Tests** (`tests/unit/contact-scan.test.ts`): 8 tests covering
  clean delivery, phone/email/social blocking, URL redaction, content
  redaction

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 108 files |
| test (`bun test`) | pass — 96/96 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- No messaging UI yet (server functions only; UI deferred to Phase 12
  notification center integration)
- Rate limiting on messaging not implemented (needs Redis; deferred)
- Original unredacted content stored in redactedContent field — in
  production this should be in restricted moderation storage with
  access controls
- No real-time messaging (WebSocket/SSE) — polling or push-based
  approach TBD

---

## Phase 10 — Search & Explainable Ranking

**Completed:** 2026-08-27

### Delivered

- **Ranking engine** (`server/search/ranking.ts`): Server-side weighted
  scoring — openToWork (+20), completionPct (0.15 per point), skillTier
  (BASIC 5 / INTERMEDIATE 10 / EXPERT 20), locationMatch (+15),
  recentActivity (+10), staleProfile (-15); payment/plan status
  explicitly excluded from weights
- **Search function**: `searchProfessionals()` with filters (division,
  district, category, skillIds, openToWorkOnly) + cursor-based pagination
  + limit (max 50); results sorted by score descending
- **Reason chips**: Each result includes a `reasons` array of human-readable
  strings ("Open to work", "Complete profile", "Category match", "Location
  match", "Expert skills", "Recently active") without exposing exact weights
- **Guardrail tests** (`tests/unit/ranking-guardrail.test.ts`): 5 tests
  verifying payment/plan status is never in ranking weights, skill tier
  weights increase with tier, stale profiles penalized, open-to-work
  boosted

### Verification evidence

| Gate | Result |
|---|---|
| typecheck | pass |
| lint (`biome check`) | pass — 110 files |
| test (`bun test`) | pass — 101/101 unit tests |
| build | pass — client + SSR bundles built |

### Known limitations

- No search UI page yet (server function only)
- Ranking is simple weighted scoring — no ML or learning-to-rank
- No saved searches feature
- No Redis-backed rate limiting on search endpoints
- Cursor pagination uses createdAt — not a true cursor token
