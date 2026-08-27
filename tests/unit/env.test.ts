import { describe, expect, test } from "bun:test";
import { loadEnv } from "@shared/schemas/env";

const baseEnv = {
	DATABASE_URL: "postgresql://u:p@localhost:5432/db",
	REDIS_URL: "redis://localhost:6379",
	BETTER_AUTH_SECRET: "some-secret",
};

describe("env validation", () => {
	test("accepts minimal valid env and applies defaults", () => {
		const env = loadEnv(baseEnv);
		expect(env.NODE_ENV).toBe("development");
		expect(env.APP_URL).toBe("http://localhost:3000");
		expect(env.LOG_LEVEL).toBe("info");
	});

	test("rejects missing required vars", () => {
		expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
	});
});
