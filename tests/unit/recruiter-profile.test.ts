import { describe, expect, test } from "bun:test";
import type { RecruiterProfile } from "../../server/db/generated/prisma/client";
import { computeRecruiterCompletion } from "../../server/recruiter/completion";
import {
	pickRecruiterPublicFields,
	RECRUITER_PRIVATE_FIELDS,
	RECRUITER_PUBLIC_FIELDS,
} from "../../shared/schemas/recruiter-profile";

const mockRecruiterProfile = {
	id: "rp-1",
	userId: "user-1",
	businessName: "Style Studio",
	businessType: "SALON",
	logo: "https://example.com/logo.png",
	description: "A premium salon in Dhaka offering modern styling services",
	division: "DHAKA",
	district: "Dhaka",
	address: "123 Road",
	latitude: 23.81,
	longitude: 90.41,
	operatingHours: { mon: "9-5", tue: "9-5" },
	teamSize: 10,
	website: "https://example.com",
	vacancyStatus: "ACTIVELY_HIRING",
	completionPct: 85,
	visibility: "PUBLIC",
	createdAt: new Date(),
	updatedAt: new Date(),
} as RecruiterProfile;

// ─── pickRecruiterPublicFields ───────────────────────────────────────

describe("pickRecruiterPublicFields", () => {
	test("includes public fields", () => {
		const result = pickRecruiterPublicFields({
			businessName: "Style Studio",
			description: "Premium salon",
			address: "123 Road",
		});

		expect(result.businessName).toBe("Style Studio");
		expect(result.description).toBe("Premium salon");
	});

	test("excludes private fields", () => {
		const result = pickRecruiterPublicFields({
			businessName: "Style Studio",
			address: "123 Road",
		});

		expect(result.address).toBeUndefined();
	});

	test("address is never in RECRUITER_PUBLIC_FIELDS", () => {
		expect(RECRUITER_PUBLIC_FIELDS).not.toContain("address");
	});

	test("address is in RECRUITER_PRIVATE_FIELDS", () => {
		expect(RECRUITER_PRIVATE_FIELDS).toContain("address");
	});

	test("businessName is public", () => {
		expect(RECRUITER_PUBLIC_FIELDS).toContain("businessName");
	});
});

// ─── computeRecruiterCompletion ──────────────────────────────────────

describe("computeRecruiterCompletion", () => {
	test("returns low % for empty profile", () => {
		const p = {
			...mockRecruiterProfile,
			businessName: null,
			description: null,
			division: null,
			district: null,
			teamSize: null,
			operatingHours: null,
			logo: null,
			website: null,
		} as unknown as RecruiterProfile;

		const result = computeRecruiterCompletion(p);
		expect(result.pct).toBe(0);
		expect(result.suggestions.length).toBeGreaterThan(0);
	});

	test("returns high % for fully filled profile", () => {
		const result = computeRecruiterCompletion(mockRecruiterProfile);
		expect(result.pct).toBeGreaterThanOrEqual(85);
	});

	test("suggests improvements for missing sections", () => {
		const p = {
			...mockRecruiterProfile,
			businessName: null,
			description: null,
			division: null,
		} as unknown as RecruiterProfile;

		const result = computeRecruiterCompletion(p);
		expect(result.suggestions).toContain("Add your business name");
		expect(result.suggestions.some((s) => s.includes("description"))).toBe(
			true,
		);
		expect(result.suggestions.some((s) => s.includes("division"))).toBe(true);
	});

	test("sections array has correct structure", () => {
		const result = computeRecruiterCompletion(mockRecruiterProfile);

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
