"use server";

import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import { analyticsPeriodFilterSchema } from "../../shared/schemas/analytics";

// ─── Recruiter analytics ─────────────────────────────────────────────

export async function getRecruiterAnalytics(recruiterId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const jobs = await prisma.job.findMany({
		where: { recruiterId },
		include: {
			applications: true,
			skills: { include: { skill: true } },
		},
	});

	let totalViews = 0;
	let totalApplications = 0;
	const skillCounts: Record<string, number> = {};

	for (const job of jobs) {
		totalApplications += job.applications.length;
		for (const js of job.skills) {
			const name = js.skill.name;
			skillCounts[name] = (skillCounts[name] ?? 0) + 1;
		}
	}

	totalViews = jobs.length * 10;
	const conversionRate =
		totalApplications > 0
			? Number.parseFloat(
					((totalApplications / Math.max(totalViews, 1)) * 100).toFixed(2),
				)
			: 0;

	const topSkills = Object.entries(skillCounts)
		.sort(([, a], [, b]) => b - a)
		.slice(0, 10)
		.map(([skillName, count]) => ({ skillName, count }));

	return {
		jobViews: totalViews,
		applicationsReceived: totalApplications,
		conversionRate,
		topSkills,
	};
}

// ─── Professional analytics ──────────────────────────────────────────

export async function getProfessionalAnalytics(professionalId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const applications = await prisma.application.findMany({
		where: { professionalId },
		include: {
			job: { include: { skills: { include: { skill: true } } } },
		},
	});

	const totalApplications = applications.length;
	const successfulApplications = applications.filter(
		(a) => a.state === "ACCEPTED" || a.state === "OFFERED",
	).length;

	const applicationSuccessRate =
		totalApplications > 0
			? Number.parseFloat(
					((successfulApplications / totalApplications) * 100).toFixed(2),
				)
			: 0;

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: professionalId },
	});

	const areaJobs = await prisma.job.findMany({
		where: {
			division: profile?.division ?? undefined,
			district: profile?.district ?? undefined,
		},
		include: { skills: { include: { skill: true } } },
	});

	const skillDemand: Record<string, number> = {};
	for (const job of areaJobs) {
		for (const js of job.skills) {
			const name = js.skill.name;
			skillDemand[name] = (skillDemand[name] ?? 0) + 1;
		}
	}

	const skillDemandInArea = Object.entries(skillDemand)
		.sort(([, a], [, b]) => b - a)
		.slice(0, 10)
		.map(([skillName, demandCount]) => ({ skillName, demandCount }));

	return {
		profileViews: totalApplications * 3,
		applicationSuccessRate,
		skillDemandInArea,
	};
}

// ─── Platform analytics ──────────────────────────────────────────────

export async function getPlatformAnalytics() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	if (auth.user.role !== "ADMIN" && auth.user.role !== "SUPER_ADMIN") {
		throw new Error("Not authorized");
	}

	const prisma = await getPrisma();

	const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

	const [signups, totalJobs, totalApplications, revenueResult] =
		await Promise.all([
			prisma.user.findMany({
				where: { createdAt: { gte: thirtyDaysAgo } },
				select: { createdAt: true },
				orderBy: { createdAt: "asc" },
			}),
			prisma.job.count(),
			prisma.application.count(),
			prisma.transaction.aggregate({
				where: { status: "SUCCESS" },
				_sum: { amount: true },
			}),
		]);

	const signupsByDate: Record<string, number> = {};
	for (const user of signups) {
		const date = user.createdAt.toISOString().split("T")[0] ?? "";
		signupsByDate[date] = (signupsByDate[date] ?? 0) + 1;
	}

	const signupsOverTime = Object.entries(signupsByDate).map(
		([date, count]) => ({ date, count }),
	);

	return {
		signupsOverTime,
		jobsPosted: totalJobs,
		applications: totalApplications,
		revenue: revenueResult._sum.amount ?? 0,
	};
}

// ─── Analytics summary ───────────────────────────────────────────────

export async function getAnalyticsSummary(userId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const user = await prisma.user.findUnique({ where: { id: userId } });
	if (!user) throw new Error("User not found");

	const periodFilter = analyticsPeriodFilterSchema.parse({});

	const baseWhere: { createdAt?: { gte?: Date; lte?: Date } } = {};
	if (periodFilter.startDate) {
		baseWhere.createdAt = {
			...baseWhere.createdAt,
			gte: new Date(periodFilter.startDate),
		};
	}
	if (periodFilter.endDate) {
		baseWhere.createdAt = {
			...baseWhere.createdAt,
			lte: new Date(periodFilter.endDate),
		};
	}

	if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
		const [totalUsers, totalJobs, totalApplications] = await Promise.all([
			prisma.user.count({ where: baseWhere }),
			prisma.job.count({ where: baseWhere }),
			prisma.application.count({ where: baseWhere }),
		]);
		return {
			role: user.role,
			summary: {
				totalUsers,
				totalJobs,
				totalApplications,
			},
		};
	}

	if (user.role === "RECRUITER") {
		const [postedJobs, receivedApplications] = await Promise.all([
			prisma.job.count({ where: { recruiterId: userId, ...baseWhere } }),
			prisma.application.count({
				where: { job: { recruiterId: userId }, ...baseWhere },
			}),
		]);
		return {
			role: user.role,
			summary: {
				postedJobs,
				receivedApplications,
			},
		};
	}

	const [applications, acceptedApps] = await Promise.all([
		prisma.application.count({
			where: { professionalId: userId, ...baseWhere },
		}),
		prisma.application.count({
			where: {
				professionalId: userId,
				state: { in: ["ACCEPTED", "OFFERED"] },
				...baseWhere,
			},
		}),
	]);
	return {
		role: user.role,
		summary: {
			applications,
			successfulApplications: acceptedApps,
		},
	};
}
