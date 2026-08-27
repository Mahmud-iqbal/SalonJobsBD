import {
	cancelAssessment,
	listSkillVerifications,
	requestSkillVerification,
	scheduleAssessment,
} from "@server/verification/skills";
import { ROLE_STATUS_COLORS } from "@shared/constants/status";
import { SKILL_VERIFICATION_METHODS } from "@shared/schemas/verification";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export const Route = createFileRoute("/_authenticated/skills")({
	loader: async () => {
		const verifications = await listSkillVerifications();
		return { verifications };
	},
	component: SkillsPage,
});

type SkillVerificationItem = {
	id: string;
	skillId: string;
	status: string;
	method: string;
	createdAt: Date | string;
	skill?: { id: string; name: string };
};

type AssessmentItem = {
	id: string;
	skillId: string;
	scheduledAt: Date | string;
	venue: string | null;
	status: string;
	skill?: { id: string; name: string };
};

function SkillsPage() {
	const { verifications } = Route.useLoaderData();

	const [skills, setSkills] = useState<SkillVerificationItem[]>(
		verifications as unknown as SkillVerificationItem[],
	);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [tab, setTab] = useState<"skills" | "assessment">("skills");

	const [showNewVerification, setShowNewVerification] = useState(false);
	const [newSkillId, setNewSkillId] = useState("");
	const [newMethod, setNewMethod] = useState("");
	const [requestingSkill, setRequestingSkill] = useState(false);

	const [showScheduleForm, setShowScheduleForm] = useState(false);
	const [scheduleSkillId, setScheduleSkillId] = useState("");
	const [scheduleDate, setScheduleDate] = useState("");
	const [scheduleTime, setScheduleTime] = useState("");
	const [scheduleVenue, setScheduleVenue] = useState("");
	const [scheduling, setScheduling] = useState(false);

	const assessments: AssessmentItem[] = [];
	const verifiedSkills = skills.filter((s) => s.status === "VERIFIED");

	const methodLabels: Record<string, string> = {
		SELF_REPORTED: "Self Reported",
		PORTFOLIO: "Portfolio Review",
		EXAM: "Examination",
		ADMIN_REVIEW: "Admin Review",
	};

	function statusBadge(status: string) {
		const variant = ROLE_STATUS_COLORS[status] ?? "outline";
		return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>;
	}

	function formatDate(dateInput: Date | string) {
		return new Date(dateInput).toLocaleDateString("en-BD", {
			year: "numeric",
			month: "short",
			day: "numeric",
		});
	}

	function formatDateTime(dateInput: Date | string) {
		return new Date(dateInput).toLocaleString("en-BD", {
			year: "numeric",
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	}

	async function refreshSkills() {
		setLoading(true);
		try {
			const result = await listSkillVerifications();
			setSkills(result as unknown as SkillVerificationItem[]);
		} catch {
			setError("Failed to refresh skills");
		}
		setLoading(false);
	}

	async function handleRequestVerification() {
		if (!newSkillId || !newMethod) {
			setError("Please select a skill and verification method");
			return;
		}
		setError("");
		setRequestingSkill(true);
		try {
			await requestSkillVerification(newSkillId, newMethod);
			await refreshSkills();
			setShowNewVerification(false);
			setNewSkillId("");
			setNewMethod("");
			toast.add({
				title: "Verification request submitted",
				type: "success",
			});
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to request verification",
			);
		}
		setRequestingSkill(false);
	}

	async function handleScheduleAssessment() {
		if (!scheduleSkillId || !scheduleDate || !scheduleTime) {
			setError("Please fill in all required fields");
			return;
		}
		setError("");
		setScheduling(true);
		try {
			const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`);
			await scheduleAssessment(
				scheduleSkillId,
				scheduledAt.toISOString(),
				scheduleVenue || undefined,
			);
			setShowScheduleForm(false);
			setScheduleSkillId("");
			setScheduleDate("");
			setScheduleTime("");
			setScheduleVenue("");
			toast.add({ title: "Assessment scheduled", type: "success" });
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to schedule assessment",
			);
		}
		setScheduling(false);
	}

	async function handleCancelAssessment(assessmentId: string) {
		try {
			await cancelAssessment(assessmentId);
			toast.add({ title: "Assessment cancelled", type: "success" });
		} catch (err) {
			toast.add({
				title: err instanceof Error ? err.message : "Failed to cancel",
				type: "error",
			});
		}
	}

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<div>
				<h1 className="text-2xl font-bold">Skill Verification & Assessments</h1>
				<p className="mt-1 text-muted-foreground">
					Verify your professional skills and manage assessments.
				</p>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			<Tabs
				value={tab}
				onValueChange={(v) => setTab(v as "skills" | "assessment")}
			>
				<TabsList>
					<TabsTrigger value="skills">My Skills</TabsTrigger>
					<TabsTrigger value="assessment">Schedule Assessment</TabsTrigger>
				</TabsList>

				<TabsContent value="skills" className="mt-4 space-y-4">
					<div className="flex items-center justify-between">
						<h2 className="text-lg font-semibold">Skill Verifications</h2>
						<Button
							onClick={() => setShowNewVerification(!showNewVerification)}
						>
							{showNewVerification ? "Cancel" : "Request Verification"}
						</Button>
					</div>

					{showNewVerification && (
						<Card>
							<CardHeader>
								<CardTitle>Request Skill Verification</CardTitle>
								<CardDescription>
									Select a skill and verification method to begin.
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Skill ID</Label>
										<Input
											value={newSkillId}
											onChange={(e) => setNewSkillId(e.target.value)}
											placeholder="Enter skill ID"
										/>
									</div>
									<div className="space-y-2">
										<Label>Verification Method</Label>
										<Select
											value={newMethod}
											onValueChange={(v) => setNewMethod(v ?? "")}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select method" />
											</SelectTrigger>
											<SelectContent>
												{SKILL_VERIFICATION_METHODS.map((m: string) => (
													<SelectItem key={m} value={m}>
														{methodLabels[m] ?? m}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
								</div>
								<Button
									onClick={handleRequestVerification}
									disabled={requestingSkill || !newSkillId || !newMethod}
								>
									{requestingSkill ? "Submitting..." : "Submit Request"}
								</Button>
							</CardContent>
						</Card>
					)}

					{loading ? (
						<div className="space-y-3">
							{[1, 2, 3].map((i) => (
								<Skeleton key={i} className="h-20 w-full" />
							))}
						</div>
					) : skills.length === 0 ? (
						<Card>
							<CardContent className="py-12 text-center text-muted-foreground">
								No skill verifications yet. Request your first verification to
								get started.
							</CardContent>
						</Card>
					) : (
						<div className="space-y-3">
							{skills.map((sv) => (
								<Card key={sv.id}>
									<CardContent className="flex items-center justify-between pt-6">
										<div className="space-y-1">
											<div className="flex items-center gap-2">
												<span className="font-medium">
													{sv.skill?.name ?? sv.skillId}
												</span>
												{statusBadge(sv.status)}
											</div>
											<p className="text-sm text-muted-foreground">
												Method: {methodLabels[sv.method] ?? sv.method} |{" "}
												Requested: {formatDate(sv.createdAt)}
											</p>
										</div>
									</CardContent>
								</Card>
							))}
						</div>
					)}
				</TabsContent>

				<TabsContent value="assessment" className="mt-4 space-y-4">
					<div className="flex items-center justify-between">
						<h2 className="text-lg font-semibold">Assessments</h2>
						<Button onClick={() => setShowScheduleForm(!showScheduleForm)}>
							{showScheduleForm ? "Cancel" : "Schedule Assessment"}
						</Button>
					</div>

					{showScheduleForm && (
						<Card>
							<CardHeader>
								<CardTitle>Schedule New Assessment</CardTitle>
								<CardDescription>
									Schedule an assessment for one of your verified skills.
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="space-y-2">
									<Label>Skill</Label>
									<Select
										value={scheduleSkillId}
										onValueChange={(v) => setScheduleSkillId(v ?? "")}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select verified skill" />
										</SelectTrigger>
										<SelectContent>
											{verifiedSkills.length === 0 ? (
												<SelectItem value="none" disabled>
													No verified skills available
												</SelectItem>
											) : (
												verifiedSkills.map((sv) => (
													<SelectItem key={sv.skillId} value={sv.skillId}>
														{sv.skill?.name ?? sv.skillId}
													</SelectItem>
												))
											)}
										</SelectContent>
									</Select>
								</div>

								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Date</Label>
										<Input
											type="date"
											value={scheduleDate}
											onChange={(e) => setScheduleDate(e.target.value)}
											min={new Date().toISOString().split("T")[0]}
										/>
									</div>
									<div className="space-y-2">
										<Label>Time</Label>
										<Input
											type="time"
											value={scheduleTime}
											onChange={(e) => setScheduleTime(e.target.value)}
										/>
									</div>
								</div>

								<div className="space-y-2">
									<Label>Venue (optional)</Label>
									<Textarea
										value={scheduleVenue}
										onChange={(e) => setScheduleVenue(e.target.value)}
										placeholder="Physical address or online link"
										rows={2}
									/>
								</div>

								<Button
									onClick={handleScheduleAssessment}
									disabled={
										scheduling ||
										!scheduleSkillId ||
										!scheduleDate ||
										!scheduleTime
									}
								>
									{scheduling ? "Scheduling..." : "Schedule Assessment"}
								</Button>
							</CardContent>
						</Card>
					)}

					{assessments.length === 0 ? (
						<Card>
							<CardContent className="py-12 text-center text-muted-foreground">
								No assessments scheduled yet.
							</CardContent>
						</Card>
					) : (
						<div className="space-y-3">
							{assessments.map((a) => (
								<Card key={a.id}>
									<CardContent className="flex items-center justify-between pt-6">
										<div className="space-y-1">
											<div className="flex items-center gap-2">
												<span className="font-medium">
													{a.skill?.name ?? a.skillId}
												</span>
												{statusBadge(a.status)}
											</div>
											<p className="text-sm text-muted-foreground">
												{formatDateTime(a.scheduledAt)}
												{a.venue ? ` | ${a.venue}` : ""}
											</p>
										</div>
										{a.status === "SCHEDULED" && (
											<Button
												variant="destructive"
												size="sm"
												onClick={() => handleCancelAssessment(a.id)}
											>
												Cancel
											</Button>
										)}
									</CardContent>
								</Card>
							))}
						</div>
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}
