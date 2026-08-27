"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	adminDisputeFiltersSchema,
	suspendUserSchema,
	updateRoleSchema,
	userListFiltersSchema,
} from "../../shared/schemas/admin";

// ─── Dashboard stats ─────────────────────────────────────────────────

export async function getDashboardStats() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Not authorized");
	}

	const prisma = await getPrisma();

	const [
		totalUsers,
		professionalCount,
		recruiterCount,
		moderatorCount,
		adminCount,
		totalJobs,
		totalApplications,
		totalTransactions,
		recentSignups,
		pendingVerifications,
		openDisputes,
	] = await Promise.all([
		prisma.user.count(),
		prisma.user.count({ where: { role: "PROFESSIONAL" } }),
		prisma.user.count({ where: { role: "RECRUITER" } }),
		prisma.user.count({ where: { role: "MODERATOR" } }),
		prisma.user.count({ where: { role: "ADMIN" } }),
		prisma.job.count(),
		prisma.application.count(),
		prisma.transaction.count(),
		prisma.user.count({
			where: {
				createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
			},
		}),
		prisma.identityVerification.count({
			where: { status: "PENDING" },
		}),
		prisma.dispute.count({
			where: { status: { in: ["OPEN", "IN_REVIEW", "ESCALATED"] } },
		}),
	]);

	return {
		totalUsers,
		usersByRole: {
			PROFESSIONAL: professionalCount,
			RECRUITER: recruiterCount,
			MODERATOR: moderatorCount,
			ADMIN: adminCount,
		},
		totalJobs,
		totalApplications,
		totalTransactions,
		recentSignups,
		pendingVerifications,
		openDisputes,
	};
}

// ─── List users ──────────────────────────────────────────────────────

export async function listUsers(input?: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Not authorized");
	}

	const prisma = await getPrisma();
	const parsed = input ? userListFiltersSchema.parse(input) : { limit: 20 };

	const where: {
		role?: string;
		OR?: Array<
			{ name: { contains: string } } | { email: { contains: string } }
		>;
	} = {};

	if (parsed.role) where.role = parsed.role;
	if (parsed.search) {
		where.OR = [
			{ name: { contains: parsed.search } },
			{ email: { contains: parsed.search } },
		];
	}

	const users = await prisma.user.findMany({
		where,
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			createdAt: true,
		},
		orderBy: { createdAt: "desc" },
		take: parsed.limit,
		...(parsed.cursor
			? {
					skip: 1,
					cursor: { id: parsed.cursor },
				}
			: {}),
	});

	return {
		items: users,
		nextCursor:
			users.length === parsed.limit ? users[users.length - 1]?.id : undefined,
	};
}

// ─── Update user role ────────────────────────────────────────────────

export async function updateUserRole(userId: string, role: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Only SUPER_ADMIN can change user roles");
	}

	updateRoleSchema.parse({ userId, role });

	const prisma = await getPrisma();
	const existing = await prisma.user.findUnique({ where: { id: userId } });
	if (!existing) throw new Error("User not found");

	const oldRole = existing.role;
	const updated = await prisma.user.update({
		where: { id: userId },
		data: { role },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.ROLE_CHANGED,
		resourceType: "User",
		resourceId: userId,
		oldState: { role: oldRole },
		newState: { role },
	});

	return updated;
}

// ─── Suspend user ────────────────────────────────────────────────────

export async function suspendUser(userId: string, reason: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Not authorized");
	}

	suspendUserSchema.parse({ userId, reason });

	const prisma = await getPrisma();
	const existing = await prisma.user.findUnique({ where: { id: userId } });
	if (!existing) throw new Error("User not found");

	const oldRole = existing.role;
	const updated = await prisma.user.update({
		where: { id: userId },
		data: { role: "PROFESSIONAL" },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "user.suspended",
		resourceType: "User",
		resourceId: userId,
		oldState: { role: oldRole },
		newState: { role: "PROFESSIONAL", reason },
	});

	return updated;
}

// ─── List pending verifications ──────────────────────────────────────

export async function listPendingVerifications() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Not authorized");
	}

	const prisma = await getPrisma();

	const [identityVerifications, backgroundChecks] = await Promise.all([
		prisma.identityVerification.findMany({
			where: { status: "PENDING" },
			include: {
				user: { select: { id: true, name: true, email: true } },
			},
			orderBy: { requestedAt: "desc" },
		}),
		prisma.backgroundCheck.findMany({
			where: { status: "PENDING" },
			include: {
				user: { select: { id: true, name: true, email: true } },
			},
			orderBy: { requestedAt: "desc" },
		}),
	]);

	return { identityVerifications, backgroundChecks };
}

// ─── List disputes ───────────────────────────────────────────────────

export async function listDisputes(input?: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Not authorized");
	}

	const prisma = await getPrisma();
	const parsed = input ? adminDisputeFiltersSchema.parse(input) : { limit: 20 };

	const where: { status?: string } = {};
	if (parsed.status) where.status = parsed.status;

	const disputes = await prisma.dispute.findMany({
		where,
		include: {
			reporter: { select: { id: true, name: true, email: true } },
			transaction: true,
		},
		orderBy: { createdAt: "desc" },
		take: parsed.limit,
		...(parsed.cursor
			? {
					skip: 1,
					cursor: { id: parsed.cursor },
				}
			: {}),
	});

	return {
		items: disputes,
		nextCursor:
			disputes.length === parsed.limit
				? disputes[disputes.length - 1]?.id
				: undefined,
	};
}
