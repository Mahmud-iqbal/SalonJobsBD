"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	requestBackgroundCheckSchema,
	requestIdentitySchema,
	validateBackgroundCheckTransition,
	validateIdentityTransition,
} from "../../shared/schemas/verification";

// ─── Request identity verification ───────────────────────────────────

export async function requestIdentityVerification(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = requestIdentitySchema.parse(input);

	const existing = await prisma.identityVerification.findFirst({
		where: {
			userId: auth.user.id,
			status: { in: ["NOT_STARTED", "PENDING", "FAILED", "EXPIRED"] },
		},
		orderBy: { createdAt: "desc" },
	});

	if (existing) {
		if (existing.status === "PENDING") {
			throw new Error("A verification request is already pending");
		}
		const validation = validateIdentityTransition(existing.status, "PENDING");
		if (!validation.valid) throw new Error(validation.error);

		const updated = await prisma.identityVerification.update({
			where: { id: existing.id },
			data: {
				status: "PENDING",
				provider: parsed.provider,
				requestedAt: new Date(),
				completedAt: null,
				expiresAt: null,
				failureCategory: null,
			},
		});

		await recordAudit({
			actorId: auth.user.id,
			actorRole: auth.user.role,
			action: AUDIT_ACTIONS.VERIFICATION_REQUESTED,
			resourceType: "IdentityVerification",
			resourceId: updated.id,
			oldState: { status: existing.status },
			newState: { status: "PENDING", provider: parsed.provider },
		});

		return updated;
	}

	const verification = await prisma.identityVerification.create({
		data: {
			userId: auth.user.id,
			provider: parsed.provider,
			status: "PENDING",
			requestedAt: new Date(),
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.VERIFICATION_REQUESTED,
		resourceType: "IdentityVerification",
		resourceId: verification.id,
		newState: { status: "PENDING", provider: parsed.provider },
	});

	return verification;
}

// ─── Get identity verification status ────────────────────────────────

export async function getIdentityStatus() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.identityVerification.findMany({
		where: { userId: auth.user.id },
		orderBy: { createdAt: "desc" },
		take: 1,
	});
}

// ─── Request background check ────────────────────────────────────────

export async function requestBackgroundCheck(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = requestBackgroundCheckSchema.parse(input);

	if (!parsed.consentGiven) {
		throw new Error("Consent is required for background check");
	}

	const existing = await prisma.backgroundCheck.findFirst({
		where: {
			userId: auth.user.id,
			status: { in: ["NOT_STARTED", "PENDING", "IN_REVIEW", "NEEDS_INFO"] },
		},
		orderBy: { createdAt: "desc" },
	});

	if (existing) {
		throw new Error("A background check request is already active");
	}

	const check = await prisma.backgroundCheck.create({
		data: {
			userId: auth.user.id,
			consentGiven: true,
			consentAt: new Date(),
			status: "PENDING",
			requestedAt: new Date(),
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "BACKGROUND_CHECK_REQUESTED",
		resourceType: "BackgroundCheck",
		resourceId: check.id,
		newState: { status: "PENDING" },
	});

	return check;
}

// ─── Update background check status (admin/system) ───────────────────

export async function updateBackgroundCheckStatus(input: {
	checkId: string;
	toStatus: string;
	result?: Record<string, unknown>;
}) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const check = await prisma.backgroundCheck.findUnique({
		where: { id: input.checkId },
	});
	if (!check) throw new Error("Background check not found");

	const validation = validateBackgroundCheckTransition(
		check.status,
		input.toStatus,
	);
	if (!validation.valid) throw new Error(validation.error);

	const updateData: {
		status: string;
		completedAt?: Date;
		result?: never;
	} = { status: input.toStatus };

	if (
		input.toStatus === "CLEARED" ||
		input.toStatus === "FAILED" ||
		input.toStatus === "REVOKED"
	) {
		updateData.completedAt = new Date();
	}

	if (input.result) {
		updateData.result = input.result as never;
	}

	const updated = await prisma.backgroundCheck.update({
		where: { id: input.checkId },
		data: updateData,
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "BACKGROUND_CHECK_STATUS_CHANGED",
		resourceType: "BackgroundCheck",
		resourceId: input.checkId,
		oldState: { status: check.status },
		newState: { status: input.toStatus },
	});

	return updated;
}

// ─── List verifications for a user ───────────────────────────────────

export async function listVerificationsForUser(userId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	if (auth.user.id !== userId && auth.user.role !== "ADMIN") {
		throw new Error("Not authorized");
	}

	return prisma.identityVerification.findMany({
		where: { userId },
		orderBy: { createdAt: "desc" },
	});
}
