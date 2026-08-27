import { describe, expect, test } from "bun:test";
import {
	canTransitionPromotion,
	createPromotionSchema,
	getValidPromotionTransitions,
	listPromotionsSchema,
	PROMOTION_STATUSES,
	PROMOTION_TYPES,
	validatePromotionTransition,
} from "../../shared/schemas/promotion";

// ─── Promotion status transitions ────────────────────────────────────

describe("Promotion state machine", () => {
	test("PENDING can transition to ACTIVE, CANCELLED, or EXPIRED", () => {
		expect(canTransitionPromotion("PENDING", "ACTIVE")).toBe(true);
		expect(canTransitionPromotion("PENDING", "CANCELLED")).toBe(true);
		expect(canTransitionPromotion("PENDING", "EXPIRED")).toBe(true);
		expect(canTransitionPromotion("PENDING", "PENDING")).toBe(false);
	});

	test("ACTIVE can transition to CANCELLED or EXPIRED", () => {
		expect(canTransitionPromotion("ACTIVE", "CANCELLED")).toBe(true);
		expect(canTransitionPromotion("ACTIVE", "EXPIRED")).toBe(true);
		expect(canTransitionPromotion("ACTIVE", "PENDING")).toBe(false);
		expect(canTransitionPromotion("ACTIVE", "ACTIVE")).toBe(false);
	});

	test("EXPIRED is terminal", () => {
		expect(canTransitionPromotion("EXPIRED", "ACTIVE")).toBe(false);
		expect(canTransitionPromotion("EXPIRED", "PENDING")).toBe(false);
		expect(getValidPromotionTransitions("EXPIRED")).toEqual([]);
	});

	test("CANCELLED is terminal", () => {
		expect(canTransitionPromotion("CANCELLED", "ACTIVE")).toBe(false);
		expect(canTransitionPromotion("CANCELLED", "PENDING")).toBe(false);
		expect(getValidPromotionTransitions("CANCELLED")).toEqual([]);
	});

	test("validatePromotionTransition returns error for invalid", () => {
		const result = validatePromotionTransition("EXPIRED", "ACTIVE");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition promotion");
	});

	test("validatePromotionTransition returns success for valid", () => {
		const result = validatePromotionTransition("PENDING", "ACTIVE");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Type enums are complete ─────────────────────────────────────────

describe("Promotion type enum", () => {
	test("contains all expected types", () => {
		expect(PROMOTION_TYPES).toContain("FEATURED_JOB");
		expect(PROMOTION_TYPES).toContain("FEATURED_PROFILE");
		expect(PROMOTION_TYPES).toContain("BANNER");
		expect(PROMOTION_TYPES).toContain("SPONSORED");
	});

	test("has exactly 4 types", () => {
		expect(PROMOTION_TYPES.length).toBe(4);
	});
});

// ─── Status enums are complete ───────────────────────────────────────

describe("Promotion status enum", () => {
	test("contains all expected statuses", () => {
		expect(PROMOTION_STATUSES).toContain("PENDING");
		expect(PROMOTION_STATUSES).toContain("ACTIVE");
		expect(PROMOTION_STATUSES).toContain("EXPIRED");
		expect(PROMOTION_STATUSES).toContain("CANCELLED");
	});

	test("has exactly 4 statuses", () => {
		expect(PROMOTION_STATUSES.length).toBe(4);
	});
});

// ─── Currency defaults to BDT ────────────────────────────────────────

describe("Promotion currency default", () => {
	test("currency defaults to BDT", () => {
		const result = createPromotionSchema.parse({
			userId: "user-1",
			promoterId: "user-2",
			type: "FEATURED_JOB",
			startDate: "2026-01-01T00:00:00.000Z",
			endDate: "2026-01-31T00:00:00.000Z",
			budgetAmount: 5000,
		});
		expect(result.currency).toBe("BDT");
	});
});

// ─── Create promotion schema ─────────────────────────────────────────

describe("Create promotion schema", () => {
	test("accepts valid promotion data", () => {
		const result = createPromotionSchema.safeParse({
			userId: "user-1",
			promoterId: "user-2",
			type: "FEATURED_PROFILE",
			startDate: "2026-06-01T00:00:00.000Z",
			endDate: "2026-06-30T00:00:00.000Z",
			budgetAmount: 10000,
		});
		expect(result.success).toBe(true);
	});

	test("rejects invalid type", () => {
		const result = createPromotionSchema.safeParse({
			userId: "user-1",
			promoterId: "user-2",
			type: "INVALID",
			startDate: "2026-06-01T00:00:00.000Z",
			endDate: "2026-06-30T00:00:00.000Z",
			budgetAmount: 5000,
		});
		expect(result.success).toBe(false);
	});

	test("rejects negative budget", () => {
		const result = createPromotionSchema.safeParse({
			userId: "user-1",
			promoterId: "user-2",
			type: "BANNER",
			startDate: "2026-06-01T00:00:00.000Z",
			endDate: "2026-06-30T00:00:00.000Z",
			budgetAmount: -1000,
		});
		expect(result.success).toBe(false);
	});

	test("rejects zero budget", () => {
		const result = createPromotionSchema.safeParse({
			userId: "user-1",
			promoterId: "user-2",
			type: "SPONSORED",
			startDate: "2026-06-01T00:00:00.000Z",
			endDate: "2026-06-30T00:00:00.000Z",
			budgetAmount: 0,
		});
		expect(result.success).toBe(false);
	});
});

// ─── List promotions filter ──────────────────────────────────────────

describe("List promotions schema", () => {
	test("accepts empty input", () => {
		const result = listPromotionsSchema.safeParse({});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.limit).toBe(20);
		}
	});

	test("accepts status filter", () => {
		const result = listPromotionsSchema.safeParse({
			status: "ACTIVE",
		});
		expect(result.success).toBe(true);
	});

	test("rejects limit over 100", () => {
		const result = listPromotionsSchema.safeParse({
			limit: 200,
		});
		expect(result.success).toBe(false);
	});
});
