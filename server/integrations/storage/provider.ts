export interface UploadResult {
	objectKey: string;
	bucket: string;
	size: number;
	checksum: string;
}

export interface SignedUrlResult {
	url: string;
	expiresAt: Date;
}

export interface StorageProvider {
	upload(params: {
		key: string;
		body: ReadableStream | Buffer;
		contentType: string;
		bucket: string;
		checksum?: string;
	}): Promise<UploadResult>;

	getSignedUrl(params: {
		key: string;
		bucket: string;
		expiresIn?: number;
	}): Promise<SignedUrlResult>;

	delete(params: { key: string; bucket: string }): Promise<void>;

	head(params: {
		key: string;
		bucket: string;
	}): Promise<{ size: number; contentType: string; checksum: string }>;
}
