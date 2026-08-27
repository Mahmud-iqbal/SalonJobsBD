import type { UserRole } from "@shared/constants/status";

export type Resource =
	| "profile"
	| "job"
	| "application"
	| "conversation"
	| "message"
	| "review"
	| "dispute"
	| "verification"
	| "payment"
	| "placement"
	| "audit_log"
	| "user"
	| "role"
	| "moderation_queue"
	| "report";

export type Action =
	| "create"
	| "read"
	| "update"
	| "delete"
	| "search"
	| "review"
	| "approve"
	| "assign"
	| "change_status"
	| "manage"
	| "view_own"
	| "view_financial";

export type Permission = `${Resource}:${Action}`;

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
	PROFESSIONAL: [
		"profile:read",
		"profile:update",
		"job:read",
		"job:search",
		"application:create",
		"application:read",
		"conversation:create",
		"conversation:read",
		"message:create",
		"message:read",
		"review:read",
		"dispute:create",
		"dispute:read",
		"verification:read",
		"payment:view_own",
	] as const,

	RECRUITER: [
		"profile:read",
		"profile:update",
		"job:create",
		"job:read",
		"job:update",
		"job:search",
		"application:read",
		"application:review",
		"application:change_status",
		"conversation:create",
		"conversation:read",
		"message:create",
		"message:read",
		"review:read",
		"dispute:read",
		"verification:read",
		"payment:view_own",
	] as const,

	MODERATOR: [
		"profile:read",
		"job:read",
		"job:search",
		"application:read",
		"conversation:read",
		"message:read",
		"review:read",
		"review:review",
		"dispute:read",
		"dispute:review",
		"moderation_queue:read",
		"moderation_queue:review",
		"verification:read",
	] as const,

	ADMIN: [
		"profile:read",
		"job:read",
		"job:update",
		"job:search",
		"application:read",
		"application:review",
		"conversation:read",
		"message:read",
		"review:read",
		"review:review",
		"dispute:read",
		"dispute:change_status",
		"moderation_queue:read",
		"moderation_queue:review",
		"verification:read",
		"verification:approve",
		"payment:view_financial",
		"user:read",
		"user:manage",
		"report:read",
	] as const,

	SUPER_ADMIN: [
		"profile:read",
		"profile:update",
		"job:read",
		"job:create",
		"job:update",
		"job:search",
		"application:read",
		"application:create",
		"application:review",
		"application:change_status",
		"conversation:read",
		"conversation:create",
		"message:create",
		"message:read",
		"review:read",
		"review:review",
		"dispute:read",
		"dispute:create",
		"dispute:review",
		"dispute:change_status",
		"moderation_queue:read",
		"moderation_queue:review",
		"verification:read",
		"verification:approve",
		"payment:view_financial",
		"payment:view_own",
		"user:read",
		"user:manage",
		"role:manage",
		"audit_log:read",
		"report:read",
	] as const,
} as const;

export function hasPermission(role: UserRole, permission: Permission): boolean {
	const perms = ROLE_PERMISSIONS[role];
	if (!perms) return false;
	return (perms as readonly Permission[]).includes(permission);
}

export function getPermissions(role: UserRole): readonly Permission[] {
	return ROLE_PERMISSIONS[role] ?? [];
}
