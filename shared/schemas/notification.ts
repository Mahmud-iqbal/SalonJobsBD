import { z } from "zod";
import { NOTIFICATION_TYPES } from "../constants/status";

// ─── Notification types ──────────────────────────────────────────────

export const notificationTypeEnum = z.enum(NOTIFICATION_TYPES);

// ─── Create notification schema ──────────────────────────────────────

export const createNotificationSchema = z.object({
	userId: z.string(),
	type: notificationTypeEnum,
	title: z.string().min(1).max(200),
	body: z.string().min(1).max(2000),
	payload: z.record(z.string(), z.unknown()).optional(),
	channels: z
		.array(z.enum(["in_app", "email"]))
		.min(1)
		.default(["in_app"]),
});

// ─── Update preferences schema ───────────────────────────────────────

export const updatePreferencesSchema = z.object({
	eventTypes: z.array(notificationTypeEnum).optional(),
	emailEnabled: z.boolean().optional(),
	inAppEnabled: z.boolean().optional(),
});

// ─── Notification filter ─────────────────────────────────────────────

export const listNotificationsSchema = z.object({
	cursor: z.string().optional(),
	limit: z.number().int().min(1).max(100).default(20),
	type: notificationTypeEnum.optional(),
	unreadOnly: z.boolean().default(false),
});
