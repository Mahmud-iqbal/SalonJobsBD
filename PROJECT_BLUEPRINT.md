# Salon Jobs BD — AI-Readable Project Blueprint

**Document status:** Implementation source of truth  
**Project name:** Salon Jobs BD  
**Domain:** `SalonJobsBD.com`  
**Primary market:** Bangladesh  
**Prepared:** August 2026  
**Audience:** Founders, product owners, software engineers, AI coding agents, designers, QA, and operations staff

---

## 1. How an AI Coding Agent Must Use This Document

This document is the canonical product and engineering specification for Salon Jobs BD. An AI coding agent must read it before creating or modifying code. The agent must not invent a competing architecture, rename domain concepts without approval, or implement deferred features inside the MVP.

When requirements conflict, use this priority order: **security and privacy, explicit acceptance criteria, business rules, data integrity, usability, visual polish, optimization**. If a requirement is ambiguous, preserve data and user safety, choose the smallest reversible implementation, and record the decision in `docs/decisions/` rather than silently guessing.

Every feature must be implemented in vertical slices: database model, domain/service logic, authorization, server endpoint, UI state, validation, audit event, tests, and documentation. A feature is not complete merely because its screen renders.

### AI operating rules

| Rule                   | Required behavior                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Inspect before editing | Read relevant existing files, package scripts, schema, and tests before changing them.                                |
| Small changes          | Prefer focused commits and limited-scope edits. Do not refactor unrelated code.                                       |
| Type safety            | Use strict TypeScript. Avoid `any`; create explicit types and schemas.                                                |
| Server authority       | Treat the server as authoritative for permissions, payments, ranking, verification, disputes, and contact protection. |
| Validation             | Validate all untrusted input at the boundary with shared schemas.                                                     |
| Privacy                | Never log raw NID data, secrets, payment credentials, or unredacted contact details.                                  |
| Auditability           | Record important state changes with actor, time, reason, and target entity.                                           |
| Reversibility          | Use status transitions and soft deletion where historical integrity matters.                                          |
| Test-first thinking    | Add or update tests before declaring a business-critical flow complete.                                               |
| Documentation          | Update feature documentation and decision records with material architecture changes.                                 |

---

## 2. Product Definition

Salon Jobs BD is a verified employment marketplace connecting barbers and beauticians with salons, barbershops, recruiters, and staffing agencies. The platform is designed around a trust layer that combines identity verification, practical skill verification, work history, portfolios, availability signals, two-way reviews, and structured public dispute records.

The initial strategy is to launch in one focused city or district. The existing salon and training center seed both marketplace sides: the salon provides demand and real hiring activity, while the training center provides a pre-vetted professional pipeline and an assessment location.

### 2.1 Product goals

1. Enable a professional to create a credible, portable profile.
2. Enable a recruiter to discover and contact relevant professionals quickly.
3. Establish separate **identity verification** and **skill verification** trust signals.
4. Support job posting, applications, messaging, hiring records, and placement tracking.
5. Protect placement revenue by keeping communication on-platform and detecting contact sharing.
6. Provide transparent but fair reviews and structured dispute history.
7. Give administrators tools to moderate, verify, investigate, and measure the marketplace.
8. Keep infrastructure portable through PostgreSQL, Redis, S3-compatible storage, Docker, and a VPS deployment model.

### 2.2 Non-goals for MVP

The MVP must not include multi-city expansion, subscriptions, featured paid boosts, live voice/video calling, fully automated assessment grading, a native mobile application, international hiring, payroll, employee benefits, or a general-purpose social network. These may be designed later but must remain behind explicit feature flags or outside the initial release.

### 2.3 Product principles

| Principle                            | Meaning                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| Trust before volume                  | A smaller verified pool is more valuable than a large unverified directory.           |
| Simple entry, progressive completion | Sign-up asks for basics; profile completion improves visibility over time.            |
| Two-sided fairness                   | Professionals and recruiters both receive reputation and dispute protections.         |
| Server-enforced trust                | Badges, tiers, ranking, fees, and visibility cannot be changed by the browser.        |
| Human-in-the-loop moderation         | High-impact verification and disputes require operational review.                     |
| Bangladesh-first                     | Support local language, location structure, payment methods, and operating practices. |
| Portable technology                  | Avoid irreversible dependence on a single proprietary platform.                       |

---

## 3. Users, Roles, and Permissions

### 3.1 User types

| Role         | Purpose                                                        | Core capabilities                                                                                          |
| ------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Professional | Barber or beautician seeking work or displaying availability   | Profile, skills, portfolio, applications, messaging, reviews, disputes, verification booking               |
| Recruiter    | Salon, barbershop, recruiter, or staffing agency hiring talent | Business profile, vacancies, job posts, candidate search, applications, messaging, hiring records, reviews |
| Moderator    | Operational reviewer                                           | Review flagged content, messages, profiles, reviews, and basic disputes                                    |
| Admin        | Delegated platform operator                                    | Manage users, verification queues, disputes, payments, jobs, taxonomies, and reports                       |
| Super Admin  | Platform owner                                                 | Full access, role management, financial controls, system configuration, audit access                       |

A single account may eventually support more than one operating profile, but MVP should use one primary account role per user to reduce complexity. Role changes must be audited and restricted to authorized staff.

### 3.2 Permission model

Use RBAC plus resource ownership checks. A role alone is never sufficient for access to a specific record.

