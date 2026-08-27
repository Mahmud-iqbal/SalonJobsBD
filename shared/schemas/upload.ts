import { z } from "zod/v4";

export const ALLOWED_IMAGE_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"image/gif",
] as const;

export const ALLOWED_VIDEO_TYPES = [
	"video/mp4",
	"video/webm",
	"video/quicktime",
] as const;

export const ALLOWED_DOCUMENT_TYPES = [
	"application/pdf",
	"image/jpeg",
	"image/png",
] as const;

export const ALL_ALLOWED_TYPES = [
	...ALLOWED_IMAGE_TYPES,
	...ALLOWED_VIDEO_TYPES,
	...ALLOWED_DOCUMENT_TYPES,
] as const;

export const UPLOAD_LIMITS = {
	image: {
		maxSize: 5 * 1024 * 1024,
		maxWidth: 4096,
		maxHeight: 4096,
	},
	video: {
		maxSize: 100 * 1024 * 1024,
		maxDuration: 300,
	},
	document: {
		maxSize: 10 * 1024 * 1024,
	},
	portfolio: {
		maxImages: 20,
		maxVideos: 5,
	},
} as const;

export const uploadRequestSchema = z.object({
	filename: z.string().min(1).max(255),
	mimeType: z.enum(ALL_ALLOWED_TYPES),
	size: z.number().int().positive(),
	entityType: z.enum([
		"profile_photo",
		"portfolio_image",
		"portfolio_video",
		"document",
	]),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;

export function validateUploadSize(
	mimeType: string,
	size: number,
): { valid: boolean; error?: string } {
	if (
		ALLOWED_IMAGE_TYPES.includes(
			mimeType as (typeof ALLOWED_IMAGE_TYPES)[number],
		)
	) {
		if (size > UPLOAD_LIMITS.image.maxSize) {
			return {
				valid: false,
				error: `Image too large. Maximum size is ${UPLOAD_LIMITS.image.maxSize / 1024 / 1024}MB.`,
			};
		}
	}

	if (
		ALLOWED_VIDEO_TYPES.includes(
			mimeType as (typeof ALLOWED_VIDEO_TYPES)[number],
		)
	) {
		if (size > UPLOAD_LIMITS.video.maxSize) {
			return {
				valid: false,
				error: `Video too large. Maximum size is ${UPLOAD_LIMITS.video.maxSize / 1024 / 1024}MB.`,
			};
		}
	}

	if (
		ALLOWED_DOCUMENT_TYPES.includes(
			mimeType as (typeof ALLOWED_DOCUMENT_TYPES)[number],
		)
	) {
		if (size > UPLOAD_LIMITS.document.maxSize) {
			return {
				valid: false,
				error: `Document too large. Maximum size is ${UPLOAD_LIMITS.document.maxSize / 1024 / 1024}MB.`,
			};
		}
	}

	return { valid: true };
}

export function isImageType(mimeType: string): boolean {
	return ALLOWED_IMAGE_TYPES.includes(
		mimeType as (typeof ALLOWED_IMAGE_TYPES)[number],
	);
}

export function isVideoType(mimeType: string): boolean {
	return ALLOWED_VIDEO_TYPES.includes(
		mimeType as (typeof ALLOWED_VIDEO_TYPES)[number],
	);
}

export function isDocumentType(mimeType: string): boolean {
	return ALLOWED_DOCUMENT_TYPES.includes(
		mimeType as (typeof ALLOWED_DOCUMENT_TYPES)[number],
	);
}

export function generateObjectKey(
	userId: string,
	entityType: string,
	filename: string,
): string {
	const ext = filename.split(".").pop() ?? "bin";
	const timestamp = Date.now();
	const random = Math.random().toString(36).slice(2, 10);
	return `${entityType}/${userId}/${timestamp}-${random}.${ext}`;
}
