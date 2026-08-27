"use server";

import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	createInvoiceSchema,
	createTransactionSchema,
	listTransactionsSchema,
	validateTransactionTransition,
} from "../../shared/schemas/payment";

// ─── Create transaction ──────────────────────────────────────────────

export async function createTransaction(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = createTransactionSchema.parse(input);

	const transaction = await prisma.transaction.create({
		data: {
			payerId: parsed.payerId,
			payeeId: parsed.payeeId,
			amount: parsed.amount,
			currency: parsed.currency,
			type: parsed.type,
			status: "PENDING",
			description: parsed.description,
			metadata: parsed.metadata ? (parsed.metadata as never) : undefined,
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: AUDIT_ACTIONS.PAYMENT_CREATED,
		resourceType: "Transaction",
		resourceId: transaction.id,
		newState: {
			status: "PENDING",
			type: parsed.type,
			amount: parsed.amount,
		},
	});

	return transaction;
}

// ─── Update transaction status ───────────────────────────────────────

export async function updateTransactionStatus(
	txId: string,
	status: string,
	providerRef?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.transaction.findUnique({
		where: { id: txId },
	});
	if (!existing) throw new Error("Transaction not found");

	const validation = validateTransactionTransition(existing.status, status);
	if (!validation.valid) throw new Error(validation.error);

	const updateData: {
		status: string;
		providerRef?: string;
	} = { status };
	if (providerRef) updateData.providerRef = providerRef;

	const updated = await prisma.transaction.update({
		where: { id: txId },
		data: updateData,
	});

	const action =
		status === "SUCCESS"
			? AUDIT_ACTIONS.PAYMENT_SUCCEEDED
			: status === "FAILED"
				? AUDIT_ACTIONS.PAYMENT_FAILED
				: "payment.status_changed";

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action,
		resourceType: "Transaction",
		resourceId: txId,
		oldState: { status: existing.status },
		newState: { status, providerRef },
	});

	return updated;
}

// ─── Get transaction ─────────────────────────────────────────────────

export async function getTransaction(txId: string) {
	const prisma = await getPrisma();
	return prisma.transaction.findUnique({ where: { id: txId } });
}

// ─── List transactions for user ──────────────────────────────────────

export async function listTransactionsForUser(input?: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = input ? listTransactionsSchema.parse(input) : { limit: 20 };

	const where: {
		payerId: string;
		status?: string;
		type?: string;
	} = { payerId: auth.user.id };

	if (parsed.status) where.status = parsed.status;
	if (parsed.type) where.type = parsed.type;

	const transactions = await prisma.transaction.findMany({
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
		items: transactions,
		nextCursor:
			transactions.length === parsed.limit
				? transactions[transactions.length - 1]?.id
				: undefined,
	};
}

// ─── Create invoice ──────────────────────────────────────────────────

export async function createInvoice(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = createInvoiceSchema.parse(input);

	const invoice = await prisma.invoice.create({
		data: {
			userId: parsed.userId,
			type: parsed.type,
			amount: parsed.amount,
			currency: parsed.currency,
			status: "DRAFT",
			dueAt: parsed.dueAt ? new Date(parsed.dueAt) : null,
			items: parsed.items ? (parsed.items as never) : undefined,
		},
	});

	return invoice;
}

// ─── Mark invoice as paid ────────────────────────────────────────────

export async function markInvoicePaid(invoiceId: string, txId?: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.invoice.findUnique({
		where: { id: invoiceId },
	});
	if (!existing) throw new Error("Invoice not found");
	if (existing.status === "PAID") throw new Error("Invoice already paid");
	if (existing.status === "CANCELLED")
		throw new Error("Cannot pay cancelled invoice");

	const updated = await prisma.invoice.update({
		where: { id: invoiceId },
		data: {
			status: "PAID",
			paidAt: new Date(),
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "invoice.paid",
		resourceType: "Invoice",
		resourceId: invoiceId,
		oldState: { status: existing.status },
		newState: { status: "PAID", transactionId: txId },
	});

	return updated;
}

// ─── List invoices for user ──────────────────────────────────────────

export async function listInvoicesForUser() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.invoice.findMany({
		where: { userId: auth.user.id },
		orderBy: { createdAt: "desc" },
	});
}
