"use server";

import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	createNotificationSchema,
	listNotificationsSchema,
	updatePreferencesSchema,
} from "../../shared/schemas/notification";

// ─── Create notification ─────────────────────────────────────────────

export async function createNotification(input: unknown) {
	const parsed = createNotificationSchema.parse(input);
	const prisma = await getPrisma();

	return prisma.notification.create({
		data: {
			userId: parsed.userId,
			type: parsed.type,
			title: parsed.title,
			body: parsed.body,
			payload: parsed.payload ? (parsed.payload as never) : undefined,
			channels: parsed.channels,
			deliveredAt: parsed.channels.includes("in_app") ? new Date() : undefined,
		},
	});
}

// ─── Mark notification as read ───────────────────────────────────────

export async function markAsRead(notificationId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const notification = await prisma.notification.findUnique({
		where: { id: notificationId },
	});
	if (!notification) throw new Error("Notification not found");
	if (notification.userId !== auth.user.id) throw new Error("Not authorized");

	if (notification.readAt) return notification;

	return prisma.notification.update({
		where: { id: notificationId },
		data: { readAt: new Date() },
	});
}

// ─── Mark all notifications as read ──────────────────────────────────

export async function markAllRead() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const result = await prisma.notification.updateMany({
		where: {
			userId: auth.user.id,
			readAt: null,
		},
		data: { readAt: new Date() },
	});

	return { count: result.count };
}

// ─── List notifications ──────────────────────────────────────────────

export async function listNotifications(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = listNotificationsSchema.parse(input);

	const where: {
		userId: string;
		type?: string;
		readAt?: null;
	} = { userId: auth.user.id };

	if (parsed.type) {
		where.type = parsed.type;
	}

	if (parsed.unreadOnly) {
		where.readAt = null;
	}

	const notifications = await prisma.notification.findMany({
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
		items: notifications,
		nextCursor:
			notifications.length === parsed.limit
				? notifications[notifications.length - 1]?.id
				: undefined,
	};
}

// ─── Get unread count ────────────────────────────────────────────────

export async function getUnreadCount() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const count = await prisma.notification.count({
		where: {
			userId: auth.user.id,
			readAt: null,
		},
	});

	return { count };
}

// ─── Update notification preferences ─────────────────────────────────

export async function updatePreferences(input: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();
	const parsed = updatePreferencesSchema.parse(input);

	const data: {
		eventTypes?: never;
		emailEnabled?: boolean;
		inAppEnabled?: boolean;
	} = {};

	if (parsed.eventTypes) {
		data.eventTypes = parsed.eventTypes as never;
	}
	if (parsed.emailEnabled !== undefined) {
		data.emailEnabled = parsed.emailEnabled;
	}
	if (parsed.inAppEnabled !== undefined) {
		data.inAppEnabled = parsed.inAppEnabled;
	}

	return prisma.notificationPreference.upsert({
		where: { userId: auth.user.id },
		update: data,
		create: {
			userId: auth.user.id,
			...(data.eventTypes ? { eventTypes: data.eventTypes } : {}),
			...(data.emailEnabled !== undefined
				? { emailEnabled: data.emailEnabled }
				: {}),
			...(data.inAppEnabled !== undefined
				? { inAppEnabled: data.inAppEnabled }
				: {}),
		},
	});
}

// ─── Get notification preferences ────────────────────────────────────

export async function getPreferences() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const pref = await prisma.notificationPreference.findUnique({
		where: { userId: auth.user.id },
	});

	return (
		pref ?? {
			userId: auth.user.id,
			eventTypes: null,
			emailEnabled: true,
			inAppEnabled: true,
		}
	);
}
