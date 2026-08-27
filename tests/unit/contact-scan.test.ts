import { describe, expect, test } from "bun:test";
import {
	redactContent,
	scanMessageForContacts,
} from "../../server/messaging/contact-scan";

describe("Contact scan — CLEAN", () => {
	test("delivers messages with no contact info", () => {
		const result = scanMessageForContacts(
			"Hello, I am interested in the barber position.",
		);
		expect(result.outcome).toBe("DELIVER");
		expect(result.phones).toHaveLength(0);
		expect(result.emails).toHaveLength(0);
	});
});

describe("Contact scan — BLOCK_AND_REVIEW", () => {
	test("blocks messages with phone numbers", () => {
		const result = scanMessageForContacts("Call me at 01712345678");
		expect(result.outcome).toBe("BLOCK_AND_REVIEW");
		expect(result.phones.length).toBeGreaterThan(0);
	});

	test("blocks messages with email addresses", () => {
		const result = scanMessageForContacts("Email me at test@example.com");
		expect(result.outcome).toBe("BLOCK_AND_REVIEW");
		expect(result.emails.length).toBeGreaterThan(0);
	});

	test("blocks messages with social handles", () => {
		const result = scanMessageForContacts("Find me on facebook.com/john.doe");
		expect(result.outcome).toBe("BLOCK_AND_REVIEW");
		expect(result.socialHandles.length).toBeGreaterThan(0);
	});

	test("blocks messages with @handles", () => {
		const result = scanMessageForContacts("My handle is @johnbarber");
		expect(result.outcome).toBe("BLOCK_AND_REVIEW");
		expect(result.socialHandles.length).toBeGreaterThan(0);
	});
});

describe("Contact scan — REDACT_AND_DELIVER", () => {
	test("redacts URLs", () => {
		const result = scanMessageForContacts(
			"Check my portfolio at https://example.com",
		);
		expect(result.outcome).toBe("REDACT_AND_DELIVER");
		expect(result.urls.length).toBeGreaterThan(0);
	});
});

describe("redactContent", () => {
	test("redacts phone numbers", () => {
		const scan = scanMessageForContacts("Call 01712345678 now");
		const redacted = redactContent("Call 01712345678 now", scan);
		expect(redacted).toBe("Call [PHONE REDACTED] now");
	});

	test("redacts emails", () => {
		const scan = scanMessageForContacts("Email test@example.com");
		const redacted = redactContent("Email test@example.com", scan);
		expect(redacted).toBe("Email [EMAIL REDACTED]");
	});
});
