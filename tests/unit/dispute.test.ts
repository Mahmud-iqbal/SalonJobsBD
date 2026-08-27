import { describe, expect, test } from "bun:test";
import { DISPUTE_STATUSES } from "../../shared/constants/status";
import {
	canTransitionDispute,
	getValidDisputeTransitions,
	validateDisputeTransition,
} from "../../shared/schemas/dispute";

// ─── Dispute status transitions ──────────────────────────────────────

describe("Dispute state machine", () => {
	test("OPEN can transition to IN_REVIEW, DISMISSED, or ESCALATED", () => {
		expect(canTransitionDispute("OPEN", "IN_REVIEW")).toBe(true);
		expect(canTransitionDispute("OPEN", "DISMISSED")).toBe(true);
		expect(canTransitionDispute("OPEN", "ESCALATED")).toBe(true);
		expect(canTransitionDispute("OPEN", "RESOLVED")).toBe(false);
	});

	test("IN_REVIEW can transition to RESOLVED, DISMISSED, or ESCALATED", () => {
		expect(canTransitionDispute("IN_REVIEW", "RESOLVED")).toBe(true);
		expect(canTransitionDispute("IN_REVIEW", "DISMISSED")).toBe(true);
		expect(canTransitionDispute("IN_REVIEW", "ESCALATED")).toBe(true);
		expect(canTransitionDispute("IN_REVIEW", "OPEN")).toBe(false);
	});

	test("RESOLVED is terminal", () => {
		expect(canTransitionDispute("RESOLVED", "OPEN")).toBe(false);
		expect(canTransitionDispute("RESOLVED", "IN_REVIEW")).toBe(false);
		expect(getValidDisputeTransitions("RESOLVED")).toEqual([]);
	});

	test("DISMISSED is terminal", () => {
		expect(canTransitionDispute("DISMISSED", "OPEN")).toBe(false);
		expect(getValidDisputeTransitions("DISMISSED")).toEqual([]);
	});

	test("ESCALATED can transition back to IN_REVIEW, RESOLVED, or DISMISSED", () => {
		expect(canTransitionDispute("ESCALATED", "IN_REVIEW")).toBe(true);
		expect(canTransitionDispute("ESCALATED", "RESOLVED")).toBe(true);
		expect(canTransitionDispute("ESCALATED", "DISMISSED")).toBe(true);
		expect(canTransitionDispute("ESCALATED", "OPEN")).toBe(false);
	});

	test("validateDisputeTransition returns error for invalid", () => {
		const result = validateDisputeTransition("RESOLVED", "OPEN");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition dispute");
	});

	test("validateDisputeTransition returns success for valid", () => {
		const result = validateDisputeTransition("OPEN", "IN_REVIEW");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Schema validation ───────────────────────────────────────────────

import { createDisputeSchema } from "../../shared/schemas/dispute";

describe("createDisputeSchema", () => {
	test("accepts valid input with transaction", () => {
		const result = createDisputeSchema.safeParse({
			transactionId: "tx-123",
			summary: "Payment was not received as expected",
		});
		expect(result.success).toBe(true);
	});

	test("accepts valid input without transaction", () => {
		const result = createDisputeSchema.safeParse({
			summary: "General complaint about service quality",
		});
		expect(result.success).toBe(true);
	});

	test("rejects short summary", () => {
		const result = createDisputeSchema.safeParse({
			summary: "Too short",
		});
		expect(result.success).toBe(false);
	});

	test("rejects empty summary", () => {
		const result = createDisputeSchema.safeParse({
			summary: "",
		});
		expect(result.success).toBe(false);
	});
});

// ─── Status enum completeness ────────────────────────────────────────

describe("Dispute status enum", () => {
	test("contains all expected statuses", () => {
		expect(DISPUTE_STATUSES).toContain("OPEN");
		expect(DISPUTE_STATUSES).toContain("IN_REVIEW");
		expect(DISPUTE_STATUSES).toContain("RESOLVED");
		expect(DISPUTE_STATUSES).toContain("DISMISSED");
		expect(DISPUTE_STATUSES).toContain("ESCALATED");
	});

	test("does not contain old UNDER_REVIEW status", () => {
		expect(DISPUTE_STATUSES).not.toContain("UNDER_REVIEW");
	});
});
