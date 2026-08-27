export const SKILL_CATEGORIES = [
	"HAIRCUTTING",
	"BEARD",
	"COLORING",
	"STYLING",
	"MAKEUP",
	"SKINCARE",
	"NAIL",
	"BRIDAL",
	"HAIR_TREATMENT",
] as const;
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
	HAIRCUTTING: "Haircutting",
	BEARD: "Beard Grooming",
	COLORING: "Coloring",
	STYLING: "Styling",
	MAKEUP: "Makeup",
	SKINCARE: "Skincare",
	NAIL: "Nail Care",
	BRIDAL: "Bridal",
	HAIR_TREATMENT: "Hair Treatment",
};

export const DEFAULT_SKILLS: { name: string; category: SkillCategory }[] = [
	// Haircutting
	{ name: "Men's Haircut", category: "HAIRCUTTING" },
	{ name: "Women's Haircut", category: "HAIRCUTTING" },
	{ name: "Fade Cut", category: "HAIRCUTTING" },
	{ name: "Undercut", category: "HAIRCUTTING" },
	{ name: "Layered Cut", category: "HAIRCUTTING" },
	{ name: "Buzz Cut", category: "HAIRCUTTING" },
	// Beard
	{ name: "Beard Trim", category: "BEARD" },
	{ name: "Beard Shaping", category: "BEARD" },
	{ name: "Clean Shave", category: "BEARD" },
	{ name: "Hot Towel Shave", category: "BEARD" },
	// Coloring
	{ name: "Full Color", category: "COLORING" },
	{ name: "Highlights", category: "COLORING" },
	{ name: "Balayage", category: "COLORING" },
	{ name: "Root Touch-Up", category: "COLORING" },
	{ name: "Fashion Color", category: "COLORING" },
	// Styling
	{ name: "Blow Dry", category: "STYLING" },
	{ name: "Updo / Bun", category: "STYLING" },
	{ name: "Braiding", category: "STYLING" },
	{ name: "Hair Straightening", category: "STYLING" },
	{ name: "Curling / Perm", category: "STYLING" },
	// Makeup
	{ name: "Everyday Makeup", category: "MAKEUP" },
	{ name: "Party Makeup", category: "MAKEUP" },
	{ name: "Airbrush Makeup", category: "MAKEUP" },
	{ name: "Eye Makeup", category: "MAKEUP" },
	// Skincare
	{ name: "Facial", category: "SKINCARE" },
	{ name: "Acne Treatment", category: "SKINCARE" },
	{ name: "Waxing", category: "SKINCARE" },
	{ name: "Threading", category: "SKINCARE" },
	// Nail
	{ name: "Manicure", category: "NAIL" },
	{ name: "Pedicure", category: "NAIL" },
	{ name: "Gel Nails", category: "NAIL" },
	{ name: "Nail Art", category: "NAIL" },
	// Bridal
	{ name: "Bridal Makeup", category: "BRIDAL" },
	{ name: "Bridal Hair Styling", category: "BRIDAL" },
	{ name: "Pre-Bridal Package", category: "BRIDAL" },
	// Hair Treatment
	{ name: "Hair Spa", category: "HAIR_TREATMENT" },
	{ name: "Keratin Treatment", category: "HAIR_TREATMENT" },
	{ name: "Scalp Treatment", category: "HAIR_TREATMENT" },
	{ name: "Deep Conditioning", category: "HAIR_TREATMENT" },
];
