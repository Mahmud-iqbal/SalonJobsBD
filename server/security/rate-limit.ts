interface RateLimitEntry {
	count: number;
	windowStart: number;
}

const store = new Map<string, RateLimitEntry>();

export interface RateLimitResult {
	allowed: boolean;
	remaining: number;
	resetAt: number;
}

export function rateLimit(
	key: string,
	limit: number,
	windowMs: number,
): RateLimitResult {
	const now = Date.now();
	const entry = store.get(key);

	if (!entry || now - entry.windowStart >= windowMs) {
		store.set(key, { count: 1, windowStart: now });
		return {
			allowed: true,
			remaining: limit - 1,
			resetAt: now + windowMs,
		};
	}

	entry.count += 1;
	const allowed = entry.count <= limit;
	const remaining = Math.max(0, limit - entry.count);

	return {
		allowed,
		remaining,
		resetAt: entry.windowStart + windowMs,
	};
}

export function resetRateLimit(key: string): void {
	store.delete(key);
}

export function clearAllRateLimits(): void {
	store.clear();
}
