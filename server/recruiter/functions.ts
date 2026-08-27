"use server";

import {
	recruiterProfileUpdateSchema,
	vacancyStatusEnum,
} from "../../shared/schemas/recruiter-profile";
import { recordAudit } from "../audit/logger";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";

// ─── Get or create recruiter profile ─────────────────────────────────

export async function getOrCreateRecruiterProfile() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.recruiterProfile.findUnique({
		where: { userId: auth.user.id },
	});

	if (existing) return existing;

	return prisma.recruiterProfile.create({
		data: { userId: auth.user.id },
	});
}

// ─── Update recruiter profile ────────────────────────────────────────

export async function updateRecruiterProfile(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = recruiterProfileUpdateSchema.parse(input);

	const profile = await prisma.recruiterProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Recruiter profile not found");

	const updated = await prisma.recruiterProfile.update({
		where: { id: profile.id },
		data: parsed,
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "RECRUITER_PROFILE_UPDATE",
		resourceType: "RecruiterProfile",
		resourceId: updated.id,
		newState: parsed,
	});

	return updated;
}

// ─── Update vacancy status ───────────────────────────────────────────

export async function updateVacancyStatus(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = vacancyStatusEnum.parse(input);

	const profile = await prisma.recruiterProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Recruiter profile not found");

	const updated = await prisma.recruiterProfile.update({
		where: { id: profile.id },
		data: { vacancyStatus: parsed },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "VACANCY_STATUS_CHANGE",
		resourceType: "RecruiterProfile",
		resourceId: updated.id,
		oldState: { vacancyStatus: profile.vacancyStatus },
		newState: { vacancyStatus: updated.vacancyStatus },
	});

	return updated;
}
