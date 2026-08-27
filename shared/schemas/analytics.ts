import { z } from "zod";

// ─── Analytics period filter ─────────────────────────────────────────

export const analyticsPeriodFilterSchema = z.object({
	startDate: z.string().optional(),
	endDate: z.string().optional(),
});

// ─── Recruiter analytics response ────────────────────────────────────

export const recruiterAnalyticsResponseSchema = z.object({
	jobViews: z.number(),
	applicationsReceived: z.number(),
	conversionRate: z.number(),
	topSkills: z.array(
		z.object({
			skillName: z.string(),
			count: z.number(),
		}),
	),
});

// ─── Professional analytics response ─────────────────────────────────

export const professionalAnalyticsResponseSchema = z.object({
	profileViews: z.number(),
	applicationSuccessRate: z.number(),
	skillDemandInArea: z.array(
		z.object({
			skillName: z.string(),
			demandCount: z.number(),
		}),
	),
});

// ─── Platform analytics response ─────────────────────────────────────

export const platformAnalyticsResponseSchema = z.object({
	signupsOverTime: z.array(
		z.object({
			date: z.string(),
			count: z.number(),
		}),
	),
	jobsPosted: z.number(),
	applications: z.number(),
	revenue: z.number(),
});

// ─── Analytics summary response ──────────────────────────────────────

export const analyticsSummaryResponseSchema = z.object({
	role: z.string(),
	summary: z.record(z.string(), z.unknown()),
});
