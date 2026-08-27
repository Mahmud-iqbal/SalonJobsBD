import { getOwnProfile } from "@server/profile/public";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/profile/view")({
	component: PublicProfileViewPage,
});

type ProfileData = Awaited<ReturnType<typeof getOwnProfile>>;

function PublicProfileViewPage() {
	const [profile, setProfile] = useState<ProfileData>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		getOwnProfile().then((p) => {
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

	if (!profile) return <p className="p-6">Profile not found.</p>;

	return (
		<div className="container mx-auto max-w-3xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Public Profile Preview</h1>

			{/* Header */}
			<Card>
				<CardContent className="flex items-center gap-4 pt-6">
					<div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-xl font-bold">
						{profile.displayName?.[0] ?? profile.name[0]}
					</div>
					<div>
						<h2 className="text-xl font-semibold">
							{profile.displayName ?? profile.name}
						</h2>
						<p className="text-sm text-muted-foreground">
							{profile.bio ?? "No bio yet"}
						</p>
					</div>
					<div className="ml-auto">
						{profile.openToWork && (
							<Badge variant="success">Open to Work</Badge>
						)}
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
						<CardTitle className="text-sm">Details</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						<p>
							<span className="font-medium">Category:</span>{" "}
							{profile.category ?? "Not set"}
						</p>
						<p>
							<span className="font-medium">Service Segment:</span>{" "}
							{profile.serviceSegment ?? "Not set"}
						</p>
						<p>
							<span className="font-medium">Location:</span>{" "}
							{[profile.area, profile.district, profile.division]
								.filter(Boolean)
								.join(", ") || "Not set"}
						</p>
						<p>
							<span className="font-medium">Languages:</span>{" "}
							{profile.languages?.join(", ") ?? "Not set"}
						</p>
						<p>
							<span className="font-medium">Experience:</span>{" "}
							{profile.yearsOfExperience
								? `${profile.yearsOfExperience} years`
								: "Not set"}
						</p>
						<p>
							<span className="font-medium">Employment:</span>{" "}
							{profile.preferredEmployment ?? "Not set"}
						</p>
						{profile.salaryExpectation && (
							<p>
								<span className="font-medium">Salary:</span> ৳
								{profile.salaryExpectation.toLocaleString()}/month
							</p>
						)}
					</CardContent>
				</Card>

				{/* Skills */}
				<Card>
					<CardHeader>
						<CardTitle className="text-sm">Skills</CardTitle>
					</CardHeader>
					<CardContent>
						{profile.skills && profile.skills.length > 0 ? (
							<div className="flex flex-wrap gap-2">
								{profile.skills.map((s) => (
									<Badge key={s.skillId} variant="secondary">
										{s.skill.name} ({s.tier})
									</Badge>
								))}
							</div>
						) : (
							<p className="text-sm text-muted-foreground">
								No skills added yet
							</p>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Work experience */}
			<Card>
				<CardHeader>
					<CardTitle className="text-sm">Work History</CardTitle>
				</CardHeader>
				<CardContent>
					{profile.workExperiences && profile.workExperiences.length > 0 ? (
						<div className="space-y-3">
							{profile.workExperiences.map((we) => (
								<div key={we.id} className="border-l-2 border-primary/20 pl-4">
									<p className="font-medium">{we.title}</p>
									<p className="text-sm text-muted-foreground">
										{[we.company, we.location].filter(Boolean).join(" at ")}
									</p>
									<p className="text-xs text-muted-foreground">
										{new Date(we.startDate).getFullYear()} -{" "}
										{we.current
											? "Present"
											: we.endDate
												? new Date(we.endDate).getFullYear()
												: ""}
									</p>
								</div>
							))}
						</div>
					) : (
						<p className="text-sm text-muted-foreground">No work history yet</p>
					)}
				</CardContent>
			</Card>

			{/* Portfolio */}
			<Card>
				<CardHeader>
					<CardTitle className="text-sm">Portfolio</CardTitle>
				</CardHeader>
				<CardContent>
					{profile.portfolioItems && profile.portfolioItems.length > 0 ? (
						<p className="text-sm text-muted-foreground">
							{profile.portfolioItems.length} items
						</p>
					) : (
						<p className="text-sm text-muted-foreground">
							No portfolio items yet
						</p>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
