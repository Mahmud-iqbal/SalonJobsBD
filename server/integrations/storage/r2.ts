import {
	DeleteObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createLogger } from "@server/observability/logger";
import { getEnv } from "@shared/schemas/env";
import type { StorageProvider } from "./provider";

const log = createLogger({ module: "storage:r2" });

let _client: S3Client | undefined;

function getClient(): S3Client {
	if (!_client) {
		const env = getEnv();
		if (!env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
			throw new Error("R2 credentials not configured");
		}
		_client = new S3Client({
			region: "auto",
			endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
			credentials: {
				accessKeyId: env.R2_ACCESS_KEY_ID,
				secretAccessKey: env.R2_SECRET_ACCESS_KEY,
			},
		});
	}
	return _client;
}

function getBucket(type: "public" | "private"): string {
	const env = getEnv();
	const bucket =
		type === "public" ? env.R2_BUCKET_PUBLIC : env.R2_BUCKET_PRIVATE;
	if (!bucket) {
		throw new Error(`R2 ${type} bucket not configured`);
	}
	return bucket;
}

export function createR2Storage(): StorageProvider {
	return {
		async upload({ key, body, contentType, bucket }) {
			const client = getClient();
			const command = new PutObjectCommand({
				Bucket: bucket,
				Key: key,
				Body: body,
				ContentType: contentType,
			});

			const response = await client.send(command);
			const checksum = response.ChecksumSHA256 ?? "";

			log.info("uploaded", { key, bucket, size: contentType.length });

			return {
				objectKey: key,
				bucket,
				size: 0,
				checksum,
			};
		},

		async getSignedUrl({ key, bucket, expiresIn = 3600 }) {
			const client = getClient();
			const command = new GetObjectCommand({
				Bucket: bucket,
				Key: key,
			});

			const url = await getSignedUrl(client, command, { expiresIn });
			const expiresAt = new Date(Date.now() + expiresIn * 1000);

			return { url, expiresAt };
		},

		async delete({ key, bucket }) {
			const client = getClient();
			const command = new DeleteObjectCommand({
				Bucket: bucket,
				Key: key,
			});
			await client.send(command);
			log.info("deleted", { key, bucket });
		},

		async head({ key, bucket }) {
			const client = getClient();
			const command = new HeadObjectCommand({
				Bucket: bucket,
				Key: key,
			});
			const response = await client.send(command);
			return {
				size: response.ContentLength ?? 0,
				contentType: response.ContentType ?? "application/octet-stream",
				checksum: response.ETag ?? "",
			};
		},
	};
}

export function getPublicBucket(): string {
	return getBucket("public");
}

export function getPrivateBucket(): string {
	return getBucket("private");
}
