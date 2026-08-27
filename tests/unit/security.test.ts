import { beforeEach, describe, expect, test } from "bun:test";
import {
	generateCsrfToken,
	validateCsrfToken,
} from "../../server/security/csrf";
import {
	sanitizeHtml,
	sanitizeString,
	validatePhoneNumber,
} from "../../server/security/input-sanitize";
import {
	clearAllRateLimits,
	rateLimit,
	resetRateLimit,
} from "../../server/security/rate-limit";

describe("Rate Limiter", () => {
	beforeEach(() => {
		clearAllRateLimits();
	});

	test("allows requests within limit", () => {
		const result = rateLimit("test-key", 5, 60_000);
		expect(result.allowed).toBe(true);
		expect(result.remaining).toBe(4);
	});

	test("blocks requests over limit", () => {
		for (let i = 0; i < 5; i++) {
			rateLimit("test-key", 5, 60_000);
		}
		const result = rateLimit("test-key", 5, 60_000);
		expect(result.allowed).toBe(false);
		expect(result.remaining).toBe(0);
	});

	test("window reset works", () => {
		const result1 = rateLimit("test-key", 2, 1);
		expect(result1.allowed).toBe(true);
		rateLimit("test-key", 2, 1);
		const blocked = rateLimit("test-key", 2, 1);
		expect(blocked.allowed).toBe(false);

		// Wait for window to expire
		const start = Date.now();
		while (Date.now() - start < 5) {
			// busy wait
		}

		const afterReset = rateLimit("test-key", 2, 1);
		expect(afterReset.allowed).toBe(true);
		expect(afterReset.remaining).toBe(1);
	});

	test("different keys have independent limits", () => {
		rateLimit("key-a", 1, 60_000);
		const result = rateLimit("key-b", 1, 60_000);
		expect(result.allowed).toBe(true);
	});

	test("resetRateLimit clears a specific key", () => {
		rateLimit("test-key", 1, 60_000);
		const blocked = rateLimit("test-key", 1, 60_000);
		expect(blocked.allowed).toBe(false);

		resetRateLimit("test-key");
		const allowed = rateLimit("test-key", 1, 60_000);
		expect(allowed.allowed).toBe(true);
	});

	test("remaining is correct across multiple calls", () => {
		rateLimit("test-key", 3, 60_000);
		const r2 = rateLimit("test-key", 3, 60_000);
		expect(r2.remaining).toBe(1);
		const r3 = rateLimit("test-key", 3, 60_000);
		expect(r3.remaining).toBe(0);
	});

	test("resetAt is in the future", () => {
		const result = rateLimit("test-key", 5, 60_000);
		expect(result.resetAt).toBeGreaterThan(Date.now());
	});
});

describe("Input Sanitization", () => {
	test("sanitizeString removes null bytes", () => {
		const result = sanitizeString("hello\x00world");
		expect(result).toBe("helloworld");
	});

	test("sanitizeString trims whitespace", () => {
		const result = sanitizeString("  hello  ");
		expect(result).toBe("hello");
	});

	test("sanitizeString limits length", () => {
		const long = "a".repeat(20_000);
		const result = sanitizeString(long);
		expect(result.length).toBe(10_000);
	});

	test("sanitizeString handles empty input", () => {
		expect(sanitizeString("")).toBe("");
		expect(sanitizeString("   ")).toBe("");
	});

	test("sanitizeHtml encodes HTML entities", () => {
		const result = sanitizeHtml('<script>alert("xss")</script>');
		expect(result).toBe("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
	});

	test("sanitizeHtml handles ampersands", () => {
		const result = sanitizeHtml("a & b");
		expect(result).toBe("a &amp; b");
	});

	test("sanitizeHtml handles single quotes", () => {
		const result = sanitizeHtml("it's");
		expect(result).toBe("it&#x27;s");
	});

	test("validatePhoneNumber accepts valid BD numbers", () => {
		expect(validatePhoneNumber("01712345678")).toBe(true);
		expect(validatePhoneNumber("01812345678")).toBe(true);
		expect(validatePhoneNumber("01912345678")).toBe(true);
		expect(validatePhoneNumber("01312345678")).toBe(true);
		expect(validatePhoneNumber("8801712345678")).toBe(true);
		expect(validatePhoneNumber("+8801712345678")).toBe(true);
	});

	test("validatePhoneNumber rejects invalid numbers", () => {
		expect(validatePhoneNumber("12345")).toBe(false);
		expect(validatePhoneNumber("01123456789")).toBe(false);
		expect(validatePhoneNumber("abcdefghij")).toBe(false);
		expect(validatePhoneNumber("01234567890")).toBe(false);
		expect(validatePhoneNumber("")).toBe(false);
	});

	test("validatePhoneNumber handles formatted numbers", () => {
		expect(validatePhoneNumber("017-1234-5678")).toBe(true);
		expect(validatePhoneNumber("017 1234 5678")).toBe(true);
	});
});

describe("CSRF Token", () => {
	test("generateCsrfToken returns a string token", () => {
		const token = generateCsrfToken("session-1");
		expect(typeof token).toBe("string");
		expect(token.length).toBe(64);
	});

	test("validateCsrfToken validates correct token", () => {
		const token = generateCsrfToken("session-1");
		expect(validateCsrfToken("session-1", token)).toBe(true);
	});

	test("validateCsrfToken rejects wrong token", () => {
		generateCsrfToken("session-1");
		expect(validateCsrfToken("session-1", "wrong-token")).toBe(false);
	});

	test("validateCsrfToken rejects wrong session", () => {
		const token = generateCsrfToken("session-1");
		expect(validateCsrfToken("session-2", token)).toBe(false);
	});

	test("validateCsrfToken rejects non-existent session", () => {
		expect(validateCsrfToken("no-such-session", "any-token")).toBe(false);
	});

	test("different sessions get different tokens", () => {
		const t1 = generateCsrfToken("s1");
		const t2 = generateCsrfToken("s2");
		expect(t1).not.toBe(t2);
	});

	test("generating new token for same session replaces old", () => {
		const t1 = generateCsrfToken("session-1");
		const t2 = generateCsrfToken("session-1");
		expect(validateCsrfToken("session-1", t1)).toBe(false);
		expect(validateCsrfToken("session-1", t2)).toBe(true);
	});
});
