import { z } from "zod";

// ─── CV template schema ──────────────────────────────────────────────

export const cvTemplateSchema = z.object({
	personalInfo: z.object({
		displayName: z.string(),
		email: z.string().optional(),
		phone: z.string().optional(),
		location: z.string().optional(),
		languages: z.array(z.string()),
	}),
	objective: z.string().optional(),
	skills: z.array(
		z.object({
			name: z.string(),
			tier: z.string(),
		}),
	),
	workExperience: z.array(
		z.object({
			title: z.string(),
			company: z.string().optional(),
			location: z.string().optional(),
			startDate: z.string(),
			endDate: z.string().optional(),
			current: z.boolean(),
			description: z.string().optional(),
		}),
	),
	education: z.array(z.string()).optional(),
	portfolio: z
		.array(
			z.object({
				caption: z.string().optional(),
				displayOrder: z.number(),
			}),
		)
		.optional(),
});

// ─── Save CV version schema ──────────────────────────────────────────

export const saveCvVersionSchema = z.object({
	professionalProfileId: z.string(),
	content: z.record(z.string(), z.unknown()),
	version: z.number().int().positive(),
});

// ─── Cover letter schema ─────────────────────────────────────────────

export const coverLetterSchema = z.object({
	greeting: z.string().min(1),
	introduction: z.string().min(1),
	body: z.string().min(1),
	conclusion: z.string().min(1),
	signature: z.string().min(1),
});
