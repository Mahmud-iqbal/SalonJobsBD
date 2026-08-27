import { describe, expect, test } from "bun:test";
import {
	adminDisputeFiltersSchema,
	dashboardStatsSchema,
	suspendUserSchema,
	updateRoleSchema,
	userListFiltersSchema,
} from "../../shared/schemas/admin";

// ─── Dashboard stats shape ───────────────────────────────────────────

describe("Dashboard stats schema", () => {
	test("validates correct shape", () => {
		const result = dashboardStatsSchema.safeParse({
			totalUsers: 100,
			usersByRole: { PROFESSIONAL: 50, RECRUITER: 30 },
			totalJobs: 20,
			totalApplications: 150,
			totalTransactions: 5,
			recentSignups: 12,
			pendingVerifications: 3,
			openDisputes: 2,
		});
		expect(result.success).toBe(true);
	});

	test("rejects missing required fields", () => {
		const result = dashboardStatsSchema.safeParse({
			totalUsers: 100,
		});
		expect(result.success).toBe(false);
	});
});

// ─── User list filters ───────────────────────────────────────────────

describe("User list filters schema", () => {
	test("accepts empty input (defaults apply)", () => {
		const result = userListFiltersSchema.safeParse({});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.limit).toBe(20);
		}
	});

	test("accepts role filter", () => {
		const result = userListFiltersSchema.safeParse({
			role: "ADMIN",
			limit: 10,
		});
		expect(result.success).toBe(true);
	});

	test("accepts search filter", () => {
		const result = userListFiltersSchema.safeParse({
			search: "john",
		});
		expect(result.success).toBe(true);
	});

	test("rejects limit over 100", () => {
		const result = userListFiltersSchema.safeParse({
			limit: 200,
		});
		expect(result.success).toBe(false);
	});
});

// ─── Role validation ─────────────────────────────────────────────────

describe("Update role schema", () => {
	test("accepts valid role", () => {
		const result = updateRoleSchema.safeParse({
			userId: "user-1",
			role: "ADMIN",
		});
		expect(result.success).toBe(true);
	});

	test("rejects invalid role", () => {
		const result = updateRoleSchema.safeParse({
			userId: "user-1",
			role: "INVALID_ROLE",
		});
		expect(result.success).toBe(false);
	});

	test("accepts all valid roles", () => {
		const roles = [
			"PROFESSIONAL",
			"RECRUITER",
			"MODERATOR",
			"ADMIN",
			"SUPER_ADMIN",
		];
		for (const role of roles) {
			const result = updateRoleSchema.safeParse({
				userId: "user-1",
				role,
			});
			expect(result.success).toBe(true);
		}
	});
});

// ─── Suspend user schema ─────────────────────────────────────────────

describe("Suspend user schema", () => {
	test("accepts valid suspend data", () => {
		const result = suspendUserSchema.safeParse({
			userId: "user-1",
			reason: "Violation of terms",
		});
		expect(result.success).toBe(true);
	});

	test("rejects empty reason", () => {
		const result = suspendUserSchema.safeParse({
			userId: "user-1",
			reason: "",
		});
		expect(result.success).toBe(false);
	});

	test("rejects missing userId", () => {
		const result = suspendUserSchema.safeParse({
			reason: "Violation",
		});
		expect(result.success).toBe(false);
	});
});

// ─── Admin dispute filters ───────────────────────────────────────────

describe("Admin dispute filters schema", () => {
	test("accepts empty input", () => {
		const result = adminDisputeFiltersSchema.safeParse({});
		expect(result.success).toBe(true);
	});

	test("accepts status filter", () => {
		const result = adminDisputeFiltersSchema.safeParse({
			status: "OPEN",
		});
		expect(result.success).toBe(true);
	});
});
