"use server";

import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import {
	bookingRequestSchema,
	trainingProviderFilterSchema,
	trainingProviderSchema,
	validateBookingTransition,
} from "../../shared/schemas/training";

// ─── Create training provider profile ────────────────────────────────

export async function createTrainingProvider(profileData: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	if (auth.user.role !== "PROFESSIONAL") {
		throw new Error("Only professionals can create a training profile");
	}

	const parsed = trainingProviderSchema.parse(profileData);

	const existing = await prisma.trainingProvider.findUnique({
		where: { userId: auth.user.id },
	});

	if (existing) {
		throw new Error("Training profile already exists");
	}

	return prisma.trainingProvider.create({
		data: {
			userId: auth.user.id,
			bio: parsed.bio,
			specialties: parsed.specialties,
			hourlyRate: parsed.hourlyRate,
			currency: parsed.currency,
			location: parsed.location,
		},
	});
}

// ─── List training providers ─────────────────────────────────────────

export async function listTrainingProviders(filters?: unknown) {
	const prisma = await getPrisma();
	const parsed = filters
		? trainingProviderFilterSchema.parse(filters)
		: {
				skillId: undefined,
				location: undefined,
				minRate: undefined,
				maxRate: undefined,
			};

	const where: {
		isActive: boolean;
		specialties?: { has: string };
		location?: { contains: string; mode: "insensitive" };
		hourlyRate?: { gte?: number; lte?: number };
	} = { isActive: true };

	if (parsed.location) {
		where.location = { contains: parsed.location, mode: "insensitive" };
	}

	if (parsed.minRate !== undefined || parsed.maxRate !== undefined) {
		where.hourlyRate = {};
		if (parsed.minRate !== undefined) where.hourlyRate.gte = parsed.minRate;
		if (parsed.maxRate !== undefined) where.hourlyRate.lte = parsed.maxRate;
	}

	return prisma.trainingProvider.findMany({
		where,
		orderBy: { createdAt: "desc" },
	});
}

// ─── Request booking ─────────────────────────────────────────────────

export async function requestBooking(trainerId: string, data: unknown) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const input = typeof data === "object" && data !== null ? data : {};
	const parsed = bookingRequestSchema.parse({ ...input, trainerId });

	const trainer = await prisma.trainingProvider.findUnique({
		where: { id: trainerId },
	});
	if (!trainer) throw new Error("Training provider not found");
	if (!trainer.isActive) throw new Error("Training provider is not active");
	if (trainer.userId === auth.user.id) {
		throw new Error("Cannot book yourself as a trainer");
	}

	return prisma.bookingRequest.create({
		data: {
			traineeId: auth.user.id,
			trainerId,
			skillId: parsed.skillId,
			proposedDate: new Date(parsed.proposedDate),
			proposedTime: parsed.proposedTime,
			durationMinutes: parsed.durationMinutes,
			status: "PENDING",
		},
	});
}

// ─── Update booking status ───────────────────────────────────────────

export async function updateBookingStatus(bookingId: string, status: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const booking = await prisma.bookingRequest.findUnique({
		where: { id: bookingId },
	});
	if (!booking) throw new Error("Booking not found");

	const isTrainee = booking.traineeId === auth.user.id;
	const isTrainer = booking.trainerId === auth.user.id;

	if (!isTrainee && !isTrainer && auth.user.role !== "ADMIN") {
		throw new Error("Not authorized");
	}

	const validation = validateBookingTransition(booking.status, status);
	if (!validation.valid) throw new Error(validation.error);

	return prisma.bookingRequest.update({
		where: { id: bookingId },
		data: { status },
	});
}

// ─── List bookings ───────────────────────────────────────────────────

export async function listBookings(filters?: {
	status?: string;
	role?: "trainee" | "trainer";
}) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const where: {
		OR?: Array<{ traineeId: string } | { trainerId: string }>;
		status?: string;
	} = {};

	if (filters?.role === "trainee") {
		where.OR = [{ traineeId: auth.user.id }];
	} else if (filters?.role === "trainer") {
		where.OR = [{ trainerId: auth.user.id }];
	} else {
		where.OR = [{ traineeId: auth.user.id }, { trainerId: auth.user.id }];
	}

	if (filters?.status) {
		where.status = filters.status;
	}

	return prisma.bookingRequest.findMany({
		where,
		orderBy: { createdAt: "desc" },
	});
}