| Resource/action               |          Professional |             Recruiter |  Moderator |                 Admin |           Super Admin |
| ----------------------------- | --------------------: | --------------------: | ---------: | --------------------: | --------------------: |
| Edit own profile              |                   Yes |                   Yes |         No |               Support |                   Yes |
| Search professionals          |            No/limited |                   Yes |        Yes |                   Yes |                   Yes |
| Create job post               |                    No |                   Yes |         No |               Support |                   Yes |
| Apply to job                  |                   Yes |                    No |         No |                    No |                   Yes |
| View raw contact data         |      Never by default |      Never by default |      Never | Controlled audit-only | Controlled audit-only |
| Review moderation queue       |                    No |                    No |        Yes |                   Yes |                   Yes |
| Approve identity verification |                    No |                    No | No/limited |                   Yes |                   Yes |
| Assign skill tier             |                    No |                    No |         No |                   Yes |                   Yes |
| Change dispute status         |                    No |                    No |  Recommend |                   Yes |                   Yes |
| Manage roles                  |                    No |                    No |         No |                    No |                   Yes |
| View financial reports        | Own transactions only | Own transactions only |         No |                   Yes |                   Yes |

---

## 4. Functional Scope by Release

### 4.1 MVP

The MVP contains professional and recruiter onboarding, basic profiles, profile completion prompts, identity verification integration or manual verification fallback, job posts, professional search, applications, in-platform messaging, contact scanning, availability signals, business vacancy summary, portfolio uploads, notifications, and a first operational admin view.

### 4.2 V1

V1 adds paid practical skill verification, assessment scheduling, assessor workflows, Basic/Intermediate/Expert tiers, tier-based search filters, two-way reviews tied to completed engagements, and a complete admin dashboard.

### 4.3 V2

V2 adds a mature in-house recruitment pipeline, partner assessment sites, structured disputes, public dispute history, right of reply, stronger analytics, and operational tooling for placement tracking.

### 4.4 V3 and later

V3 adds recruiter subscriptions, featured profiles, expansion to new areas and service categories, and additional payment integrations. Future work may include job briefs, mobile apps, LiveKit calling, multilingual expansion, and advanced recommendations.

---

## 5. Recommended Technology Architecture

The locked application stack is **TanStack Start, TanStack Query, TypeScript, Prisma, PostgreSQL on Neon, Better Auth, Resend, shadcn/ui with Base UI, Tailwind CSS, and a green visual theme**. Initialize the interface with the project owner’s command:

```bash
bunx --bun shadcn@latest init --preset bInDv2u --template start
```

Use the generated project as the UI foundation and keep the folder structure clean rather than scattering feature code across route files. TanStack Query is the client-side server-state layer. Prisma is the only application data-access ORM. Neon is the PostgreSQL provider; keep the schema portable so the database can move to another PostgreSQL provider later. Better Auth handles Google OAuth and email/password authentication. Resend handles transactional email such as verification messages, password-reset messages, application notifications, assessment invitations, dispute updates, and staff alerts. Payments must be hidden behind an internal payment service interface supporting bKash, Nagad, cash, and cards. Identity and background verification must be hidden behind internal provider interfaces.

### 5.1 Logical architecture

```text
Browser
  |
  v
TanStack Start application
  |-- Route loaders/actions and server functions
  |-- React UI and shadcn/ui components
  |-- Domain services
  |-- Authorization policies
  |-- Payment/verification/storage adapters
  |-- Realtime messaging gateway
  |
  |-- PostgreSQL: durable business data
  |-- Redis: cache, rate limits, pub/sub, presence
  |-- Cloudflare R2: images, portfolio videos, documents
  |-- bKash/Nagad/card providers: payment execution
  |-- NID verification provider: identity result/reference only
```

### 5.2 Architectural boundaries

The system must use the following layers:

1. **Presentation layer:** routes, loaders, actions, forms, UI components, and view models.
2. **Application layer:** use cases such as `CreateJob`, `ApplyToJob`, `SendMessage`, `BookAssessment`, and `ResolveDispute`.
3. **Domain layer:** business rules, state transitions, ranking calculations, permission policies, and value objects.
4. **Infrastructure layer:** Prisma repositories, Redis client, R2 client, payment adapters, verification adapters, email/SMS adapters, and logging.
5. **Shared layer:** validation schemas, enums, error types, formatting, constants, and reusable utilities.

Presentation code must not call Prisma directly. Business rules must not be duplicated in React components. External providers must be accessed through interfaces so they can be replaced in tests or during migration.

---

## 6. Repository and Folder Structure

Use a modular monolith first. Do not split into microservices until scale or team boundaries justify it.

```text
salon-jobs-bd/
├── .env.example
├── .gitignore
├── README.md
├── Dockerfile
├── docker-compose.yml
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── public/
│   ├── brand/
│   ├── icons/
│   └── locales/
├── app/
│   ├── routes/
│   │   ├── _public/
│   │   ├── auth/
│   │   ├── professional/
│   │   ├── recruiter/
│   │   ├── jobs/
│   │   ├── messages/
│   │   ├── verification/
│   │   ├── disputes/
│   │   └── admin/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── profile/
│   │   ├── jobs/
│   │   ├── messaging/
│   │   ├── verification/
│   │   ├── reviews/
│   │   ├── disputes/
│   │   └── admin/
│   ├── features/
│   │   ├── auth/
│   │   ├── professionals/
│   │   ├── recruiters/
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── messaging/
│   │   ├── verification/
│   │   ├── reviews/
│   │   ├── disputes/
│   │   ├── payments/
│   │   └── notifications/
│   ├── styles/
│   └── router.tsx
├── server/
│   ├── auth/
│   ├── db/
│   │   ├── prisma.ts
│   │   └── repositories/
│   ├── domain/
│   │   ├── users/
│   │   ├── professionals/
│   │   ├── recruiters/
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── messaging/
│   │   ├── verification/
│   │   ├── reviews/
│   │   ├── disputes/
│   │   ├── payments/
│   │   └── notifications/
│   ├── services/
│   ├── policies/
│   ├── integrations/
│   │   ├── payments/
│   │   ├── identity/
│   │   ├── storage/
│   │   ├── notifications/
│   │   └── search/
│   ├── jobs/
│   ├── realtime/
│   └── observability/
├── shared/
│   ├── schemas/
│   ├── types/
│   ├── constants/
│   ├── errors/
│   ├── permissions/
│   └── utils/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── fixtures/
│   └── factories/
├── scripts/
│   ├── seed-demo-data.ts
│   ├── verify-env.ts
│   └── backup-database.sh
└── docs/
    ├── product-requirements.md
    ├── architecture.md
    ├── api-conventions.md
    ├── operations-runbook.md
    ├── security-and-privacy.md
    ├── moderation-guide.md
    ├── assessment-guide.md
    ├── decisions/
    └── prompts/
```

