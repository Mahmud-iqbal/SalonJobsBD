"use server";

import { recordAudit } from "../audit/logger";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";
import { redactContent, scanMessageForContacts } from "./contact-scan";

// ─── Get or create conversation ──────────────────────────────────────

export async function getOrCreateConversation(
	otherUserId: string,
	jobId?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const existing = await prisma.conversationParticipant.findFirst({
		where: { userId: auth.user.id, conversation: { jobId: jobId ?? null } },
		include: {
			conversation: {
				include: { participants: true },
			},
		},
	});

	if (existing) {
		const otherParticipant = existing.conversation.participants.find(
			(p) => p.userId === otherUserId,
		);
		if (otherParticipant) return existing.conversation;
	}

	const conversation = await prisma.conversation.create({
		data: {
			jobId: jobId ?? undefined,
			participants: {
				create: [{ userId: auth.user.id }, { userId: otherUserId }],
			},
		},
		include: { participants: true },
	});

	return conversation;
}

// ─── Send message ────────────────────────────────────────────────────

export async function sendMessage(conversationId: string, content: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const participant = await prisma.conversationParticipant.findUnique({
		where: {
			conversationId_userId: { conversationId, userId: auth.user.id },
		},
	});
	if (!participant) throw new Error("Not a participant of this conversation");
	if (participant.blocked)
		throw new Error("You have been blocked from this conversation");

	const scan = scanMessageForContacts(content);

	if (scan.outcome === "BLOCK_AND_REVIEW") {
		const message = await prisma.message.create({
			data: {
				conversationId,
				senderId: auth.user.id,
				content,
				scanResult: "BLOCKED",
				scanNotes: JSON.stringify(scan),
			},
		});

		await prisma.moderationCase.create({
			data: {
				messageId: message.id,
				reason: "Contact details detected in message",
			},
		});

		await recordAudit({
			actorId: auth.user.id,
			actorRole: auth.user.role,
			action: "MESSAGE_BLOCKED",
			resourceType: "Message",
			resourceId: message.id,
			newState: { scanResult: "BLOCKED" },
		});

		return { message, blocked: true };
	}

	const displayContent =
		scan.outcome === "REDACT_AND_DELIVER"
			? redactContent(content, scan)
			: content;

	const message = await prisma.message.create({
		data: {
			conversationId,
			senderId: auth.user.id,
			content: displayContent,
			redactedContent: scan.outcome === "REDACT_AND_DELIVER" ? content : null,
			scanResult: scan.outcome === "DELIVER" ? "CLEAN" : "REDACTED",
			scanNotes: scan.outcome !== "DELIVER" ? JSON.stringify(scan) : null,
		},
	});

	await prisma.conversationParticipant.updateMany({
		where: {
			conversationId,
			userId: { not: auth.user.id },
		},
		data: { unreadCount: { increment: 1 } },
	});

	await prisma.conversation.update({
		where: { id: conversationId },
		data: { updatedAt: new Date() },
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "MESSAGE_SEND",
		resourceType: "Message",
		resourceId: message.id,
		newState: { scanResult: message.scanResult },
	});

	return { message, blocked: false };
}

// ─── List conversations ──────────────────────────────────────────────

export async function listConversations() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const participations = await prisma.conversationParticipant.findMany({
		where: { userId: auth.user.id },
		include: {
			conversation: {
				include: {
					participants: {
						include: {
							user: { select: { id: true, name: true, image: true } },
						},
					},
					messages: { orderBy: { createdAt: "desc" }, take: 1 },
				},
			},
		},
		orderBy: { conversation: { updatedAt: "desc" } },
	});

	return participations.map((p) => ({
		conversation: p.conversation,
		unreadCount: p.unreadCount,
	}));
}

// ─── List messages ───────────────────────────────────────────────────

export async function listMessages(conversationId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const participant = await prisma.conversationParticipant.findUnique({
		where: {
			conversationId_userId: { conversationId, userId: auth.user.id },
		},
	});
	if (!participant) throw new Error("Not a participant");

	await prisma.conversationParticipant.update({
		where: { id: participant.id },
		data: { unreadCount: 0 },
	});

	return prisma.message.findMany({
		where: { conversationId },
		include: { sender: { select: { id: true, name: true, image: true } } },
		orderBy: { createdAt: "asc" },
	});
}

// ─── Report message ──────────────────────────────────────────────────

export async function reportMessage(messageId: string, reason: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	return prisma.moderationCase.create({
		data: {
			messageId,
			reporterId: auth.user.id,
			reason,
		},
	});
}

// ─── Toggle mute/block ───────────────────────────────────────────────

export async function toggleMute(conversationId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const participant = await prisma.conversationParticipant.findUnique({
		where: { conversationId_userId: { conversationId, userId: auth.user.id } },
	});
	if (!participant) throw new Error("Not a participant");

	return prisma.conversationParticipant.update({
		where: { id: participant.id },
		data: { muted: !participant.muted },
	});
}

export async function toggleBlock(conversationId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const participant = await prisma.conversationParticipant.findUnique({
		where: { conversationId_userId: { conversationId, userId: auth.user.id } },
	});
	if (!participant) throw new Error("Not a participant");

	return prisma.conversationParticipant.update({
		where: { id: participant.id },
		data: { blocked: !participant.blocked },
	});
}
