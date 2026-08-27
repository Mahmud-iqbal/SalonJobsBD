"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	createPlacementSchema,
	listPlacementsSchema,
	validatePlacementTransition,
} from "../../shared/schemas/placement";

// ─── Create placement ────────────────────────────────────────────────

export async function createPlacement(
	professionalId: string,
	recruiterId: string,
	jobId: string | undefined,
	commissionPct: number,
	commissionAmount: number,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	createPlacementSchema.parse({
		professionalId,
		recruiterId,
		jobId,
		commissionPct,
		commissionAmount,
	});

	const placement = await prisma.placement.create({
		data: {
			professionalId,
			recruiterId,
			jobId,
			commissionPct,
			commissionAmount,
			currency: "BDT",
			status: "PENDING_PAYMENT",
		},
		include: {
			professional: { select: { id: true, name: true } },
			recruiter: { select: { id: true, name: true } },
			job: { select: { id: true, title: true } },
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.PLACEMENT_CREATED,
		resourceType: "Placement",
		resourceId: placement.id,
		newState: {
			professionalId,
			recruiterId,
			commissionPct,
			commissionAmount,
			status: "PENDING_PAYMENT",
		},
	});

	return placement;
}

// ─── Update placement status ─────────────────────────────────────────

export async function updatePlacementStatus(
	placementId: string,
	status: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.placement.findUnique({
		where: { id: placementId },
	});
	if (!existing) throw new Error("Placement not found");

	const validation = validatePlacementTransition(existing.status, status);
	if (!validation.valid) throw new Error(validation.error);

	const updated = await prisma.placement.update({
		where: { id: placementId },
		data: { status },
		include: {
			professional: { select: { id: true, name: true } },
			recruiter: { select: { id: true, name: true } },
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "placement.status_changed",
		resourceType: "Placement",
		resourceId: placementId,
		oldState: { status: existing.status },
		newState: { status },
	});

	return updated;
}

// ─── Get placement ───────────────────────────────────────────────────

export async function getPlacement(placementId: string) {
	const prisma = await getPrisma();
	return prisma.placement.findUnique({
		where: { id: placementId },
		include: {
			professional: { select: { id: true, name: true, image: true } },
			recruiter: { select: { id: true, name: true, image: true } },
			job: { select: { id: true, title: true } },
		},
	});
}

// ─── List placements for user ────────────────────────────────────────

export async function listPlacementsForUser(input?: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = input ? listPlacementsSchema.parse(input) : { limit: 20 };

	const where: {
		OR?: Array<{
			professionalId?: string;
			recruiterId?: string;
		}>;
		status?: string;
	} = {};

	if (parsed.role === "professional") {
		where.OR = [{ professionalId: auth.user.id }];
	} else if (parsed.role === "recruiter") {
		where.OR = [{ recruiterId: auth.user.id }];
	} else {
		where.OR = [
			{ professionalId: auth.user.id },
			{ recruiterId: auth.user.id },
		];
	}

	if (parsed.status) {
		where.status = parsed.status;
	}

	const placements = await prisma.placement.findMany({
		where,
		include: {
			professional: { select: { id: true, name: true } },
			recruiter: { select: { id: true, name: true } },
			job: { select: { id: true, title: true } },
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
		items: placements,
		nextCursor:
			placements.length === parsed.limit
				? placements[placements.length - 1]?.id
				: undefined,
	};
}
