"use server";

import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import { createReviewSchema } from "../../shared/schemas/review";

// ─── Create review ───────────────────────────────────────────────────

export async function createReview(
	revieweeId: string,
	rating: number,
	comment: string | undefined,
	reviewType: string,
	context?: string,
	contextId?: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const parsed = createReviewSchema.parse({
		revieweeId,
		rating,
		comment,
		reviewType,
		context,
		contextId,
	});

	if (parsed.revieweeId === auth.user.id) {
		throw new Error("Cannot review yourself");
	}

	const reviewee = await prisma.user.findUnique({
		where: { id: parsed.revieweeId },
	});
	if (!reviewee) throw new Error("Reviewee not found");

	const existing = await prisma.review.findFirst({
		where: {
			reviewerId: auth.user.id,
			revieweeId: parsed.revieweeId,
			reviewType: parsed.reviewType,
			context: parsed.context ?? null,
			contextId: parsed.contextId ?? null,
		},
	});

	if (existing) {
		throw new Error(
			"You have already submitted a review of this type for this user in this context",
		);
	}

	return prisma.review.create({
		data: {
			reviewerId: auth.user.id,
			revieweeId: parsed.revieweeId,
			rating: parsed.rating,
			comment: parsed.comment,
			reviewType: parsed.reviewType,
			context: parsed.context,
			contextId: parsed.contextId,
		},
	});
}

// ─── Get reviews for a user ──────────────────────────────────────────

export async function getReviewsForUser(userId: string) {
	const prisma = await getPrisma();

	const reviews = await prisma.review.findMany({
		where: { revieweeId: userId },
		orderBy: { createdAt: "desc" },
	});

	const avgResult = await prisma.review.aggregate({
		where: { revieweeId: userId },
		_avg: { rating: true },
	});

	return {
		reviews,
		averageRating: avgResult._avg.rating ?? 0,
		totalCount: reviews.length,
	};
}

// ─── Get review stats ────────────────────────────────────────────────

export async function getReviewStats(userId: string) {
	const prisma = await getPrisma();

	const allStats = await prisma.review.aggregate({
		where: { revieweeId: userId },
		_avg: { rating: true },
		_count: { id: true },
	});

	const recruiterStats = await prisma.review.aggregate({
		where: {
			revieweeId: userId,
			reviewType: "RECRUITER_ON_PROFESSIONAL",
		},
		_avg: { rating: true },
		_count: { id: true },
	});

	const professionalStats = await prisma.review.aggregate({
		where: {
			revieweeId: userId,
			reviewType: "PROFESSIONAL_ON_RECRUITER",
		},
		_avg: { rating: true },
		_count: { id: true },
	});

	return {
		overall: {
			averageRating: allStats._avg.rating ?? 0,
			totalCount: allStats._count.id,
		},
		recruiterOnProfessional: {
			averageRating: recruiterStats._avg.rating ?? 0,
			totalCount: recruiterStats._count.id,
		},
		professionalOnRecruiter: {
			averageRating: professionalStats._avg.rating ?? 0,
			totalCount: professionalStats._count.id,
		},
	};
}

// ─── Delete review ───────────────────────────────────────────────────

export async function deleteReview(reviewId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const review = await prisma.review.findUnique({
		where: { id: reviewId },
	});
	if (!review) throw new Error("Review not found");

	if (review.reviewerId !== auth.user.id) {
		throw new Error("Not authorized");
	}

	await prisma.review.delete({ where: { id: reviewId } });

	return { success: true };
}