### Folder rules

A route should orchestrate a use case and map data to a view model. A feature module owns feature-specific UI and client behavior. A domain module owns business logic. A repository owns persistence access. Integrations own provider-specific code. Shared code must remain generic and must not import feature modules.

---

## 7. Core Domain Model

Use UUIDs for public identifiers. Store timestamps in UTC. Use explicit enums for lifecycle states. Use soft deletion for user-generated records that may be relevant to disputes, reviews, payments, or audits.

### 7.1 Essential entities

| Entity                    | Purpose                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `User`                    | Authentication identity and account status.                                                            |
| `ProfessionalProfile`     | Barber/beautician professional identity, biography, location, availability, and trust summary.         |
| `RecruiterProfile`        | Salon, shop, agency, or business identity.                                                             |
| `Skill`                   | Controlled taxonomy item such as haircutting, coloring, makeup, skincare, beard styling, or nail care. |
| `ProfessionalSkill`       | Professional-to-skill relationship with experience metadata.                                           |
| `WorkExperience`          | Employment history.                                                                                    |
| `PortfolioItem`           | Image/video work sample stored in R2.                                                                  |
| `Job`                     | Recruiter vacancy with requirements and lifecycle.                                                     |
| `JobSkill`                | Required or preferred skills for a job.                                                                |
| `Application`             | Professional application to a job.                                                                     |
| `Conversation`            | Two-party or authorized support conversation.                                                          |
| `ConversationParticipant` | User membership and read state.                                                                        |
| `Message`                 | Server-scanned in-platform message.                                                                    |
| `ContactScanResult`       | Detection/redaction metadata for a message.                                                            |
| `Engagement`              | Confirmed hiring relationship used for reviews and placement tracking.                                 |
| `Review`                  | Two-way review associated with an engagement.                                                          |
| `IdentityVerification`    | Provider reference and verification state; never raw NID.                                              |
| `SkillAssessment`         | Paid assessment booking, assessor, location, score, and tier.                                          |
| `TrainingBooking`         | Paid upskilling session.                                                                               |
| `Dispute`                 | Structured issue tied to an engagement/job.                                                            |
| `DisputeResponse`         | Right-of-reply response.                                                                               |
| `Payment`                 | Internal payment intent, provider reference, amount, and state.                                        |
| `Placement`               | Successful hire and commission tracking.                                                               |
| `Notification`            | In-app and external notification record.                                                               |
| `ModerationCase`          | Queue item for flagged content or account.                                                             |
| `AuditLog`                | Immutable record of privileged or high-impact actions.                                                 |
| `Location`                | Normalized division, district, area, and optional coordinates.                                         |
| `Report`                  | User-submitted report about content or conduct.                                                        |

### 7.2 Key relationships

```text
User 1--0..1 ProfessionalProfile
User 1--0..1 RecruiterProfile
RecruiterProfile 1--N Job
ProfessionalProfile 1--N Application
Job 1--N Application
Application 0..1--1 Engagement
Engagement 1--N Review
Engagement 0..N--N Dispute
ProfessionalProfile 1--N PortfolioItem
ProfessionalProfile 1--N SkillAssessment
User 1--N ConversationParticipant
Conversation 1--N Message
Message 0..1--1 ContactScanResult
User 1--N AuditLog
```

### 7.3 State machines

**Job:** `DRAFT → PUBLISHED → PAUSED → FILLED → CLOSED`; any non-terminal state may become `CANCELLED` with an audited reason.

**Application:** `SUBMITTED → REVIEWING → SHORTLISTED → INTERVIEWING → OFFERED → ACCEPTED`; alternate terminal states are `REJECTED`, `WITHDRAWN`, and `EXPIRED`.

**Identity verification:** `NOT_STARTED → PENDING → VERIFIED` or `FAILED`; `VERIFIED` may become `EXPIRED` or `REVOKED` after review.

**Skill assessment:** `REQUESTED → PAYMENT_PENDING → SCHEDULED → ATTENDED → ASSESSED → PASSED` or `FAILED`; rescheduling and no-show outcomes must be explicit.

**Dispute:** `OPEN → UNDER_REVIEW → RESOLVED` or `DISMISSED`; all transitions require actor, reason, and timestamp.

**Payment:** `CREATED → PENDING → SUCCEEDED` or `FAILED`; refunds are represented as separate records or explicit refund state, never by deleting the original transaction.

---

## 8. Product Workflows

### 8.1 Professional onboarding

The professional signs up with minimal required information, selects barber or beautician category, confirms a phone or email channel, and lands on a profile-completion checklist. The checklist should prioritize profile photo, location, specialties, experience, portfolio, open-to-work status, and identity verification.

The professional can browse jobs, apply, communicate through protected messaging, book identity/skill verification, book training, receive reviews, and view their public reputation. The professional must be able to control open-to-work visibility without deleting the profile.

### 8.2 Recruiter onboarding

The recruiter creates an account and business profile containing name, business type, address/location, description, hiring contact role, and verification status. The recruiter sees vacancy status prominently and can publish detailed jobs. Candidate search must support skill, tier, identity status, location, open-to-work, experience, and category filters.

### 8.3 Search and ranking

Ranking must be deterministic, explainable, server-side, and configurable. The initial score may combine:

