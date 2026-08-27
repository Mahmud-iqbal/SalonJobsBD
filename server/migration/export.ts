import { getPrisma } from "@server/db/prisma";

export interface ExportedUserData {
	id: string;
	name: string;
	email: string;
	role: string;
	locale: string;
	createdAt: string;
	updatedAt: string;
}

export async function exportUserData(
	userId: string,
): Promise<ExportedUserData | null> {
	const prisma = await getPrisma();
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			locale: true,
			createdAt: true,
			updatedAt: true,
		},
	});
	if (!user) return null;
	return {
		...user,
		createdAt: user.createdAt.toISOString(),
		updatedAt: user.updatedAt.toISOString(),
	};
}

export async function deleteUserData(
	userId: string,
): Promise<{ anonymized: boolean }> {
	const prisma = await getPrisma();
	const user = await prisma.user.findUnique({ where: { id: userId } });
	if (!user) return { anonymized: false };

	const anonymizedEmail = `deleted-${userId}@anonymized.local`;
	await prisma.user.update({
		where: { id: userId },
		data: {
			name: "[deleted]",
			email: anonymizedEmail,
			image: null,
			category: null,
			serviceSegment: null,
			businessName: null,
			businessType: null,
		},
	});
	return { anonymized: true };
}
