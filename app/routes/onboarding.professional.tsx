import { recordConsentForUser } from "@server/consent/functions";
import { updateProfessionalProfile } from "@server/user/functions";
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
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/onboarding/professional")({
	component: ProfessionalOnboardingPage,
});

const CATEGORIES = ["BARBER", "BEAUTICIAN"] as const;
const SEGMENTS = ["MENS", "WOMENS", "BOTH"] as const;

function ProfessionalOnboardingPage() {
	const navigate = useNavigate();
	const [category, setCategory] = useState<string | null>(null);
	const [segment, setSegment] = useState<string | null>(null);
	const [agreed, setAgreed] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!category || !segment || !agreed) return;
		setLoading(true);
		setError("");

		const { data: sessionData } = await authClient.getSession();

		if (!sessionData?.user?.id) {
			setError("Session expired. Please sign in again.");
			setLoading(false);
			return;
		}

		const userId = sessionData.user.id;

		await updateProfessionalProfile({
			data: {
				userId,
				category: category as "BARBER" | "BEAUTICIAN",
				serviceSegment: segment as "MENS" | "WOMENS" | "BOTH",
			},
		});

		await recordConsentForUser({
			data: {
				userId,
				role: "PROFESSIONAL",
				consents: [
					{ type: "terms", accepted: true },
					{ type: "privacy", accepted: true },
					{ type: "communication", accepted: true },
					{ type: "background_verification", accepted: true },
				],
			},
		});

		setLoading(false);
		navigate({ to: "/dashboard" });
	}

	const ready = category && segment && agreed;

	return (
		<div className="flex min-h-svh items-center justify-center p-4">
			<Card className="w-full max-w-lg">
				<CardHeader className="text-center">
					<CardTitle className="text-xl">Set up your profile</CardTitle>
					<CardDescription>
						Tell us about your profession so we can match you with the right
						opportunities.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						{error && (
							<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
								{error}
							</div>
						)}

						<div className="space-y-2">
							<Label className="text-base font-medium">Category</Label>
							<p className="text-sm text-muted-foreground">
								What best describes your profession?
							</p>
							<div className="grid grid-cols-2 gap-3">
								{CATEGORIES.map((cat) => (
									<button
										key={cat}
										type="button"
										onClick={() => setCategory(cat)}
										className={`rounded-lg border p-4 text-center font-medium transition-colors ${
											category === cat
												? "border-primary bg-primary/5"
												: "hover:bg-muted"
										}`}
									>
										{cat === "BARBER" ? "Barber" : "Beautician"}
									</button>
								))}
							</div>
						</div>

						<div className="space-y-2">
							<Label className="text-base font-medium">Service Segment</Label>
							<p className="text-sm text-muted-foreground">
								Who do you primarily serve?
							</p>
							<div className="grid grid-cols-3 gap-3">
								{SEGMENTS.map((seg) => (
									<button
										key={seg}
										type="button"
										onClick={() => setSegment(seg)}
										className={`rounded-lg border p-3 text-center text-sm font-medium transition-colors ${
											segment === seg
												? "border-primary bg-primary/5"
												: "hover:bg-muted"
										}`}
									>
										{seg === "MENS"
											? "Men"
											: seg === "WOMENS"
												? "Women"
												: "Both"}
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
									</a>{" "}
									and{" "}
									<a href="/privacy" className="text-primary hover:underline">
										Privacy Policy
									</a>
									. I consent to receive platform communications and background
									verification as part of the hiring process.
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