```text
ranking_score =
  open_to_work_boost
+ identity_verified_boost
+ skill_tier_weight
+ location_relevance
+ profile_completion_weight
+ recent_activity_weight
+ quality_signal_weight
- moderation_penalty
- stale_profile_penalty
```

Do not expose exact weights to users unless the product team decides to publish them. Never allow payment alone to override safety, verification failure, moderation penalties, or user preference. Add a reason summary such as “Open to work,” “Identity verified,” or “Intermediate skill tier” to make ranking understandable.

### 8.4 Job and application flow

Recruiters create a draft with title, category, required skills, preferred tier, location, compensation, employment type, schedule, description, and application deadline. Publishing validates all required fields. Professionals apply with a profile snapshot so later profile edits do not rewrite historical application context. Recruiters can progress applications through explicit statuses.

### 8.5 Messaging and contact protection

Messages are submitted to the server, scanned before delivery, and assigned one of three outcomes: `DELIVER`, `REDACT_AND_DELIVER`, or `BLOCK_AND_REVIEW`. Detection patterns must cover phone numbers, emails, social handles, URLs, and common attempts to obfuscate contact information. The system must preserve the original only in restricted, encrypted or access-controlled moderation storage where legally and operationally necessary; normal staff views should show the redacted version.

The browser must never receive private phone/email fields merely because a user can inspect network responses. Messaging authorization must verify conversation membership and relationship rules on every request. Rate limits, abuse reporting, mute/block controls, and moderation escalation are required.

### 8.6 Identity verification

Store provider name, provider reference ID, status, submitted timestamp, decision timestamp, expiry, and failure category. Do not store raw NID number, NID image, or unnecessary identity payload. If a vendor requires temporary data transfer, document retention and deletion behavior in the provider adapter and privacy documentation.

### 8.7 Skill verification and training

A professional requests an assessment, selects a category, pays the fee, and receives available slots. An admin assigns assessor and location. The assessor records structured criteria and a final tier: `BASIC`, `INTERMEDIATE`, or `EXPERT`. Assessment evidence should be stored with controlled access. Training bookings must not automatically grant a tier; only an approved assessment can change the tier.

### 8.8 Reviews

Reviews can be created only by parties of a completed engagement and only within the configured review window. Each side has one review per engagement unless an administrator reopens it. Reviews need moderation/reporting capability. Aggregates should be recalculated transactionally or through a reliable background job.

### 8.9 Public disputes

A dispute is tied to a real job or engagement. Public fields include the parties, job reference, date, issue description, and state. Sensitive evidence, internal notes, and staff decisions remain restricted. The professional or recruiter receiving a dispute can submit one or more responses subject to moderation. Dispute statuses must be factual and neutral; do not display unreviewed allegations as proven misconduct.

### 8.10 Placement and commission

A placement record is created only when a recruiter confirms a successful hire or an authorized admin verifies evidence. Store agreed first-month salary, commission percentage, calculated commission, currency, payment status, source application/job, and dispute/adjustment history. Never calculate commission from client-controlled browser data. Contact protection and placement confirmation require clear terms accepted by users.

---

## 9. Routes and UI Information Architecture

### Public routes

`/`, `/professionals`, `/professionals/:id`, `/recruiters`, `/recruiters/:id`, `/jobs`, `/jobs/:id`, `/how-it-works`, `/trust-and-safety`, `/pricing`, `/help`, `/terms`, `/privacy`.

### Authenticated professional routes

`/dashboard`, `/profile`, `/profile/edit`, `/portfolio`, `/jobs/saved`, `/applications`, `/applications/:id`, `/messages`, `/verification`, `/verification/assessments`, `/training`, `/reviews`, `/disputes`, `/settings`.

### Authenticated recruiter routes

`/recruiter/dashboard`, `/recruiter/profile`, `/recruiter/profile/edit`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`, `/recruiter/jobs/:id/applications`, `/recruiter/candidates`, `/recruiter/candidates/:id`, `/recruiter/messages`, `/recruiter/placements`, `/recruiter/reviews`, `/recruiter/disputes`, `/recruiter/settings`.

### Staff routes

`/admin`, `/admin/users`, `/admin/profiles`, `/admin/verification`, `/admin/assessments`, `/admin/moderation`, `/admin/messages`, `/admin/reviews`, `/admin/disputes`, `/admin/jobs`, `/admin/payments`, `/admin/placements`, `/admin/reports`, `/admin/audit-logs`, `/admin/settings`.

Every protected route must define loading, empty, error, unauthorized, and success states. Destructive or reputation-affecting actions require confirmation and reason capture.

---

## 10. API and Server-Function Conventions

Use typed server functions or route actions with a consistent result envelope:

```ts
type Result<T> =
  | { ok: true; data: T; requestId: string }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
      requestId: string;
    };
```

Use domain-oriented names rather than database-oriented names. Examples include `createJob`, `publishJob`, `searchProfessionals`, `submitApplication`, `sendMessage`, `bookSkillAssessment`, `approveIdentityVerification`, `createDispute`, `respondToDispute`, and `confirmPlacement`.

Error codes must be stable and machine-readable, including `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `RATE_LIMITED`, `PAYMENT_FAILED`, `VERIFICATION_FAILED`, and `MODERATION_REQUIRED`.

Pagination must be cursor-based for feeds and search results. Filtering and sorting must be allowlisted. Never interpolate raw column names or SQL fragments from user input.

---

## 11. Database and Data Integrity Requirements

Use Prisma migrations committed to version control. Add unique constraints for account identity, one profile per user/role, one application per professional per job, one review per party per engagement, provider references, and idempotency keys. Add indexes for job status/location, professional availability/location/tier, message conversation/time, moderation status, payment status, and audit timestamp.

Use transactions for application status transitions, assessment booking, review creation, placement confirmation, commission calculation, and dispute transitions. Use optimistic concurrency or transition guards so two staff members cannot silently overwrite a state change.

