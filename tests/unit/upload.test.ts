import { describe, expect, test } from "bun:test";
import {
	ALL_ALLOWED_TYPES,
	ALLOWED_IMAGE_TYPES,
	ALLOWED_VIDEO_TYPES,
	generateObjectKey,
	isDocumentType,
	isImageType,
	isVideoType,
	UPLOAD_LIMITS,
	validateUploadSize,
} from "@shared/schemas/upload";

describe("Upload validation", () => {
	test("valid image within size limit passes", () => {
		const result = validateUploadSize("image/jpeg", 1024 * 1024);
		expect(result.valid).toBe(true);
	});

	test("image exceeding 5MB is rejected", () => {
		const result = validateUploadSize("image/jpeg", 6 * 1024 * 1024);
		expect(result.valid).toBe(false);
		if (!result.valid) {
			expect(result.error).toContain("Image too large");
		}
	});

	test("video within 100MB limit passes", () => {
		const result = validateUploadSize("video/mp4", 50 * 1024 * 1024);
		expect(result.valid).toBe(true);
	});

	test("video exceeding 100MB is rejected", () => {
		const result = validateUploadSize("video/mp4", 101 * 1024 * 1024);
		expect(result.valid).toBe(false);
		if (!result.valid) {
			expect(result.error).toContain("Video too large");
		}
	});

	test("document within 10MB passes", () => {
		const result = validateUploadSize("application/pdf", 5 * 1024 * 1024);
		expect(result.valid).toBe(true);
	});

	test("document exceeding 10MB is rejected", () => {
		const result = validateUploadSize("application/pdf", 11 * 1024 * 1024);
		expect(result.valid).toBe(false);
		if (!result.valid) {
			expect(result.error).toContain("Document too large");
		}
	});

	test("unknown type is not blocked by size check (handled upstream)", () => {
		const result = validateUploadSize("text/html", 1000);
		expect(result.valid).toBe(true);
	});
});

describe("Type detection", () => {
	test("isImageType identifies image MIME types", () => {
		expect(isImageType("image/jpeg")).toBe(true);
		expect(isImageType("image/png")).toBe(true);
		expect(isImageType("image/webp")).toBe(true);
		expect(isImageType("image/gif")).toBe(true);
		expect(isImageType("video/mp4")).toBe(false);
	});

	test("isVideoType identifies video MIME types", () => {
		expect(isVideoType("video/mp4")).toBe(true);
		expect(isVideoType("video/webm")).toBe(true);
		expect(isVideoType("video/quicktime")).toBe(true);
		expect(isVideoType("image/jpeg")).toBe(false);
	});

	test("isDocumentType identifies document MIME types", () => {
		expect(isDocumentType("application/pdf")).toBe(true);
		expect(isDocumentType("image/jpeg")).toBe(true);
		expect(isDocumentType("video/mp4")).toBe(false);
	});
});

describe("Object key generation", () => {
	test("generates key with userId, entityType, timestamp, and extension", () => {
		const key = generateObjectKey("user-123", "portfolio_image", "photo.jpg");
		expect(key).toMatch(/^portfolio_image\/user-123\/\d+-[a-z0-9]+\.jpg$/);
	});

	test("handles filenames with multiple dots", () => {
		const key = generateObjectKey("user-1", "profile_photo", "my.photo.v2.png");
		expect(key).toMatch(/^profile_photo\/user-1\/\d+-[a-z0-9]+\.png$/);
	});

	test("uses full filename as extension when no dot present", () => {
		const key = generateObjectKey("user-1", "document", "noext");
		expect(key).toMatch(/^document\/user-1\/\d+-[a-z0-9]+\.noext$/);
	});
});

describe("Upload limits constants", () => {
	test("image max size is 5MB", () => {
		expect(UPLOAD_LIMITS.image.maxSize).toBe(5 * 1024 * 1024);
	});

	test("video max size is 100MB", () => {
		expect(UPLOAD_LIMITS.video.maxSize).toBe(100 * 1024 * 1024);
	});

	test("document max size is 10MB", () => {
		expect(UPLOAD_LIMITS.document.maxSize).toBe(10 * 1024 * 1024);
	});

	test("portfolio allows 20 images and 5 videos", () => {
		expect(UPLOAD_LIMITS.portfolio.maxImages).toBe(20);
		expect(UPLOAD_LIMITS.portfolio.maxVideos).toBe(5);
	});

	test("allowed types lists are non-empty", () => {
		expect(ALLOWED_IMAGE_TYPES.length).toBeGreaterThan(0);
		expect(ALLOWED_VIDEO_TYPES.length).toBeGreaterThan(0);
		expect(ALL_ALLOWED_TYPES.length).toBeGreaterThan(0);
	});
});
