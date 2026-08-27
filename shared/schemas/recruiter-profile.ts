import { z } from "zod";
import { DIVISIONS } from "../constants/bangladesh";
import { BUSINESS_TYPES } from "../constants/status";

const divisionEnum = z.enum(DIVISIONS);

export const recruiterProfileSchema = z.object({
	businessName: z.string().min(2).max(150).optional(),
	businessType: z.enum(BUSINESS_TYPES).optional(),
	description: z.string().max(2000).optional(),
	division: divisionEnum.optional(),
	district: z.string().optional(),
	address: z.string().max(255).optional(),
	latitude: z.number().min(-90).max(90).optional(),
	longitude: z.number().min(-180).max(180).optional(),
	operatingHours: z
		.object({
			mon: z.string().optional(),
			tue: z.string().optional(),
			wed: z.string().optional(),
			thu: z.string().optional(),
			fri: z.string().optional(),
			sat: z.string().optional(),
			sun: z.string().optional(),
		})
		.optional(),
	teamSize: z.number().int().min(1).max(10000).optional(),
	website: z.string().url().max(255).optional(),
});
export type RecruiterProfileInput = z.infer<typeof recruiterProfileSchema>;

export const recruiterProfileUpdateSchema = recruiterProfileSchema.partial();
export type RecruiterProfileUpdate = z.infer<
	typeof recruiterProfileUpdateSchema
>;

export const vacancyStatusEnum = z.enum([
	"NOT_HIRING",
	"ACTIVELY_HIRING",
	"OPEN_TO_CANDIDATES",
	"HIRING_PAUSED",
]);
export type VacancyStatus = z.infer<typeof vacancyStatusEnum>;

export const VACANCY_STATUS_LABELS: Record<VacancyStatus, string> = {
	NOT_HIRING: "Not Hiring",
	ACTIVELY_HIRING: "Actively Hiring",
	OPEN_TO_CANDIDATES: "Open to Candidates",
	HIRING_PAUSED: "Hiring Paused",
};

// ─── Field visibility ────────────────────────────────────────────────

type FieldCategory = "PUBLIC" | "PRIVATE";

const RECRUITER_FIELD_VISIBILITY: Record<string, FieldCategory> = {
	businessName: "PUBLIC",
	businessType: "PUBLIC",
	description: "PUBLIC",
	division: "PUBLIC",
	district: "PUBLIC",
	latitude: "PUBLIC",
	longitude: "PUBLIC",
	operatingHours: "PUBLIC",
	teamSize: "PUBLIC",
	website: "PUBLIC",
	vacancyStatus: "PUBLIC",
	completionPct: "PUBLIC",
	name: "PUBLIC",
	image: "PUBLIC",
	address: "PRIVATE",
};

export const RECRUITER_PUBLIC_FIELDS = Object.entries(
	RECRUITER_FIELD_VISIBILITY,
)
	.filter(([, v]) => v === "PUBLIC")
	.map(([k]) => k);
export const RECRUITER_PRIVATE_FIELDS = Object.entries(
	RECRUITER_FIELD_VISIBILITY,
)
	.filter(([, v]) => v === "PRIVATE")
	.map(([k]) => k);

export function pickRecruiterPublicFields<T extends Record<string, unknown>>(
	obj: T,
): Partial<T> {
	const result: Record<string, unknown> = {};
	for (const key of RECRUITER_PUBLIC_FIELDS) {
		if (key in obj) {
			result[key] = obj[key];
		}
	}
	return result as Partial<T>;
}
