import {
	getOrCreateRecruiterProfile,
	updateRecruiterProfile,
	updateVacancyStatus,
} from "@server/recruiter/functions";
import { getOwnRecruiterProfile } from "@server/recruiter/public";
import { DISTRICTS, DIVISIONS } from "@shared/constants/bangladesh";
import type { BusinessType } from "@shared/constants/status";
import {
	BUSINESS_TYPE_LABELS,
	BUSINESS_TYPES,
	VACANCY_STATUS_LABELS,
	VACANCY_STATUSES,
} from "@shared/constants/status";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/recruiter-profile")({
	component: RecruiterProfilePage,
});

type ProfileData = Awaited<ReturnType<typeof getOwnRecruiterProfile>>;

function RecruiterProfilePage() {
	const [profile, setProfile] = useState<ProfileData>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	// Form state
	const [businessName, setBusinessName] = useState("");
	const [businessType, setBusinessType] = useState("");
	const [description, setDescription] = useState("");
	const [division, setDivision] = useState("");
	const [district, setDistrict] = useState("");
	const [address, setAddress] = useState("");
	const [teamSize, setTeamSize] = useState("");
	const [website, setWebsite] = useState("");

	useEffect(() => {
		Promise.all([getOwnRecruiterProfile(), getOrCreateRecruiterProfile()]).then(
			([p]) => {
				setProfile(p);
				if (p) {
					setBusinessName(p.businessName ?? "");
					setBusinessType(p.businessType ?? "");
					setDescription(p.description ?? "");
					setDivision(p.division ?? "");
					setDistrict(p.district ?? "");
					setAddress(p.address ?? "");
					setTeamSize(p.teamSize?.toString() ?? "");
					setWebsite(p.website ?? "");
				}
				setLoading(false);
			},
		);
	}, []);

	const districts = division
		? (DISTRICTS[division as keyof typeof DISTRICTS] ?? [])
		: [];

	async function handleSave(e: React.FormEvent) {
		e.preventDefault();
		setSaving(true);
		setError("");
		try {
			await updateRecruiterProfile({
				businessName: businessName || undefined,
				businessType: (businessType as BusinessType) || undefined,
				description: description || undefined,
				division: division || undefined,
				district: district || undefined,
				address: address || undefined,
				teamSize: teamSize ? Number(teamSize) : undefined,
				website: website || undefined,
			});
			const updated = await getOwnRecruiterProfile();
			setProfile(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to save");
		}
		setSaving(false);
	}

	async function handleVacancyStatusChange(status: string) {
		try {
			await updateVacancyStatus(status);
			const updated = await getOwnRecruiterProfile();
			setProfile(updated);
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to update vacancy status",
			);
		}
	}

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

	const completion = profile?.completion;

	return (
		<div className="container mx-auto max-w-3xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">Recruiter Profile</h1>
				<Button
					variant="outline"
					size="sm"
					render={<Link to="/recruiter-profile/view" />}
				>
					View Public Profile
				</Button>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			{/* Completion */}
			{completion && (
				<Card>
					<CardHeader className="pb-3">
						<div className="flex items-center justify-between">
							<CardTitle className="text-sm font-medium">
								Profile Completion
							</CardTitle>
							<span className="text-sm font-bold">{completion.pct}%</span>
						</div>
					</CardHeader>
					<CardContent className="space-y-3">
						<Progress value={completion.pct} className="h-2" />
						{completion.suggestions.length > 0 && (
							<ul className="space-y-1 text-sm text-muted-foreground">
								{completion.suggestions.map((s) => (
									<li key={s}>- {s}</li>
								))}
							</ul>
						)}
					</CardContent>
				</Card>
			)}

			{/* Vacancy status */}
			<Card>
				<CardHeader>
					<CardTitle>Hiring Status</CardTitle>
					<CardDescription>
						Control your vacancy status visible to professionals
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-2 gap-3">
						{VACANCY_STATUSES.map((vs) => (
							<button
								key={vs}
								type="button"
								onClick={() => handleVacancyStatusChange(vs)}
								className={`rounded-lg border p-3 text-center text-sm font-medium transition-colors ${
									profile?.vacancyStatus === vs
										? "border-primary bg-primary/5"
										: "hover:bg-muted"
								}`}
							>
								{VACANCY_STATUS_LABELS[vs]}
							</button>
						))}
					</div>
				</CardContent>
			</Card>

			{/* Basic info */}
			<Card>
				<CardHeader>
					<CardTitle>Business Information</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSave} className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Business Name</Label>
								<Input
									value={businessName}
									onChange={(e) => setBusinessName(e.target.value)}
									placeholder="Your salon or business name"
								/>
							</div>
							<div className="space-y-2">
								<Label>Business Type</Label>
								<Select
									value={businessType}
									onValueChange={(v) => setBusinessType(v ?? "")}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select" />
									</SelectTrigger>
									<SelectContent>
										{BUSINESS_TYPES.map((bt) => (
											<SelectItem key={bt} value={bt}>
												{BUSINESS_TYPE_LABELS[bt]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="space-y-2">
							<Label>Description</Label>
							<Textarea
								value={description}
								onChange={(e) => setDescription(e.target.value)}
								placeholder="Tell professionals about your business..."
								rows={4}
							/>
						</div>

						<div className="grid grid-cols-3 gap-4">
							<div className="space-y-2">
								<Label>Division</Label>
								<Select
									value={division}
									onValueChange={(v) => {
										setDivision(v ?? "");
										setDistrict("");
									}}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select" />
									</SelectTrigger>
									<SelectContent>
										{DIVISIONS.map((d) => (
											<SelectItem key={d} value={d}>
												{d}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>District</Label>
								<Select
									value={district}
									onValueChange={(v) => setDistrict(v ?? "")}
									disabled={!division}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select" />
									</SelectTrigger>
									<SelectContent>
										{districts.map((d) => (
											<SelectItem key={d} value={d}>
												{d}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Address</Label>
								<Input
									value={address}
									onChange={(e) => setAddress(e.target.value)}
									placeholder="Street address"
								/>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Team Size</Label>
								<Input
									type="number"
									min={1}
									value={teamSize}
									onChange={(e) => setTeamSize(e.target.value)}
									placeholder="Number of staff"
								/>
							</div>
							<div className="space-y-2">
								<Label>Website</Label>
								<Input
									value={website}
									onChange={(e) => setWebsite(e.target.value)}
									placeholder="https://..."
								/>
							</div>
						</div>

						<Button type="submit" disabled={saving}>
							{saving ? "Saving..." : "Save Changes"}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
