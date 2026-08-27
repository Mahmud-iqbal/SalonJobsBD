import { z } from "zod";
import { DIVISIONS, EMPLOYMENT_PREFERENCES } from "../constants/bangladesh";
import { SKILL_TIERS } from "../constants/status";

const divisionEnum = z.enum(DIVISIONS);

export const professionalProfileSchema = z.object({
	displayName: z.string().min(2).max(100).optional(),
	bio: z.string().max(2000).optional(),
	division: divisionEnum.optional(),
	district: z.string().optional(),
	area: z.string().max(100).optional(),
	address: z.string().max(255).optional(),
	latitude: z.number().min(-90).max(90).optional(),
	longitude: z.number().min(-180).max(180).optional(),
	languages: z.array(z.string()).min(1).max(5).optional(),
	yearsOfExperience: z.number().int().min(0).max(60).optional(),
	preferredEmployment: z.enum(EMPLOYMENT_PREFERENCES).optional(),
	salaryExpectation: z.number().int().min(0).optional(),
	openToWork: z.boolean().optional(),
});
export type ProfessionalProfileInput = z.infer<
	typeof professionalProfileSchema
>;

export const professionalProfileUpdateSchema =
	professionalProfileSchema.partial();
export type ProfessionalProfileUpdate = z.infer<
	typeof professionalProfileUpdateSchema
>;

export const skillInputSchema = z.object({
	skillId: z.string(),
	tier: z.enum(SKILL_TIERS).default("BASIC"),
	yearsOfUse: z.number().int().min(0).max(60).optional(),
});
export type SkillInput = z.infer<typeof skillInputSchema>;

export const workExperienceInputSchema = z.object({
	title: z.string().min(1).max(150),
	company: z.string().max(150).optional(),
	location: z.string().max(150).optional(),
	startDate: z.string().datetime().or(z.date()),
	endDate: z.string().datetime().or(z.date()).optional(),
	description: z.string().max(1000).optional(),
	current: z.boolean().default(false),
});
export type WorkExperienceInput = z.infer<typeof workExperienceInputSchema>;

export const portfolioItemInputSchema = z.object({
	mediaAssetId: z.string(),
	caption: z.string().max(255).optional(),
	displayOrder: z.number().int().min(0).default(0),
});

// ─── Field visibility policy ─────────────────────────────────────────

type FieldCategory = "PUBLIC" | "PRIVATE";

const FIELD_VISIBILITY: Record<string, FieldCategory> = {
	name: "PUBLIC",
	displayName: "PUBLIC",
	bio: "PUBLIC",
	division: "PUBLIC",
	district: "PUBLIC",
	area: "PUBLIC",
	latitude: "PUBLIC",
	longitude: "PUBLIC",
	languages: "PUBLIC",
	yearsOfExperience: "PUBLIC",
	preferredEmployment: "PUBLIC",
	openToWork: "PUBLIC",
	category: "PUBLIC",
	serviceSegment: "PUBLIC",
	image: "PUBLIC",
	completionPct: "PUBLIC",
	skills: "PUBLIC",
	workExperiences: "PUBLIC",
	portfolioItems: "PUBLIC",
	address: "PRIVATE",
	email: "PRIVATE",
	salaryExpectation: "PRIVATE",
};

export const PUBLIC_FIELDS = Object.entries(FIELD_VISIBILITY)
	.filter(([, v]) => v === "PUBLIC")
	.map(([k]) => k);
export const PRIVATE_FIELDS = Object.entries(FIELD_VISIBILITY)
	.filter(([, v]) => v === "PRIVATE")
	.map(([k]) => k);

export function pickPublicFields<T extends Record<string, unknown>>(
	obj: T,
): Partial<T> {
	const result: Record<string, unknown> = {};
	for (const key of PUBLIC_FIELDS) {
		if (key in obj) {
			result[key] = obj[key];
		}
	}
	return result as Partial<T>;
}
