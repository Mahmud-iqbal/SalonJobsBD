import { describe, expect, test } from "bun:test";
import { createLogger } from "@server/observability/logger";

function captureConsoleLogs(fn: () => void): string[] {
	const lines: string[] = [];
	const original = {
		log: console.log,
		warn: console.warn,
		error: console.error,
	};
	const capture = (...args: unknown[]) => {
		lines.push(String(args[0]));
	};
	console.log = capture;
	console.warn = capture;
	console.error = capture;
	try {
		fn();
	} finally {
		console.log = original.log;
		console.warn = original.warn;
		console.error = original.error;
	}
	return lines;
}

describe("structured logger redaction", () => {
	test("redacts email and phone substrings in strings", () => {
		const log = createLogger();
		const lines = captureConsoleLogs(() => {
			log.info("user message", {
				text: "call me at 01712345678 or mail@example.com",
			});
		});
		expect(lines).toHaveLength(1);
		const entry = JSON.parse(lines[0]);
		expect(entry.text).toBe("call me at [redacted:phone] or [redacted:email]");
		expect(entry.level).toBe("info");
		expect(typeof entry.time).toBe("string");
	});

	test("redacts sensitive object keys entirely", () => {
		const log = createLogger({ requestId: "req-9" });
		const lines = captureConsoleLogs(() => {
			log.info("login", {
				password: "hunter2",
				apiToken: "xyz",
				username: "hasan",
			});
		});
		const entry = JSON.parse(lines[0]);
		expect(entry.password).toBe("[redacted]");
		expect(entry.apiToken).toBe("[redacted]");
		expect(entry.username).toBe("hasan");
		expect(entry.requestId).toBe("req-9");
	});

	test("child logger context survives serialization", () => {
		const log = createLogger({ component: "test" });
		const lines = captureConsoleLogs(() => {
			log.warn("hello");
		});
		const entry = JSON.parse(lines[0]);
		expect(entry.component).toBe("test");
		expect(entry.msg).toBe("hello");
	});
});
