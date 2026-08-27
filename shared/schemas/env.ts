import { z } from "zod";

const booleanish = z
	.enum(["true", "false"])
	.default("false")
	.transform((v) => v === "true");

export const envSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	APP_URL: z.url().default("http://localhost:3000"),

	DATABASE_URL: z.string().min(1),

	REDIS_URL: z.string().min(1),

	BETTER_AUTH_SECRET: z.string().min(1),
	BETTER_AUTH_URL: z.string().min(1).optional(),
	GOOGLE_CLIENT_ID: z.string().optional(),
	GOOGLE_CLIENT_SECRET: z.string().optional(),

	RESEND_API_KEY: z.string().optional(),
	EMAIL_FROM: z.string().optional(),

	LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),

	R2_ACCOUNT_ID: z.string().optional(),
	R2_ACCESS_KEY_ID: z.string().optional(),
	R2_SECRET_ACCESS_KEY: z.string().optional(),
	R2_BUCKET_PUBLIC: z.string().optional(),
	R2_BUCKET_PRIVATE: z.string().optional(),

	FEATURE_E2E: booleanish.optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function loadEnv(
	source: Record<string, string | undefined> = process.env,
): Env {
	const parsed = envSchema.safeParse(source);
	if (!parsed.success) {
		const missing = parsed.error.issues
			.map((i) => `${i.path.join(".")}: ${i.message}`)
			.join("\n  ");
		throw new Error(`Invalid environment configuration:\n  ${missing}`);
	}
	return parsed.data;
}

export function getEnv(): Env {
	if (!cached) cached = loadEnv();
	return cached;
}

export function resetEnvCache(): void {
	cached = undefined;
}
