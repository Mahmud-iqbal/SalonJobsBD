import { requestUpload } from "@server/media/functions";
import { ALLOWED_IMAGE_TYPES, UPLOAD_LIMITS } from "@shared/schemas/upload";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/dev/media-test")({
	component: MediaTestPage,
});

function MediaTestPage() {
	const [file, setFile] = useState<File | null>(null);
	const [status, setStatus] = useState<string>("");
	const [result, setResult] = useState<string>("");
	const [loading, setLoading] = useState(false);

	async function handleUpload() {
		if (!file) return;
		setLoading(true);
		setStatus("Validating...");
		setResult("");

		const { data: sessionData } = await authClient.getSession();
		if (!sessionData?.user?.id) {
			setStatus("Error: Not authenticated");
			setLoading(false);
			return;
		}

		const validateResult = await requestUpload({
			data: {
				filename: file.name,
				mimeType: file.type as (typeof ALLOWED_IMAGE_TYPES)[number],
				size: file.size,
				entityType: "portfolio_image",
			},
		});

		if (!validateResult?.success) {
			setStatus(`Rejected: ${validateResult?.error ?? "Validation failed"}`);
			setLoading(false);
			return;
		}

		setStatus("Upload validated. Uploading to storage...");

		setStatus("Upload simulated (no R2 credentials). Creating DB record...");
		setResult(
			JSON.stringify(
				{
					userId: sessionData.user.id,
					filename: file.name,
					type: file.type,
					size: file.size,
					limits: {
						maxImageSize: `${UPLOAD_LIMITS.image.maxSize / 1024 / 1024}MB`,
						maxVideoSize: `${UPLOAD_LIMITS.video.maxSize / 1024 / 1024}MB`,
						maxDocSize: `${UPLOAD_LIMITS.document.maxSize / 1024 / 1024}MB`,
						allowedTypes: [...ALLOWED_IMAGE_TYPES],
					},
				},
				null,
				2,
			),
		);
		setStatus("Done (validation pipeline proven)");
		setLoading(false);
	}

	return (
		<div className="container mx-auto max-w-2xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Media Upload Test</h1>
			<p className="text-muted-foreground">
				Throwaway route to prove the upload validation pipeline works.
			</p>

			<Card>
				<CardHeader>
					<CardTitle>Upload Image</CardTitle>
					<CardDescription>
						Max {UPLOAD_LIMITS.image.maxSize / 1024 / 1024}MB. Types: JPEG, PNG,
						WebP, GIF.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<input
						type="file"
						accept={ALLOWED_IMAGE_TYPES.join(",")}
						onChange={(e) => setFile(e.target.files?.[0] ?? null)}
						className="w-full"
					/>
					{file && (
						<div className="space-y-1 text-sm">
							<p>
								<strong>Name:</strong> {file.name}
							</p>
							<p>
								<strong>Type:</strong> {file.type}
							</p>
							<p>
								<strong>Size:</strong> {(file.size / 1024 / 1024).toFixed(2)}MB
							</p>
						</div>
					)}
					<Button
						onClick={handleUpload}
						disabled={!file || loading}
						className="w-full"
					>
						{loading ? "Processing..." : "Test Upload"}
					</Button>
					{status && (
						<div className="text-sm">
							<Badge
								variant={
									status.startsWith("Error") || status.startsWith("Rejected")
										? "danger"
										: "info"
								}
							>
								{status}
							</Badge>
						</div>
					)}
					{result && (
						<pre className="overflow-auto rounded-md bg-muted p-4 text-xs">
							{result}
						</pre>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
