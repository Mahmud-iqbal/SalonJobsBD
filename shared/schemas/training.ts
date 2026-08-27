import { z } from "zod";

// ─── Booking status machine ──────────────────────────────────────────

export const BOOKING_STATUSES = [
	"PENDING",
	"TRAINER_ACCEPTED",
	"TRAINEE_CONFIRMED",
	"PAID",
	"COMPLETED",
	"CANCELLED",
	"NO_SHOW",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const VALID_BOOKING_TRANSITIONS: Record<string, readonly string[]> = {
	PENDING: ["TRAINER_ACCEPTED", "CANCELLED"],
	TRAINER_ACCEPTED: ["TRAINEE_CONFIRMED", "CANCELLED"],
	TRAINEE_CONFIRMED: ["PAID", "CANCELLED"],
	PAID: ["COMPLETED", "NO_SHOW"],
	COMPLETED: [],
	CANCELLED: [],
	NO_SHOW: [],
} as const;

export function canTransitionBooking(from: string, to: string): boolean {
	return VALID_BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidBookingTransitions(state: string): readonly string[] {
	return VALID_BOOKING_TRANSITIONS[state] ?? [];
}

export function validateBookingTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionBooking(from, to)) {
		return {
			valid: false,
			error: `Cannot transition booking from ${from} to ${to}. Valid: ${getValidBookingTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Training provider schemas ───────────────────────────────────────

export const trainingProviderSchema = z.object({
	bio: z.string().max(2000).optional(),
	specialties: z.array(z.string()).min(1).max(20),
	hourlyRate: z.number().int().min(0).optional(),
	currency: z.string().max(3).optional(),
	location: z.string().max(255).optional(),
});
export type TrainingProviderInput = z.infer<typeof trainingProviderSchema>;

export const trainingProviderFilterSchema = z.object({
	skillId: z.string().optional(),
	location: z.string().optional(),
	minRate: z.number().int().min(0).optional(),
	maxRate: z.number().int().min(0).optional(),
});
export type TrainingProviderFilter = z.infer<
	typeof trainingProviderFilterSchema
>;

// ─── Booking schemas ─────────────────────────────────────────────────

export const bookingRequestSchema = z.object({
	trainerId: z.string(),
	skillId: z.string().optional(),
	proposedDate: z.string().datetime().or(z.date()),
	proposedTime: z.string().min(1).max(50),
	durationMinutes: z.number().int().min(30).max(480),
});
export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;
