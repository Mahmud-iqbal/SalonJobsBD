import type {
	PortfolioItem,
	ProfessionalProfile,
	ProfessionalSkill,
	WorkExperience,
} from "../db/generated/prisma/client";

type ProfileWithRelations = ProfessionalProfile & {
	skills: (ProfessionalSkill & { skill: { name: string } })[];
	workExperiences: WorkExperience[];
	portfolioItems: PortfolioItem[];
};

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
	check: (p: ProfileWithRelations) => boolean;
	suggestion: string;
}[] = [
	{
		key: "displayName",
		label: "Display Name",
		weight: 10,
		check: (p) => !!p.displayName,
		suggestion: "Add a display name to your profile",
	},
	{
		key: "bio",
		label: "Bio",
		weight: 15,
		check: (p) => !!p.bio && p.bio.length >= 20,
		suggestion: "Write a bio of at least 20 characters",
	},
	{
		key: "location",
		label: "Location",
		weight: 15,
		check: (p) => !!p.division && !!p.district,
		suggestion: "Add your division and district",
	},
	{
		key: "languages",
		label: "Languages",
		weight: 5,
		check: (p) => !!p.languages && p.languages.length > 0,
		suggestion: "Add at least one language you speak",
	},
	{
		key: "experience",
		label: "Experience",
		weight: 10,
		check: (p) => !!p.yearsOfExperience && p.yearsOfExperience > 0,
		suggestion: "Add your years of professional experience",
	},
	{
		key: "skills",
		label: "Skills",
		weight: 20,
		check: (p) => p.skills.length >= 2,
		suggestion: "Add at least 2 skills to your profile",
	},
	{
		key: "workExperience",
		label: "Work History",
		weight: 10,
		check: (p) => p.workExperiences.length > 0,
		suggestion: "Add at least one work experience entry",
	},
	{
		key: "portfolio",
		label: "Portfolio",
		weight: 15,
		check: (p) => p.portfolioItems.length > 0,
		suggestion: "Upload at least one portfolio item",
	},
];

export function computeCompletion(
	profile: ProfileWithRelations,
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
