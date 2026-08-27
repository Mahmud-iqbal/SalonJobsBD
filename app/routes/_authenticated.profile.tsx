import {
	addSkill,
	listSkills,
	removeSkill,
	toggleOpenToWork,
	updateProfile,
} from "@server/profile/functions";
import { getOwnProfile } from "@server/profile/public";
import {
	DISTRICTS,
	DIVISIONS,
	EMPLOYMENT_LABELS,
	EMPLOYMENT_PREFERENCES,
} from "@shared/constants/bangladesh";
import { SKILL_TIERS } from "@shared/constants/status";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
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
import type { Skill } from "../../server/db/generated/prisma/client";

export const Route = createFileRoute("/_authenticated/profile")({
	component: ProfileEditPage,
});

type ProfileData = Awaited<ReturnType<typeof getOwnProfile>>;
type SkillItem = NonNullable<ProfileData>["skills"][number];

function ProfileEditPage() {
	Route.useRouteContext();
	const [profile, setProfile] = useState<ProfileData>(null);
	const [allSkills, setAllSkills] = useState<Skill[]>([]);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	// Form state
	const [displayName, setDisplayName] = useState("");
	const [bio, setBio] = useState("");
	const [division, setDivision] = useState("");
	const [district, setDistrict] = useState("");
	const [area, setArea] = useState("");
	const [languages, setLanguages] = useState("");
	const [yearsOfExperience, setYearsOfExperience] = useState("");
	const [preferredEmployment, setPreferredEmployment] = useState("");
	const [salaryExpectation, setSalaryExpectation] = useState("");

	// Skills state
	const [selectedSkillId, setSelectedSkillId] = useState("");
	const [selectedTier, setSelectedTier] = useState<string>("BASIC");

	useEffect(() => {
		Promise.all([getOwnProfile(), listSkills()]).then(([p, s]) => {
			setProfile(p);
			setAllSkills(s);
			if (p) {
				setDisplayName(p.displayName ?? "");
				setBio(p.bio ?? "");
				setDivision(p.division ?? "");
				setDistrict(p.district ?? "");
				setArea(p.area ?? "");
				setLanguages(p.languages?.join(", ") ?? "");
				setYearsOfExperience(p.yearsOfExperience?.toString() ?? "");
				setPreferredEmployment(p.preferredEmployment ?? "");
				setSalaryExpectation(p.salaryExpectation?.toString() ?? "");
			}
			setLoading(false);
		});
	}, []);

	const districts = division
		? (DISTRICTS[division as keyof typeof DISTRICTS] ?? [])
		: [];

	async function handleSaveBasic(e: React.FormEvent) {
		e.preventDefault();
		setSaving(true);
		setError("");
		try {
			await updateProfile({
				displayName: displayName || undefined,
				bio: bio || undefined,
				division: division || undefined,
				district: district || undefined,
				area: area || undefined,
				languages: languages
					? languages
							.split(",")
							.map((l) => l.trim())
							.filter(Boolean)
					: undefined,
				yearsOfExperience: yearsOfExperience
					? Number(yearsOfExperience)
					: undefined,
				preferredEmployment: preferredEmployment || undefined,
				salaryExpectation: salaryExpectation
					? Number(salaryExpectation)
					: undefined,
			});
			const updated = await getOwnProfile();
			setProfile(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to save");
		}
		setSaving(false);
	}

	async function handleAddSkill() {
		if (!selectedSkillId) return;
		try {
			await addSkill({ skillId: selectedSkillId, tier: selectedTier });
			const updated = await getOwnProfile();
			setProfile(updated);
			setSelectedSkillId("");
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to add skill");
		}
	}

	async function handleRemoveSkill(skillId: string) {
		try {
			await removeSkill(skillId);
			const updated = await getOwnProfile();
			setProfile(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to remove skill");
		}
	}

	async function handleToggleOpenToWork() {
		try {
			await toggleOpenToWork();
			const updated = await getOwnProfile();
			setProfile(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to toggle");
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
	const usedSkillIds = new Set(profile?.skills?.map((s) => s.skillId) ?? []);
	const availableSkills = allSkills.filter((s) => !usedSkillIds.has(s.id));

	return (
		<div className="container mx-auto max-w-3xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">Edit Profile</h1>
				<Button
					variant="outline"
					size="sm"
					render={<Link to="/profile/view" />}
				>
					View Public Profile
				</Button>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			{/* Completion progress */}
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

			{/* Open to work toggle */}
			<Card>
				<CardHeader>
					<CardTitle>Availability</CardTitle>
					<CardDescription>Control your open-to-work status</CardDescription>
				</CardHeader>
				<CardContent>
					<button
						type="button"
						onClick={handleToggleOpenToWork}
						className={`w-full rounded-lg border p-4 text-left font-medium transition-colors ${
							profile?.openToWork
								? "border-success bg-success/5 text-success"
								: "hover:bg-muted"
						}`}
					>
						{profile?.openToWork ? "Open to Work" : "Not Looking for Work"}
					</button>
				</CardContent>
			</Card>

			{/* Basic info */}
			<Card>
				<CardHeader>
					<CardTitle>Basic Information</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSaveBasic} className="space-y-4">
						<div className="space-y-2">
							<Label>Display Name</Label>
							<Input
								value={displayName}
								onChange={(e) => setDisplayName(e.target.value)}
								placeholder="Your public name"
							/>
						</div>

						<div className="space-y-2">
							<Label>Bio</Label>
							<Textarea
								value={bio}
								onChange={(e) => setBio(e.target.value)}
								placeholder="Tell recruiters about yourself..."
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
								<Label>Area</Label>
								<Input
									value={area}
									onChange={(e) => setArea(e.target.value)}
									placeholder="e.g. Banani"
								/>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Languages</Label>
								<Input
									value={languages}
									onChange={(e) => setLanguages(e.target.value)}
									placeholder="Bengali, English"
								/>
							</div>
							<div className="space-y-2">
								<Label>Years of Experience</Label>
								<Input
									type="number"
									min={0}
									max={60}
									value={yearsOfExperience}
									onChange={(e) => setYearsOfExperience(e.target.value)}
								/>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Employment Preference</Label>
								<Select
									value={preferredEmployment}
									onValueChange={(v) => setPreferredEmployment(v ?? "")}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select" />
									</SelectTrigger>
									<SelectContent>
										{EMPLOYMENT_PREFERENCES.map((ep) => (
											<SelectItem key={ep} value={ep}>
												{EMPLOYMENT_LABELS[ep]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Salary Expectation (BDT/month)</Label>
								<Input
									type="number"
									min={0}
									value={salaryExpectation}
									onChange={(e) => setSalaryExpectation(e.target.value)}
									placeholder="e.g. 25000"
								/>
							</div>
						</div>

						<Button type="submit" disabled={saving}>
							{saving ? "Saving..." : "Save Changes"}
						</Button>
					</form>
				</CardContent>
			</Card>

			{/* Skills */}
			<Card>
				<CardHeader>
					<CardTitle>Skills & Specialties</CardTitle>
					<CardDescription>Add your professional skills</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{profile?.skills && profile.skills.length > 0 && (
						<div className="flex flex-wrap gap-2">
							{profile.skills.map((s: SkillItem) => (
								<Badge key={s.skillId} variant="secondary" className="gap-1">
									{s.skill.name} ({s.tier})
									<button
										type="button"
										onClick={() => handleRemoveSkill(s.skillId)}
										className="ml-1 text-danger hover:text-danger/80"
									>
										&times;
									</button>
								</Badge>
							))}
						</div>
					)}

					{availableSkills.length > 0 && (
						<div className="flex items-end gap-3">
							<div className="flex-1 space-y-2">
								<Label>Add Skill</Label>
								<Select
									value={selectedSkillId}
									onValueChange={(v) => setSelectedSkillId(v ?? "")}
								>
									<SelectTrigger>
										<SelectValue placeholder="Choose a skill" />
									</SelectTrigger>
									<SelectContent>
										{availableSkills.map((s) => (
											<SelectItem key={s.id} value={s.id}>
												{s.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="w-32 space-y-2">
								<Label>Tier</Label>
								<Select
									value={selectedTier}
									onValueChange={(v) => setSelectedTier(v ?? "BASIC")}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{SKILL_TIERS.map((t) => (
											<SelectItem key={t} value={t}>
												{t}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<Button onClick={handleAddSkill} disabled={!selectedSkillId}>
								Add
							</Button>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
