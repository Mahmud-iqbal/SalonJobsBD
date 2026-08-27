"use server";

import { recordAudit } from "@server/audit/logger";
import { getAuth } from "@server/auth";
import { getPrisma } from "@server/db/prisma";
import { saveCvVersionSchema } from "../../shared/schemas/cv";

// ─── Generate CV from professional profile ───────────────────────────

export async function generateCv(professionalProfileId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const profile = await prisma.professionalProfile.findUnique({
		where: { id: professionalProfileId },
		include: {
			skills: { include: { skill: true } },
			workExperiences: true,
			portfolioItems: true,
		},
	});
	if (!profile) throw new Error("Professional profile not found");

	return {
		personalInfo: {
			displayName: profile.displayName,
			location: profile.area
				? `${profile.area}, ${profile.district}, ${profile.division}`
				: profile.district,
			languages: profile.languages,
			yearsOfExperience: profile.yearsOfExperience,
		},
		objective: profile.bio,
		skills: profile.skills.map((ps) => ({
			name: ps.skill.name,
			tier: ps.tier,
			yearsOfUse: ps.yearsOfUse,
		})),
		workExperience: profile.workExperiences.map((we) => ({
			title: we.title,
			company: we.company,
			location: we.location,
			startDate: we.startDate.toISOString(),
			endDate: we.endDate?.toISOString(),
			current: we.current,
			description: we.description,
		})),
		portfolio: profile.portfolioItems.map((pi) => ({
			id: pi.id,
			caption: pi.caption,
			displayOrder: pi.displayOrder,
		})),
	};
}

// ─── Generate cover letter template data ─────────────────────────────

export async function generateCoverLetter(
	professionalId: string,
	jobId: string,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const [profile, job] = await Promise.all([
		prisma.professionalProfile.findUnique({
			where: { userId: professionalId },
			include: { skills: { include: { skill: true } } },
		}),
		prisma.job.findUnique({
			where: { id: jobId },
			include: { skills: { include: { skill: true } } },
		}),
	]);

	if (!profile) throw new Error("Professional profile not found");
	if (!job) throw new Error("Job not found");

	const skillOverlap = profile.skills.filter((ps) =>
		job.skills.some((js) => js.skillId === ps.skillId),
	);

	return {
		greeting: "Dear Hiring Manager,",
		introduction: `I am writing to express my interest in the ${job.title} position${job.division ? ` in ${job.division}` : ""}.`,
		body: `With ${profile.yearsOfExperience ?? 0} years of experience in the beauty industry${skillOverlap.length > 0 ? ` and expertise in ${skillOverlap.map((s) => s.skill.name).join(", ")}` : ""}, I believe I would be a strong candidate for this role.`,
		conclusion:
			"I look forward to the opportunity to discuss how my skills and experience align with your needs.",
		signature: profile.displayName ?? "Sincerely",
	};
}

// ─── Get CV preview data ─────────────────────────────────────────────

export async function getCvPreview(professionalProfileId: string) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	const profile = await prisma.professionalProfile.findUnique({
		where: { id: professionalProfileId },
		include: {
			skills: { include: { skill: true } },
			workExperiences: true,
			portfolioItems: true,
		},
	});
	if (!profile) throw new Error("Professional profile not found");

	return {
		displayName: profile.displayName ?? "Unnamed Professional",
		bio: profile.bio,
		location: profile.area
			? `${profile.area}, ${profile.district}, ${profile.division}`
			: profile.district,
		languages: profile.languages,
		yearsOfExperience: profile.yearsOfExperience,
		skills: profile.skills.map((ps) => ({
			name: ps.skill.name,
			tier: ps.tier,
		})),
		workExperience: profile.workExperiences.map((we) => ({
			title: we.title,
			company: we.company,
			startDate: we.startDate.toISOString(),
			endDate: we.endDate?.toISOString(),
			current: we.current,
		})),
		portfolioCount: profile.portfolioItems.length,
	};
}

// ─── Save CV version ─────────────────────────────────────────────────

export async function saveCvVersion(
	professionalProfileId: string,
	content: Record<string, unknown>,
	version: number,
) {
	const auth = await getAuth();
	if (!auth) throw new Error("Not authenticated");
	const prisma = await getPrisma();

	saveCvVersionSchema.parse({ professionalProfileId, content, version });

	const profile = await prisma.professionalProfile.findUnique({
		where: { id: professionalProfileId },
	});
	if (!profile) throw new Error("Professional profile not found");

	const cvVersion = await prisma.cvVersion.create({
		data: {
			professionalProfileId,
			content: content as never,
			version,
		},
	});

	await recordAudit({
		actorId: auth.user.id,
		actorRole: auth.user.role,
		action: "cv.version_saved",
		resourceType: "CvVersion",
		resourceId: cvVersion.id,
		newState: { version, professionalProfileId },
	});

	return cvVersion;
}
