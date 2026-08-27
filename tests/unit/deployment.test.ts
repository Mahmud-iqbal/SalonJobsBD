import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { checkHealth } from "../../scripts/health-check";

describe("CI/CD Deployment", () => {
	test("CI workflow YAML has correct structure", () => {
		const ciPath = resolve(import.meta.dir, "../../.github/workflows/ci.yml");
		const content = readFileSync(ciPath, "utf-8");
		expect(content).toContain("name: CI");
		expect(content).toContain("on:");
		expect(content).toContain("push:");
		expect(content).toContain("pull_request:");
		expect(content).toContain("bun install");
		expect(content).toContain("bun run lint");
		expect(content).toContain("bun run typecheck");
		expect(content).toContain("bun test");
		expect(content).toContain("bun run build");
	});

	test("Deploy workflow YAML has correct structure", () => {
		const deployPath = resolve(
			import.meta.dir,
			"../../.github/workflows/deploy.yml",
		);
		const content = readFileSync(deployPath, "utf-8");
		expect(content).toContain("name: Deploy");
		expect(content).toContain("on:");
		expect(content).toContain("workflow_run");
		expect(content).toContain("prisma migrate deploy");
		expect(content).toContain("bun run build");
	});

	test("CI workflow references secrets", () => {
		const ciPath = resolve(import.meta.dir, "../../.github/workflows/ci.yml");
		const content = readFileSync(ciPath, "utf-8");
		expect(content).toContain("secrets.DATABASE_URL");
		expect(content).toContain("secrets.REDIS_URL");
		expect(content).toContain("secrets.BETTER_AUTH_SECRET");
	});

	test("Deploy workflow references secrets", () => {
		const deployPath = resolve(
			import.meta.dir,
			"../../.github/workflows/deploy.yml",
		);
		const content = readFileSync(deployPath, "utf-8");
		expect(content).toContain("secrets.DATABASE_URL");
		expect(content).toContain("secrets.BETTER_AUTH_SECRET");
	});

	test("health check exports checkHealth function", async () => {
		expect(typeof checkHealth).toBe("function");
	});

	test("health check returns expected structure when unhealthy", async () => {
		const result = await checkHealth();
		expect(result).toHaveProperty("status");
		expect(result).toHaveProperty("db");
		expect(result).toHaveProperty("timestamp");
		expect(["healthy", "unhealthy"]).toContain(result.status);
		expect(["connected", "disconnected"]).toContain(result.db);
	});
});