Seed development data with clearly fake users, fake documents, fake payments, and test-only provider references. Never seed real personal data.

---

## 12. Storage and Media Rules

Images must be uploaded through validated server actions or controlled presigned flows, processed with `sharp`, and converted to safe WebP variants. Videos must use presigned direct-to-R2 uploads with size/type limits, upload expiry, virus/malware scanning where available, and asynchronous metadata processing.

Store object key, media type, size, checksum, width, height, duration, processing status, owner, visibility, and deletion timestamp. Serve private objects through short-lived signed URLs. Public profile media must still use stable application-controlled access rules rather than exposing unrestricted bucket credentials.

---

## 13. Security, Privacy, and Trust Controls

The platform handles identity, employment, payment, reputation, and dispute data. Apply data minimization, least privilege, encryption in transit, encrypted secrets, secure cookies, CSRF protection where applicable, rate limiting, brute-force protection, input validation, output encoding, and dependency scanning.

Never store raw NID numbers. Never place secrets in client bundles. Never trust role claims supplied by the client. Never allow a user to approve their own verification, modify their own moderation decision, or alter a historical engagement/review without an audited staff action.

All admin actions affecting verification, disputes, reviews, users, payments, placement status, or role assignment require an audit log with actor, target, action, old state, new state, reason, IP/device metadata where legally appropriate, and request ID.

Create and maintain these documents before launch: privacy policy, terms of service, recruiter placement terms, verification consent, dispute policy, review policy, moderation policy, retention/deletion policy, and incident response runbook. Legal and regulatory claims must be reviewed by qualified Bangladesh counsel before production launch.

---

## 14. Payments and External Providers

Create interfaces before provider implementations:

```ts
interface PaymentProvider {
  createPayment(input: CreatePaymentInput): Promise<PaymentIntent>;
  verifyCallback(input: unknown): Promise<VerifiedPaymentEvent>;
  refund(input: RefundInput): Promise<RefundResult>;
}

interface IdentityVerificationProvider {
  startVerification(
    input: StartVerificationInput,
  ): Promise<VerificationReference>;
  getStatus(referenceId: string): Promise<VerificationStatus>;
}
```

Payment callbacks must be authenticated, idempotent, replay-safe, and reconciled against server-created payment intents. Cash payments require manual confirmation with staff identity and evidence. Provider outages must produce a recoverable pending state rather than false success.

Use Redis for cache, presence, pub/sub, throttling, and transient workflows. PostgreSQL remains the source of truth for all durable business state.

---

## 15. Environment and Deployment

Required configuration categories include database URL, Redis URL, auth secret, application URL, R2 endpoint/credentials/bucket, payment provider credentials, identity provider credentials, notification provider credentials, logging configuration, and feature flags. `.env.example` must contain names and safe placeholders only.

Deployment target is a Dockerized TanStack Start application on a DigitalOcean Droplet in Singapore, with managed PostgreSQL and Redis and Cloudflare R2 for objects. Use separate development, staging, and production credentials and buckets. Production database migrations must run as a controlled release step with backup verification.

### Minimum operational setup

| Area              | Requirement                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| Backups           | Automated PostgreSQL backups plus periodic restore tests.                                          |
| Monitoring        | Uptime, error rate, latency, database health, Redis health, storage failures, payment failures.    |
| Logging           | Structured logs with request IDs and privacy redaction.                                            |
| Alerts            | Authentication abuse, payment mismatch, verification failure spikes, queue backlog, disk pressure. |
| Releases          | Staging deployment, migration review, smoke tests, rollback plan.                                  |
| Disaster recovery | Document RPO/RTO targets and rehearse restoration.                                                 |
| Access            | SSH keys, minimal staff accounts, rotation and revocation process.                                 |

---

## 16. Testing Strategy

Testing must cover business rules rather than only screen snapshots.

| Test layer  | Examples                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit        | Ranking weights, state transitions, contact detection, commission calculation, permission policies.                                        |
| Integration | Prisma repositories, transaction boundaries, payment callback idempotency, R2 adapter, verification adapter.                               |
| Component   | Profile completion, job form validation, application status UI, message redaction display.                                                 |
| End-to-end  | Professional onboarding, recruiter job publishing, search, application, messaging, assessment booking, dispute response, admin moderation. |
| Security    | Authorization bypass attempts, rate limits, insecure direct object references, upload validation, secret leakage checks.                   |
| Operational | Backup restore, migration rehearsal, provider outage recovery, queue retry behavior.                                                       |

The release gate is: typecheck passes, lint passes, unit/integration tests pass, critical E2E flows pass, migration is reviewed, no high-severity security findings remain, and a staging smoke test succeeds.

---

## 17. Analytics and Success Metrics

Track privacy-conscious product events with actor type and anonymized identifiers where possible. Initial metrics include professional sign-up completion, recruiter sign-up completion, profile completion, identity verification conversion, skill assessment booking, search-to-profile view, profile-to-contact, job post publication, application conversion, response time, placement conversion, dispute rate, message redaction rate, repeat recruiter activity, and verification revenue.

Do not optimize only for registrations. The north-star operational measure is **verified, successful employment connections in the launch area**, supported by quality, safety, and repeat usage metrics.

---

## 18. Detailed Phase-by-Phase Implementation Guide

The project must be implemented in the following order. Do not begin a later phase until the previous phase meets its exit criteria. Each phase must produce working software, tests, documentation, and a short decision log.

### Phase 0 — Product and engineering foundation

**Objective:** establish a clean, reproducible codebase before building marketplace features.

**Implementation tasks:**

