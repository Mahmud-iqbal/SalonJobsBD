import { describe, expect, test } from "bun:test";
import { PLACEMENT_STATUSES } from "../../shared/constants/status";
import {
	canTransitionPlacement,
	createPlacementSchema,
	getValidPlacementTransitions,
	validatePlacementTransition,
} from "../../shared/schemas/placement";

// ─── Placement status transitions ────────────────────────────────────

describe("Placement state machine", () => {
	test("PENDING_PAYMENT can transition to PAID or REFUNDED", () => {
		expect(canTransitionPlacement("PENDING_PAYMENT", "PAID")).toBe(true);
		expect(canTransitionPlacement("PENDING_PAYMENT", "REFUNDED")).toBe(true);
		expect(canTransitionPlacement("PENDING_PAYMENT", "RELEASED")).toBe(false);
	});

	test("PAID can transition to RELEASED or REFUNDED", () => {
		expect(canTransitionPlacement("PAID", "RELEASED")).toBe(true);
		expect(canTransitionPlacement("PAID", "REFUNDED")).toBe(true);
		expect(canTransitionPlacement("PAID", "PENDING_PAYMENT")).toBe(false);
	});

	test("RELEASED is terminal", () => {
		expect(canTransitionPlacement("RELEASED", "PAID")).toBe(false);
		expect(canTransitionPlacement("RELEASED", "REFUNDED")).toBe(false);
		expect(getValidPlacementTransitions("RELEASED")).toEqual([]);
	});

	test("REFUNDED is terminal", () => {
		expect(canTransitionPlacement("REFUNDED", "PAID")).toBe(false);
		expect(getValidPlacementTransitions("REFUNDED")).toEqual([]);
	});

	test("validatePlacementTransition returns error for invalid", () => {
		const result = validatePlacementTransition("RELEASED", "PAID");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition placement");
	});

	test("validatePlacementTransition returns success for valid", () => {
		const result = validatePlacementTransition("PENDING_PAYMENT", "PAID");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Commission amounts ──────────────────────────────────────────────

describe("createPlacementSchema", () => {
	test("accepts valid placement data", () => {
		const result = createPlacementSchema.safeParse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			commissionPct: 10,
			commissionAmount: 5000,
		});
		expect(result.success).toBe(true);
	});

	test("accepts optional jobId", () => {
		const result = createPlacementSchema.parse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			jobId: "job-1",
			commissionPct: 15,
			commissionAmount: 7500,
		});
		expect(result.jobId).toBe("job-1");
	});

	test("defaults currency to BDT", () => {
		const result = createPlacementSchema.parse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			commissionPct: 10,
			commissionAmount: 5000,
		});
		expect(result.currency).toBe("BDT");
	});

	test("rejects negative commission", () => {
		const result = createPlacementSchema.safeParse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			commissionPct: -5,
			commissionAmount: 5000,
		});
		expect(result.success).toBe(false);
	});

	test("rejects commission over 100%", () => {
		const result = createPlacementSchema.safeParse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			commissionPct: 150,
			commissionAmount: 5000,
		});
		expect(result.success).toBe(false);
	});

	test("rejects zero commission amount", () => {
		const result = createPlacementSchema.safeParse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			commissionPct: 10,
			commissionAmount: 0,
		});
		expect(result.success).toBe(false);
	});
});

// ─── Currency defaults to BDT ────────────────────────────────────────

describe("Placement currency default", () => {
	test("currency defaults to BDT", () => {
		const result = createPlacementSchema.parse({
			professionalId: "pro-1",
			recruiterId: "rec-1",
			commissionPct: 10,
			commissionAmount: 5000,
		});
		expect(result.currency).toBe("BDT");
	});
});

// ─── Status enum completeness ────────────────────────────────────────

describe("Placement status enum", () => {
	test("contains all expected statuses", () => {
		expect(PLACEMENT_STATUSES).toContain("PENDING_PAYMENT");
		expect(PLACEMENT_STATUSES).toContain("PAID");
		expect(PLACEMENT_STATUSES).toContain("RELEASED");
		expect(PLACEMENT_STATUSES).toContain("REFUNDED");
	});
});
