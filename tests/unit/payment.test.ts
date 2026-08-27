import { describe, expect, test } from "bun:test";
import {
	INVOICE_STATUSES,
	PLACEMENT_STATUSES,
	SUBSCRIPTION_PLANS,
	SUBSCRIPTION_STATUSES,
	TRANSACTION_STATUSES,
	TRANSACTION_TYPES,
} from "../../shared/constants/status";
import {
	canTransitionInvoice,
	canTransitionTransaction,
	getValidInvoiceTransitions,
	getValidTransactionTransitions,
	validateInvoiceTransition,
	validateTransactionTransition,
} from "../../shared/schemas/payment";

// ─── Transaction status transitions ──────────────────────────────────

describe("Transaction state machine", () => {
	test("PENDING can transition to PROCESSING, SUCCESS, or FAILED", () => {
		expect(canTransitionTransaction("PENDING", "PROCESSING")).toBe(true);
		expect(canTransitionTransaction("PENDING", "SUCCESS")).toBe(true);
		expect(canTransitionTransaction("PENDING", "FAILED")).toBe(true);
		expect(canTransitionTransaction("PENDING", "REFUNDED")).toBe(false);
	});

	test("PROCESSING can transition to SUCCESS or FAILED", () => {
		expect(canTransitionTransaction("PROCESSING", "SUCCESS")).toBe(true);
		expect(canTransitionTransaction("PROCESSING", "FAILED")).toBe(true);
		expect(canTransitionTransaction("PROCESSING", "PENDING")).toBe(false);
	});

	test("SUCCESS can be refunded", () => {
		expect(canTransitionTransaction("SUCCESS", "REFUNDED")).toBe(true);
		expect(canTransitionTransaction("SUCCESS", "FAILED")).toBe(false);
	});

	test("FAILED is terminal", () => {
		expect(canTransitionTransaction("FAILED", "PENDING")).toBe(false);
		expect(canTransitionTransaction("FAILED", "SUCCESS")).toBe(false);
		expect(getValidTransactionTransitions("FAILED")).toEqual([]);
	});

	test("REFUNDED can be charged back", () => {
		expect(canTransitionTransaction("REFUNDED", "CHARGEBACK")).toBe(true);
		expect(canTransitionTransaction("REFUNDED", "SUCCESS")).toBe(false);
	});

	test("CHARGEBACK is terminal", () => {
		expect(canTransitionTransaction("CHARGEBACK", "REFUNDED")).toBe(false);
		expect(getValidTransactionTransitions("CHARGEBACK")).toEqual([]);
	});

	test("validateTransactionTransition returns error for invalid", () => {
		const result = validateTransactionTransition("FAILED", "SUCCESS");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition transaction");
	});

	test("validateTransactionTransition returns success for valid", () => {
		const result = validateTransactionTransition("PENDING", "PROCESSING");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Invoice status transitions ──────────────────────────────────────

describe("Invoice state machine", () => {
	test("DRAFT can transition to ISSUED or CANCELLED", () => {
		expect(canTransitionInvoice("DRAFT", "ISSUED")).toBe(true);
		expect(canTransitionInvoice("DRAFT", "CANCELLED")).toBe(true);
		expect(canTransitionInvoice("DRAFT", "PAID")).toBe(false);
	});

	test("ISSUED can transition to PAID, OVERDUE, or CANCELLED", () => {
		expect(canTransitionInvoice("ISSUED", "PAID")).toBe(true);
		expect(canTransitionInvoice("ISSUED", "OVERDUE")).toBe(true);
		expect(canTransitionInvoice("ISSUED", "CANCELLED")).toBe(true);
		expect(canTransitionInvoice("ISSUED", "DRAFT")).toBe(false);
	});

	test("OVERDUE can transition to PAID or CANCELLED", () => {
		expect(canTransitionInvoice("OVERDUE", "PAID")).toBe(true);
		expect(canTransitionInvoice("OVERDUE", "CANCELLED")).toBe(true);
		expect(canTransitionInvoice("OVERDUE", "ISSUED")).toBe(false);
	});

	test("PAID is terminal", () => {
		expect(canTransitionInvoice("PAID", "CANCELLED")).toBe(false);
		expect(getValidInvoiceTransitions("PAID")).toEqual([]);
	});

	test("CANCELLED is terminal", () => {
		expect(canTransitionInvoice("CANCELLED", "DRAFT")).toBe(false);
		expect(getValidInvoiceTransitions("CANCELLED")).toEqual([]);
	});

	test("validateInvoiceTransition returns error for invalid", () => {
		const result = validateInvoiceTransition("PAID", "DRAFT");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition invoice");
	});

	test("validateInvoiceTransition returns success for valid", () => {
		const result = validateInvoiceTransition("DRAFT", "ISSUED");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Currency defaults to BDT ────────────────────────────────────────

describe("Transaction currency default", () => {
	test("currency defaults to BDT in schema", () => {
		const { createTransactionSchema } = require("../../shared/schemas/payment");
		const result = createTransactionSchema.parse({
			payerId: "user-1",
			amount: 1000,
			type: "JOB_POSTING",
		});
		expect(result.currency).toBe("BDT");
	});
});

// ─── Transaction types are complete ──────────────────────────────────

describe("Transaction type enum", () => {
	test("contains all expected types", () => {
		expect(TRANSACTION_TYPES).toContain("JOB_POSTING");
		expect(TRANSACTION_TYPES).toContain("VERIFICATION");
		expect(TRANSACTION_TYPES).toContain("BACKGROUND_CHECK");
		expect(TRANSACTION_TYPES).toContain("PLACEMENT_COMMISSION");
		expect(TRANSACTION_TYPES).toContain("TRAINING");
		expect(TRANSACTION_TYPES).toContain("PROMOTION");
	});
});

describe("Transaction status enum", () => {
	test("contains all expected statuses", () => {
		expect(TRANSACTION_STATUSES).toContain("PENDING");
		expect(TRANSACTION_STATUSES).toContain("PROCESSING");
		expect(TRANSACTION_STATUSES).toContain("SUCCESS");
		expect(TRANSACTION_STATUSES).toContain("FAILED");
		expect(TRANSACTION_STATUSES).toContain("REFUNDED");
		expect(TRANSACTION_STATUSES).toContain("CHARGEBACK");
	});
});

describe("Invoice status enum", () => {
	test("contains all expected statuses", () => {
		expect(INVOICE_STATUSES).toContain("DRAFT");
		expect(INVOICE_STATUSES).toContain("ISSUED");
		expect(INVOICE_STATUSES).toContain("PAID");
		expect(INVOICE_STATUSES).toContain("OVERDUE");
		expect(INVOICE_STATUSES).toContain("CANCELLED");
	});
});

describe("Subscription plan enum", () => {
	test("contains all expected plans", () => {
		expect(SUBSCRIPTION_PLANS).toContain("FREE");
		expect(SUBSCRIPTION_PLANS).toContain("LITE");
		expect(SUBSCRIPTION_PLANS).toContain("STANDARD");
		expect(SUBSCRIPTION_PLANS).toContain("PRO");
		expect(SUBSCRIPTION_PLANS).toContain("PREMIUM");
	});
});

describe("Subscription status enum", () => {
	test("contains all expected statuses", () => {
		expect(SUBSCRIPTION_STATUSES).toContain("ACTIVE");
		expect(SUBSCRIPTION_STATUSES).toContain("PAST_DUE");
		expect(SUBSCRIPTION_STATUSES).toContain("CANCELLED");
		expect(SUBSCRIPTION_STATUSES).toContain("TRIALING");
	});
});

describe("Placement status enum", () => {
	test("contains all expected statuses", () => {
		expect(PLACEMENT_STATUSES).toContain("PENDING_PAYMENT");
		expect(PLACEMENT_STATUSES).toContain("PAID");
		expect(PLACEMENT_STATUSES).toContain("RELEASED");
		expect(PLACEMENT_STATUSES).toContain("REFUNDED");
	});
});
