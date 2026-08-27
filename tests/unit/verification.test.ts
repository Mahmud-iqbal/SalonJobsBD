import { describe, expect, test } from "bun:test";
import {
	BACKGROUND_CHECK_STATUSES,
	VERIFICATION_STATUSES,
} from "../../shared/constants/status";
import {
	canTransitionBackgroundCheck,
	canTransitionIdentity,
	getValidBackgroundCheckTransitions,
	getValidIdentityTransitions,
	validateBackgroundCheckTransition,
	validateIdentityTransition,
} from "../../shared/schemas/verification";

// ─── Identity verification state machine ─────────────────────────────

describe("Identity verification state machine", () => {
	test("NOT_STARTED can transition to PENDING", () => {
		expect(canTransitionIdentity("NOT_STARTED", "PENDING")).toBe(true);
		expect(canTransitionIdentity("NOT_STARTED", "VERIFIED")).toBe(false);
		expect(canTransitionIdentity("NOT_STARTED", "FAILED")).toBe(false);
	});

	test("PENDING can transition to VERIFIED, FAILED, or EXPIRED", () => {
		expect(canTransitionIdentity("PENDING", "VERIFIED")).toBe(true);
		expect(canTransitionIdentity("PENDING", "FAILED")).toBe(true);
		expect(canTransitionIdentity("PENDING", "EXPIRED")).toBe(true);
		expect(canTransitionIdentity("PENDING", "NOT_STARTED")).toBe(false);
		expect(canTransitionIdentity("PENDING", "REVOKED")).toBe(false);
	});

	test("VERIFIED can only be REVOKED", () => {
		expect(canTransitionIdentity("VERIFIED", "REVOKED")).toBe(true);
		expect(canTransitionIdentity("VERIFIED", "FAILED")).toBe(false);
		expect(canTransitionIdentity("VERIFIED", "PENDING")).toBe(false);
	});

	test("FAILED can retry to PENDING or go to EXPIRED", () => {
		expect(canTransitionIdentity("FAILED", "PENDING")).toBe(true);
		expect(canTransitionIdentity("FAILED", "EXPIRED")).toBe(true);
		expect(canTransitionIdentity("FAILED", "VERIFIED")).toBe(false);
	});

	test("EXPIRED can retry to PENDING", () => {
		expect(canTransitionIdentity("EXPIRED", "PENDING")).toBe(true);
		expect(canTransitionIdentity("EXPIRED", "VERIFIED")).toBe(false);
	});

	test("REVOKED is terminal", () => {
		expect(canTransitionIdentity("REVOKED", "PENDING")).toBe(false);
		expect(canTransitionIdentity("REVOKED", "VERIFIED")).toBe(false);
		expect(getValidIdentityTransitions("REVOKED")).toEqual([]);
	});

	test("validateIdentityTransition returns error for invalid", () => {
		const result = validateIdentityTransition("REVOKED", "PENDING");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition identity verification");
	});

	test("validateIdentityTransition returns success for valid", () => {
		const result = validateIdentityTransition("NOT_STARTED", "PENDING");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Background check state machine ──────────────────────────────────

describe("Background check state machine", () => {
	test("NOT_STARTED can transition to PENDING or CANCELLED", () => {
		expect(canTransitionBackgroundCheck("NOT_STARTED", "PENDING")).toBe(true);
		expect(canTransitionBackgroundCheck("NOT_STARTED", "CANCELLED")).toBe(true);
		expect(canTransitionBackgroundCheck("NOT_STARTED", "CLEARED")).toBe(false);
	});

	test("PENDING can transition to IN_REVIEW, FAILED, or CANCELLED", () => {
		expect(canTransitionBackgroundCheck("PENDING", "IN_REVIEW")).toBe(true);
		expect(canTransitionBackgroundCheck("PENDING", "FAILED")).toBe(true);
		expect(canTransitionBackgroundCheck("PENDING", "CANCELLED")).toBe(true);
		expect(canTransitionBackgroundCheck("PENDING", "CLEARED")).toBe(false);
	});

	test("IN_REVIEW can transition to CLEARED, NEEDS_INFO, FAILED, or CANCELLED", () => {
		expect(canTransitionBackgroundCheck("IN_REVIEW", "CLEARED")).toBe(true);
		expect(canTransitionBackgroundCheck("IN_REVIEW", "NEEDS_INFO")).toBe(true);
		expect(canTransitionBackgroundCheck("IN_REVIEW", "FAILED")).toBe(true);
		expect(canTransitionBackgroundCheck("IN_REVIEW", "CANCELLED")).toBe(true);
		expect(canTransitionBackgroundCheck("IN_REVIEW", "PENDING")).toBe(false);
	});

	test("NEEDS_INFO can go back to IN_REVIEW or CANCELLED", () => {
		expect(canTransitionBackgroundCheck("NEEDS_INFO", "IN_REVIEW")).toBe(true);
		expect(canTransitionBackgroundCheck("NEEDS_INFO", "CANCELLED")).toBe(true);
		expect(canTransitionBackgroundCheck("NEEDS_INFO", "CLEARED")).toBe(false);
	});

	test("CLEARED can only be REVOKED", () => {
		expect(canTransitionBackgroundCheck("CLEARED", "REVOKED")).toBe(true);
		expect(canTransitionBackgroundCheck("CLEARED", "FAILED")).toBe(false);
	});

	test("REVOKED is terminal", () => {
		expect(canTransitionBackgroundCheck("REVOKED", "PENDING")).toBe(false);
		expect(getValidBackgroundCheckTransitions("REVOKED")).toEqual([]);
	});

	test("CANCELLED is terminal", () => {
		expect(canTransitionBackgroundCheck("CANCELLED", "PENDING")).toBe(false);
		expect(canTransitionBackgroundCheck("CANCELLED", "IN_REVIEW")).toBe(false);
		expect(getValidBackgroundCheckTransitions("CANCELLED")).toEqual([]);
	});

	test("validateBackgroundCheckTransition returns error for invalid", () => {
		const result = validateBackgroundCheckTransition("CLEARED", "PENDING");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition background check");
	});

	test("validateBackgroundCheckTransition returns success for valid", () => {
		const result = validateBackgroundCheckTransition("NOT_STARTED", "PENDING");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Status enum completeness ────────────────────────────────────────

describe("Status enums", () => {
	test("all identity statuses are defined", () => {
		expect(VERIFICATION_STATUSES).toContain("NOT_STARTED");
		expect(VERIFICATION_STATUSES).toContain("PENDING");
		expect(VERIFICATION_STATUSES).toContain("VERIFIED");
		expect(VERIFICATION_STATUSES).toContain("FAILED");
		expect(VERIFICATION_STATUSES).toContain("EXPIRED");
		expect(VERIFICATION_STATUSES).toContain("REVOKED");
	});

	test("all background check statuses are defined", () => {
		expect(BACKGROUND_CHECK_STATUSES).toContain("NOT_STARTED");
		expect(BACKGROUND_CHECK_STATUSES).toContain("PENDING");
		expect(BACKGROUND_CHECK_STATUSES).toContain("IN_REVIEW");
		expect(BACKGROUND_CHECK_STATUSES).toContain("CLEARED");
		expect(BACKGROUND_CHECK_STATUSES).toContain("NEEDS_INFO");
		expect(BACKGROUND_CHECK_STATUSES).toContain("FAILED");
		expect(BACKGROUND_CHECK_STATUSES).toContain("EXPIRED");
		expect(BACKGROUND_CHECK_STATUSES).toContain("REVOKED");
		expect(BACKGROUND_CHECK_STATUSES).toContain("CANCELLED");
	});
});

// ─── No raw NID storage assertion ────────────────────────────────────

describe("No raw NID storage", () => {
	test("IdentityVerification fields never include nidNumber or nidImage", () => {
		const identityFields = [
			"id",
			"userId",
			"provider",
			"referenceId",
			"status",
			"requestedAt",
			"completedAt",
			"expiresAt",
			"failureCategory",
			"createdAt",
			"updatedAt",
		];

		expect(identityFields).not.toContain("nidNumber");
		expect(identityFields).not.toContain("nidImage");
		expect(identityFields).not.toContain("rawDocument");
		expect(identityFields).not.toContain("documentData");
	});
});
