import type { UserRole } from "@shared/constants/status";

export const ROLE_HIERARCHY: Record<UserRole, number> = {
	PROFESSIONAL: 10,
	RECRUITER: 20,
	MODERATOR: 40,
	ADMIN: 60,
	SUPER_ADMIN: 100,
} as const;

export function hasRole(userRole: UserRole, required: UserRole): boolean {
	return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[required];
}

export function hasAnyRole(
	userRole: UserRole,
	roles: readonly UserRole[],
): boolean {
	return roles.includes(userRole);
}

export function isStaffRole(role: UserRole): boolean {
	return role === "MODERATOR" || role === "ADMIN" || role === "SUPER_ADMIN";
}

export function isPlatformRole(role: UserRole): boolean {
	return role === "ADMIN" || role === "SUPER_ADMIN";
}
