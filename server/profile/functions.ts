"use server";

import {
	professionalProfileUpdateSchema,
	skillInputSchema,
	workExperienceInputSchema,
} from "../../shared/schemas/professional-profile";
import { recordAudit } from "../audit/logger";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";

// ─── Get or create profile ───────────────────────────────────────────

export async function getOrCreateProfile() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
		include: {
			skills: { include: { skill: true } },
			workExperiences: true,
			portfolioItems: true,
		},
	});

	if (existing) return existing;

	return prisma.professionalProfile.create({
		data: { userId: auth.user.id },
		include: {
			skills: { include: { skill: true } },
			workExperiences: true,
			portfolioItems: true,
		},
	});
}

// ─── Update profile fields ───────────────────────────────────────────

export async function updateProfile(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = professionalProfileUpdateSchema.parse(input);

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
	});

	if (!profile) throw new Error("Profile not found");

	const updated = await prisma.professionalProfile.update({
		where: { id: profile.id },
		data: parsed,
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "PROFILE_UPDATE",
		resourceType: "ProfessionalProfile",
		resourceId: updated.id,
		newState: parsed,
	});

	return updated;
}

// ─── Add skill ───────────────────────────────────────────────────────

export async function addSkill(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = skillInputSchema.parse(input);

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Profile not found");

	const skill = await prisma.skill.findUnique({
		where: { id: parsed.skillId },
	});
	if (!skill) throw new Error("Skill not found");

	const existing = await prisma.professionalSkill.findUnique({
		where: {
			profileId_skillId: { profileId: profile.id, skillId: parsed.skillId },
		},
	});
	if (existing) throw new Error("Skill already added");

	return prisma.professionalSkill.create({
		data: {
			profileId: profile.id,
			skillId: parsed.skillId,
			tier: parsed.tier,
			yearsOfUse: parsed.yearsOfUse,
		},
		include: { skill: true },
	});
}

// ─── Remove skill ────────────────────────────────────────────────────

export async function removeSkill(skillId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Profile not found");

	return prisma.professionalSkill.delete({
		where: { profileId_skillId: { profileId: profile.id, skillId } },
	});
}

// ─── Add work experience ─────────────────────────────────────────────

export async function addWorkExperience(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = workExperienceInputSchema.parse(input);

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Profile not found");

	return prisma.workExperience.create({
		data: {
			profileId: profile.id,
			title: parsed.title,
			company: parsed.company,
			location: parsed.location,
			startDate: new Date(parsed.startDate),
			endDate: parsed.endDate ? new Date(parsed.endDate) : null,
			description: parsed.description,
			current: parsed.current,
		},
	});
}

// ─── Remove work experience ──────────────────────────────────────────

export async function removeWorkExperience(workExpId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Profile not found");

	return prisma.workExperience.delete({
		where: { id: workExpId },
	});
}

// ─── Toggle openToWork ───────────────────────────────────────────────

export async function toggleOpenToWork() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const profile = await prisma.professionalProfile.findUnique({
		where: { userId: auth.user.id },
	});
	if (!profile) throw new Error("Profile not found");

	const updated = await prisma.professionalProfile.update({
		where: { id: profile.id },
		data: { openToWork: !profile.openToWork },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: profile.openToWork ? "OPEN_TO_WORK_OFF" : "OPEN_TO_WORK_ON",
		resourceType: "ProfessionalProfile",
		resourceId: updated.id,
		newState: { openToWork: updated.openToWork },
	});

	return updated;
}

// ─── List all skills (for picker) ────────────────────────────────────

export async function listSkills() {
	const prisma = await getPrisma();
	return prisma.skill.findMany({ orderBy: { category: "asc" } });
}
