import type { UserRole } from "@shared/constants/status";
import type { Permission } from "./permissions";
import { hasPermission } from "./permissions";
import { ROLE_HIERARCHY } from "./roles";

export interface AuthContext {
	userId: string;
	role: UserRole;
}

export interface OwnershipCheck {
	ownerId: string;
}

export function canAccessResource(
	ctx: AuthContext,
	permission: Permission,
	resource?: OwnershipCheck,
): boolean {
	if (!hasPermission(ctx.role, permission)) return false;

	const needsOwnership =
		resource &&
		(permission === "profile:update" ||
			permission === "profile:read" ||
			permission.startsWith("application:"));

	if (needsOwnership) {
		return resource.ownerId === ctx.userId;
	}

	return true;
}

export function canManageUser(
	actor: AuthContext,
	targetRole: UserRole,
): boolean {
	const actorLevel = ROLE_HIERARCHY[actor.role];
	const targetLevel = ROLE_HIERARCHY[targetRole];
	return actorLevel > targetLevel;
}

export function canAssignRole(actor: AuthContext, newRole: UserRole): boolean {
	if (actor.role !== "SUPER_ADMIN") return false;
	const actorLevel = ROLE_HIERARCHY[actor.role];
	const newLevel = ROLE_HIERARCHY[newRole];
	return actorLevel > newLevel;
}

export function canViewAuditLogs(ctx: AuthContext): boolean {
	return hasPermission(ctx.role, "audit_log:read");
}

export function canApproveVerification(ctx: AuthContext): boolean {
	return hasPermission(ctx.role, "verification:approve");
}

export function canChangeDisputeStatus(ctx: AuthContext): boolean {
	return hasPermission(ctx.role, "dispute:change_status");
}

export function isActionAllowedByRole(
	role: UserRole,
	permission: Permission,
): boolean {
	return hasPermission(role, permission);
}

export const PUBLIC_ROLES: readonly UserRole[] = [
	"PROFESSIONAL",
	"RECRUITER",
] as const;

export function requiresOnboarding(role: UserRole | null): boolean {
	return role === null || role === undefined;
}

export function getRequiredConsents(role: UserRole): string[] {
	const base = ["terms", "privacy", "communication"];

	if (role === "PROFESSIONAL") {
		return [...base, "background_verification"];
	}

	if (role === "RECRUITER") {
		return [...base, "placement_terms"];
	}

	return base;
}
