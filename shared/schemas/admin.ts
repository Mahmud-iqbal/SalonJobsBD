import { z } from "zod";

// ─── Dashboard stats schema ──────────────────────────────────────────

export const dashboardStatsSchema = z.object({
	totalUsers: z.number(),
	usersByRole: z.record(z.string(), z.number()),
	totalJobs: z.number(),
	totalApplications: z.number(),
	totalTransactions: z.number(),
	recentSignups: z.number(),
	pendingVerifications: z.number(),
	openDisputes: z.number(),
});

// ─── User list filters ───────────────────────────────────────────────

export const userListFiltersSchema = z.object({
	role: z.string().optional(),
	search: z.string().optional(),
	limit: z.number().int().min(1).max(100).default(20),
	cursor: z.string().optional(),
});

// ─── Role change schema ──────────────────────────────────────────────

export const updateRoleSchema = z.object({
	userId: z.string(),
	role: z.enum([
		"PROFESSIONAL",
		"RECRUITER",
		"MODERATOR",
		"ADMIN",
		"SUPER_ADMIN",
	]),
});

// ─── Suspend user schema ─────────────────────────────────────────────

export const suspendUserSchema = z.object({
	userId: z.string(),
	reason: z.string().min(1).max(1000),
});

// ─── Dispute list filters ────────────────────────────────────────────

export const adminDisputeFiltersSchema = z.object({
	status: z.string().optional(),
	limit: z.number().int().min(1).max(100).default(20),
	cursor: z.string().optional(),
});
