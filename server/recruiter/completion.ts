import type { RecruiterProfile } from "../db/generated/prisma/client";

type CompletionSection = {
	key: string;
	label: string;
	weight: number;
	completed: boolean;
};

type CompletionResult = {
	pct: number;
	sections: CompletionSection[];
	suggestions: string[];
};

const SECTIONS: {
	key: string;
	label: string;
	weight: number;
	check: (p: RecruiterProfile) => boolean;
	suggestion: string;
}[] = [
	{
		key: "businessName",
		label: "Business Name",
		weight: 15,
		check: (p) => !!p.businessName,
		suggestion: "Add your business name",
	},
	{
		key: "description",
		label: "Description",
		weight: 20,
		check: (p) => !!p.description && p.description.length >= 30,
		suggestion: "Write a description of at least 30 characters",
	},
	{
		key: "location",
		label: "Location",
		weight: 20,
		check: (p) => !!p.division && !!p.district,
		suggestion: "Add your division and district",
	},
	{
		key: "teamSize",
		label: "Team Size",
		weight: 10,
		check: (p) => !!p.teamSize && p.teamSize > 0,
		suggestion: "Add your team size",
	},
	{
		key: "operatingHours",
		label: "Operating Hours",
		weight: 10,
		check: (p) => !!p.operatingHours,
		suggestion: "Add your operating hours",
	},
	{
		key: "logo",
		label: "Logo",
		weight: 15,
		check: (p) => !!p.logo,
		suggestion: "Upload a business logo",
	},
	{
		key: "website",
		label: "Website",
		weight: 10,
		check: (p) => !!p.website,
		suggestion: "Add your website URL",
	},
];

export function computeRecruiterCompletion(
	profile: RecruiterProfile,
): CompletionResult {
	const sections: CompletionSection[] = SECTIONS.map((s) => ({
		key: s.key,
		label: s.label,
		weight: s.weight,
		completed: s.check(profile),
	}));

	const completedWeight = sections
		.filter((s) => s.completed)
		.reduce((sum, s) => sum + s.weight, 0);

	const suggestions = SECTIONS.filter((s) => !s.check(profile)).map(
		(s) => s.suggestion,
	);

	return {
		pct: Math.round((completedWeight / 100) * 100),
		sections,
		suggestions,
	};
}
