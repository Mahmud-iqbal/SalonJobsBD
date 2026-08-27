import { describe, expect, test } from "bun:test";
import { fail, ok } from "@shared/errors/result";

describe("Result envelope", () => {
	test("ok wraps data with requestId", () => {
		const result = ok({ id: "abc" }, "req-1");
		expect(result).toEqual({
			ok: true,
			data: { id: "abc" },
			requestId: "req-1",
		});
	});

	test("fail carries stable error code and optional fieldErrors", () => {
		const result = fail("VALIDATION_ERROR", "bad input", "req-2", {
			email: ["required"],
		});
		expect(result.ok).toBeFalse();
		if (!result.ok) {
			expect(result.error.code).toBe("VALIDATION_ERROR");
			expect(result.error.fieldErrors?.email).toEqual(["required"]);
		}
		expect(result.requestId).toBe("req-2");
	});

	test("fieldErrors omitted when not provided", () => {
		const result = fail("NOT_FOUND", "nope", "req-3");
		expect(result.ok).toBeFalse();
		if (!result.ok) {
			expect(result.error.fieldErrors).toBeUndefined();
		}
	});
});
