import { z } from "zod";

// ─── Dispute status machine ─────────────────────────────────────────

const VALID_DISPUTE_TRANSITIONS: Record<string, readonly string[]> = {
	OPEN: ["IN_REVIEW", "DISMISSED", "ESCALATED"],
	IN_REVIEW: ["RESOLVED", "DISMISSED", "ESCALATED"],
	RESOLVED: [],
	DISMISSED: [],
	ESCALATED: ["IN_REVIEW", "RESOLVED", "DISMISSED"],
} as const;

export function canTransitionDispute(from: string, to: string): boolean {
	return VALID_DISPUTE_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidDisputeTransitions(status: string): readonly string[] {
	return VALID_DISPUTE_TRANSITIONS[status] ?? [];
}

export function validateDisputeTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionDispute(from, to)) {
		return {
			valid: false,
			error: `Cannot transition dispute from ${from} to ${to}. Valid: ${getValidDisputeTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Create dispute schema ──────────────────────────────────────────

export const createDisputeSchema = z.object({
	transactionId: z.string().optional(),
	summary: z.string().min(10).max(2000),
});

// ─── Update dispute schema ──────────────────────────────────────────

export const updateDisputeSchema = z.object({
	status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED", "ESCALATED"]),
	resolutionNote: z.string().max(2000).optional(),
});

// ─── List disputes filter ────────────────────────────────────────────

export const listDisputesSchema = z.object({
	status: z.string().optional(),
	limit: z.number().int().min(1).max(100).default(20),
	cursor: z.string().optional(),
});
