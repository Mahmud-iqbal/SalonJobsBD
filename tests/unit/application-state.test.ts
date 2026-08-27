import { describe, expect, test } from "bun:test";
import {
	canTransitionApplication,
	getValidApplicationTransitions,
	validateApplicationTransition,
} from "../../shared/schemas/application";

describe("Application state machine", () => {
	test("SUBMITTED can transition to review states", () => {
		expect(canTransitionApplication("SUBMITTED", "REVIEWING")).toBe(true);
		expect(canTransitionApplication("SUBMITTED", "SHORTLISTED")).toBe(true);
		expect(canTransitionApplication("SUBMITTED", "REJECTED")).toBe(true);
		expect(canTransitionApplication("SUBMITTED", "WITHDRAWN")).toBe(true);
		expect(canTransitionApplication("SUBMITTED", "ACCEPTED")).toBe(false);
	});

	test("REVIEWING can transition to shortlist/interview/reject/withdraw", () => {
		expect(canTransitionApplication("REVIEWING", "SHORTLISTED")).toBe(true);
		expect(canTransitionApplication("REVIEWING", "INTERVIEWING")).toBe(true);
		expect(canTransitionApplication("REVIEWING", "REJECTED")).toBe(true);
		expect(canTransitionApplication("REVIEWING", "WITHDRAWN")).toBe(true);
		expect(canTransitionApplication("REVIEWING", "SUBMITTED")).toBe(false);
	});

	test("OFFERED can be accepted, rejected, or withdrawn", () => {
		expect(canTransitionApplication("OFFERED", "ACCEPTED")).toBe(true);
		expect(canTransitionApplication("OFFERED", "REJECTED")).toBe(true);
		expect(canTransitionApplication("OFFERED", "WITHDRAWN")).toBe(true);
		expect(canTransitionApplication("OFFERED", "SUBMITTED")).toBe(false);
	});

	test("ACCEPTED is terminal", () => {
		expect(canTransitionApplication("ACCEPTED", "REJECTED")).toBe(false);
		expect(canTransitionApplication("ACCEPTED", "WITHDRAWN")).toBe(false);
		expect(getValidApplicationTransitions("ACCEPTED")).toEqual([]);
	});

	test("REJECTED is terminal", () => {
		expect(canTransitionApplication("REJECTED", "SUBMITTED")).toBe(false);
		expect(getValidApplicationTransitions("REJECTED")).toEqual([]);
	});

	test("WITHDRAWN is terminal", () => {
		expect(canTransitionApplication("WITHDRAWN", "SUBMITTED")).toBe(false);
		expect(getValidApplicationTransitions("WITHDRAWN")).toEqual([]);
	});

	test("validateApplicationTransition returns error for invalid", () => {
		const result = validateApplicationTransition("ACCEPTED", "REJECTED");
		expect(result.valid).toBe(false);
		expect(result.error).toContain("Cannot transition");
	});

	test("validateApplicationTransition returns success for valid", () => {
		const result = validateApplicationTransition("SUBMITTED", "REVIEWING");
		expect(result.valid).toBe(true);
		expect(result.error).toBeUndefined();
	});
});
