import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/auth/verify-email")({
	validateSearch: (search: Record<string, unknown>) => ({
		error: (search.error as string) || "",
	}),
	component: VerifyEmailPage,
});

function VerifyEmailPage() {
	const { error: queryError } = Route.useSearch();
	const navigate = useNavigate();
	const [status, setStatus] = useState<"loading" | "success" | "error">(
		queryError ? "error" : "loading",
	);

	useEffect(() => {
		if (!queryError) {
			// Better Auth redirects here with a valid token already processed
			// If no error query param, verification succeeded
			setStatus("success");
			const timer = setTimeout(() => navigate({ to: "/dashboard" }), 3000);
			return () => clearTimeout(timer);
		}
	}, [queryError, navigate]);

	return (
		<div className="flex min-h-svh items-center justify-center p-4">
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle className="text-xl">Email Verification</CardTitle>
				</CardHeader>
				<CardContent>
					{status === "success" && (
						<div className="rounded-md bg-success/10 p-4 text-center text-sm text-success">
							Email verified successfully! Redirecting to dashboard...
						</div>
					)}
					{status === "error" && (
						<div className="rounded-md bg-danger/10 p-4 text-center text-sm text-danger">
							Verification failed: {queryError || "Invalid or expired token."}
						</div>
					)}
					{status === "loading" && (
						<p className="text-center text-sm text-muted-foreground">
							Verifying your email...
						</p>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
