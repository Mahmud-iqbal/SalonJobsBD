import { getOwnRecruiterProfile } from "@server/recruiter/public";
import type {
	BusinessType,
	VacancyStatusConst,
} from "@shared/constants/status";
import {
	BUSINESS_TYPE_LABELS,
	VACANCY_STATUS_LABELS,
} from "@shared/constants/status";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/recruiter-profile/view")({
	component: RecruiterProfileViewPage,
});

type ProfileData = Awaited<ReturnType<typeof getOwnRecruiterProfile>>;

function RecruiterProfileViewPage() {
	const [profile, setProfile] = useState<ProfileData>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		getOwnRecruiterProfile().then((p) => {
			setProfile(p);
			setLoading(false);
		});
	}, []);

	if (loading) {
		return (
			<div className="container mx-auto max-w-3xl p-6">
				<div className="space-y-4">
					<div className="h-8 w-48 animate-pulse rounded bg-muted" />
					<div className="h-64 animate-pulse rounded bg-muted" />
				</div>
			</div>
		);
	}

	if (!profile) return <p className="p-6">Recruiter profile not found.</p>;

	const vacancyBadgeVariant =
		profile.vacancyStatus === "ACTIVELY_HIRING"
			? "success"
			: profile.vacancyStatus === "OPEN_TO_CANDIDATES"
				? "info"
				: "outline";

	return (
		<div className="container mx-auto max-w-3xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Public Profile Preview</h1>

			{/* Header */}
			<Card>
				<CardContent className="flex items-center gap-4 pt-6">
					<div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-xl font-bold">
						{profile.businessName?.[0] ?? profile.name?.[0] ?? "B"}
					</div>
					<div>
						<h2 className="text-xl font-semibold">
							{profile.businessName ?? "Unnamed Business"}
						</h2>
						<p className="text-sm text-muted-foreground">
							{profile.businessType
								? BUSINESS_TYPE_LABELS[profile.businessType as BusinessType]
								: "Not set"}
						</p>
					</div>
					<div className="ml-auto">
						<Badge variant={vacancyBadgeVariant}>
							{
								VACANCY_STATUS_LABELS[
									profile.vacancyStatus as VacancyStatusConst
								]
							}
						</Badge>
					</div>
				</CardContent>
			</Card>

			{/* Completion */}
			{profile.completion && (
				<Card>
					<CardHeader className="pb-3">
						<div className="flex items-center justify-between">
							<CardTitle className="text-sm font-medium">
								Profile Completion
							</CardTitle>
							<span className="text-sm font-bold">
								{profile.completion.pct}%
							</span>
						</div>
					</CardHeader>
					<CardContent>
						<Progress value={profile.completion.pct} className="h-2" />
					</CardContent>
				</Card>
			)}

			{/* Details */}
			<div className="grid gap-4 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle className="text-sm">Business Details</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						<p>
							<span className="font-medium">Description:</span>{" "}
							{profile.description ?? "Not provided"}
						</p>
						<p>
							<span className="font-medium">Location:</span>{" "}
							{[profile.district, profile.division]
								.filter(Boolean)
								.join(", ") || "Not set"}
						</p>
						<p>
							<span className="font-medium">Team Size:</span>{" "}
							{profile.teamSize ? `${profile.teamSize} staff` : "Not set"}
						</p>
						<p>
							<span className="font-medium">Website:</span>{" "}
							{profile.website ? (
								<a
									href={profile.website}
									target="_blank"
									rel="noopener noreferrer"
									className="text-primary hover:underline"
								>
									{profile.website}
								</a>
							) : (
								"Not set"
							)}
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className="text-sm">Operating Hours</CardTitle>
					</CardHeader>
					<CardContent className="text-sm text-muted-foreground">
						{profile.operatingHours ? (
							<div className="space-y-1">
								{Object.entries(
									profile.operatingHours as Record<string, string>,
								).map(([day, hours]) => (
									<p key={day}>
										<span className="font-medium uppercase">{day}:</span>{" "}
										{hours}
									</p>
								))}
							</div>
						) : (
							<p>Operating hours not set</p>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
