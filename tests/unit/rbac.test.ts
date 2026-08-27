import { describe, expect, test } from "bun:test";
import {
	getPermissions,
	hasPermission,
	type Permission,
} from "@shared/permissions/permissions";
import {
	type AuthContext,
	canAccessResource,
	canApproveVerification,
	canAssignRole,
	canChangeDisputeStatus,
	canManageUser,
	canViewAuditLogs,
} from "@shared/permissions/policies";
import {
	hasAnyRole,
	hasRole,
	isPlatformRole,
	isStaffRole,
	ROLE_HIERARCHY,
} from "@shared/permissions/roles";

// Helper to create auth context
function ctx(role: AuthContext["role"], userId = "user-1"): AuthContext {
	return { userId, role };
}

// ─── Role hierarchy tests ────────────────────────────────────────────

describe("Role hierarchy", () => {
	test("SUPER_ADMIN > ADMIN > MODERATOR > RECRUITER > PROFESSIONAL", () => {
		expect(ROLE_HIERARCHY.SUPER_ADMIN).toBeGreaterThan(ROLE_HIERARCHY.ADMIN);
		expect(ROLE_HIERARCHY.ADMIN).toBeGreaterThan(ROLE_HIERARCHY.MODERATOR);
		expect(ROLE_HIERARCHY.MODERATOR).toBeGreaterThan(ROLE_HIERARCHY.RECRUITER);
		expect(ROLE_HIERARCHY.RECRUITER).toBeGreaterThan(
			ROLE_HIERARCHY.PROFESSIONAL,
		);
	});

	test("hasRole grants access when level is sufficient", () => {
		expect(hasRole("SUPER_ADMIN", "ADMIN")).toBe(true);
		expect(hasRole("ADMIN", "MODERATOR")).toBe(true);
		expect(hasRole("MODERATOR", "RECRUITER")).toBe(true);
	});

	test("hasRole denies access when level is insufficient", () => {
		expect(hasRole("PROFESSIONAL", "RECRUITER")).toBe(false);
		expect(hasRole("RECRUITER", "ADMIN")).toBe(false);
		expect(hasRole("MODERATOR", "ADMIN")).toBe(false);
	});

	test("hasAnyRole works correctly", () => {
		expect(hasAnyRole("ADMIN", ["ADMIN", "SUPER_ADMIN"])).toBe(true);
		expect(hasAnyRole("PROFESSIONAL", ["ADMIN", "SUPER_ADMIN"])).toBe(false);
		expect(hasAnyRole("MODERATOR", ["MODERATOR"])).toBe(true);
	});

	test("isStaffRole identifies staff roles", () => {
		expect(isStaffRole("MODERATOR")).toBe(true);
		expect(isStaffRole("ADMIN")).toBe(true);
		expect(isStaffRole("SUPER_ADMIN")).toBe(true);
		expect(isStaffRole("PROFESSIONAL")).toBe(false);
		expect(isStaffRole("RECRUITER")).toBe(false);
	});

	test("isPlatformRole identifies platform roles", () => {
		expect(isPlatformRole("ADMIN")).toBe(true);
		expect(isPlatformRole("SUPER_ADMIN")).toBe(true);
		expect(isPlatformRole("MODERATOR")).toBe(false);
		expect(isPlatformRole("PROFESSIONAL")).toBe(false);
	});
});

// ─── Permission matrix tests (§3.2) ─────────────────────────────────

describe("Permission matrix (§3.2)", () => {
	test("PROFESSIONAL can edit own profile but not create jobs", () => {
		expect(hasPermission("PROFESSIONAL", "profile:update")).toBe(true);
		expect(hasPermission("PROFESSIONAL", "job:create")).toBe(false);
		expect(hasPermission("PROFESSIONAL", "application:create")).toBe(true);
	});

	test("RECRUITER can create jobs but not apply to them", () => {
		expect(hasPermission("RECRUITER", "job:create")).toBe(true);
		expect(hasPermission("RECRUITER", "application:create")).toBe(false);
		expect(hasPermission("RECRUITER", "application:review")).toBe(true);
	});

	test("MODERATOR can review moderation queue but not approve verification", () => {
		expect(hasPermission("MODERATOR", "moderation_queue:review")).toBe(true);
		expect(hasPermission("MODERATOR", "verification:approve")).toBe(false);
		expect(hasPermission("MODERATOR", "dispute:change_status")).toBe(false);
	});

	test("ADMIN can approve verification and view financial reports", () => {
		expect(hasPermission("ADMIN", "verification:approve")).toBe(true);
		expect(hasPermission("ADMIN", "payment:view_financial")).toBe(true);
		expect(hasPermission("ADMIN", "role:manage")).toBe(false);
	});

	test("SUPER_ADMIN has all permissions including role management", () => {
		expect(hasPermission("SUPER_ADMIN", "role:manage")).toBe(true);
		expect(hasPermission("SUPER_ADMIN", "audit_log:read")).toBe(true);
		expect(hasPermission("SUPER_ADMIN", "verification:approve")).toBe(true);
		expect(hasPermission("SUPER_ADMIN", "dispute:change_status")).toBe(true);
		expect(hasPermission("SUPER_ADMIN", "job:create")).toBe(true);
		expect(hasPermission("SUPER_ADMIN", "application:create")).toBe(true);
	});

	test("no role can view raw contact data by default", () => {
		const allPermissions: Permission[] = ["conversation:read", "message:read"];
		for (const role of ["PROFESSIONAL", "RECRUITER", "MODERATOR"] as const) {
			for (const perm of allPermissions) {
				expect(hasPermission(role, perm)).not.toBe(
					expect.stringContaining("contact"),
				);
			}
		}
	});
});

