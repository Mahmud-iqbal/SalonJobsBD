export const JOB_STATUSES = [
	"DRAFT",
	"PUBLISHED",
	"PAUSED",
	"FILLED",
	"CLOSED",
	"CANCELLED",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const APPLICATION_STATUSES = [
	"SUBMITTED",
	"REVIEWING",
	"SHORTLISTED",
	"INTERVIEWING",
	"OFFERED",
	"ACCEPTED",
	"REJECTED",
	"WITHDRAWN",
	"EXPIRED",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const VERIFICATION_STATUSES = [
	"NOT_STARTED",
	"PENDING",
	"VERIFIED",
	"FAILED",
	"EXPIRED",
	"REVOKED",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const BACKGROUND_CHECK_STATUSES = [
	"NOT_STARTED",
	"PENDING",
	"IN_REVIEW",
	"CLEARED",
	"NEEDS_INFO",
	"FAILED",
	"EXPIRED",
	"REVOKED",
	"CANCELLED",
] as const;
export type BackgroundCheckStatus = (typeof BACKGROUND_CHECK_STATUSES)[number];

export const NOTIFICATION_TYPES = [
	"APPLICATION_RECEIVED",
	"APPLICATION_STATUS_CHANGED",
	"JOB_PUBLISHED",
	"JOB_STATUS_CHANGED",
	"MESSAGE_RECEIVED",
	"VERIFICATION_COMPLETED",
	"BACKGROUND_CHECK_COMPLETED",
	"PROFILE_REMINDER",
	"SYSTEM_ANNOUNCEMENT",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const SKILL_TIERS = ["BASIC", "INTERMEDIATE", "EXPERT"] as const;
export type SkillTier = (typeof SKILL_TIERS)[number];

export const DISPUTE_STATUSES = [
	"OPEN",
	"IN_REVIEW",
	"RESOLVED",
	"DISMISSED",
	"ESCALATED",
] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export const TRANSACTION_TYPES = [
	"JOB_POSTING",
	"VERIFICATION",
	"BACKGROUND_CHECK",
	"PLACEMENT_COMMISSION",
	"TRAINING",
	"PROMOTION",
] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_STATUSES = [
	"PENDING",
	"PROCESSING",
	"SUCCESS",
	"FAILED",
	"REFUNDED",
	"CHARGEBACK",
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const INVOICE_STATUSES = [
	"DRAFT",
	"ISSUED",
	"PAID",
	"OVERDUE",
	"CANCELLED",
] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const SUBSCRIPTION_PLANS = [
	"FREE",
	"LITE",
	"STANDARD",
	"PRO",
	"PREMIUM",
] as const;
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];

export const SUBSCRIPTION_STATUSES = [
	"ACTIVE",
	"PAST_DUE",
	"CANCELLED",
	"TRIALING",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const PLACEMENT_STATUSES = [
	"PENDING_PAYMENT",
	"PAID",
	"RELEASED",
	"REFUNDED",
] as const;
export type PlacementStatus = (typeof PLACEMENT_STATUSES)[number];

export const USER_ROLES = [
	"PROFESSIONAL",
	"RECRUITER",
	"MODERATOR",
	"ADMIN",
	"SUPER_ADMIN",
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_STATUS_COLORS: Record<
	string,
	"success" | "warning" | "danger" | "info"
> = {
	DRAFT: "info",
	PUBLISHED: "success",
	PAUSED: "warning",
	FILLED: "success",
	CLOSED: "info",
	CANCELLED: "danger",
	SUBMITTED: "info",
	REVIEWING: "info",
	SHORTLISTED: "success",
	INTERVIEWING: "success",
	OFFERED: "success",
	ACCEPTED: "success",
	REJECTED: "danger",
	WITHDRAWN: "warning",
	EXPIRED: "warning",
	NOT_STARTED: "info",
	PENDING: "warning",
	VERIFIED: "success",
	FAILED: "danger",
	REVOKED: "danger",
	BASIC: "info",
	INTERMEDIATE: "success",
	EXPERT: "success",
	OPEN: "info",
	IN_REVIEW: "warning",
	RESOLVED: "success",
	DISMISSED: "danger",
	ESCALATED: "danger",
	CREATED: "info",
	SUCCEEDED: "success",
	REFUNDED: "warning",
	PROCESSING: "warning",
	SUCCESS: "success",
	CHARGEBACK: "danger",
	ISSUED: "info",
	OVERDUE: "warning",
	PAID: "success",
	PAST_DUE: "warning",
	TRIALING: "info",
	PENDING_PAYMENT: "warning",
	RELEASED: "success",
};

export const BUSINESS_TYPES = [
	"SALON",
	"BARBERSHOP",
	"STAFFING_AGENCY",
	"FREELANCE_RECRUITER",
	"OTHER",
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
	SALON: "Salon",
	BARBERSHOP: "Barbershop",
	STAFFING_AGENCY: "Staffing Agency",
	FREELANCE_RECRUITER: "Freelance Recruiter",
	OTHER: "Other",
};

export const VACANCY_STATUSES = [
	"NOT_HIRING",
	"ACTIVELY_HIRING",
	"OPEN_TO_CANDIDATES",
	"HIRING_PAUSED",
] as const;
export type VacancyStatusConst = (typeof VACANCY_STATUSES)[number];

export const VACANCY_STATUS_LABELS: Record<VacancyStatusConst, string> = {
	NOT_HIRING: "Not Hiring",
	ACTIVELY_HIRING: "Actively Hiring",
	OPEN_TO_CANDIDATES: "Open to Candidates",
	HIRING_PAUSED: "Hiring Paused",
};
