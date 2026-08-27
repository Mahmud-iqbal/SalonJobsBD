import { describe, expect, test } from "bun:test";
import {
	canTransitionJob,
	getValidTransitions,
	validateJobTransition,
} from "../../shared/schemas/job";

describe("Job state machine", () => {
	test("DRAFT can be published or cancelled", () => {
		expect(canTransitionJob("DRAFT", "PUBLISHED")).toBe(true);
		expect(canTransitionJob("DRAFT", "CANCELLED")).toBe(true);
		expect(canTransitionJob("DRAFT", "FILLED")).toBe(false);
	});

	test("PUBLISHED can be paused, filled, closed, or cancelled", () => {
		expect(canTransitionJob("PUBLISHED", "PAUSED")).toBe(true);
		expect(canTransitionJob("PUBLISHED", "FILLED")).toBe(true);
		expect(canTransitionJob("PUBLISHED", "CLOSED")).toBe(true);
		expect(canTransitionJob("PUBLISHED", "CANCELLED")).toBe(true);
		expect(canTransitionJob("PUBLISHED", "DRAFT")).toBe(false);
	});

	test("PAUSED can be published, closed, or cancelled", () => {
		expect(canTransitionJob("PAUSED", "PUBLISHED")).toBe(true);
		expect(canTransitionJob("PAUSED", "CLOSED")).toBe(true);
		expect(canTransitionJob("PAUSED", "CANCELLED")).toBe(true);
		expect(canTransitionJob("PAUSED", "FILLED")).toBe(false);
	});

	test("FILLED can only be closed", () => {
		expect(canTransitionJob("FILLED", "CLOSED")).toBe(true);
		expect(canTransitionJob("FILLED", "PUBLISHED")).toBe(false);
		expect(canTransitionJob("FILLED", "CANCELLED")).toBe(false);
	});

	test("CLOSED is terminal", () => {
		expect(canTransitionJob("CLOSED", "PUBLISHED")).toBe(false);
		expect(canTransitionJob("CLOSED", "CANCELLED")).toBe(false);
		expect(getValidTransitions("CLOSED")).toEqual([]);
	});

	test("CANCELLED is terminal", () => {
		expect(canTransitionJob("CANCELLED", "PUBLISHED")).toBe(false);
		expect(canTransitionJob("CANCELLED", "DRAFT")).toBe(false);
		expect(getValidTransitions("CANCELLED")).toEqual([]);
	});

	test("validateJobTransition returns error for invalid transitions", () => {
		const result = validateJobTransition("DRAFT", "FILLED");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition");
	});

	test("validateJobTransition returns success for valid transitions", () => {
		const result = validateJobTransition("DRAFT", "PUBLISHED");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});

	test("getValidTransitions returns correct transitions for each state", () => {
		expect(getValidTransitions("DRAFT")).toEqual(["PUBLISHED", "CANCELLED"]);
		expect(getValidTransitions("PUBLISHED")).toEqual([
			"PAUSED",
			"FILLED",
			"CLOSED",
			"CANCELLED",
		]);
		expect(getValidTransitions("PAUSED")).toEqual([
			"PUBLISHED",
			"CLOSED",
			"CANCELLED",
		]);
		expect(getValidTransitions("FILLED")).toEqual(["CLOSED"]);
	});
});
