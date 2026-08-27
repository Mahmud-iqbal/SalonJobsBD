import { createLogger } from "@server/observability/logger";
import sharp from "sharp";

const log = createLogger({ module: "media:image" });

export interface ImageVariants {
	thumbnail: Buffer;
	medium: Buffer;
	full: Buffer;
	metadata: {
		width: number;
		height: number;
		format: string;
	};
}

const VARIANT_SIZES = {
	thumbnail: { width: 150, height: 150, fit: "cover" as const },
	medium: { width: 600, height: 600, fit: "inside" as const },
	full: { width: 1920, height: 1920, fit: "inside" as const },
};

export async function processImage(input: Buffer): Promise<ImageVariants> {
	const metadata = await sharp(input).metadata();

	const [thumbnail, medium, full] = await Promise.all([
		sharp(input)
			.resize(VARIANT_SIZES.thumbnail)
			.webp({ quality: 80 })
			.toBuffer(),
		sharp(input).resize(VARIANT_SIZES.medium).webp({ quality: 82 }).toBuffer(),
		sharp(input).resize(VARIANT_SIZES.full).webp({ quality: 85 }).toBuffer(),
	]);

	log.info("image processed", {
		originalWidth: metadata.width,
		originalHeight: metadata.height,
		thumbnailSize: thumbnail.length,
		mediumSize: medium.length,
		fullSize: full.length,
	});

	return {
		thumbnail,
		medium,
		full,
		metadata: {
			width: metadata.width ?? 0,
			height: metadata.height ?? 0,
			format: metadata.format ?? "webp",
		},
	};
}

export async function getImageMetadata(
	input: Buffer,
): Promise<{ width: number; height: number; format: string }> {
	const metadata = await sharp(input).metadata();
	return {
		width: metadata.width ?? 0,
		height: metadata.height ?? 0,
		format: metadata.format ?? "unknown",
	};
}

export function getVariantKey(
	originalKey: string,
	variant: "thumbnail" | "medium" | "full",
): string {
	const parts = originalKey.split(".");
	parts.pop();
	const base = parts.join(".");
	return `${base}-${variant}.webp`;
}