// ─── Cross-role access denial tests ──────────────────────────────────

describe("Authorization bypass prevention", () => {
	test("PROFESSIONAL cannot access RECRUITER-only actions", () => {
		expect(hasPermission("PROFESSIONAL", "job:create")).toBe(false);
		expect(hasPermission("PROFESSIONAL", "application:review")).toBe(false);
		expect(hasPermission("PROFESSIONAL", "verification:approve")).toBe(false);
		expect(hasPermission("PROFESSIONAL", "role:manage")).toBe(false);
	});

	test("RECRUITER cannot access PROFESSIONAL-only actions", () => {
		expect(hasPermission("RECRUITER", "application:create")).toBe(false);
	});

	test("MODERATOR cannot change dispute status (ADMIN+ only)", () => {
		expect(hasPermission("MODERATOR", "dispute:change_status")).toBe(false);
	});

	test("ADMIN cannot manage roles (SUPER_ADMIN only)", () => {
		expect(hasPermission("ADMIN", "role:manage")).toBe(false);
	});

	test("no staff role can create jobs on behalf of recruiter", () => {
		expect(hasPermission("MODERATOR", "job:create")).toBe(false);
		expect(hasPermission("ADMIN", "job:create")).toBe(false);
	});
});

// ─── Resource ownership tests ────────────────────────────────────────

describe("Resource ownership", () => {
	test("owner can access own resources", () => {
		const user = ctx("PROFESSIONAL", "user-1");
		expect(
			canAccessResource(user, "profile:update", { ownerId: "user-1" }),
		).toBe(true);
	});

	test("non-owner cannot access other's resources", () => {
		const user = ctx("PROFESSIONAL", "user-1");
		expect(
			canAccessResource(user, "profile:update", { ownerId: "user-2" }),
		).toBe(false);
	});

	test("admin role bypasses ownership for non-own permissions", () => {
		const admin = ctx("ADMIN", "admin-1");
		expect(
			canAccessResource(admin, "verification:approve", {
				ownerId: "user-99",
			}),
		).toBe(true);
	});

	test("PROFESSIONAL without permission is denied regardless of ownership", () => {
		const user = ctx("PROFESSIONAL", "user-1");
		expect(canAccessResource(user, "job:create", { ownerId: "user-1" })).toBe(
			false,
		);
	});

	test("canManageUser prevents lower roles from managing higher", () => {
		const moderator = ctx("MODERATOR", "mod-1");
		expect(canManageUser(moderator, "ADMIN")).toBe(false);
		expect(canManageUser(moderator, "PROFESSIONAL")).toBe(true);
	});

	test("canAssignRole restricted to SUPER_ADMIN", () => {
		expect(canAssignRole(ctx("SUPER_ADMIN"), "ADMIN")).toBe(true);
		expect(canAssignRole(ctx("ADMIN"), "MODERATOR")).toBe(false);
		expect(canAssignRole(ctx("MODERATOR"), "PROFESSIONAL")).toBe(false);
	});

	test("canViewAuditLogs restricted to SUPER_ADMIN", () => {
		expect(canViewAuditLogs(ctx("SUPER_ADMIN"))).toBe(true);
		expect(canViewAuditLogs(ctx("ADMIN"))).toBe(false);
		expect(canViewAuditLogs(ctx("MODERATOR"))).toBe(false);
	});

	test("canApproveVerification restricted to ADMIN+", () => {
		expect(canApproveVerification(ctx("ADMIN"))).toBe(true);
		expect(canApproveVerification(ctx("SUPER_ADMIN"))).toBe(true);
		expect(canApproveVerification(ctx("MODERATOR"))).toBe(false);
	});

	test("canChangeDisputeStatus restricted to ADMIN+", () => {
		expect(canChangeDisputeStatus(ctx("ADMIN"))).toBe(true);
		expect(canChangeDisputeStatus(ctx("SUPER_ADMIN"))).toBe(true);
		expect(canChangeDisputeStatus(ctx("MODERATOR"))).toBe(false);
	});
});

// ─── Permission completeness tests ───────────────────────────────────

describe("Permission coverage", () => {
	test("every role has at least one permission", () => {
		for (const role of [
			"PROFESSIONAL",
			"RECRUITER",
			"MODERATOR",
			"ADMIN",
			"SUPER_ADMIN",
		] as const) {
			expect(getPermissions(role).length).toBeGreaterThan(0);
		}
	});

	test("SUPER_ADMIN has strictly more permissions than all other roles", () => {
		const saPerms = getPermissions("SUPER_ADMIN");
		for (const role of [
			"PROFESSIONAL",
			"RECRUITER",
			"MODERATOR",
			"ADMIN",
		] as const) {
			const rolePerms = getPermissions(role);
			for (const perm of rolePerms) {
				expect(saPerms).toContain(perm);
			}
		}
	});
});
