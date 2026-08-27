import { z } from "zod";

// ─── Identity verification status machine ────────────────────────────

const VALID_IDENTITY_TRANSITIONS: Record<string, readonly string[]> = {
	NOT_STARTED: ["PENDING"],
	PENDING: ["VERIFIED", "FAILED", "EXPIRED"],
	VERIFIED: ["REVOKED"],
	FAILED: ["PENDING", "EXPIRED"],
	EXPIRED: ["PENDING"],
	REVOKED: [],
} as const;

export function canTransitionIdentity(from: string, to: string): boolean {
	return VALID_IDENTITY_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidIdentityTransitions(state: string): readonly string[] {
	return VALID_IDENTITY_TRANSITIONS[state] ?? [];
}

export function validateIdentityTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionIdentity(from, to)) {
		return {
			valid: false,
			error: `Cannot transition identity verification from ${from} to ${to}. Valid: ${getValidIdentityTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Background check status machine ─────────────────────────────────

const VALID_BG_CHECK_TRANSITIONS: Record<string, readonly string[]> = {
	NOT_STARTED: ["PENDING", "CANCELLED"],
	PENDING: ["IN_REVIEW", "FAILED", "CANCELLED"],
	IN_REVIEW: ["CLEARED", "NEEDS_INFO", "FAILED", "CANCELLED"],
	NEEDS_INFO: ["IN_REVIEW", "CANCELLED"],
	CLEARED: ["REVOKED"],
	FAILED: ["PENDING", "CANCELLED"],
	EXPIRED: ["PENDING", "CANCELLED"],
	REVOKED: [],
	CANCELLED: [],
} as const;

export function canTransitionBackgroundCheck(
	from: string,
	to: string,
): boolean {
	return VALID_BG_CHECK_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidBackgroundCheckTransitions(
	state: string,
): readonly string[] {
	return VALID_BG_CHECK_TRANSITIONS[state] ?? [];
}

export function validateBackgroundCheckTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionBackgroundCheck(from, to)) {
		return {
			valid: false,
			error: `Cannot transition background check from ${from} to ${to}. Valid: ${getValidBackgroundCheckTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Identity provider interface ─────────────────────────────────────

export const IDENTITY_PROVIDERS = [
	"nid_verification",
	"passport",
	"driving_license",
] as const;
export type IdentityProvider = (typeof IDENTITY_PROVIDERS)[number];

export const identityProviderSchema = z.enum(IDENTITY_PROVIDERS);

// ─── Request schemas ─────────────────────────────────────────────────

export const requestIdentitySchema = z.object({
	provider: identityProviderSchema,
});

export const requestBackgroundCheckSchema = z.object({
	consentGiven: z.literal(true),
});

// ─── Skill verification status machine ───────────────────────────────

export const SKILL_VERIFICATION_STATUSES = [
	"PENDING",
	"VERIFIED",
	"FAILED",
	"EXPIRED",
	"REVOKED",
] as const;
export type SkillVerificationStatus =
	(typeof SKILL_VERIFICATION_STATUSES)[number];

export const SKILL_VERIFICATION_METHODS = [
	"SELF_REPORTED",
	"PORTFOLIO",
	"EXAM",
	"ADMIN_REVIEW",
] as const;
export type SkillVerificationMethod =
	(typeof SKILL_VERIFICATION_METHODS)[number];

const VALID_SKILL_VERIFICATION_TRANSITIONS: Record<string, readonly string[]> =
	{
		PENDING: ["VERIFIED", "FAILED", "EXPIRED"],
		VERIFIED: ["EXPIRED", "REVOKED"],
		FAILED: ["PENDING", "EXPIRED"],
		EXPIRED: ["PENDING"],
		REVOKED: [],
	} as const;

export function canTransitionSkillVerification(
	from: string,
	to: string,
): boolean {
	return VALID_SKILL_VERIFICATION_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidSkillVerificationTransitions(
	state: string,
): readonly string[] {
	return VALID_SKILL_VERIFICATION_TRANSITIONS[state] ?? [];
}

export function validateSkillVerificationTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionSkillVerification(from, to)) {
		return {
			valid: false,
			error: `Cannot transition skill verification from ${from} to ${to}. Valid: ${getValidSkillVerificationTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Assessment status machine ───────────────────────────────────────

export const ASSESSMENT_STATUSES = [
	"SCHEDULED",
	"CANCELLED",
	"COMPLETED",
	"PENDING_REVIEW",
	"PASS",
	"FAIL",
] as const;
export type AssessmentStatus = (typeof ASSESSMENT_STATUSES)[number];

const VALID_ASSESSMENT_TRANSITIONS: Record<string, readonly string[]> = {
	SCHEDULED: ["CANCELLED", "COMPLETED", "PENDING_REVIEW"],
	COMPLETED: ["PENDING_REVIEW"],
	PENDING_REVIEW: ["PASS", "FAIL"],
	PASS: [],
	FAIL: ["SCHEDULED"],
	CANCELLED: ["SCHEDULED"],
} as const;

export function canTransitionAssessment(from: string, to: string): boolean {
	return VALID_ASSESSMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidAssessmentTransitions(
	state: string,
): readonly string[] {
	return VALID_ASSESSMENT_TRANSITIONS[state] ?? [];
}

export function validateAssessmentTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionAssessment(from, to)) {
		return {
			valid: false,
			error: `Cannot transition assessment from ${from} to ${to}. Valid: ${getValidAssessmentTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}
