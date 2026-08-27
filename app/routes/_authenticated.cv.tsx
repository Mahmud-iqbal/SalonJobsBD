import {
	generateCoverLetter,
	generateCv,
	getCvPreview,
	saveCvVersion,
} from "@server/cv/functions";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/cv")({
	component: CvBuilderPage,
});

type CvPreview = Awaited<ReturnType<typeof getCvPreview>>;

function CvBuilderPage() {
	const { user } = Route.useRouteContext();
	const u = user as Record<string, unknown>;
	const userId = u.id as string;

	const [cvPreview, setCvPreview] = useState<CvPreview | null>(null);
	const [loading, setLoading] = useState(true);
	const [generating, setGenerating] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [versionName, setVersionName] = useState("");

	const [activeTab, setActiveTab] = useState("cv");

	const [coverLetterJobId, setCoverLetterJobId] = useState("");
	const [coverLetter, setCoverLetter] = useState("");
	const [generatingLetter, setGeneratingLetter] = useState(false);

	useEffect(() => {
		getCvPreview(userId)
			.then(setCvPreview)
			.catch((e) =>
				setError(e instanceof Error ? e.message : "Failed to load CV"),
			)
			.finally(() => setLoading(false));
	}, [userId]);

	async function handleGenerateCv() {
		setGenerating(true);
		setError("");
		setSuccess("");
		try {
			await generateCv(userId);
			const updated = await getCvPreview(userId);
			setCvPreview(updated);
			setSuccess("CV generated successfully.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to generate CV");
		}
		setGenerating(false);
	}

	async function handleSaveVersion(e: React.FormEvent) {
		e.preventDefault();
		if (!versionName.trim()) return;
		setSaving(true);
		setError("");
		setSuccess("");
		try {
			await saveCvVersion(userId, { versionName: versionName.trim() }, 1);
			setVersionName("");
			setSuccess("Version saved.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to save version");
		}
		setSaving(false);
	}

	async function handleGenerateCoverLetter(e: React.FormEvent) {
		e.preventDefault();
		if (!coverLetterJobId.trim()) return;
		setGeneratingLetter(true);
		setError("");
		setSuccess("");
		try {
			const result = await generateCoverLetter(userId, coverLetterJobId.trim());
			const text = `${result.greeting}\n\n${result.introduction}\n\n${result.body}\n\n${result.conclusion}\n\n${result.signature}`;
			setCoverLetter(text);
		} catch (e) {
			setError(
				e instanceof Error ? e.message : "Failed to generate cover letter",
			);
		}
		setGeneratingLetter(false);
	}

	if (loading) {
		return (
			<div className="container mx-auto max-w-4xl space-y-6 p-6">
				<Skeleton className="h-8 w-48" />
				<Skeleton className="h-10 w-64" />
				<div className="space-y-4">
					<Skeleton className="h-48" />
					<Skeleton className="h-32" />
				</div>
			</div>
		);
	}

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">CV Builder</h1>

			{error && <Alert variant="destructive">{error}</Alert>}

			{success && <Alert>{success}</Alert>}

			<Tabs value={activeTab} onValueChange={setActiveTab}>
				<TabsList>
					<TabsTrigger value="cv">My CV</TabsTrigger>
					<TabsTrigger value="cover-letter">Cover Letter</TabsTrigger>
				</TabsList>

				<TabsContent value="cv" className="space-y-6">
					<div className="flex items-center justify-between">
						<p className="text-sm text-muted-foreground">
							Preview and manage your professional CV.
						</p>
						<Button onClick={handleGenerateCv} disabled={generating}>
							{generating ? "Generating..." : "Generate CV"}
						</Button>
					</div>

					{!cvPreview ? (
						<Card>
							<CardContent className="py-12 text-center text-muted-foreground">
								No CV data available. Click "Generate CV" to create one from
								your profile.
							</CardContent>
						</Card>
					) : (
						<div className="space-y-6">
							{cvPreview.displayName && (
								<Card>
									<CardHeader>
										<CardTitle className="text-lg">
											{cvPreview.displayName}
										</CardTitle>
									</CardHeader>
									{cvPreview.bio && (
										<CardContent>
											<p className="text-sm text-muted-foreground">
												{cvPreview.bio}
											</p>
										</CardContent>
									)}
								</Card>
							)}

							{cvPreview.skills && cvPreview.skills.length > 0 && (
								<Card>
									<CardHeader>
										<CardTitle className="text-lg">Skills</CardTitle>
									</CardHeader>
									<CardContent>
										<div className="flex flex-wrap gap-2">
											{cvPreview.skills.map(
												(s: { name: string; tier?: string }) => (
													<Badge key={s.name} variant="secondary">
														{s.name}
														{s.tier ? ` (${s.tier})` : ""}
													</Badge>
												),
											)}
										</div>
									</CardContent>
								</Card>
							)}

							{cvPreview.workExperience &&
								cvPreview.workExperience.length > 0 && (
									<Card>
										<CardHeader>
											<CardTitle className="text-lg">Experience</CardTitle>
										</CardHeader>
										<CardContent className="space-y-4">
											{cvPreview.workExperience.map(
												(exp: {
													title: string;
													company: string | null;
													startDate: string;
													endDate: string | undefined;
													current: boolean;
												}) => (
													<div key={exp.title} className="space-y-1">
														<div className="flex items-center gap-2">
															<span className="font-medium">
																{exp.title || "Untitled"}
															</span>
															{exp.company && (
																<span className="text-sm text-muted-foreground">
																	at {exp.company}
																</span>
															)}
														</div>
														{exp.startDate && (
															<p className="text-xs text-muted-foreground">
																{exp.startDate}
																{exp.endDate
																	? ` - ${exp.endDate}`
																	: exp.current
																		? " - Present"
																		: ""}
															</p>
														)}
													</div>
												),
											)}
										</CardContent>
									</Card>
								)}

							{cvPreview.portfolioCount > 0 && (
								<Card>
									<CardHeader>
										<CardTitle className="text-lg">Portfolio</CardTitle>
									</CardHeader>
									<CardContent>
										<p className="text-sm text-muted-foreground">
											{cvPreview.portfolioCount} portfolio item(s)
										</p>
									</CardContent>
								</Card>
							)}

							<Separator />

							<Card>
								<CardHeader>
									<CardTitle className="text-lg">Save Version</CardTitle>
									<CardDescription>
										Save a snapshot of your current CV.
									</CardDescription>
								</CardHeader>
								<CardContent>
									<form onSubmit={handleSaveVersion} className="flex gap-3">
										<Input
											value={versionName}
											onChange={(e) => setVersionName(e.target.value)}
											placeholder="Version name (e.g. Senior Barber 2025)"
											className="flex-1"
										/>
										<Button
											type="submit"
											disabled={saving || !versionName.trim()}
										>
											{saving ? "Saving..." : "Save Version"}
										</Button>
									</form>
								</CardContent>
							</Card>
						</div>
					)}
				</TabsContent>

				<TabsContent value="cover-letter" className="space-y-6">
					<p className="text-sm text-muted-foreground">
						Generate a tailored cover letter for a specific job.
					</p>

					<Card>
						<CardHeader>
							<CardTitle className="text-lg">Generate Cover Letter</CardTitle>
						</CardHeader>
						<CardContent>
							<form onSubmit={handleGenerateCoverLetter} className="flex gap-3">
								<Input
									value={coverLetterJobId}
									onChange={(e) => setCoverLetterJobId(e.target.value)}
									placeholder="Enter Job ID"
									className="flex-1"
								/>
								<Button
									type="submit"
									disabled={generatingLetter || !coverLetterJobId.trim()}
								>
									{generatingLetter ? "Generating..." : "Generate"}
								</Button>
							</form>
						</CardContent>
					</Card>

					{coverLetter ? (
						<Card>
							<CardHeader>
								<CardTitle className="text-lg">Cover Letter</CardTitle>
							</CardHeader>
							<CardContent>
								<Textarea
									value={coverLetter}
									readOnly
									rows={16}
									className="resize-none"
								/>
							</CardContent>
						</Card>
					) : (
						!generatingLetter && (
							<Card>
								<CardContent className="py-12 text-center text-muted-foreground">
									No cover letter generated yet. Enter a Job ID and click
									"Generate".
								</CardContent>
							</Card>
						)
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}