1. Create the TanStack Start project using `bunx --bun shadcn@latest init --preset bInDv2u --template start`.
2. Confirm the generated project uses TypeScript, Tailwind, shadcn components, and Base UI-compatible primitives.
3. Create the agreed folder structure for `app`, `server`, `shared`, `prisma`, `tests`, and `docs`.
4. Configure strict TypeScript, formatting, linting, Vitest, Playwright, and production builds.
5. Add local development configuration and Neon development/staging environment variables without committing secrets.
6. Add Prisma, create the initial schema, configure migrations, and add a seed script with fake data.
7. Add TanStack Query provider, query-key conventions, mutation conventions, error boundaries, and toast handling.
8. Configure the green design system: semantic CSS variables, accessible contrast, typography, buttons, badges, forms, cards, tables, dialogs, tabs, and status colors.
9. Add Better Auth configuration for email/password and Google sign-in, including account linking rules, email verification, password reset, session handling, and protected route helpers.
10. Add Resend integration behind a notification service with development email logging and production templates.
11. Add request IDs, structured server logging, environment validation, generic error responses, and an initial README.

**Exit criteria:** a new developer can install dependencies, run the app, connect to the development database, sign in with email/password or Google in a configured environment, receive a test email through the Resend adapter, run migrations, run tests, and build the application.

### Phase 1 — Identity, roles, and onboarding

**Objective:** allow barbers, beauticians, salons, and recruiters to enter the platform safely.

**Implementation tasks:**

1. Create user, session, account, role, consent, and audit models required by Better Auth and application permissions.
2. Support the primary account roles `PROFESSIONAL`, `RECRUITER`, and staff roles `MODERATOR`, `ADMIN`, and `SUPER_ADMIN`.
3. Build sign-up, sign-in, sign-out, Google OAuth, email verification, forgot-password, reset-password, and account settings flows.
4. Build role selection and onboarding routing. A professional chooses barber or beautician and men’s, women’s, or both service categories. A recruiter chooses salon, barbershop, staffing agency, or other approved business type.
5. Add normalized Bangladesh location fields: division, district, area, address, and optional map coordinates.
6. Add consent capture for terms, privacy, communication, background verification, and marketplace/placement terms where required.
7. Add server-side RBAC and ownership policies before building private dashboards.

**Exit criteria:** users can create the correct account type, verify their email, sign in with either supported method, reach the correct dashboard, and cannot access another role’s private pages or records.

### Phase 2 — Professional and recruiter profiles

**Objective:** create the portable professional record and the recruiter business record.

**Implementation tasks:**

1. Build the professional profile with name, display name, profile photo, biography, category, gender/service segment, location, languages, years of experience, specialties, employment preference, salary expectation, and contact-safe public fields.
2. Build the recruiter/salon profile with business name, business type, logo, description, location, operating hours, team size, hiring history summary, and verification state.
3. Add controlled skills and specialties for barbering and beautician services, including haircutting, beard grooming, coloring, styling, makeup, skincare, nail care, bridal services, and hair treatment.
4. Add work history, education/training history, certificates, portfolio images, and portfolio videos using validated storage workflows.
5. Add the profile completion percentage. Compute it on the server from weighted required and recommended sections, store a snapshot only when useful for analytics, and show exactly which actions improve completion.
6. Add profile visibility settings and a public/private field policy. Private contact details must not be returned in public profile queries.
7. Add `openToWork` for professionals and `vacancyStatus` plus vacancy summary for recruiters.

**Exit criteria:** a professional and recruiter can publish useful public profiles, completion percentage is accurate and explainable, media uploads are validated, and private fields never appear in public or unauthorized responses.

### Phase 3 — Jobs, vacancy briefs, and applications

**Objective:** support the full salon-to-barber and barber-to-salon hiring loop.

**Implementation tasks:**

1. Build recruiter job creation with title, role category, required skills, preferred skill tier, location, salary/budget, employment type, schedule, benefits, description, deadline, and contact-safe application instructions.
2. Build job lifecycle states: draft, published, paused, filled, closed, and cancelled.
3. Build professional job discovery with filters for category, location, skills, tier, identity verification, compensation, schedule, and recruiter type.
4. Build saved jobs, application submission, application withdrawal, recruiter review, shortlist, interview, offer, acceptance, rejection, and expiry states.
5. Create an application snapshot so the profile state at application time remains historically available.
6. Add the **Vacancy Brief System** as a fast structured request. A recruiter submits role, required skills, number of people, location, start timeline, salary/budget, employment type, and notes. Staff can convert an approved brief into one or more job posts or use it for assisted recruitment.
7. Add notifications for new applications, status changes, saved-job reminders, and recruiter responses through in-app notifications and Resend email where appropriate.

**Exit criteria:** a recruiter can publish a vacancy, a professional can discover and apply, both sides can track status, duplicate applications are blocked, and a vacancy brief can be reviewed and converted into a job.

### Phase 4 — Search, ranking, and protected communication

**Objective:** make relevant discovery fast while protecting users and placement revenue.

**Implementation tasks:**

1. Build server-side professional search for recruiters and job search for professionals.
2. Add explainable ranking based on open-to-work/vacancy relevance, verification state, skill tier, location, profile completion, recent activity, and moderation status.
3. Add pagination, indexed filters, sorting allowlists, empty states, and saved searches where useful.
4. Build conversations between professional and recruiter around a job or application. Support read state, unread counts, message timestamps, reporting, mute, and block controls.
5. Scan every outbound message on the server for phone numbers, email addresses, URLs, social handles, and obfuscated contact-sharing patterns.
6. Implement `DELIVER`, `REDACT_AND_DELIVER`, and `BLOCK_AND_REVIEW` outcomes with moderation cases and audit events.
7. Add rate limits and abuse controls for sign-in, search, job applications, messages, and reports.

**Exit criteria:** search results are filtered and ranked on the server, open-to-work materially improves professional discovery, messages do not expose raw contact details, flagged content reaches staff, and abuse limits are tested.

### Phase 5 — Identity verification and background checks

**Objective:** establish trustworthy identity and safety signals without storing unnecessary sensitive data.

