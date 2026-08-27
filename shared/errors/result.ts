export const ERROR_CODES = [
	"UNAUTHENTICATED",
	"FORBIDDEN",
	"NOT_FOUND",
	"VALIDATION_ERROR",
	"CONFLICT",
	"RATE_LIMITED",
	"PAYMENT_FAILED",
	"VERIFICATION_FAILED",
	"MODERATION_REQUIRED",
	"INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface FieldErrors {
	fieldErrors?: Record<string, string[]>;
}

export interface ResultError extends FieldErrors {
	code: ErrorCode;
	message: string;
}

export type Result<T> =
	| { ok: true; data: T; requestId: string }
	| { ok: false; error: ResultError; requestId: string };

export function ok<T>(data: T, requestId: string): Result<T> {
	return { ok: true, data, requestId };
}

export function fail(
	code: ErrorCode,
	message: string,
	requestId: string,
	fieldErrors?: Record<string, string[]>,
): Result<never> {
	return {
		ok: false,
		error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) },
		requestId,
	};
}
