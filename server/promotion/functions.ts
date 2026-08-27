"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	createPromotionSchema,
	listPromotionsSchema,
	validatePromotionTransition,
} from "../../shared/schemas/promotion";

// ─── Create promotion ────────────────────────────────────────────────

export async function createPromotion(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = createPromotionSchema.parse(input);

	const promotion = await prisma.promotion.create({
		data: {
			userId: parsed.userId,
			promoterId: parsed.promoterId,
			type: parsed.type,
			status: "PENDING",
			startDate: new Date(parsed.startDate),
			endDate: new Date(parsed.endDate),
			budgetAmount: parsed.budgetAmount,
			currency: parsed.currency,
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.PAYMENT_CREATED,
		resourceType: "Promotion",
		resourceId: promotion.id,
		newState: {
			status: "PENDING",
			type: parsed.type,
			budgetAmount: parsed.budgetAmount,
		},
	});

	return promotion;
}

// ─── Update promotion status ─────────────────────────────────────────

export async function updatePromotionStatus(
	promotionId: string,
	status: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.promotion.findUnique({
		where: { id: promotionId },
	});
	if (!existing) throw new Error("Promotion not found");

	const validation = validatePromotionTransition(existing.status, status);
	if (!validation.valid) throw new Error(validation.error);

	const updated = await prisma.promotion.update({
		where: { id: promotionId },
		data: { status },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "promotion.status_changed",
		resourceType: "Promotion",
		resourceId: promotionId,
		oldState: { status: existing.status },
		newState: { status },
	});

	return updated;
}

// ─── Get promotion ───────────────────────────────────────────────────

export async function getPromotion(promotionId: string) {
	const prisma = await getPrisma();
	return prisma.promotion.findUnique({
		where: { id: promotionId },
		include: {
			user: { select: { id: true, name: true, email: true } },
			promoter: { select: { id: true, name: true, email: true } },
		},
	});
}

// ─── List promotions for user ────────────────────────────────────────

export async function listPromotionsForUser(input?: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = input ? listPromotionsSchema.parse(input) : { limit: 20 };

	const where: {
		OR?: Array<
			{ userId: string } | { promoterId: string } | { status: string }
		>;
		status?: string;
	} = {};

	where.OR = [{ userId: auth.user.id }, { promoterId: auth.user.id }];

	if (parsed.status) {
		where.status = parsed.status;
	}

	const promotions = await prisma.promotion.findMany({
		where,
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
		items: promotions,
		nextCursor:
			promotions.length === parsed.limit
				? promotions[promotions.length - 1]?.id
				: undefined,
	};
}

// ─── Track impression ────────────────────────────────────────────────

export async function trackImpression(promotionId: string) {
	const prisma = await getPrisma();
	return prisma.promotion.update({
		where: { id: promotionId },
		data: { impressions: { increment: 1 } },
	});
}

// ─── Track click ─────────────────────────────────────────────────────

export async function trackClick(promotionId: string) {
	const prisma = await getPrisma();
	return prisma.promotion.update({
		where: { id: promotionId },
		data: { clicks: { increment: 1 } },
	});
}