**Implementation tasks:**

1. Add identity-verification status and provider-reference models. Store only verification result, provider, reference, timestamps, expiry, and failure category; never store raw NID numbers unless legally approved and strictly required.
2. Add the background-check workflow as a separate trust process with consent, request, pending, in-review, cleared, needs-more-information, failed, expired, revoked, and cancelled states.
3. Build an internal provider interface so background-check vendors can be changed without changing domain logic.
4. Build staff review screens for identity and background checks, including controlled evidence access, decision reason, and audit trail.
5. Show separate public badges for identity verified and background check cleared. Do not merge them into a misleading single badge.
6. Add notifications for request received, additional information required, approved, failed, expired, and revoked states.

**Exit criteria:** users can request identity/background verification with consent, staff can review results, providers can be replaced through adapters, public badges are accurate, and sensitive data is minimized.

### Phase 6 — Practical skill verification at the facility

**Objective:** verify real barber and beautician skills through an approved in-person process.

**Implementation tasks:**

1. A professional submits a skill-verification application selecting category, specialties, experience level, and preferred assessment location.
2. Staff reviews the application and either rejects it with a reason, requests more information, or approves it for assessment scheduling.
3. On approval, the system creates an assessment invitation and sends a Resend email containing facility address, available slots, preparation instructions, required documents, cancellation policy, and a secure acceptance link.
4. The professional selects or confirms a slot. Staff assigns an assessor and facility room/location.
5. The assessor uses an internal rubric appropriate to barber or beautician work. The rubric must support criteria, score, notes, evidence, attendance, and final tier.
6. The assessment outcome is `BASIC`, `INTERMEDIATE`, `EXPERT`, `FAILED`, or `NO_SHOW`. Training attendance alone must never grant a skill tier.
7. Approved tiers appear as a separate skill-verification badge and affect ranking only through server-side policy.
8. Add rescheduling, cancellation, refund/credit handling, expiry, reassessment, assessor conflict checks, and decision audit logs.

**Exit criteria:** the complete application → review → approval → facility invitation → scheduling → assessment → tier workflow works end-to-end for both barber and beautician categories.

### Phase 7 — Two-way reviews and engagement history

**Objective:** create durable reputation for both sides of the marketplace.

**Implementation tasks:**

1. Add engagement records connecting recruiter, professional, job, application, start date, end date, and placement status.
2. Allow a recruiter to review a professional and a professional to review a recruiter/salon only after a valid engagement reaches the configured completion point.
3. Use one review per party per engagement, a review window, moderation/reporting, and edit restrictions.
4. Display overall ratings, review count, category-specific ratings, and verified-engagement markers without exposing private information.
5. Prevent review retaliation where possible by using blind release or delayed publication rules.
6. Add a clear distinction between general reviews and formal disputes.

**Exit criteria:** salon-to-barber and barber-to-salon reviews are both supported, reviews require a real engagement, aggregates are correct, and moderation/audit controls work.

### Phase 8 — Public disputes and right of reply

**Objective:** provide transparent, structured accountability while preventing unreviewed allegations from being presented as facts.

**Implementation tasks:**

1. Allow authorized parties to open a dispute tied to a job, application, placement, or engagement.
2. Capture issue type, event date, description, evidence references, requested resolution, and affected party.
3. Use statuses `OPEN`, `UNDER_REVIEW`, `RESOLVED`, and `DISMISSED` with staff reasons and timestamps.
4. Show a neutral public dispute summary on the relevant professional or recruiter profile according to the published policy.
5. Give the affected party a right-of-reply workflow with moderation before publication.
6. Keep internal notes, sensitive evidence, identity documents, and staff deliberations private.
7. Add reports and appeals, conflict-of-interest assignment rules, and immutable audit logs.

**Exit criteria:** disputes are always linked to a real marketplace relationship, the public record is neutral and status-based, the affected party can reply, and staff decisions are auditable.

### Phase 9 — Payments, placements, and operational revenue

**Objective:** monetize verification and successful hiring without coupling business logic to a payment vendor.

**Implementation tasks:**

1. Add payment intents, provider references, idempotency keys, status transitions, receipts, refunds, and reconciliation records.
2. Support skill-verification fees, training fees, placement commissions, and cash/manual payment confirmation.
3. Add placement confirmation tied to an accepted application or engagement. Calculate commission on the server using stored terms and approved salary data.
4. Add payment and placement dashboards for staff with reconciliation and exception queues.
5. Add recruiter terms explaining placement triggers, commission percentage, payment deadlines, exemptions, and dispute handling.

**Exit criteria:** payment callbacks are replay-safe, failed payments are recoverable, cash payments require staff evidence, placements are auditable, and commissions cannot be bypassed through client input.

### Phase 10 — Admin, analytics, and production hardening

**Objective:** operate the marketplace safely at launch scale.

**Implementation tasks:**

1. Complete dashboards for users, profiles, jobs, applications, verification, assessments, background checks, moderation, disputes, reviews, payments, placements, and reports.
2. Add configurable taxonomies, launch-area locations, assessment rubrics, ranking weights, email templates, and feature flags.
3. Add privacy-redacted analytics for onboarding, profile completion, search, application, verification, assessment, placement, dispute, and revenue funnels.
4. Add backups, restore tests, monitoring, alerts, database migration procedures, rollback instructions, and incident response documentation.
5. Perform authorization, upload, rate-limit, contact-protection, payment, session, and personal-data leakage reviews.
6. Run staging rehearsals with fake users representing professional, recruiter, moderator, admin, and super-admin workflows.

**Exit criteria:** the MVP release gate passes, operational owners are named, the restore procedure works, critical alerts are configured, and all unresolved risks have an owner and due date.

### Phase execution protocol

