import { createHash, randomBytes } from "node:crypto";

interface CsrfTokenEntry {
	hash: string;
	expiresAt: number;
}

const store = new Map<string, CsrfTokenEntry>();

const TOKEN_EXPIRY_MS = 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000;

let lastCleanup = Date.now();

function cleanup(): void {
	const now = Date.now();
	if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
	lastCleanup = now;
	for (const [key, entry] of store) {
		if (entry.expiresAt < now) {
			store.delete(key);
		}
	}
}

function hashToken(token: string): string {
	return createHash("sha256").update(token).digest("hex");
}

export function generateCsrfToken(sessionId: string): string {
	cleanup();
	const token = randomBytes(32).toString("hex");
	const hash = hashToken(token);
	store.set(sessionId, {
		hash,
		expiresAt: Date.now() + TOKEN_EXPIRY_MS,
	});
	return token;
}

export function validateCsrfToken(sessionId: string, token: string): boolean {
	cleanup();
	const entry = store.get(sessionId);
	if (!entry) return false;
	if (entry.expiresAt < Date.now()) {
		store.delete(sessionId);
		return false;
	}
	const tokenHash = hashToken(token);
	return entry.hash === tokenHash;
}
