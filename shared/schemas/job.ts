import { z } from "zod";
import { DIVISIONS } from "../constants/bangladesh";
import type { JOB_STATUSES } from "../constants/status";

export const JOB_CATEGORIES = [
	"BARBER",
	"BEAUTICIAN",
	"HAIRSTYLIST",
	"MAKEUP_ARTIST",
	"SKINCARE_SPECIALIST",
	"NAIL_TECHNICIAN",
	"RECEPTIONIST",
	"MANAGER",
	"OTHER",
] as const;
export type JobCategory = (typeof JOB_CATEGORIES)[number];

export const EMPLOYMENT_TYPES = [
	"FULL_TIME",
	"PART_TIME",
	"CONTRACT",
	"INTERNSHIP",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
	FULL_TIME: "Full Time",
	PART_TIME: "Part Time",
	CONTRACT: "Contract",
	INTERNSHIP: "Internship",
};

const divisionEnum = z.enum(DIVISIONS);
export const jobCreateSchema = z.object({
	title: z.string().min(3).max(150),
	category: z.enum(JOB_CATEGORIES),
	description: z.string().max(5000).optional(),
	division: divisionEnum.optional(),
	district: z.string().optional(),
	address: z.string().max(255).optional(),
	latitude: z.number().min(-90).max(90).optional(),
	longitude: z.number().min(-180).max(180).optional(),
	salaryMin: z.number().int().min(0).optional(),
	salaryMax: z.number().int().min(0).optional(),
	employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
	schedule: z.string().max(255).optional(),
	benefits: z.string().max(1000).optional(),
	deadline: z.string().datetime().or(z.date()).optional(),
	contactInstructions: z.string().max(500).optional(),
	skillIds: z
		.array(
			z.object({
				skillId: z.string(),
				tier: z.string().optional(),
			}),
		)
		.max(10)
		.optional(),
});
export type JobCreateInput = z.infer<typeof jobCreateSchema>;

export const jobUpdateSchema = jobCreateSchema.partial();
export type JobUpdateInput = z.infer<typeof jobUpdateSchema>;

// ─── State machine ───────────────────────────────────────────────────

type JobState = (typeof JOB_STATUSES)[number];

const VALID_TRANSITIONS: Record<JobState, readonly JobState[]> = {
	DRAFT: ["PUBLISHED", "CANCELLED"],
	PUBLISHED: ["PAUSED", "FILLED", "CLOSED", "CANCELLED"],
	PAUSED: ["PUBLISHED", "CLOSED", "CANCELLED"],
	FILLED: ["CLOSED"],
	CLOSED: [],
	CANCELLED: [],
} as const;

export function canTransitionJob(from: JobState, to: JobState): boolean {
	return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidTransitions(state: JobState): readonly JobState[] {
	return VALID_TRANSITIONS[state] ?? [];
}

export function validateJobTransition(
	from: JobState,
	to: JobState,
): { valid: boolean; error?: string } {
	if (!canTransitionJob(from, to)) {
		return {
			valid: false,
			error: `Cannot transition job from ${from} to ${to}. Valid transitions: ${getValidTransitions(from).join(", ") || "none (terminal state)"}`,
		};
	}
	return { valid: true };
}

// ─── Brief states ────────────────────────────────────────────────────

export const BRIEF_STATES = [
	"PENDING",
	"APPROVED",
	"REJECTED",
	"CONVERTED",
] as const;
export type BriefState = (typeof BRIEF_STATES)[number];
