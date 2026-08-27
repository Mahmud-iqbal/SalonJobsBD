import { z } from "zod";

// ─── Placement status machine ────────────────────────────────────────

const VALID_PLACEMENT_TRANSITIONS: Record<string, readonly string[]> = {
	PENDING_PAYMENT: ["PAID", "REFUNDED"],
	PAID: ["RELEASED", "REFUNDED"],
	RELEASED: [],
	REFUNDED: [],
} as const;

export function canTransitionPlacement(from: string, to: string): boolean {
	return VALID_PLACEMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidPlacementTransitions(
	status: string,
): readonly string[] {
	return VALID_PLACEMENT_TRANSITIONS[status] ?? [];
}

export function validatePlacementTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionPlacement(from, to)) {
		return {
			valid: false,
			error: `Cannot transition placement from ${from} to ${to}. Valid: ${getValidPlacementTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Create placement schema ─────────────────────────────────────────

export const createPlacementSchema = z.object({
	professionalId: z.string(),
	recruiterId: z.string(),
	jobId: z.string().optional(),
	commissionPct: z.number().min(0).max(100),
	commissionAmount: z.number().int().positive(),
	currency: z.string().default("BDT"),
});

// ─── List placements filter ──────────────────────────────────────────

export const listPlacementsSchema = z.object({
	status: z.string().optional(),
	role: z.enum(["professional", "recruiter"]).optional(),
	limit: z.number().int().min(1).max(100).default(20),
	cursor: z.string().optional(),
});
