import { describe, expect, test } from "bun:test";
import type {
	PortfolioItem,
	ProfessionalProfile,
	ProfessionalSkill,
	WorkExperience,
} from "../../server/db/generated/prisma/client";
import { computeCompletion } from "../../server/profile/completion";
import {
	PRIVATE_FIELDS,
	PUBLIC_FIELDS,
	pickPublicFields,
} from "../../shared/schemas/professional-profile";

const mockProfile = {
	id: "profile-1",
	userId: "user-1",
	displayName: "Test User",
	bio: "A barber with 5 years of experience",
	division: "DHAKA",
	district: "Dhaka",
	area: "Banani",
	address: "123 Road",
	latitude: 23.81,
	longitude: 90.41,
	languages: ["Bengali", "English"],
	yearsOfExperience: 5,
	preferredEmployment: "FULL_TIME",
	salaryExpectation: 25000,
	openToWork: true,
	completionPct: 60,
	visibility: "PUBLIC",
	createdAt: new Date(),
	updatedAt: new Date(),
} as ProfessionalProfile;

function makeProfileWith(
	overrides: Partial<{
		skills: (ProfessionalSkill & { skill: { name: string } })[];
		workExperiences: WorkExperience[];
		portfolioItems: PortfolioItem[];
	}> = {},
) {
	return {
		...mockProfile,
		skills: overrides.skills ?? [],
		workExperiences: overrides.workExperiences ?? [],
		portfolioItems: overrides.portfolioItems ?? [],
	} as any;
}

// ─── pickPublicFields ────────────────────────────────────────────────

describe("pickPublicFields", () => {
	test("includes public fields", () => {
		const result = pickPublicFields({
			name: "John",
			email: "j@test.com",
			address: "123 Main St",
			bio: "Hello",
		});

		expect(result.name).toBe("John");
		expect(result.bio).toBe("Hello");
	});

	test("excludes private fields", () => {
		const result = pickPublicFields({
			email: "j@test.com",
			address: "123 Main St",
			name: "John",
		});

		expect(result.email).toBeUndefined();
		expect(result.address).toBeUndefined();
	});

	test("email is never in PUBLIC_FIELDS", () => {
		expect(PUBLIC_FIELDS).not.toContain("email");
	});

	test("address is in PRIVATE_FIELDS", () => {
		expect(PRIVATE_FIELDS).toContain("address");
	});
});

// ─── Completion calculator ───────────────────────────────────────────

describe("computeCompletion", () => {
	test("returns 0 for empty profile", () => {
		const p = makeProfileWith();
		p.displayName = null;
		p.bio = null;
		p.division = null;
		p.district = null;
		p.languages = [];
		p.yearsOfExperience = null;

		const result = computeCompletion(p);
		expect(result.pct).toBe(0);
		expect(result.suggestions.length).toBeGreaterThan(0);
	});

	test("returns high % for fully filled profile", () => {
		const p = makeProfileWith({
			skills: [
				{
					id: "1",
					profileId: "p1",
					skillId: "s1",
					tier: "EXPERT",
					yearsOfUse: 5,
					createdAt: new Date(),
					skill: { name: "Cut" },
				} as any,
				{
					id: "2",
					profileId: "p1",
					skillId: "s2",
					tier: "BASIC",
					yearsOfUse: 2,
					createdAt: new Date(),
					skill: { name: "Trim" },
				} as any,
			],
			workExperiences: [
				{
					id: "w1",
					profileId: "p1",
					title: "Barber",
					company: "Shop",
					location: "Dhaka",
					startDate: new Date(),
					endDate: null,
					description: null,
					current: true,
					createdAt: new Date(),
				} as any,
			],
			portfolioItems: [
				{
					id: "pi1",
					profileId: "p1",
					mediaAssetId: "m1",
					caption: null,
					displayOrder: 0,
					createdAt: new Date(),
				} as any,
			],
		});

		const result = computeCompletion(p);
		expect(result.pct).toBeGreaterThanOrEqual(85);
	});

	test("suggests improvements for missing sections", () => {
		const p = makeProfileWith();
		p.displayName = null;
		p.bio = null;
		p.division = null;

		const result = computeCompletion(p);
		expect(result.suggestions).toContain("Add a display name to your profile");
		expect(result.suggestions.some((s) => s.includes("bio"))).toBe(true);
		expect(result.suggestions.some((s) => s.includes("division"))).toBe(true);
	});

	test("sections array has correct structure", () => {
		const p = makeProfileWith();
		const result = computeCompletion(p);

		expect(result.sections.length).toBeGreaterThan(0);
		for (const section of result.sections) {
			expect(section).toHaveProperty("key");
			expect(section).toHaveProperty("label");
			expect(section).toHaveProperty("weight");
			expect(section).toHaveProperty("completed");
			expect(typeof section.weight).toBe("number");
			expect(typeof section.completed).toBe("boolean");
		}
	});
});
