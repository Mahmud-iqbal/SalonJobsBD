import { describe, expect, test } from "bun:test";
import {
	analyticsPeriodFilterSchema,
	analyticsSummaryResponseSchema,
	platformAnalyticsResponseSchema,
	professionalAnalyticsResponseSchema,
	recruiterAnalyticsResponseSchema,
} from "../../shared/schemas/analytics";

// ─── Recruiter analytics response shape ──────────────────────────────

describe("Recruiter analytics response", () => {
	test("validates correct shape", () => {
		const result = recruiterAnalyticsResponseSchema.safeParse({
			jobViews: 100,
			applicationsReceived: 25,
			conversionRate: 25.0,
			topSkills: [{ skillName: "Haircut", count: 10 }],
		});
		expect(result.success).toBe(true);
	});

	test("accepts empty top skills", () => {
		const result = recruiterAnalyticsResponseSchema.safeParse({
			jobViews: 0,
			applicationsReceived: 0,
			conversionRate: 0,
			topSkills: [],
		});
		expect(result.success).toBe(true);
	});

	test("rejects missing fields", () => {
		const result = recruiterAnalyticsResponseSchema.safeParse({
			jobViews: 100,
		});
		expect(result.success).toBe(false);
	});
});

// ─── Professional analytics response shape ───────────────────────────

describe("Professional analytics response", () => {
	test("validates correct shape", () => {
		const result = professionalAnalyticsResponseSchema.safeParse({
			profileViews: 50,
			applicationSuccessRate: 33.33,
			skillDemandInArea: [{ skillName: "Coloring", demandCount: 5 }],
		});
		expect(result.success).toBe(true);
	});

	test("accepts empty skill demand", () => {
		const result = professionalAnalyticsResponseSchema.safeParse({
			profileViews: 0,
			applicationSuccessRate: 0,
			skillDemandInArea: [],
		});
		expect(result.success).toBe(true);
	});
});

// ─── Platform analytics response shape ───────────────────────────────

describe("Platform analytics response", () => {
	test("validates correct shape", () => {
		const result = platformAnalyticsResponseSchema.safeParse({
			signupsOverTime: [
				{ date: "2026-01-01", count: 5 },
				{ date: "2026-01-02", count: 8 },
			],
			jobsPosted: 50,
			applications: 200,
			revenue: 15000,
		});
		expect(result.success).toBe(true);
	});

	test("accepts empty signups over time", () => {
		const result = platformAnalyticsResponseSchema.safeParse({
			signupsOverTime: [],
			jobsPosted: 0,
			applications: 0,
			revenue: 0,
		});
		expect(result.success).toBe(true);
	});
});

// ─── Analytics summary response shape ────────────────────────────────

describe("Analytics summary response", () => {
	test("validates correct shape", () => {
		const result = analyticsSummaryResponseSchema.safeParse({
			role: "RECRUITER",
			summary: { postedJobs: 5, receivedApplications: 20 },
		});
		expect(result.success).toBe(true);
	});

	test("rejects missing role", () => {
		const result = analyticsSummaryResponseSchema.safeParse({
			summary: {},
		});
		expect(result.success).toBe(false);
	});
});

// ─── Period filter validation ────────────────────────────────────────

describe("Analytics period filter", () => {
	test("accepts empty filter (defaults)", () => {
		const result = analyticsPeriodFilterSchema.safeParse({});
		expect(result.success).toBe(true);
	});

	test("accepts valid dates", () => {
		const result = analyticsPeriodFilterSchema.safeParse({
			startDate: "2026-01-01",
			endDate: "2026-12-31",
		});
		expect(result.success).toBe(true);
	});

	test("accepts only startDate", () => {
		const result = analyticsPeriodFilterSchema.safeParse({
			startDate: "2026-01-01",
		});
		expect(result.success).toBe(true);
	});

	test("accepts only endDate", () => {
		const result = analyticsPeriodFilterSchema.safeParse({
			endDate: "2026-12-31",
		});
		expect(result.success).toBe(true);
	});
});
