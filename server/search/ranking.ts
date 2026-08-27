import { getPrisma } from "../db/prisma";

// ─── Ranking weights ─────────────────────────────────────────────────

const WEIGHTS = {
	openToWork: 20,
	completionPct: 0.15, // per percentage point
	skillTier: { BASIC: 5, INTERMEDIATE: 10, EXPERT: 20 },
	locationMatch: 15,
	recentActivity: 10,
	staleProfile: -15,
} as const;

type RankedResult = {
	userId: string;
	name: string;
	image: string | null;
	category: string | null;
	serviceSegment: string | null;
	division: string | null;
	district: string | null;
	yearsOfExperience: number | null;
	openToWork: boolean;
	completionPct: number;
	skills: { name: string; tier: string }[];
	score: number;
	reasons: string[];
};

export async function searchProfessionals(filters: {
	division?: string;
	district?: string;
	category?: string;
	skillIds?: string[];
	openToWorkOnly?: boolean;
	cursor?: string;
	limit?: number;
}): Promise<{ results: RankedResult[]; nextCursor: string | null }> {
	const prisma = await getPrisma();
	const limit = Math.min(filters.limit ?? 20, 50);

	const where: Record<string, unknown> = {
		visibility: "PUBLIC",
	};

	if (filters.division) where.division = filters.division;
	if (filters.district) where.district = filters.district;
	if (filters.openToWorkOnly) where.openToWork = true;

	if (filters.category) {
		where.user = { role: "PROFESSIONAL", category: filters.category };
	} else {
		where.user = { role: "PROFESSIONAL" };
	}

	if (filters.cursor) {
		where.createdAt = { lt: new Date(filters.cursor) };
	}

	const profiles = await prisma.professionalProfile.findMany({
		where: where as never,
		include: {
			user: {
				select: {
					id: true,
					name: true,
					image: true,
					category: true,
					serviceSegment: true,
				},
			},
			skills: { include: { skill: true } },
		},
		orderBy: { createdAt: "desc" },
		take: limit + 1,
	});

	const hasMore = profiles.length > limit;
	const items = hasMore ? profiles.slice(0, limit) : profiles;
	const nextCursor = hasMore
		? items[items.length - 1].createdAt.toISOString()
		: null;

	const now = new Date();
	const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

	const ranked: RankedResult[] = items.map((p) => {
		let score = 0;
		const reasons: string[] = [];

		if (p.openToWork) {
			score += WEIGHTS.openToWork;
			reasons.push("Open to work");
		}

		score += p.completionPct * WEIGHTS.completionPct;
		if (p.completionPct >= 80) reasons.push("Complete profile");

		if (
			p.user?.category &&
			filters.category &&
			p.user.category === filters.category
		) {
			score += 5;
			reasons.push("Category match");
		}

		if (p.division && filters.division && p.division === filters.division) {
			score += WEIGHTS.locationMatch;
			reasons.push("Location match");
		}

		if (p.skills.length > 0) {
			const bestTier = p.skills.reduce((best, s) => {
				const tierOrder = { EXPERT: 3, INTERMEDIATE: 2, BASIC: 1 };
				return (tierOrder[s.tier as keyof typeof tierOrder] ?? 0) >
					(tierOrder[best as keyof typeof tierOrder] ?? 0)
					? s.tier
					: best;
			}, "BASIC");
			score +=
				WEIGHTS.skillTier[bestTier as keyof typeof WEIGHTS.skillTier] ?? 0;
			if (bestTier === "EXPERT") reasons.push("Expert skills");
			else if (bestTier === "INTERMEDIATE") reasons.push("Intermediate skills");
		}

		if (p.updatedAt > thirtyDaysAgo) {
			score += WEIGHTS.recentActivity;
			reasons.push("Recently active");
		} else {
			score += WEIGHTS.staleProfile;
		}

		return {
			userId: p.userId,
			name: p.user?.name ?? "Unknown",
			image: p.user?.image ?? null,
			category: p.user?.category ?? null,
			serviceSegment: p.user?.serviceSegment ?? null,
			division: p.division,
			district: p.district,
			yearsOfExperience: p.yearsOfExperience,
			openToWork: p.openToWork,
			completionPct: p.completionPct,
			skills: p.skills.map((s) => ({ name: s.skill.name, tier: s.tier })),
			score,
			reasons,
		};
	});

	ranked.sort((a, b) => b.score - a.score);

	return { results: ranked, nextCursor };
}

export function getRankingWeights() {
	return WEIGHTS;
}
