import { describe, expect, test } from "bun:test";
import {
	BOOKING_STATUSES,
	canTransitionBooking,
	getValidBookingTransitions,
	trainingProviderSchema,
	validateBookingTransition,
} from "../../shared/schemas/training";

// ─── Booking status enum completeness ────────────────────────────────

describe("Booking status enum", () => {
	test("contains all required statuses", () => {
		expect(BOOKING_STATUSES).toContain("PENDING");
		expect(BOOKING_STATUSES).toContain("TRAINER_ACCEPTED");
		expect(BOOKING_STATUSES).toContain("TRAINEE_CONFIRMED");
		expect(BOOKING_STATUSES).toContain("PAID");
		expect(BOOKING_STATUSES).toContain("COMPLETED");
		expect(BOOKING_STATUSES).toContain("CANCELLED");
		expect(BOOKING_STATUSES).toContain("NO_SHOW");
	});

	test("has correct number of statuses", () => {
		expect(BOOKING_STATUSES.length).toBe(7);
	});
});

// ─── Booking state machine ───────────────────────────────────────────

describe("Booking state machine", () => {
	test("PENDING can transition to TRAINER_ACCEPTED or CANCELLED", () => {
		expect(canTransitionBooking("PENDING", "TRAINER_ACCEPTED")).toBe(true);
		expect(canTransitionBooking("PENDING", "CANCELLED")).toBe(true);
		expect(canTransitionBooking("PENDING", "COMPLETED")).toBe(false);
	});

	test("TRAINER_ACCEPTED can transition to TRAINEE_CONFIRMED or CANCELLED", () => {
		expect(canTransitionBooking("TRAINER_ACCEPTED", "TRAINEE_CONFIRMED")).toBe(
			true,
		);
		expect(canTransitionBooking("TRAINER_ACCEPTED", "CANCELLED")).toBe(true);
		expect(canTransitionBooking("TRAINER_ACCEPTED", "PAID")).toBe(false);
	});

	test("TRAINEE_CONFIRMED can transition to PAID or CANCELLED", () => {
		expect(canTransitionBooking("TRAINEE_CONFIRMED", "PAID")).toBe(true);
		expect(canTransitionBooking("TRAINEE_CONFIRMED", "CANCELLED")).toBe(true);
		expect(canTransitionBooking("TRAINEE_CONFIRMED", "COMPLETED")).toBe(false);
	});

	test("PAID can transition to COMPLETED or NO_SHOW", () => {
		expect(canTransitionBooking("PAID", "COMPLETED")).toBe(true);
		expect(canTransitionBooking("PAID", "NO_SHOW")).toBe(true);
		expect(canTransitionBooking("PAID", "CANCELLED")).toBe(false);
	});

	test("COMPLETED is terminal", () => {
		expect(canTransitionBooking("COMPLETED", "PENDING")).toBe(false);
		expect(getValidBookingTransitions("COMPLETED")).toEqual([]);
	});

	test("CANCELLED is terminal", () => {
		expect(canTransitionBooking("CANCELLED", "PENDING")).toBe(false);
		expect(getValidBookingTransitions("CANCELLED")).toEqual([]);
	});

	test("NO_SHOW is terminal", () => {
		expect(canTransitionBooking("NO_SHOW", "PENDING")).toBe(false);
		expect(getValidBookingTransitions("NO_SHOW")).toEqual([]);
	});

	test("validateBookingTransition returns error for invalid", () => {
		const result = validateBookingTransition("COMPLETED", "PENDING");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition booking");
	});

	test("validateBookingTransition returns success for valid", () => {
		const result = validateBookingTransition("PENDING", "TRAINER_ACCEPTED");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});

// ─── Training provider schema validation ─────────────────────────────

describe("Training provider schema validation", () => {
	test("validates correct input", () => {
		const result = trainingProviderSchema.safeParse({
			bio: "Expert barber with 10 years experience",
			specialties: ["haircut", "shave"],
			hourlyRate: 500,
			currency: "BDT",
			location: "Dhaka",
		});
		expect(result.success).toBe(true);
	});

	test("rejects empty specialties", () => {
		const result = trainingProviderSchema.safeParse({
			specialties: [],
		});
		expect(result.success).toBe(false);
	});

	test("rejects negative hourly rate", () => {
		const result = trainingProviderSchema.safeParse({
			specialties: ["haircut"],
			hourlyRate: -100,
		});
		expect(result.success).toBe(false);
	});

	test("allows missing optional fields", () => {
		const result = trainingProviderSchema.safeParse({
			specialties: ["haircut"],
		});
		expect(result.success).toBe(true);
	});
});
