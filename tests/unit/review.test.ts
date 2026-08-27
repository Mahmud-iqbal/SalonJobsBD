import { describe, expect, test } from "bun:test";
import {
	createReviewSchema,
	REVIEW_CONTEXTS,
	REVIEW_TYPES,
} from "../../shared/schemas/review";

// ─── Review type enum completeness ───────────────────────────────────

describe("Review type enum", () => {
	test("contains all required types", () => {
		expect(REVIEW_TYPES).toContain("RECRUITER_ON_PROFESSIONAL");
		expect(REVIEW_TYPES).toContain("PROFESSIONAL_ON_RECRUITER");
	});

	test("has correct number of types", () => {
		expect(REVIEW_TYPES.length).toBe(2);
	});
});

// ─── Review context enum completeness ────────────────────────────────

describe("Review context enum", () => {
	test("contains all required contexts", () => {
		expect(REVIEW_CONTEXTS).toContain("BOOKING");
		expect(REVIEW_CONTEXTS).toContain("TRAINING");
		expect(REVIEW_CONTEXTS).toContain("JOB");
	});

	test("has correct number of contexts", () => {
		expect(REVIEW_CONTEXTS.length).toBe(3);
	});
});

// ─── Rating validation ───────────────────────────────────────────────

describe("Rating validation", () => {
	test("accepts valid ratings 1-5", () => {
		for (const rating of [1, 2, 3, 4, 5]) {
			const result = createReviewSchema.safeParse({
				revieweeId: "user-2",
				rating,
				reviewType: "RECRUITER_ON_PROFESSIONAL",
			});
			expect(result.success).toBe(true);
		}
	});

	test("rejects rating below 1", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 0,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
		});
		expect(result.success).toBe(false);
	});

	test("rejects rating above 5", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 6,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
		});
		expect(result.success).toBe(false);
	});

	test("rejects non-integer rating", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 3.5,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
		});
		expect(result.success).toBe(false);
	});
});

// ─── Reviewer cannot review self ─────────────────────────────────────

describe("Reviewer cannot review self", () => {
	test("createReviewSchema validates revieweeId is separate from reviewer", () => {
		const parsed = createReviewSchema.safeParse({
			revieweeId: "user-1",
			rating: 4,
			reviewType: "PROFESSIONAL_ON_RECRUITER",
		});
		expect(parsed.success).toBe(true);

		// Schema itself doesn't check reviewerId vs revieweeId —
		// that validation is in the server function.
		// But the schema should accept different IDs.
		if (parsed.success) {
			expect(parsed.data.revieweeId).toBe("user-1");
		}
	});

	test("createReviewSchema requires valid reviewType", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 4,
			reviewType: "INVALID_TYPE",
		});
		expect(result.success).toBe(false);
	});

	test("createReviewSchema requires contextId when context is provided", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 4,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
			context: "BOOKING",
		});
		expect(result.success).toBe(false);
	});

	test("createReviewSchema accepts context with contextId", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 4,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
			context: "BOOKING",
			contextId: "booking-1",
		});
		expect(result.success).toBe(true);
	});

	test("createReviewSchema accepts context without contextId as invalid", () => {
		const result = createReviewSchema.safeParse({
			revieweeId: "user-2",
			rating: 4,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
			context: "TRAINING",
		});
		expect(result.success).toBe(false);
	});
});
