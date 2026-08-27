import { z } from "zod";

// ─── Review type enum ────────────────────────────────────────────────

export const REVIEW_TYPES = [
	"RECRUITER_ON_PROFESSIONAL",
	"PROFESSIONAL_ON_RECRUITER",
] as const;
export type ReviewType = (typeof REVIEW_TYPES)[number];

// ─── Review context enum ─────────────────────────────────────────────

export const REVIEW_CONTEXTS = ["BOOKING", "TRAINING", "JOB"] as const;
export type ReviewContext = (typeof REVIEW_CONTEXTS)[number];

// ─── Review schemas ──────────────────────────────────────────────────

export const createReviewSchema = z
	.object({
		revieweeId: z.string(),
		rating: z.number().int().min(1).max(5),
		comment: z.string().max(2000).optional(),
		reviewType: z.enum(REVIEW_TYPES),
		context: z.enum(REVIEW_CONTEXTS).optional(),
		contextId: z.string().optional(),
	})
	.refine(
		(data) => {
			if (data.context && !data.contextId) return false;
			return true;
		},
		{
			message: "contextId is required when context is provided",
			path: ["contextId"],
		},
	);
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
