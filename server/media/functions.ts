import { AUDIT_ACTIONS, recordAudit } from "@server/audit/logger";
import { getPrisma } from "@server/db/prisma";
import {
	createR2Storage,
	getPrivateBucket,
} from "@server/integrations/storage/r2";
import { getVariantKey, processImage } from "@server/media/image";
import { createLogger } from "@server/observability/logger";
import {
	ALLOWED_VIDEO_TYPES,
	generateObjectKey,
	isImageType,
	uploadRequestSchema,
	validateUploadSize,
} from "@shared/schemas/upload";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod/v4";

const log = createLogger({ module: "media" });

export const requestUpload = createServerFn({ method: "POST" })
	.validator(uploadRequestSchema)
	.handler(async ({ data }) => {
		const sizeCheck = validateUploadSize(data.mimeType, data.size);
		if (!sizeCheck.valid) {
			return { success: false as const, error: sizeCheck.error };
		}

		return { success: true as const, upload: data };
	});

export const completeImageUpload = createServerFn({ method: "POST" })
	.validator(
		z.object({
			userId: z.string(),
			role: z.string(),
			objectKey: z.string(),
			bucket: z.string(),
			mimeType: z.string(),
			size: z.number(),
			checksum: z.string(),
			entityType: z.string(),
			requestId: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();
		const storage = createR2Storage();

		if (!isImageType(data.mimeType)) {
			return { success: false as const, error: "Not an image type." };
		}

		const { url } = await storage.getSignedUrl({
			key: data.objectKey,
			bucket: data.bucket,
			expiresIn: 300,
		});

		const response = await fetch(url);
		if (!response.ok) {
			return {
				success: false as const,
				error: "Failed to retrieve uploaded image.",
			};
		}

		const arrayBuffer = await response.arrayBuffer();
		const buffer = Buffer.from(arrayBuffer);

		const variants = await processImage(buffer);

		const variantKeys: Record<string, string> = {};
		for (const [name, buf] of Object.entries({
			thumbnail: variants.thumbnail,
			medium: variants.medium,
			full: variants.full,
		})) {
			const key = getVariantKey(
				data.objectKey,
				name as "thumbnail" | "medium" | "full",
			);
			await storage.upload({
				key,
				body: buf,
				contentType: "image/webp",
				bucket: data.bucket,
			});
			variantKeys[name] = key;
		}

		const asset = await prisma.mediaAsset.create({
			data: {
				ownerId: data.userId,
				objectKey: data.objectKey,
				bucket: data.bucket,
				mediaType: "IMAGE",
				mimeType: data.mimeType,
				size: data.size,
				checksum: data.checksum,
				width: variants.metadata.width,
				height: variants.metadata.height,
				variants: variantKeys,
				processingStatus: "COMPLETED",
				visibility: data.entityType === "profile_photo" ? "PUBLIC" : "PRIVATE",
			},
		});

		await recordAudit({
			actorId: data.userId,
			actorRole: data.role as never,
			action: AUDIT_ACTIONS.PROFILE_UPDATED,
			resourceType: "media_asset",
			resourceId: asset.id,
			newState: {
				mediaType: "IMAGE",
				entityType: data.entityType,
				width: variants.metadata.width,
				height: variants.metadata.height,
			},
			requestId: data.requestId,
		});

		log.info("image upload complete", {
			assetId: asset.id,
			userId: data.userId,
			entityType: data.entityType,
		});

		return {
			success: true as const,
			asset: {
				id: asset.id,
				objectKey: asset.objectKey,
				width: asset.width,
				height: asset.height,
				processingStatus: asset.processingStatus,
				visibility: asset.visibility,
			},
		};
	});

export const createVideoUploadUrl = createServerFn({ method: "POST" })
	.validator(
		z.object({
			userId: z.string(),
			filename: z.string(),
			mimeType: z.enum(ALLOWED_VIDEO_TYPES as unknown as [string, ...string[]]),
			size: z.number(),
			entityType: z.enum(["portfolio_video"]),
		}),
	)
	.handler(async ({ data }) => {
		const sizeCheck = validateUploadSize(data.mimeType, data.size);
		if (!sizeCheck.valid) {
			return { success: false as const, error: sizeCheck.error };
		}

		const prisma = await getPrisma();
		const storage = createR2Storage();
		const bucket = getPrivateBucket();

		const objectKey = generateObjectKey(
			data.userId,
			data.entityType,
			data.filename,
		);

		const { url, expiresAt } = await storage.getSignedUrl({
			key: objectKey,
			bucket,
			expiresIn: 3600,
		});

		const asset = await prisma.mediaAsset.create({
			data: {
				ownerId: data.userId,
				objectKey,
				bucket,
				mediaType: "VIDEO",
				mimeType: data.mimeType,
				size: data.size,
				checksum: "",
				processingStatus: "PENDING",
				visibility: "PRIVATE",
			},
		});

		return {
			success: true as const,
			uploadUrl: url,
			expiresAt: expiresAt.toISOString(),
			assetId: asset.id,
			objectKey,
		};
	});

export const getAssetSignedUrl = createServerFn({ method: "GET" })
	.validator(
		z.object({
			assetId: z.string(),
			userId: z.string(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();

		const asset = await prisma.mediaAsset.findUnique({
			where: { id: data.assetId },
		});

		if (!asset || asset.deletedAt) {
			return { success: false as const, error: "Asset not found." };
		}

		if (asset.ownerId !== data.userId) {
			return { success: false as const, error: "Access denied." };
		}

		const storage = createR2Storage();
		const { url, expiresAt } = await storage.getSignedUrl({
			key: asset.objectKey,
			bucket: asset.bucket,
			expiresIn: 3600,
		});

		return {
			success: true as const,
			url,
			expiresAt: expiresAt.toISOString(),
			mediaType: asset.mediaType,
			width: asset.width,
			height: asset.height,
		};
	});

export const deleteAsset = createServerFn({ method: "POST" })
	.validator(
		z.object({
			assetId: z.string(),
			userId: z.string(),
			role: z.string(),
			requestId: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const prisma = await getPrisma();

		const asset = await prisma.mediaAsset.findUnique({
			where: { id: data.assetId },
		});

		if (!asset || asset.deletedAt) {
			return { success: false as const, error: "Asset not found." };
		}

		if (asset.ownerId !== data.userId) {
			return { success: false as const, error: "Access denied." };
		}

		await prisma.mediaAsset.update({
			where: { id: data.assetId },
			data: { deletedAt: new Date() },
		});

		await recordAudit({
			actorId: data.userId,
			actorRole: data.role as never,
			action: "media.deleted",
			resourceType: "media_asset",
			resourceId: data.assetId,
			requestId: data.requestId,
		});

		log.info("asset soft-deleted", {
			assetId: data.assetId,
			userId: data.userId,
		});

		return { success: true as const };
	});
