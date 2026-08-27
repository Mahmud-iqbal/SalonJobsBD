import { describe, expect, test } from "bun:test";

describe("Migration — Seed", () => {
	test("seed module exports a function", async () => {
		const mod = await import("../../server/migration/seed");
		expect(typeof mod.seed).toBe("function");
	});

	test("seed function has no required parameters", async () => {
		const mod = await import("../../server/migration/seed");
		expect(mod.seed.length).toBe(0);
	});
});

describe("Migration — Export", () => {
	test("exportUserData exports a function", async () => {
		const { exportUserData } = await import("../../server/migration/export");
		expect(typeof exportUserData).toBe("function");
	});

	test("deleteUserData exports a function", async () => {
		const { deleteUserData } = await import("../../server/migration/export");
		expect(typeof deleteUserData).toBe("function");
	});

	test("exportUserData function signature accepts string", async () => {
		const { exportUserData } = await import("../../server/migration/export");
		expect(typeof exportUserData).toBe("function");
		expect(exportUserData.length).toBe(1);
	});

	test("deleteUserData function signature accepts string", async () => {
		const { deleteUserData } = await import("../../server/migration/export");
		expect(typeof deleteUserData).toBe("function");
		expect(deleteUserData.length).toBe(1);
	});
});
