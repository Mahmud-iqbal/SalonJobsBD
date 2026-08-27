"use server";

import { recordAudit } from "../audit/logger";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";

// ─── Create vacancy brief ────────────────────────────────────────────

export async function createVacancyBrief(input: {
	title: string;
	role: string;
	headcount?: number;
	division?: string;
	district?: string;
	timeline?: string;
	budget?: string;
	notes?: string;
}) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const brief = await prisma.vacancyBrief.create({
		data: {
			...input,
			recruiterId: auth.user.id,
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "BRIEF_CREATE",
		resourceType: "VacancyBrief",
		resourceId: brief.id,
		newState: { title: brief.title, role: brief.role },
	});

	return brief;
}

// ─── List my briefs ──────────────────────────────────────────────────

export async function listMyBriefs() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.vacancyBrief.findMany({
		where: { recruiterId: auth.user.id },
		orderBy: { createdAt: "desc" },
	});
}

// ─── Update brief state ──────────────────────────────────────────────

export async function updateBriefState(
	briefId: string,
	state: string,
	reviewNote?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const brief = await prisma.vacancyBrief.findUnique({
		where: { id: briefId },
	});
	if (!brief) throw new Error("Brief not found");

	const updated = await prisma.vacancyBrief.update({
		where: { id: briefId },
		data: { state, reviewNote },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "BRIEF_STATE_CHANGE",
		resourceType: "VacancyBrief",
		resourceId: briefId,
		oldState: { state: brief.state },
		newState: { state, reviewNote },
	});

	return updated;
}
