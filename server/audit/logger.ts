import { getPrisma } from "@server/db/prisma";
import { createLogger } from "@server/observability/logger";
import type { UserRole } from "@shared/constants/status";

const log = createLogger({ module: "audit" });

export interface AuditEvent {
	actorId: string;
	actorRole: UserRole;
	action: string;
	resourceType: string;
	resourceId?: string;
	oldState?: Record<string, unknown>;
	newState?: Record<string, unknown>;
	reason?: string;
	ipAddress?: string;
	requestId?: string;
}

export async function recordAudit(event: AuditEvent): Promise<void> {
	try {
		const prisma = await getPrisma();
		await prisma.auditLog.create({
			data: {
				actorId: event.actorId,
				actorRole: event.actorRole,
				action: event.action,
				resourceType: event.resourceType,
				resourceId: event.resourceId,
				oldState: event.oldState ? (event.oldState as never) : undefined,
				newState: event.newState ? (event.newState as never) : undefined,
				reason: event.reason,
				ipAddress: event.ipAddress,
				requestId: event.requestId,
			},
		});
		log.info("audit recorded", {
			action: event.action,
			resource: event.resourceType,
			actor: event.actorId,
		});
	} catch (err) {
		log.error("failed to record audit", {
			action: event.action,
			error: String(err),
		});
	}
}

export function auditAction(action: string): string {
	return action;
}

export const AUDIT_ACTIONS = {
	ROLE_ASSIGNED: "role.assigned",
	ROLE_CHANGED: "role.changed",
	USER_CREATED: "user.created",
	USER_UPDATED: "user.updated",
	CONSENT_CAPTURED: "consent.captured",
	PROFILE_UPDATED: "profile.updated",
	JOB_CREATED: "job.created",
	JOB_STATUS_CHANGED: "job.status_changed",
	JOB_UPDATED: "job.updated",
	APPLICATION_SUBMITTED: "application.submitted",
	APPLICATION_STATUS_CHANGED: "application.status_changed",
	APPLICATION_WITHDRAWN: "application.withdrawn",
	VERIFICATION_REQUESTED: "verification.requested",
	VERIFICATION_APPROVED: "verification.approved",
	VERIFICATION_REJECTED: "verification.rejected",
	DISPUTE_CREATED: "dispute.created",
	DISPUTE_STATUS_CHANGED: "dispute.status_changed",
	DISPUTE_DISMISSED: "dispute.dismissed",
	MESSAGE_SENT: "message.sent",
	MODERATION_REVIEWED: "moderation.reviewed",
	PAYMENT_CREATED: "payment.created",
	PAYMENT_SUCCEEDED: "payment.succeeded",
	PAYMENT_FAILED: "payment.failed",
	PLACEMENT_CREATED: "placement.created",
} as const;
