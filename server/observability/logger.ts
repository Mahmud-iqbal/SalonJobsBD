import { randomUUID } from "node:crypto";
import { loadEnv } from "@shared/schemas/env";

type Level = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<Level, number> = {
	debug: 10,
	info: 20,
	warn: 30,
	error: 40,
};

const SENSITIVE_KEY_PATTERN =
	/(pass(word)?|secret|token|api[_-]?key|authorization|cookie|nid|national.?id)/i;

const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const PHONE_PATTERN = /(?:\+?88)?01[3-9]\d{8}/g;

function redactString(value: string): string {
	return value
		.replace(EMAIL_PATTERN, "[redacted:email]")
		.replace(PHONE_PATTERN, "[redacted:phone]");
}

function redact(value: unknown, depth = 0): unknown {
	if (depth > 6) return "[depth-limit]";
	if (typeof value === "string") return redactString(value);
	if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
	if (value && typeof value === "object") {
		const out: Record<string, unknown> = {};
		for (const [key, item] of Object.entries(value)) {
			out[key] = SENSITIVE_KEY_PATTERN.test(key)
				? "[redacted]"
				: redact(item, depth + 1);
		}
		return out;
	}
	return value;
}

class Logger {
	private minLevel: number;

	constructor() {
		let level: Level = "info";
		try {
			level = loadEnv().LOG_LEVEL;
		} catch {
			level = "info";
		}
		this.minLevel = LEVEL_ORDER[level];
	}

	child(context: Record<string, unknown>) {
		return {
			debug: (msg: string, data?: Record<string, unknown>) =>
				this.write("debug", msg, context, data),
			info: (msg: string, data?: Record<string, unknown>) =>
				this.write("info", msg, context, data),
			warn: (msg: string, data?: Record<string, unknown>) =>
				this.write("warn", msg, context, data),
			error: (msg: string, data?: Record<string, unknown>) =>
				this.write("error", msg, context, data),
		};
	}

	debug(msg: string, data?: Record<string, unknown>) {
		this.write("debug", msg, {}, data);
	}
	info(msg: string, data?: Record<string, unknown>) {
		this.write("info", msg, {}, data);
	}
	warn(msg: string, data?: Record<string, unknown>) {
		this.write("warn", msg, {}, data);
	}
	error(msg: string, data?: Record<string, unknown>) {
		this.write("error", msg, {}, data);
	}

	private write(
		level: Level,
		msg: string,
		context: Record<string, unknown>,
		data?: Record<string, unknown>,
	) {
		if (LEVEL_ORDER[level] < this.minLevel) return;
		const entry = redact({
			time: new Date().toISOString(),
			level,
			msg,
			...context,
			...data,
		});
		const line = JSON.stringify(entry);
		if (level === "error") console.error(line);
		else if (level === "warn") console.warn(line);
		else console.log(line);
	}
}

export function createLogger(context: Record<string, unknown> = {}) {
	return logger.child(context);
}

export function newRequestId(): string {
	return randomUUID();
}

export const logger = new Logger();
