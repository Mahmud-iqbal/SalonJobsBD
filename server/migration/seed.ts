import { getPrisma } from "@server/db/prisma";
import { DISTRICTS, DIVISIONS } from "@shared/constants/bangladesh";
import { DEFAULT_SKILLS } from "@shared/constants/skills";

export async function seed(): Promise<{
	adminCreated: boolean;
	skillsCreated: number;
	divisionsCreated: number;
}> {
	const prisma = await getPrisma();

	let adminCreated = false;
	const adminEmail = "admin@salonjobsbd.com";
	const existingAdmin = await prisma.user.findUnique({
		where: { email: adminEmail },
	});
	if (!existingAdmin) {
		await prisma.user.create({
			data: {
				name: "Admin",
				email: adminEmail,
				emailVerified: true,
				role: "ADMIN",
			},
		});
		adminCreated = true;
	}

	let skillsCreated = 0;
	for (const skill of DEFAULT_SKILLS) {
		const existing = await prisma.skill.findUnique({
			where: { name: skill.name },
		});
		if (!existing) {
			await prisma.skill.create({
				data: {
					name: skill.name,
					category: skill.category,
				},
			});
			skillsCreated++;
		}
	}

	let divisionsCreated = 0;
	for (const division of DIVISIONS) {
		const districts = DISTRICTS[division];
		if (!districts) continue;
		for (const district of districts) {
			const key = `${division}:${district}`;
			const existing = await prisma.skill.findFirst({
				where: { name: key },
			});
			if (!existing) {
				await prisma.skill.create({
					data: {
						name: key,
						category: "OTHER",
					},
				});
				divisionsCreated++;
			}
		}
	}

	return { adminCreated, skillsCreated, divisionsCreated };
}

if (import.meta.main) {
	const result = await seed();
	console.log("Seed complete:", JSON.stringify(result, null, 2));
}
