import { describe, expect, test } from "bun:test";
import {
	coverLetterSchema,
	cvTemplateSchema,
	saveCvVersionSchema,
} from "../../shared/schemas/cv";

// ─── CV template schema ──────────────────────────────────────────────

describe("CV template schema", () => {
	test("accepts valid CV data", () => {
		const result = cvTemplateSchema.safeParse({
			personalInfo: {
				displayName: "John Doe",
				languages: ["Bengali", "English"],
			},
			skills: [{ name: "Haircut", tier: "EXPERT" }],
			workExperience: [
				{
					title: "Barber",
					startDate: "2020-01-01",
					current: true,
				},
			],
		});
		expect(result.success).toBe(true);
	});

	test("rejects missing displayName", () => {
		const result = cvTemplateSchema.safeParse({
			personalInfo: {
				languages: ["Bengali"],
			},
			skills: [],
			workExperience: [],
		});
		expect(result.success).toBe(false);
	});

	test("accepts empty skills and experience", () => {
		const result = cvTemplateSchema.safeParse({
			personalInfo: {
				displayName: "Jane",
				languages: [],
			},
			skills: [],
			workExperience: [],
		});
		expect(result.success).toBe(true);
	});

	test("accepts optional fields", () => {
		const result = cvTemplateSchema.safeParse({
			personalInfo: {
				displayName: "John",
				email: "j@test.com",
				location: "Dhaka",
				languages: ["Bengali"],
			},
			objective: "Looking for work",
			skills: [{ name: "Cut", tier: "BASIC" }],
			workExperience: [],
			education: ["Barber School"],
			portfolio: [{ caption: "Before/After", displayOrder: 1 }],
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.objective).toBe("Looking for work");
		}
	});
});

// ─── Save CV version schema ──────────────────────────────────────────

describe("Save CV version schema", () => {
	test("accepts valid version data", () => {
		const result = saveCvVersionSchema.safeParse({
			professionalProfileId: "profile-1",
			content: { personalInfo: { displayName: "John" } },
			version: 1,
		});
		expect(result.success).toBe(true);
	});

	test("rejects zero version", () => {
		const result = saveCvVersionSchema.safeParse({
			professionalProfileId: "profile-1",
			content: {},
			version: 0,
		});
		expect(result.success).toBe(false);
	});

	test("rejects negative version", () => {
		const result = saveCvVersionSchema.safeParse({
			professionalProfileId: "profile-1",
			content: {},
			version: -1,
		});
		expect(result.success).toBe(false);
	});

	test("rejects missing professionalProfileId", () => {
		const result = saveCvVersionSchema.safeParse({
			content: {},
			version: 1,
		});
		expect(result.success).toBe(false);
	});
});

// ─── Cover letter schema ─────────────────────────────────────────────

describe("Cover letter schema", () => {
	test("accepts valid cover letter", () => {
		const result = coverLetterSchema.safeParse({
			greeting: "Dear Hiring Manager,",
			introduction: "I am interested in the position.",
			body: "With 5 years of experience...",
			conclusion: "Looking forward to hearing from you.",
			signature: "John Doe",
		});
		expect(result.success).toBe(true);
	});

	test("rejects missing required fields", () => {
		const result = coverLetterSchema.safeParse({
			greeting: "Dear Sir,",
		});
		expect(result.success).toBe(false);
	});

	test("rejects empty strings", () => {
		const result = coverLetterSchema.safeParse({
			greeting: "",
			introduction: "",
			body: "",
			conclusion: "",
			signature: "",
		});
		expect(result.success).toBe(false);
	});
});