For every phase, the AI coding agent must first produce a task checklist and identify affected models, routes, permissions, integrations, tests, and documentation. It must then implement the smallest complete vertical slice, run typecheck/lint/tests/build, review security implications, and update the phase status in `docs/implementation-status.md`. Each completed phase must include a demo script, database migration notes, environment-variable notes, test evidence, known limitations, and a rollback plan.

---

## 19. MVP Acceptance Criteria

The MVP is acceptable when a fake professional can sign up, complete a profile, upload portfolio media, toggle open-to-work, browse jobs, apply once per job, and message a recruiter without raw contact information being exposed.

The MVP is acceptable when a fake recruiter can sign up, create and publish a job, filter/search professionals by supported fields, review applications, update application status, and see vacancy status on their public profile.

The MVP is acceptable when staff can find users, profiles, jobs, messages flagged by contact protection, and basic verification records; take authorized actions; and see audit history for those actions.

The MVP is acceptable when unauthorized users cannot access private records, invalid uploads are rejected, duplicate applications are prevented, stale or closed jobs cannot accept new applications, message scanning is server-side, and all critical state changes are tested.

---

## 20. Open Decisions to Resolve Before Production

| Decision               | Recommended default                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| Launch city/district   | Choose one area with existing salon and training-center activity.                             |
| Primary language       | Bangla-first user copy with English technical identifiers; confirm bilingual scope.           |
| Phone/email sign-in    | Start with phone OTP if a reliable provider is selected; otherwise email plus verified phone. |
| Identity provider      | Select only after legal, residency, retention, API reliability, and contract review.          |
| Payment launch order   | Start with one reliable local gateway plus manual cash reconciliation.                        |
| Assessment rubric      | Approve category-specific scoring sheets before accepting paid bookings.                      |
| Public dispute wording | Legal review required; show neutral statuses and reviewed facts only.                         |
| Commission terms       | Publish precise trigger, percentage, payment deadline, exceptions, and dispute rules.         |
| Media policy           | Define maximum portfolio image/video size, retention, moderation, and takedown process.       |
| Staffing               | Name accountable owner for verification, moderation, disputes, and payment reconciliation.    |

---

## 21. Suggested AI Build Prompts

### Phase execution prompt

> Read `PROJECT_BLUEPRINT.md`, especially the current phase in Section 18. Inspect the repository before making changes. Implement only the requested phase as a complete vertical slice using TanStack Start, TanStack Query, Prisma, Neon PostgreSQL, Better Auth, Resend, TypeScript, and shadcn/ui with Base UI. Preserve the green design tokens and clean folder structure. For every feature, implement server-side validation, authorization, Prisma persistence, query/mutation integration, loading/error/empty states, audit events where required, tests, and documentation. Do not implement later-phase features. At the end, report changed files, commands run, test results, migrations, environment variables, risks, and the phase exit-criteria status.

### Better Auth implementation prompt

> Configure Better Auth for Google OAuth and email/password authentication. Inspect the existing TanStack Start server integration first. Implement secure callbacks, email verification, password reset, session handling, account linking, role-aware protected routes, and audit events without exposing secrets or trusting client-provided roles. Use Resend for transactional auth emails. Add unit and E2E tests for successful sign-in, invalid credentials, unverified email, OAuth callback failure, sign-out, and protected-route denial.

### Marketplace reference prompt

> Use Upwork and Fiverr only as UX and marketplace-pattern references, not as copy, branding, or code sources. Extract useful patterns such as profile completeness, skill tags, portfolio presentation, availability status, search filters, proposals/applications, protected communication, review systems, dispute handling, and trust signals. Adapt every pattern to Bangladesh salon hiring, the professional/salon relationship, in-person skill assessment, background checks, and the Salon Jobs BD business model.

### Repository initialization prompt

> Read `PROJECT_BLUEPRINT.md` and inspect the repository. Initialize only the agreed Salon Jobs BD architecture. Create the folder structure, strict TypeScript configuration, Docker development services, Prisma baseline, environment validation, shared error/result types, and a README. Do not implement deferred features. Before editing, list files to be created and assumptions.

### Feature implementation prompt

> Implement the `[FEATURE NAME]` vertical slice according to `PROJECT_BLUEPRINT.md`. First inspect existing conventions. Then add or modify the Prisma model and migration, shared validation schemas, domain use case, authorization policy, repository/integration code, route/server function, UI, loading/error/empty states, audit event, unit/integration/E2E tests, and documentation. Enforce all business rules on the server. Return a summary, changed files, tests run, and unresolved risks.

### Security review prompt

> Review the current implementation against the security, privacy, RBAC, contact-protection, upload, payment, and audit requirements in `PROJECT_BLUEPRINT.md`. Look specifically for insecure direct object references, client-trusted permissions, raw NID storage, secret exposure, unvalidated uploads, message bypasses, payment callback replay, missing audit logs, and personal-data leakage in logs. Produce findings by severity and fix only after showing the proposed changes.

### Release-readiness prompt

> Evaluate the current repository against the MVP acceptance criteria and release gate in `PROJECT_BLUEPRINT.md`. Run typecheck, lint, unit tests, integration tests, E2E tests, migration checks, and production-build checks. Report pass/fail evidence, blockers, deferred risks, rollback requirements, and the smallest next actions.

---

## 22. Source of Truth and Change Management

The supplied business proposal is the source for the business model, target users, trust layer, roadmap, and locked technology choices. This blueprint converts that proposal into an implementation-oriented specification. If a future decision changes the stack or a core business rule, create a decision record in `docs/decisions/NNN-short-title.md` containing context, decision, alternatives, consequences, migration impact, and approval date.

The project team must keep this blueprint synchronized with the codebase. Any feature that is intentionally deferred must be documented as deferred rather than partially implemented. Any production behavior that differs from this document must have an approved decision record.

---

## References

[1]: ../upload/SalonJobsBD.md "Salon Jobs BD business proposal supplied by the project owner"

---

**End of blueprint.**
