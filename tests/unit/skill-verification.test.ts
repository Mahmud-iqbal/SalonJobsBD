import { describe, expect, test } from "bun:test";
import {
	ASSESSMENT_STATUSES,
	canTransitionAssessment,
	canTransitionSkillVerification,
	getValidAssessmentTransitions,
	getValidSkillVerificationTransitions,
	SKILL_VERIFICATION_METHODS,
	SKILL_VERIFICATION_STATUSES,
	validateAssessmentTransition,
	validateSkillVerificationTransition,
} from "../../shared/schemas/verification";

// ─── Skill verification status enum completeness ─────────────────────

describe("Skill verification status enum", () => {
	test("contains all required statuses", () => {
		expect(SKILL_VERIFICATION_STATUSES).toContain("PENDING");
		expect(SKILL_VERIFICATION_STATUSES).toContain("VERIFIED");
		expect(SKILL_VERIFICATION_STATUSES).toContain("FAILED");
		expect(SKILL_VERIFICATION_STATUSES).toContain("EXPIRED");
		expect(SKILL_VERIFICATION_STATUSES).toContain("REVOKED");
	});

	test("has correct number of statuses", () => {
		expect(SKILL_VERIFICATION_STATUSES.length).toBe(5);
	});
});

// ─── Skill verification method enum completeness ─────────────────────

describe("Skill verification method enum", () => {
	test("contains all required methods", () => {
		expect(SKILL_VERIFICATION_METHODS).toContain("SELF_REPORTED");
		expect(SKILL_VERIFICATION_METHODS).toContain("PORTFOLIO");
		expect(SKILL_VERIFICATION_METHODS).toContain("EXAM");
		expect(SKILL_VERIFICATION_METHODS).toContain("ADMIN_REVIEW");
	});

	test("has correct number of methods", () => {
		expect(SKILL_VERIFICATION_METHODS.length).toBe(4);
	});
});

// ─── Skill verification state machine ────────────────────────────────

describe("Skill verification state machine", () => {
	test("PENDING can transition to VERIFIED, FAILED, or EXPIRED", () => {
		expect(canTransitionSkillVerification("PENDING", "VERIFIED")).toBe(true);
		expect(canTransitionSkillVerification("PENDING", "FAILED")).toBe(true);
		expect(canTransitionSkillVerification("PENDING", "EXPIRED")).toBe(true);
		expect(canTransitionSkillVerification("PENDING", "REVOKED")).toBe(false);
	});

	test("VERIFIED can transition to EXPIRED or REVOKED", () => {
		expect(canTransitionSkillVerification("VERIFIED", "EXPIRED")).toBe(true);
		expect(canTransitionSkillVerification("VERIFIED", "REVOKED")).toBe(true);
		expect(canTransitionSkillVerification("VERIFIED", "PENDING")).toBe(false);
	});

	test("REVOKED is terminal", () => {
		expect(canTransitionSkillVerification("REVOKED", "PENDING")).toBe(false);
		expect(getValidSkillVerificationTransitions("REVOKED")).toEqual([]);
	});

	test("validateSkillVerificationTransition returns error for invalid", () => {
		const result = validateSkillVerificationTransition("REVOKED", "PENDING");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition skill verification");
	});

	test("validateSkillVerificationTransition returns success for valid", () => {
		const result = validateSkillVerificationTransition("PENDING", "VERIFIED");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Assessment status enum completeness ─────────────────────────────

describe("Assessment status enum", () => {
	test("contains all required statuses", () => {
		expect(ASSESSMENT_STATUSES).toContain("SCHEDULED");
		expect(ASSESSMENT_STATUSES).toContain("CANCELLED");
		expect(ASSESSMENT_STATUSES).toContain("COMPLETED");
		expect(ASSESSMENT_STATUSES).toContain("PENDING_REVIEW");
		expect(ASSESSMENT_STATUSES).toContain("PASS");
		expect(ASSESSMENT_STATUSES).toContain("FAIL");
	});

	test("has correct number of statuses", () => {
		expect(ASSESSMENT_STATUSES.length).toBe(6);
	});
});

// ─── Assessment state machine ────────────────────────────────────────

describe("Assessment state machine", () => {
	test("SCHEDULED can transition to CANCELLED, COMPLETED, or PENDING_REVIEW", () => {
		expect(canTransitionAssessment("SCHEDULED", "CANCELLED")).toBe(true);
		expect(canTransitionAssessment("SCHEDULED", "COMPLETED")).toBe(true);
		expect(canTransitionAssessment("SCHEDULED", "PENDING_REVIEW")).toBe(true);
		expect(canTransitionAssessment("SCHEDULED", "PASS")).toBe(false);
	});

	test("PASS is terminal", () => {
		expect(canTransitionAssessment("PASS", "PENDING")).toBe(false);
		expect(getValidAssessmentTransitions("PASS")).toEqual([]);
	});

	test("FAIL can retry to SCHEDULED", () => {
		expect(canTransitionAssessment("FAIL", "SCHEDULED")).toBe(true);
		expect(canTransitionAssessment("FAIL", "PASS")).toBe(false);
	});

	test("validateAssessmentTransition returns error for invalid", () => {
		const result = validateAssessmentTransition("PASS", "PENDING");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition assessment");
	});

	test("validateAssessmentTransition returns success for valid", () => {
		const result = validateAssessmentTransition("SCHEDULED", "CANCELLED");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});
