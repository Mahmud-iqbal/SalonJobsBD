import { getEnv } from "../shared/schemas/env";

try {
	const env = getEnv();
	console.log(
		JSON.stringify({
			ok: true,
			nodeEnv: env.NODE_ENV,
			appUrl: env.APP_URL,
			databaseUrl: env.DATABASE_URL ? "set" : "missing",
			redisUrl: env.REDIS_URL ? "set" : "missing",
			authSecret: env.BETTER_AUTH_SECRET ? "set" : "missing",
			resendKey: env.RESEND_API_KEY ? "set" : "missing",
		}),
	);
} catch (error) {
	console.error(String(error));
	process.exit(1);
}
