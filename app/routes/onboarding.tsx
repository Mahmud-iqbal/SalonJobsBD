import { assignUserRole } from "@server/user/functions";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/onboarding")({
	component: OnboardingPage,
});

const ROLES = [
	{
		value: "PROFESSIONAL",
		title: "Professional",
		description: "Barber or beautician looking for work opportunities",
		icon: "✂️",
	},
	{
		value: "RECRUITER",
		title: "Recruiter",
		description: "Salon, barbershop, or agency hiring talent",
		icon: "💼",
	},
] as const;

function OnboardingPage() {
	const navigate = useNavigate();
	const [selected, setSelected] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleContinue() {
		if (!selected) return;
		setLoading(true);
		setError("");

		const { data: sessionData } = await authClient.getSession();

		if (!sessionData?.user?.id) {
			setError("Session expired. Please sign in again.");
			setLoading(false);
			return;
		}

		await assignUserRole({
			data: {
				userId: sessionData.user.id,
				role: selected as "PROFESSIONAL" | "RECRUITER",
			},
		});

		setLoading(false);

		if (selected === "PROFESSIONAL") {
			navigate({ to: "/onboarding/professional" });
		} else {
			navigate({ to: "/onboarding/recruiter" });
		}
	}

	return (
		<div className="flex min-h-svh items-center justify-center p-4">
			<Card className="w-full max-w-lg">
				<CardHeader className="text-center">
					<CardTitle className="text-xl">Welcome to SalonJobsBD</CardTitle>
					<CardDescription>
						Choose your account type to get started.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{error && (
						<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
							{error}
						</div>
					)}
					<div className="grid gap-3">
						{ROLES.map((role) => (
							<button
								key={role.value}
								type="button"
								onClick={() => setSelected(role.value)}
								className={`flex items-start gap-4 rounded-lg border p-4 text-left transition-colors ${
									selected === role.value
										? "border-primary bg-primary/5"
										: "hover:bg-muted"
								}`}
							>
								<span className="text-2xl">{role.icon}</span>
								<div>
									<p className="font-medium">{role.title}</p>
									<p className="text-sm text-muted-foreground">
										{role.description}
									</p>
								</div>
							</button>
						))}
					</div>
					<Button
						className="w-full"
						disabled={!selected || loading}
						onClick={handleContinue}
					>
						{loading ? "Setting up..." : "Continue"}
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
