import { describe, expect, test } from "bun:test";
import { getRankingWeights } from "../../server/search/ranking";

describe("Ranking weights — safety guardrails", () => {
	test("openToWork boost is positive", () => {
		const w = getRankingWeights();
		expect(w.openToWork).toBeGreaterThan(0);
	});

	test("stale profile penalty is negative", () => {
		const w = getRankingWeights();
		expect(w.staleProfile).toBeLessThan(0);
	});

	test("skill tier weights increase with tier", () => {
		const w = getRankingWeights();
		expect(w.skillTier.BASIC).toBeLessThan(w.skillTier.INTERMEDIATE);
		expect(w.skillTier.INTERMEDIATE).toBeLessThan(w.skillTier.EXPERT);
	});

	test("no payment/plan status in ranking weights", () => {
		const w = getRankingWeights();
		const keys = Object.keys(w);
		expect(
			keys.some(
				(k) =>
					k.includes("payment") ||
					k.includes("plan") ||
					k.includes("subscription"),
			),
		).toBe(false);
	});

	test("location match is positive", () => {
		const w = getRankingWeights();
		expect(w.locationMatch).toBeGreaterThan(0);
	});
});
