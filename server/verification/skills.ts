"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	SKILL_VERIFICATION_METHODS,
	validateAssessmentTransition,
} from "../../shared/schemas/verification";

// ─── Request skill verification ──────────────────────────────────────

export async function requestSkillVerification(
	skillId: string,
	method: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	if (
		!SKILL_VERIFICATION_METHODS.includes(
			method as (typeof SKILL_VERIFICATION_METHODS)[number],
		)
	) {
		throw new Error(
			`Invalid method. Valid: ${SKILL_VERIFICATION_METHODS.join(", ")}`,
		);
	}

	const existing = await prisma.skillVerification.findFirst({
		where: {
			userId: auth.user.id,
			skillId,
			status: { in: ["PENDING"] },
		},
	});

	if (existing) {
		throw new Error(
			"A pending verification request already exists for this skill",
		);
	}

	const verification = await prisma.skillVerification.create({
		data: {
			skillId,
			userId: auth.user.id,
			status: "PENDING",
			method,
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.VERIFICATION_REQUESTED,
		resourceType: "SkillVerification",
		resourceId: verification.id,
		newState: { status: "PENDING", method, skillId },
	});

	return verification;
}

// ─── List skill verifications for current user ───────────────────────

export async function listSkillVerifications() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.skillVerification.findMany({
		where: { userId: auth.user.id },
		orderBy: { createdAt: "desc" },
	});
}

// ─── Schedule assessment ─────────────────────────────────────────────

export async function scheduleAssessment(
	skillId: string,
	scheduledAt: Date | string,
	venue?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const assessment = await prisma.assessment.create({
		data: {
			skillId,
			professionalId: auth.user.id,
			scheduledAt: new Date(scheduledAt),
			venue: venue ?? null,
			status: "SCHEDULED",
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "ASSESSMENT_SCHEDULED",
		resourceType: "Assessment",
		resourceId: assessment.id,
		newState: { status: "SCHEDULED", skillId, venue },
	});

	return assessment;
}

// ─── Cancel assessment ───────────────────────────────────────────────

export async function cancelAssessment(assessmentId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const assessment = await prisma.assessment.findUnique({
		where: { id: assessmentId },
	});

	if (!assessment) throw new Error("Assessment not found");
	if (assessment.professionalId !== auth.user.id) {
		throw new Error("Not authorized");
	}

	const validation = validateAssessmentTransition(
		assessment.status,
		"CANCELLED",
	);
	if (!validation.valid) throw new Error(validation.error);

	const updated = await prisma.assessment.update({
		where: { id: assessmentId },
		data: { status: "CANCELLED" },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "ASSESSMENT_CANCELLED",
		resourceType: "Assessment",
		resourceId: assessmentId,
		oldState: { status: assessment.status },
		newState: { status: "CANCELLED" },
	});

	return updated;
}

// ─── Get assessment details ──────────────────────────────────────────

export async function getAssessmentDetails(assessmentId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const assessment = await prisma.assessment.findUnique({
		where: { id: assessmentId },
	});

	if (!assessment) throw new Error("Assessment not found");

	if (
		assessment.professionalId !== auth.user.id &&
		auth.user.role !== "ADMIN"
	) {
		throw new Error("Not authorized");
	}

	return assessment;
}
