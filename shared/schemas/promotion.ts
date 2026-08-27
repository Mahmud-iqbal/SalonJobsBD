import { z } from "zod";

// ─── Promotion type enum ─────────────────────────────────────────────

export const PROMOTION_TYPES = [
	"FEATURED_JOB",
	"FEATURED_PROFILE",
	"BANNER",
	"SPONSORED",
] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];

// ─── Promotion status enum ───────────────────────────────────────────

export const PROMOTION_STATUSES = [
	"PENDING",
	"ACTIVE",
	"EXPIRED",
	"CANCELLED",
] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

// ─── Promotion status transitions ────────────────────────────────────

const VALID_PROMOTION_TRANSITIONS: Record<string, readonly string[]> = {
	PENDING: ["ACTIVE", "CANCELLED", "EXPIRED"],
	ACTIVE: ["CANCELLED", "EXPIRED"],
	EXPIRED: [],
	CANCELLED: [],
} as const;

export function canTransitionPromotion(from: string, to: string): boolean {
	return VALID_PROMOTION_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidPromotionTransitions(
	status: string,
): readonly string[] {
	return VALID_PROMOTION_TRANSITIONS[status] ?? [];
}

export function validatePromotionTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionPromotion(from, to)) {
		return {
			valid: false,
			error: `Cannot transition promotion from ${from} to ${to}. Valid: ${getValidPromotionTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Create promotion schema ─────────────────────────────────────────

export const createPromotionSchema = z.object({
	userId: z.string(),
	promoterId: z.string(),
	type: z.enum(PROMOTION_TYPES),
	startDate: z.string().datetime(),
	endDate: z.string().datetime(),
	budgetAmount: z.number().int().positive(),
	currency: z.string().default("BDT"),
});

// ─── List promotions filter ──────────────────────────────────────────

export const listPromotionsSchema = z.object({
	status: z.string().optional(),
	limit: z.number().int().min(1).max(100).default(20),
	cursor: z.string().optional(),
});
