"use server";

import {
	applicationSubmitSchema,
	canTransitionApplication,
	validateApplicationTransition,
} from "../../shared/schemas/application";
import { recordAudit } from "../audit/logger";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";

// ─── Submit application ──────────────────────────────────────────────

export async function submitApplication(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = applicationSubmitSchema.parse(input);

	const job = await prisma.job.findUnique({ where: { id: parsed.jobId } });
	if (!job) throw new Error("Job not found");
	if (job.state !== "PUBLISHED")
		throw new Error("Job is not accepting applications");
	if (job.deadline && new Date(job.deadline) < new Date())
		throw new Error("Application deadline has passed");

	const existing = await prisma.application.findUnique({
		where: {
			jobId_professionalId: {
				jobId: parsed.jobId,
				professionalId: auth.user.id,
			},
		},
	});
	if (existing) throw new Error("You have already applied to this job");

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
		include: {
			skills: { include: { skill: true } },
			workExperiences: true,
		},
	});

	const application = await prisma.application.create({
		data: {
			jobId: parsed.jobId,
			professionalId: auth.user.id,
			note: parsed.note,
			profileSnapshot: profile
				? {
						name: auth.user.name,
						category: auth.user.category,
						serviceSegment: auth.user.serviceSegment,
						yearsOfExperience: profile.yearsOfExperience,
						division: profile.division,
						district: profile.district,
						skills: profile.skills.map((s) => ({
							name: s.skill.name,
							tier: s.tier,
						})),
						workExperiences: profile.workExperiences.map((we) => ({
							title: we.title,
							company: we.company,
						})),
					}
				: undefined,
		},
		include: {
			job: { select: { id: true, title: true } },
			professional: { select: { id: true, name: true } },
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "APPLICATION_SUBMIT",
		resourceType: "Application",
		resourceId: application.id,
		newState: { jobId: parsed.jobId },
	});

	return application;
}

// ─── Withdraw application ────────────────────────────────────────────

export async function withdrawApplication(applicationId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const app = await prisma.application.findUnique({
		where: { id: applicationId },
	});
	if (!app) throw new Error("Application not found");
	if (app.professionalId !== auth.user.id) throw new Error("Not authorized");
	if (!canTransitionApplication(app.state, "WITHDRAWN")) {
		throw new Error(`Cannot withdraw application in ${app.state} state`);
	}

	const updated = await prisma.application.update({
		where: { id: applicationId },
		data: { state: "WITHDRAWN", withdrawnAt: new Date() },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "APPLICATION_WITHDRAW",
		resourceType: "Application",
		resourceId: applicationId,
		oldState: { state: app.state },
		newState: { state: "WITHDRAWN" },
	});

	return updated;
}

// ─── Transition application state (recruiter) ────────────────────────

export async function transitionApplicationState(
	applicationId: string,
	toState: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const app = await prisma.application.findUnique({
		where: { id: applicationId },
		include: { job: true },
	});
	if (!app) throw new Error("Application not found");
	if (app.job.recruiterId !== auth.user.id) throw new Error("Not authorized");

	const validation = validateApplicationTransition(app.state, toState);
	if (!validation.valid) throw new Error(validation.error);

	const timestampFields: Record<string, Date> = {};
	if (toState === "REJECTED") timestampFields.rejectedAt = new Date();
	if (toState === "OFFERED") timestampFields.offeredAt = new Date();
	if (toState === "ACCEPTED") timestampFields.acceptedAt = new Date();

	const updated = await prisma.application.update({
		where: { id: applicationId },
		data: { state: toState, ...timestampFields },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "APPLICATION_STATE_CHANGE",
		resourceType: "Application",
		resourceId: applicationId,
		oldState: { state: app.state },
		newState: { state: toState },
	});

	return updated;
}

// ─── List applications for a job (recruiter view) ────────────────────

export async function listJobApplications(jobId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const job = await prisma.job.findUnique({ where: { id: jobId } });
	if (!job) throw new Error("Job not found");
	if (job.recruiterId !== auth.user.id) throw new Error("Not authorized");

	return prisma.application.findMany({
		where: { jobId },
		include: {
			professional: {
				select: { id: true, name: true, image: true, category: true },
			},
		},
		orderBy: { createdAt: "desc" },
	});
}

// ─── List my applications (professional view) ────────────────────────

export async function listMyApplications() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.application.findMany({
		where: { professionalId: auth.user.id },
		include: {
			job: {
				select: {
					id: true,
					title: true,
					category: true,
					division: true,
					district: true,
					salaryMin: true,
					salaryMax: true,
					recruiter: { select: { id: true, name: true } },
				},
			},
		},
		orderBy: { createdAt: "desc" },
	});
}

// ─── Save job ────────────────────────────────────────────────────────

export async function saveJob(jobId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.savedJob.findUnique({
		where: { jobId_userId: { jobId, userId: auth.user.id } },
	});
	if (existing) return existing;

	return prisma.savedJob.create({
		data: { jobId, userId: auth.user.id },
	});
}

// ─── Unsave job ──────────────────────────────────────────────────────

export async function unsaveJob(jobId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.savedJob.deleteMany({
		where: { jobId, userId: auth.user.id },
	});
}

// ─── List saved jobs ─────────────────────────────────────────────────

export async function listSavedJobs() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.savedJob.findMany({
		where: { userId: auth.user.id },
		include: {
			job: {
				select: {
					id: true,
					title: true,
					category: true,
					division: true,
					district: true,
					salaryMin: true,
					salaryMax: true,
					state: true,
					recruiter: { select: { id: true, name: true } },
				},
			},
		},
		orderBy: { createdAt: "desc" },
	});
}
