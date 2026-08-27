import { z } from "zod";

// ─── Transaction type enum ───────────────────────────────────────────

const TRANSACTION_TYPES = [
	"JOB_POSTING",
	"VERIFICATION",
	"BACKGROUND_CHECK",
	"PLACEMENT_COMMISSION",
	"TRAINING",
	"PROMOTION",
] as const;

// ─── Transaction status machine ──────────────────────────────────────

const VALID_TX_TRANSITIONS: Record<string, readonly string[]> = {
	PENDING: ["PROCESSING", "SUCCESS", "FAILED"],
	PROCESSING: ["SUCCESS", "FAILED"],
	SUCCESS: ["REFUNDED"],
	FAILED: [],
	REFUNDED: ["CHARGEBACK"],
	CHARGEBACK: [],
} as const;

export function canTransitionTransaction(from: string, to: string): boolean {
	return VALID_TX_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidTransactionTransitions(
	status: string,
): readonly string[] {
	return VALID_TX_TRANSITIONS[status] ?? [];
}

export function validateTransactionTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionTransaction(from, to)) {
		return {
			valid: false,
			error: `Cannot transition transaction from ${from} to ${to}. Valid: ${getValidTransactionTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Invoice status machine ──────────────────────────────────────────

const VALID_INVOICE_TRANSITIONS: Record<string, readonly string[]> = {
	DRAFT: ["ISSUED", "CANCELLED"],
	ISSUED: ["PAID", "OVERDUE", "CANCELLED"],
	OVERDUE: ["PAID", "CANCELLED"],
	PAID: [],
	CANCELLED: [],
} as const;

export function canTransitionInvoice(from: string, to: string): boolean {
	return VALID_INVOICE_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidInvoiceTransitions(status: string): readonly string[] {
	return VALID_INVOICE_TRANSITIONS[status] ?? [];
}

export function validateInvoiceTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionInvoice(from, to)) {
		return {
			valid: false,
			error: `Cannot transition invoice from ${from} to ${to}. Valid: ${getValidInvoiceTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Create transaction schema ───────────────────────────────────────

export const createTransactionSchema = z.object({
	payerId: z.string(),
	payeeId: z.string().optional(),
	amount: z.number().int().positive(),
	currency: z.string().default("BDT"),
	type: z.enum(TRANSACTION_TYPES),
	description: z.string().optional(),
	metadata: z.record(z.string(), z.unknown()).optional(),
});

// ─── Create invoice schema ───────────────────────────────────────────

export const createInvoiceSchema = z.object({
	userId: z.string(),
	type: z.string(),
	amount: z.number().int().positive(),
	currency: z.string().default("BDT"),
	dueAt: z.string().datetime().optional(),
	items: z
		.array(
			z.object({
				description: z.string(),
				amount: z.number().int().positive(),
				quantity: z.number().int().positive().default(1),
			}),
		)
		.optional(),
});

// ─── List transactions filter ────────────────────────────────────────

export const listTransactionsSchema = z.object({
	status: z.string().optional(),
	type: z.string().optional(),
	limit: z.number().int().min(1).max(100).default(20),
	cursor: z.string().optional(),
});

// ─── Gateway schemas ────────────────────────────────────────────────

export const gatewayRequestSchema = z.object({
	transactionId: z.string(),
	phone: z.string().optional(),
	cardData: z
		.object({
			number: z.string(),
			expiry: z.string(),
			cvv: z.string(),
			name: z.string(),
		})
		.optional(),
});

export const webhookPayloadSchema = z.object({
	provider: z.string(),
	transactionId: z.string(),
	status: z.string(),
	reference: z.string().optional(),
	metadata: z.record(z.string(), z.unknown()).optional(),
});
