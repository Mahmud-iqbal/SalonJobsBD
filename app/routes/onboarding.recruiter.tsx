import { recordConsentForUser } from "@server/consent/functions";
import { updateRecruiterProfile } from "@server/user/functions";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/onboarding/recruiter")({
	component: RecruiterOnboardingPage,
});

const BUSINESS_TYPES = [
	"SALON",
	"BARBERSHOP",
	"STAFFING_AGENCY",
	"FREELANCE_RECRUITER",
	"OTHER",
] as const;

function RecruiterOnboardingPage() {
	const navigate = useNavigate();
	const [businessName, setBusinessName] = useState("");
	const [businessType, setBusinessType] = useState<string | null>(null);
	const [agreed, setAgreed] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	const ready = businessName.trim() && businessType && agreed;

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!ready) return;
		setLoading(true);
		setError("");

		const { data: sessionData } = await authClient.getSession();

		if (!sessionData?.user?.id) {
			setError("Session expired. Please sign in again.");
			setLoading(false);
			return;
		}

		const userId = sessionData.user.id;

		await updateRecruiterProfile({
			data: {
				userId,
				businessName: businessName.trim(),
				businessType: businessType as
					| "SALON"
					| "BARBERSHOP"
					| "STAFFING_AGENCY"
					| "FREELANCE_RECRUITER"
					| "OTHER",
			},
		});

		await recordConsentForUser({
			data: {
				userId,
				role: "RECRUITER",
				consents: [
					{ type: "terms", accepted: true },
					{ type: "privacy", accepted: true },
					{ type: "communication", accepted: true },
					{ type: "placement_terms", accepted: true },
				],
			},
		});

		setLoading(false);
		navigate({ to: "/dashboard" });
	}

	return (
		<div className="flex min-h-svh items-center justify-center p-4">
			<Card className="w-full max-w-lg">
				<CardHeader className="text-center">
					<CardTitle className="text-xl">Set up your business</CardTitle>
					<CardDescription>
						Tell us about your business so candidates can find you.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						{error && (
							<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
								{error}
							</div>
						)}

						<div className="space-y-1.5">
							<Label htmlFor="business-name">Business Name</Label>
							<Input
								id="business-name"
								placeholder="e.g. Style Studio BD"
								value={businessName}
								onChange={(e) => setBusinessName(e.target.value)}
								required
							/>
						</div>

						<div className="space-y-2">
							<Label className="text-base font-medium">Business Type</Label>
							<div className="grid grid-cols-2 gap-3">
								{BUSINESS_TYPES.map((type) => (
									<button
										key={type}
										type="button"
										onClick={() => setBusinessType(type)}
										className={`rounded-lg border p-3 text-center text-sm font-medium transition-colors ${
											businessType === type
												? "border-primary bg-primary/5"
												: "hover:bg-muted"
										}`}
									>
										{type === "SALON"
											? "Salon"
											: type === "BARBERSHOP"
												? "Barbershop"
												: type === "STAFFING_AGENCY"
													? "Staffing Agency"
													: type === "FREELANCE_RECRUITER"
														? "Freelance Recruiter"
														: "Other"}
									</button>
								))}
							</div>
						</div>

						<div className="space-y-3">
							<div className="flex items-start gap-2">
								<input
									type="checkbox"
									id="consent"
									checked={agreed}
									onChange={(e) => setAgreed(e.target.checked)}
									className="mt-1"
								/>
								<Label htmlFor="consent" className="text-sm">
									I agree to the{" "}
									<a href="/terms" className="text-primary hover:underline">
										Terms of Service
									</a>
									,{" "}
									<a href="/privacy" className="text-primary hover:underline">
										Privacy Policy
									</a>
									, and{" "}
									<a
										href="/placement-terms"
										className="text-primary hover:underline"
									>
										Placement Terms
									</a>
									. I consent to receive platform communications.
								</Label>
							</div>
						</div>

						<Button
							type="submit"
							className="w-full"
							disabled={!ready || loading}
						>
							{loading ? "Setting up..." : "Complete setup"}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
