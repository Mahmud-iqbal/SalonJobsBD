import "dotenv/config";
import { getPrisma } from "@server/db/prisma";
import { sendEmail } from "@server/integrations/notifications/email";
import { getEnv } from "@shared/schemas/env";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { tanstackStartCookies } from "better-auth/tanstack-start";

const env = getEnv();

let _prisma: Awaited<ReturnType<typeof getPrisma>> | undefined;

async function getLazyPrisma() {
	if (!_prisma) _prisma = await getPrisma();
	return _prisma;
}

// biome-ignore lint/suspicious/noExplicitAny: Better Auth generic types are too narrow
let _auth: any;

export async function getAuth() {
	if (!_auth) {
		const prisma = await getLazyPrisma();
		_auth = betterAuth({
			database: prismaAdapter(prisma, {
				provider: "postgresql",
			}),
			baseURL: env.BETTER_AUTH_URL ?? env.APP_URL,
			secret: env.BETTER_AUTH_SECRET,
			emailAndPassword: {
				enabled: true,
				requireEmailVerification: true,
				sendResetPassword: async ({ user, url }) => {
					void sendEmail({
						to: user.email,
						subject: "Reset your SalonJobsBD password",
						text: `Click the link to reset your password: ${url}`,
						html: `<p>Click the link to reset your password:</p><p><a href="${url}">${url}</a></p>`,
					});
				},
				revokeSessionsOnPasswordReset: true,
			},
			emailVerification: {
				sendVerificationEmail: async ({ user, url }) => {
					void sendEmail({
						to: user.email,
						subject: "Verify your SalonJobsBD email",
						text: `Click the link to verify your email: ${url}`,
						html: `<p>Click the link to verify your email:</p><p><a href="${url}">${url}</a></p>`,
					});
				},
			},
			socialProviders: {
				...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
					? {
							google: {
								clientId: env.GOOGLE_CLIENT_ID,
								clientSecret: env.GOOGLE_CLIENT_SECRET,
							},
						}
					: {}),
			},
			plugins: [tanstackStartCookies()],
			session: {
				expiresIn: 60 * 60 * 24 * 7,
				updateAge: 60 * 60 * 24,
			},
			advanced: {
				database: {
					joins: true,
				},
			},
		});
	}
	return _auth;
}
