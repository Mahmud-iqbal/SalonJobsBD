import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getPrisma } from "@server/db/prisma";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod/v4";

const CONSENT_TYPES = [
	"terms",
	"privacy",
	"communication",
	"background_verification",
	"placement_terms",
] as const;

export type ConsentType = (typeof CONSENT_TYPES)[number];

const consentSchema = z.object({
	type: z.enum(CONSENT_TYPES),
	accepted: z.boolean(),
});

export const recordConsentForUser = createServerFn({ method: "POST" })
	.validator(
		z.object({
			userId: z.string(),
			role: z.enum(["PROFESSIONAL", "RECRUITER"]),
			consents: z.array(consentSchema),
			ipAddress: z.string().optional(),
			requestId: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();

		const results = await Promise.all(
			data.consents.map(async (consent) => {
				const record = await prisma.consent.upsert({
					where: {
						userId_type: {
							userId: data.userId,
							type: consent.type,
						},
					},
					update: {
						accepted: consent.accepted,
					},
					create: {
						userId: data.userId,
						type: consent.type,
						accepted: consent.accepted,
						ipAddress: data.ipAddress,
					},
				});

				await recordAudit({
					actorId: data.userId,
					actorRole: data.role,
					action: AUDIT_ACTIONS.CONSENT_CAPTURED,
					resourceType: "consent",
					resourceId: record.id,
					newState: {
						type: consent.type,
						accepted: consent.accepted,
					},
					requestId: data.requestId,
				});

				return record;
			}),
		);

		return results;
	});

export const getUserConsents = createServerFn({ method: "GET" })
	.validator(z.object({ userId: z.string() }))
	.handler(async ({ data }) => {
		const prisma = await getPrisma();
		return prisma.consent.findMany({
			where: { userId: data.userId },
			orderBy: { createdAt: "desc" },
		});
	});

export function getRequiredConsentsForRole(
	role: "PROFESSIONAL" | "RECRUITER",
): ConsentType[] {
	const base: ConsentType[] = ["terms", "privacy", "communication"];

	if (role === "PROFESSIONAL") {
		return [...base, "background_verification"];
	}

	return [...base, "placement_terms"];
}
