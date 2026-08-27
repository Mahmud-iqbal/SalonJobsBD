"use server";

import {
	jobCreateSchema,
	jobUpdateSchema,
	validateJobTransition,
} from "../../shared/schemas/job";
import { recordAudit } from "../audit/logger";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";

// ─── Create job ──────────────────────────────────────────────────────

export async function createJob(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = jobCreateSchema.parse(input);

	const { skillIds, ...jobData } = parsed;

	const job = await prisma.job.create({
		data: {
			...jobData,
			recruiterId: auth.user.id,
			deadline: jobData.deadline ? new Date(jobData.deadline) : null,
			skills: skillIds?.length
				? {
						create: skillIds.map((s) => ({
							skillId: s.skillId,
							tier: s.tier,
						})),
					}
				: undefined,
		},
		include: { skills: { include: { skill: true } } },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "JOB_CREATE",
		resourceType: "Job",
		resourceId: job.id,
		newState: { title: job.title, state: job.state },
	});

	return job;
}

// ─── Update job ──────────────────────────────────────────────────────

export async function updateJob(jobId: string, input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = jobUpdateSchema.parse(input);

	const existing = await prisma.job.findUnique({ where: { id: jobId } });
	if (!existing) throw new Error("Job not found");
	if (existing.recruiterId !== auth.user.id) throw new Error("Not authorized");

	if (existing.state === "PUBLISHED") {
		const coreFieldsChanged =
			parsed.title !== undefined ||
			parsed.salaryMin !== undefined ||
			parsed.salaryMax !== undefined ||
			parsed.category !== undefined;

		if (coreFieldsChanged) {
			await recordAudit({
				actorId: auth.user.id,
				actorRole: auth.user.role,
				action: "JOB_EDIT_PUBLISHED",
				resourceType: "Job",
				resourceId: jobId,
				oldState: {
					title: existing.title,
					salaryMin: existing.salaryMin,
					salaryMax: existing.salaryMax,
				},
				newState: parsed,
			});
		}
	}

	const { skillIds, ...updateData } = parsed;

	const updatePayload: Record<string, unknown> = {
		...updateData,
		deadline: updateData.deadline ? new Date(updateData.deadline) : undefined,
	};

	if (skillIds) {
		await prisma.jobSkill.deleteMany({ where: { jobId } });
		updatePayload.skills = {
			create: skillIds.map((s) => ({
				skillId: s.skillId,
				tier: s.tier,
			})),
		};
	}

	const updated = await prisma.job.update({
		where: { id: jobId },
		data: updatePayload,
		include: { skills: { include: { skill: true } } },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "JOB_UPDATE",
		resourceType: "Job",
		resourceId: jobId,
		newState: parsed,
	});

	return updated;
}

// ─── Transition job state ────────────────────────────────────────────

export async function transitionJobState(
	jobId: string,
	toState: string,
	reason?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.job.findUnique({ where: { id: jobId } });
	if (!existing) throw new Error("Job not found");
	if (existing.recruiterId !== auth.user.id) throw new Error("Not authorized");

	const validation = validateJobTransition(
		existing.state as Parameters<typeof validateJobTransition>[0],
		toState as Parameters<typeof validateJobTransition>[1],
	);
	if (!validation.valid) throw new Error(validation.error);

	const timestampFields: Record<string, Date> = {};
	if (toState === "PUBLISHED") timestampFields.publishedAt = new Date();
	if (toState === "FILLED") timestampFields.filledAt = new Date();
	if (toState === "CLOSED") timestampFields.closedAt = new Date();
	if (toState === "CANCELLED") {
		timestampFields.cancelledAt = new Date();
		if (reason)
			await prisma.job.update({
				where: { id: jobId },
				data: { cancelReason: reason },
			});
	}

	const updated = await prisma.job.update({
		where: { id: jobId },
		data: { state: toState, ...timestampFields },
		include: { skills: { include: { skill: true } } },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "JOB_STATE_CHANGE",
		resourceType: "Job",
		resourceId: jobId,
		oldState: { state: existing.state },
		newState: { state: toState, reason },
	});

	return updated;
}

// ─── Get job ─────────────────────────────────────────────────────────

export async function getJob(jobId: string) {
	const prisma = await getPrisma();
	return prisma.job.findUnique({
		where: { id: jobId },
		include: {
			skills: { include: { skill: true } },
			recruiter: { select: { id: true, name: true, image: true } },
		},
	});
}

// ─── List recruiter's own jobs ───────────────────────────────────────

export async function listMyJobs() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.job.findMany({
		where: { recruiterId: auth.user.id },
		include: { skills: { include: { skill: true } } },
		orderBy: { createdAt: "desc" },
	});
}

// ─── List public jobs ────────────────────────────────────────────────

export async function listPublicJobs(filters?: {
	category?: string;
	division?: string;
	district?: string;
	state?: string;
}) {
	const prisma = await getPrisma();

	return prisma.job.findMany({
		where: {
			state: filters?.state ?? "PUBLISHED",
			...(filters?.category ? { category: filters.category } : {}),
			...(filters?.division ? { division: filters.division } : {}),
			...(filters?.district ? { district: filters.district } : {}),
		},
		include: {
			skills: { include: { skill: true } },
			recruiter: { select: { id: true, name: true, image: true } },
		},
		orderBy: { createdAt: "desc" },
		take: 50,
	});
}
