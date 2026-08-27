"use server";

import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	gatewayRequestSchema,
	validateTransactionTransition,
	webhookPayloadSchema,
} from "../../shared/schemas/payment";

// ─── Initiate bKash payment (stub) ──────────────────────────────────

export async function initiateBkashPayment(txId: string, phone: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	gatewayRequestSchema.parse({ transactionId: txId, phone });

	const existing = await prisma.transaction.findUnique({
		where: { id: txId },
	});
	if (!existing) throw new Error("Transaction not found");
	if (existing.payerId !== auth.user.id) throw new Error("Not authorized");

	const validation = validateTransactionTransition(
		existing.status,
		"PROCESSING",
	);
	if (!validation.valid) throw new Error(validation.error);

	await prisma.transaction.update({
		where: { id: txId },
		data: {
			status: "PROCESSING",
			provider: "bkash",
			providerRef: `bkash-stub-${Date.now()}`,
		},
	});

	return {
		transactionId: txId,
		provider: "bkash",
		redirectUrl: `https://sandbox.pay.bkash.com/redirect?token=bkash-stub-${txId}`,
		phone,
	};
}

// ─── Initiate Nagad payment (stub) ───────────────────────────────────

export async function initiateNagadPayment(txId: string, phone: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	gatewayRequestSchema.parse({ transactionId: txId, phone });

	const existing = await prisma.transaction.findUnique({
		where: { id: txId },
	});
	if (!existing) throw new Error("Transaction not found");
	if (existing.payerId !== auth.user.id) throw new Error("Not authorized");

	const validation = validateTransactionTransition(
		existing.status,
		"PROCESSING",
	);
	if (!validation.valid) throw new Error(validation.error);

	await prisma.transaction.update({
		where: { id: txId },
		data: {
			status: "PROCESSING",
			provider: "nagad",
			providerRef: `nagad-stub-${Date.now()}`,
		},
	});

	return {
		transactionId: txId,
		provider: "nagad",
		redirectUrl: `https://sandbox.nagad.com.bd/redirect?token=nagad-stub-${txId}`,
		phone,
	};
}

// ─── Initiate card payment (stub) ────────────────────────────────────

export async function initiateCardPayment(
	txId: string,
	cardData: { number: string; expiry: string; cvv: string; name: string },
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	gatewayRequestSchema.parse({ transactionId: txId, cardData });

	const existing = await prisma.transaction.findUnique({
		where: { id: txId },
	});
	if (!existing) throw new Error("Transaction not found");
	if (existing.payerId !== auth.user.id) throw new Error("Not authorized");

	const validation = validateTransactionTransition(
		existing.status,
		"PROCESSING",
	);
	if (!validation.valid) throw new Error(validation.error);

	await prisma.transaction.update({
		where: { id: txId },
		data: {
			status: "PROCESSING",
			provider: "card",
			providerRef: `card-stub-${Date.now()}`,
		},
	});

	return {
		transactionId: txId,
		provider: "card",
		success: true,
		cardLast4: cardData.number.slice(-4),
	};
}

// ─── Handle payment webhook (stub) ───────────────────────────────────

export async function handlePaymentWebhook(
	provider: string,
	payload: Record<string, unknown>,
) {
	const prisma = await getPrisma();
	const parsed = webhookPayloadSchema.parse({ provider, ...payload });

	const existing = await prisma.transaction.findUnique({
		where: { id: parsed.transactionId },
	});
	if (!existing) throw new Error("Transaction not found");

	const statusMap: Record<string, string> = {
		success: "SUCCESS",
		failed: "FAILED",
		pending: "PENDING",
		processing: "PROCESSING",
	};

	const newStatus = statusMap[parsed.status] ?? parsed.status;

	const validation = validateTransactionTransition(existing.status, newStatus);
	if (!validation.valid) throw new Error(validation.error);

	return prisma.transaction.update({
		where: { id: parsed.transactionId },
		data: {
			status: newStatus,
			provider,
			providerRef: parsed.reference ?? existing.providerRef,
			metadata: parsed.metadata
				? (parsed.metadata as never)
				: existing.metadata
					? (existing.metadata as never)
					: undefined,
		},
	});
}

// ─── Unknown provider handler ────────────────────────────────────────

function assertKnownProvider(
	provider: string,
): provider is "bkash" | "nagad" | "card" {
	return ["bkash", "nagad", "card"].includes(provider);
}

export { assertKnownProvider };
