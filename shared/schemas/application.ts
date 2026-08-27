import { z } from "zod";

// ─── Application state machine ───────────────────────────────────────

const VALID_APP_TRANSITIONS: Record<string, readonly string[]> = {
	SUBMITTED: ["REVIEWING", "SHORTLISTED", "REJECTED", "WITHDRAWN", "EXPIRED"],
	REVIEWING: ["SHORTLISTED", "INTERVIEWING", "REJECTED", "WITHDRAWN"],
	SHORTLISTED: ["INTERVIEWING", "REJECTED", "WITHDRAWN"],
	INTERVIEWING: ["OFFERED", "REJECTED", "WITHDRAWN"],
	OFFERED: ["ACCEPTED", "REJECTED", "WITHDRAWN"],
	ACCEPTED: [],
	REJECTED: [],
	WITHDRAWN: [],
	EXPIRED: [],
} as const;

export function canTransitionApplication(from: string, to: string): boolean {
	return VALID_APP_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidApplicationTransitions(
	state: string,
): readonly string[] {
	return VALID_APP_TRANSITIONS[state] ?? [];
}

export function validateApplicationTransition(
	from: string,
	to: string,
): { valid: boolean; error?: string } {
	if (!canTransitionApplication(from, to)) {
		return {
			valid: false,
			error: `Cannot transition application from ${from} to ${to}. Valid: ${getValidApplicationTransitions(from).join(", ") || "none"}`,
		};
	}
	return { valid: true };
}

// ─── Application submission schema ───────────────────────────────────

export const applicationSubmitSchema = z.object({
	jobId: z.string(),
	note: z.string().max(1000).optional(),
});
