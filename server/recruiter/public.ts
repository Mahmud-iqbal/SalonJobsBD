"use server";

import { pickRecruiterPublicFields } from "../../shared/schemas/recruiter-profile";
import { getAuth } from "../auth";
import { getPrisma } from "../db/prisma";
import { computeRecruiterCompletion } from "./completion";

// ─── Public recruiter profile (no private fields) ────────────────────

export async function getPublicRecruiterProfile(userId: string) {
	const prisma = await getPrisma();

	const user = await prisma.user.findUnique({
		where: { id: userId },
		include: { recruiterProfile: true },
	});

	if (!user?.recruiterProfile) return null;
	if (user.role !== "RECRUITER") return null;

	const pubUser = pickRecruiterPublicFields({
		name: user.name,
		image: user.image,
	});

	const pubProfile = pickRecruiterPublicFields({
		businessName: user.recruiterProfile.businessName,
		businessType: user.recruiterProfile.businessType,
		description: user.recruiterProfile.description,
		division: user.recruiterProfile.division,
		district: user.recruiterProfile.district,
		latitude: user.recruiterProfile.latitude,
		longitude: user.recruiterProfile.longitude,
		operatingHours: user.recruiterProfile.operatingHours,
		teamSize: user.recruiterProfile.teamSize,
		website: user.recruiterProfile.website,
		vacancyStatus: user.recruiterProfile.vacancyStatus,
		completionPct: user.recruiterProfile.completionPct,
	});

	return {
		...pubUser,
		...pubProfile,
		createdAt: user.createdAt,
	};
}

// ─── Full own recruiter profile (with private fields) ────────────────

export async function getOwnRecruiterProfile() {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const user = await prisma.user.findUnique({
		where: { id: auth.user.id },
		include: { recruiterProfile: true },
	});

	if (!user?.recruiterProfile) return null;

	const completion = computeRecruiterCompletion(user.recruiterProfile);

	const {
		userId: _profileUserId,
		businessName: _bn,
		businessType: _bt,
		...profileFields
	} = user.recruiterProfile;

	return {
		userId: user.id,
		name: user.name,
		image: user.image,
		businessName: user.recruiterProfile.businessName,
		businessType: user.recruiterProfile.businessType,
		...profileFields,
		completion,
	};
}
