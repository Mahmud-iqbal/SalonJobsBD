import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/auth/reset-password")({
	validateSearch: (search: Record<string, unknown>) => ({
		token: (search.token as string) || "",
	}),
	component: ResetPasswordPage,
});

function ResetPasswordPage() {
	const { token } = Route.useSearch();
	const navigate = useNavigate();
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	if (!token) {
		return (
			<div className="flex min-h-svh items-center justify-center p-4">
				<Card className="w-full max-w-md">
					<CardContent className="pt-6 text-center text-sm text-muted-foreground">
						Invalid or missing reset token.{" "}
						<Link
							to="/auth/forgot-password"
							className="text-primary hover:underline"
						>
							Request a new link
						</Link>
					</CardContent>
				</Card>
			</div>
		);
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError("");
		setLoading(true);

		const { error: resetError } = await authClient.resetPassword({
			newPassword: password,
			token,
		});

		setLoading(false);

		if (resetError) {
			setError(
				resetError.message ||
					"Could not reset password. The link may have expired.",
			);
			return;
		}

		navigate({ to: "/auth/sign-in" });
	}

	return (
		<div className="flex min-h-svh items-center justify-center p-4">
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-xl">Set new password</CardTitle>
					<CardDescription>
						Choose a strong password for your account.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-4">
						{error && (
							<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
								{error}
							</div>
						)}
						<div className="space-y-1.5">
							<Label htmlFor="password">New Password</Label>
							<Input
								id="password"
								type="password"
								minLength={8}
								placeholder="At least 8 characters"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
							/>
						</div>
						<Button type="submit" className="w-full" disabled={loading}>
							{loading ? "Resetting..." : "Reset password"}
						</Button>
					</form>
				</CardContent>
				<CardFooter className="justify-center">
					<p className="text-sm text-muted-foreground">
						Remember your password?{" "}
						<Link to="/auth/sign-in" className="text-primary hover:underline">
							Sign in
						</Link>
					</p>
				</CardFooter>
			</Card>
		</div>
	);
}
