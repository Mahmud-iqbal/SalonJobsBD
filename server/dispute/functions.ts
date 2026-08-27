"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	createDisputeSchema,
	listDisputesSchema,
	updateDisputeSchema,
	validateDisputeTransition,
} from "../../shared/schemas/dispute";

// ─── Open dispute ────────────────────────────────────────────────────

export async function openDispute(
	transactionId: string | undefined,
	summary: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = createDisputeSchema.parse({ transactionId, summary });

	const dispute = await prisma.dispute.create({
		data: {
			reporterId: auth.user.id,
			transactionId: parsed.transactionId,
			status: "OPEN",
			summary: parsed.summary,
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.DISPUTE_CREATED,
		resourceType: "Dispute",
		resourceId: dispute.id,
		newState: {
			status: "OPEN",
			transactionId: parsed.transactionId,
			summary: parsed.summary,
		},
	});

	return dispute;
}

// ─── Update dispute status ───────────────────────────────────────────

export async function updateDisputeStatus(
	disputeId: string,
	status: string,
	resolutionNote?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	updateDisputeSchema.parse({ status, resolutionNote });

	const existing = await prisma.dispute.findUnique({
		where: { id: disputeId },
	});
	if (!existing) throw new Error("Dispute not found");

	const validation = validateDisputeTransition(existing.status, status);
	if (!validation.valid) throw new Error(validation.error);

	const updated = await prisma.dispute.update({
		where: { id: disputeId },
		data: {
			status,
			resolutionNote: resolutionNote ?? existing.resolutionNote,
		},
	});

	const action =
		status === "DISMISSED"
			? AUDIT_ACTIONS.DISPUTE_DISMISSED
			: AUDIT_ACTIONS.DISPUTE_STATUS_CHANGED;

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action,
		resourceType: "Dispute",
		resourceId: disputeId,
		oldState: { status: existing.status },
		newState: { status, resolutionNote },
	});

	return updated;
}

// ─── Get dispute ─────────────────────────────────────────────────────

export async function getDispute(disputeId: string) {
	const prisma = await getPrisma();
	return prisma.dispute.findUnique({
		where: { id: disputeId },
		include: {
			reporter: { select: { id: true, name: true, email: true } },
			transaction: true,
		},
	});
}

// ─── List disputes ───────────────────────────────────────────────────

export async function listDisputes(input?: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = input ? listDisputesSchema.parse(input) : { limit: 20 };

	const isAdmin =
		auth.user.role === "ADMIN" || auth.user.role === "SUPER_ADMIN";

	const where: {
		reporterId?: string;
		status?: string;
	} = {};

	if (!isAdmin) {
		where.reporterId = auth.user.id;
	}

	if (parsed.status) {
		where.status = parsed.status;
	}

	const disputes = await prisma.dispute.findMany({
		where,
		include: {
			reporter: { select: { id: true, name: true } },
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
