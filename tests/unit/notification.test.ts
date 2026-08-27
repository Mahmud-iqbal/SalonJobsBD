import { describe, expect, test } from "bun:test";
import { NOTIFICATION_TYPES } from "../../shared/constants/status";
import {
	createNotificationSchema,
	listNotificationsSchema,
	updatePreferencesSchema,
} from "../../shared/schemas/notification";

// ─── Notification type enum ──────────────────────────────────────────

describe("Notification type enum", () => {
	test("contains all expected types", () => {
		expect(NOTIFICATION_TYPES).toContain("APPLICATION_RECEIVED");
		expect(NOTIFICATION_TYPES).toContain("APPLICATION_STATUS_CHANGED");
		expect(NOTIFICATION_TYPES).toContain("JOB_PUBLISHED");
		expect(NOTIFICATION_TYPES).toContain("JOB_STATUS_CHANGED");
		expect(NOTIFICATION_TYPES).toContain("MESSAGE_RECEIVED");
		expect(NOTIFICATION_TYPES).toContain("VERIFICATION_COMPLETED");
		expect(NOTIFICATION_TYPES).toContain("BACKGROUND_CHECK_COMPLETED");
		expect(NOTIFICATION_TYPES).toContain("PROFILE_REMINDER");
		expect(NOTIFICATION_TYPES).toContain("SYSTEM_ANNOUNCEMENT");
	});
});

// ─── Create notification schema validation ────────────────────────────

describe("createNotificationSchema", () => {
	test("accepts valid input", () => {
		const result = createNotificationSchema.safeParse({
			userId: "user-123",
			type: "APPLICATION_RECEIVED",
			title: "New Application",
			body: "You have received a new application",
			channels: ["in_app"],
		});
		expect(result.success).toBe(true);
	});

	test("defaults channels to in_app", () => {
		const result = createNotificationSchema.parse({
			userId: "user-123",
			type: "MESSAGE_RECEIVED",
			title: "New Message",
			body: "You have a new message",
		});
		expect(result.channels).toEqual(["in_app"]);
	});

	test("accepts email channel", () => {
		const result = createNotificationSchema.parse({
			userId: "user-123",
			type: "SYSTEM_ANNOUNCEMENT",
			title: "System Update",
			body: "Platform maintenance scheduled",
			channels: ["in_app", "email"],
		});
		expect(result.channels).toContain("email");
		expect(result.channels).toContain("in_app");
	});

	test("rejects empty channels", () => {
		const result = createNotificationSchema.safeParse({
			userId: "user-123",
			type: "APPLICATION_RECEIVED",
			title: "New Application",
			body: "You have received a new application",
			channels: [],
		});
		expect(result.success).toBe(false);
	});

	test("rejects invalid type", () => {
		const result = createNotificationSchema.safeParse({
			userId: "user-123",
			type: "INVALID_TYPE",
			title: "Test",
			body: "Test body",
		});
		expect(result.success).toBe(false);
	});

	test("rejects empty title", () => {
		const result = createNotificationSchema.safeParse({
			userId: "user-123",
			type: "APPLICATION_RECEIVED",
			title: "",
			body: "Test body",
		});
		expect(result.success).toBe(false);
	});

	test("accepts optional payload", () => {
		const result = createNotificationSchema.parse({
			userId: "user-123",
			type: "APPLICATION_STATUS_CHANGED",
			title: "Status Changed",
			body: "Your application was reviewed",
			payload: {
				applicationId: "app-1",
				oldStatus: "SUBMITTED",
				newStatus: "REVIEWING",
			},
		});
		expect(result.payload).toEqual({
			applicationId: "app-1",
			oldStatus: "SUBMITTED",
			newStatus: "REVIEWING",
		});
	});
});

// ─── List notifications schema ───────────────────────────────────────

describe("listNotificationsSchema", () => {
	test("has sensible defaults", () => {
		const result = listNotificationsSchema.parse({});
		expect(result.limit).toBe(20);
		expect(result.unreadOnly).toBe(false);
		expect(result.cursor).toBeUndefined();
		expect(result.type).toBeUndefined();
	});

	test("validates limit bounds", () => {
		const tooLow = listNotificationsSchema.safeParse({ limit: 0 });
		expect(tooLow.success).toBe(false);

		const tooHigh = listNotificationsSchema.safeParse({ limit: 101 });
		expect(tooHigh.success).toBe(false);

		const valid = listNotificationsSchema.safeParse({ limit: 50 });
		expect(valid.success).toBe(true);
	});

	test("accepts type filter", () => {
		const result = listNotificationsSchema.parse({
			type: "MESSAGE_RECEIVED",
		});
		expect(result.type).toBe("MESSAGE_RECEIVED");
	});

	test("accepts unreadOnly flag", () => {
		const result = listNotificationsSchema.parse({ unreadOnly: true });
		expect(result.unreadOnly).toBe(true);
	});
});

// ─── Update preferences schema ───────────────────────────────────────

describe("updatePreferencesSchema", () => {
	test("accepts partial update", () => {
		const result = updatePreferencesSchema.parse({
			emailEnabled: false,
		});
		expect(result.emailEnabled).toBe(false);
		expect(result.inAppEnabled).toBeUndefined();
		expect(result.eventTypes).toBeUndefined();
	});

	test("accepts eventTypes filter", () => {
		const result = updatePreferencesSchema.parse({
			eventTypes: ["APPLICATION_RECEIVED", "MESSAGE_RECEIVED"],
		});
		expect(result.eventTypes).toEqual([
			"APPLICATION_RECEIVED",
			"MESSAGE_RECEIVED",
		]);
	});

	test("rejects invalid event type", () => {
		const result = updatePreferencesSchema.safeParse({
			eventTypes: ["INVALID_EVENT"],
		});
		expect(result.success).toBe(false);
	});

	test("accepts empty object for no changes", () => {
		const result = updatePreferencesSchema.parse({});
		expect(result).toEqual({});
	});
});
