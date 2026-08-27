import { describe, expect, test } from "bun:test";
import { assertKnownProvider } from "../../server/payment/gateway";
import { webhookPayloadSchema } from "../../shared/schemas/payment";

// ─── Gateway function existence ──────────────────────────────────────

describe("Gateway functions exist", () => {
	test("assertKnownProvider is callable", () => {
		expect(typeof assertKnownProvider).toBe("function");
	});

	test("assertKnownProvider recognizes bkash", () => {
		expect(assertKnownProvider("bkash")).toBe(true);
	});

	test("assertKnownProvider recognizes nagad", () => {
		expect(assertKnownProvider("nagad")).toBe(true);
	});

	test("assertKnownProvider recognizes card", () => {
		expect(assertKnownProvider("card")).toBe(true);
	});

	test("assertKnownProvider rejects unknown", () => {
		expect(assertKnownProvider("paypal")).toBe(false);
	});
});

// ─── Webhook payload validation ──────────────────────────────────────

describe("Webhook payload schema", () => {
	test("accepts valid payload", () => {
		const result = webhookPayloadSchema.safeParse({
			provider: "bkash",
			transactionId: "tx-123",
			status: "success",
			reference: "ref-456",
		});
		expect(result.success).toBe(true);
	});

	test("accepts payload without optional fields", () => {
		const result = webhookPayloadSchema.safeParse({
			provider: "nagad",
			transactionId: "tx-789",
			status: "failed",
		});
		expect(result.success).toBe(true);
	});

	test("rejects missing required fields", () => {
		const result = webhookPayloadSchema.safeParse({
			provider: "bkash",
		});
		expect(result.success).toBe(false);
	});

	test("accepts metadata", () => {
		const result = webhookPayloadSchema.safeParse({
			provider: "card",
			transactionId: "tx-abc",
			status: "processing",
			metadata: { cardLast4: "4242" },
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.metadata).toEqual({ cardLast4: "4242" });
		}
	});
});

// ─── Unknown provider throws ─────────────────────────────────────────

describe("Unknown provider handling", () => {
	test("assertKnownProvider returns false for unknown", () => {
		expect(assertKnownProvider("")).toBe(false);
		expect(assertKnownProvider("stripe")).toBe(false);
		expect(assertKnownProvider("paypal")).toBe(false);
	});
});
