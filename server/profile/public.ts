"use server";

import { pickPublicFields } from "../../shared/schemas/professional-profile";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";
import { computeCompletion } from "./completion";

// ─── Public profile (no private fields) ──────────────────────────────

export async function getPublicProfile(userId: string) {
	const prisma = await getPrisma();

	const user = await prisma.user.findUnique({
		where: { id: userId },
		include: {
			profile: {
				include: {
					skills: { include: { skill: true } },
					workExperiences: true,
					portfolioItems: true,
				},
			},
		},
	});

	if (!user?.profile) return null;
	if (user.role !== "PROFESSIONAL") return null;

	const pubUser = pickPublicFields({
		name: user.name,
		image: user.image,
		category: user.category,
		serviceSegment: user.serviceSegment,
	});

	const pubProfile = pickPublicFields({
		displayName: user.profile.displayName,
		bio: user.profile.bio,
		division: user.profile.division,
		district: user.profile.district,
		area: user.profile.area,
		languages: user.profile.languages,
		yearsOfExperience: user.profile.yearsOfExperience,
		preferredEmployment: user.profile.preferredEmployment,
		openToWork: user.profile.openToWork,
		completionPct: user.profile.completionPct,
	});

	return {
		...pubUser,
		...pubProfile,
		skills: user.profile.skills.map((ps) => ({
			name: ps.skill.name,
			category: ps.skill.category,
			tier: ps.tier,
			yearsOfUse: ps.yearsOfUse,
		})),
		workExperiences: user.profile.workExperiences.map((we) => ({
			title: we.title,
			company: we.company,
			location: we.location,
			startDate: we.startDate,
			endDate: we.endDate,
			description: we.description,
			current: we.current,
		})),
		portfolioItems: user.profile.portfolioItems.map((pi) => ({
			id: pi.id,
			caption: pi.caption,
			displayOrder: pi.displayOrder,
		})),
		createdAt: user.createdAt,
	};
}

// ─── Full profile (own, with private fields) ─────────────────────────

export async function getOwnProfile() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const user = await prisma.user.findUnique({
		where: { id: auth.user.id },
		include: {
			profile: {
				include: {
					skills: { include: { skill: true } },
					workExperiences: true,
					portfolioItems: true,
				},
			},
		},
	});

	if (!user?.profile) return null;

	const completion = computeCompletion(user.profile);

	const { userId: _profileUserId, ...profileFields } = user.profile;

	return {
		userId: user.id,
		name: user.name,
		email: user.email,
		image: user.image,
		category: user.category,
		serviceSegment: user.serviceSegment,
		...profileFields,
		completion,
	};
}
