import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getPrisma } from "@server/db/prisma";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod/v4";

export const assignUserRole = createServerFn({ method: "POST" })
	.validator(
		z.object({
			userId: z.string(),
			role: z.enum(["PROFESSIONAL", "RECRUITER"]),
			requestId: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();

		const user = await prisma.user.findUniqueOrThrow({
			where: { id: data.userId },
		});

		const oldRole = user.role;

		await prisma.user.update({
			where: { id: data.userId },
			data: { role: data.role },
		});

		await recordAudit({
			actorId: data.userId,
			actorRole: data.role,
			action: AUDIT_ACTIONS.ROLE_ASSIGNED,
			resourceType: "user",
			resourceId: data.userId,
			oldState: { role: oldRole },
			newState: { role: data.role },
			requestId: data.requestId,
		});

		return { success: true };
	});

export const updateProfessionalProfile = createServerFn({ method: "POST" })
	.validator(
		z.object({
			userId: z.string(),
			category: z.enum(["BARBER", "BEAUTICIAN"]),
			serviceSegment: z.enum(["MENS", "WOMENS", "BOTH"]),
			requestId: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();

		await prisma.user.update({
			where: { id: data.userId },
			data: {
				category: data.category,
				serviceSegment: data.serviceSegment,
			},
		});

		await recordAudit({
			actorId: data.userId,
			actorRole: "PROFESSIONAL",
			action: AUDIT_ACTIONS.PROFILE_UPDATED,
			resourceType: "user",
			resourceId: data.userId,
			newState: {
				category: data.category,
				serviceSegment: data.serviceSegment,
			},
			requestId: data.requestId,
		});

		return { success: true };
	});

export const updateRecruiterProfile = createServerFn({ method: "POST" })
	.validator(
		z.object({
			userId: z.string(),
			businessName: z.string(),
			businessType: z.enum([
				"SALON",
				"BARBERSHOP",
				"STAFFING_AGENCY",
				"FREELANCE_RECRUITER",
				"OTHER",
			]),
			requestId: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();

		await prisma.user.update({
			where: { id: data.userId },
			data: {
				businessName: data.businessName,
				businessType: data.businessType,
			},
		});

		await recordAudit({
			actorId: data.userId,
			actorRole: "RECRUITER",
			action: AUDIT_ACTIONS.PROFILE_UPDATED,
			resourceType: "user",
			resourceId: data.userId,
			newState: {
				businessName: data.businessName,
				businessType: data.businessType,
			},
			requestId: data.requestId,
		});

		return { success: true };
	});
