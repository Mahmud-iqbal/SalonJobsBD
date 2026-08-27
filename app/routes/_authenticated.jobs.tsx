import {
	createJob,
	listMyJobs,
	transitionJobState,
} from "@server/job/functions";
import { DISTRICTS, DIVISIONS } from "@shared/constants/bangladesh";
import { ROLE_STATUS_COLORS } from "@shared/constants/status";
import type { EmploymentType, JobCategory } from "@shared/schemas/job";
import {
	EMPLOYMENT_TYPE_LABELS,
	EMPLOYMENT_TYPES,
	getValidTransitions,
	JOB_CATEGORIES,
} from "@shared/schemas/job";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/jobs")({
	component: JobsPage,
});

type JobItem = Awaited<ReturnType<typeof listMyJobs>>[number];

function JobsPage() {
	const [jobs, setJobs] = useState<JobItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [showCreate, setShowCreate] = useState(false);
	const [error, setError] = useState("");
	const [saving, setSaving] = useState(false);

	// Create form state
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("");
	const [description, setDescription] = useState("");
	const [division, setDivision] = useState("");
	const [district, setDistrict] = useState("");
	const [salaryMin, setSalaryMin] = useState("");
	const [salaryMax, setSalaryMax] = useState("");
	const [employmentType, setEmploymentType] = useState("");
	const [deadline, setDeadline] = useState("");

	useEffect(() => {
		listMyJobs().then((j) => {
			setJobs(j);
			setLoading(false);
		});
	}, []);

	const districts = division
		? (DISTRICTS[division as keyof typeof DISTRICTS] ?? [])
		: [];

	async function handleCreate(e: React.FormEvent) {
		e.preventDefault();
		setSaving(true);
		setError("");
		try {
			await createJob({
				title,
				category: category as JobCategory,
				description: description || undefined,
				division: division || undefined,
				district: district || undefined,
				salaryMin: salaryMin ? Number(salaryMin) : undefined,
				salaryMax: salaryMax ? Number(salaryMax) : undefined,
				employmentType: (employmentType as EmploymentType) || undefined,
				deadline: deadline || undefined,
			});
			const updated = await listMyJobs();
			setJobs(updated);
			setShowCreate(false);
			resetForm();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to create job");
		}
		setSaving(false);
	}

	async function handleTransition(jobId: string, toState: string) {
		try {
			await transitionJobState(jobId, toState);
			const updated = await listMyJobs();
			setJobs(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to update state");
		}
	}

	function resetForm() {
		setTitle("");
		setCategory("");
		setDescription("");
		setDivision("");
		setDistrict("");
		setSalaryMin("");
		setSalaryMax("");
		setEmploymentType("");
		setDeadline("");
	}

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">My Jobs</h1>
				<Button onClick={() => setShowCreate(!showCreate)}>
					{showCreate ? "Cancel" : "Create Job"}
				</Button>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			{/* Create form */}
			{showCreate && (
				<Card>
					<CardHeader>
						<CardTitle>Create Job Posting</CardTitle>
					</CardHeader>
					<CardContent>
						<form onSubmit={handleCreate} className="space-y-4">
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label>Job Title</Label>
									<Input
										value={title}
										onChange={(e) => setTitle(e.target.value)}
										placeholder="e.g. Senior Barber"
										required
									/>
								</div>
								<div className="space-y-2">
									<Label>Category</Label>
									<Select
										value={category}
										onValueChange={(v) => setCategory(v ?? "")}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select" />
										</SelectTrigger>
										<SelectContent>
											{JOB_CATEGORIES.map((c) => (
												<SelectItem key={c} value={c}>
													{c.replace(/_/g, " ")}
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
									rows={4}
									placeholder="Job requirements, responsibilities..."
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
									<Label>Employment Type</Label>
									<Select
										value={employmentType}
										onValueChange={(v) => setEmploymentType(v ?? "")}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select" />
										</SelectTrigger>
										<SelectContent>
											{EMPLOYMENT_TYPES.map((et) => (
												<SelectItem key={et} value={et}>
													{EMPLOYMENT_TYPE_LABELS[et]}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>

							<div className="grid grid-cols-3 gap-4">
								<div className="space-y-2">
									<Label>Min Salary (BDT)</Label>
									<Input
										type="number"
										min={0}
										value={salaryMin}
										onChange={(e) => setSalaryMin(e.target.value)}
									/>
								</div>
								<div className="space-y-2">
									<Label>Max Salary (BDT)</Label>
									<Input
										type="number"
										min={0}
										value={salaryMax}
										onChange={(e) => setSalaryMax(e.target.value)}
									/>
								</div>
								<div className="space-y-2">
									<Label>Deadline</Label>
									<Input
										type="date"
										value={deadline}
										onChange={(e) => setDeadline(e.target.value)}
									/>
								</div>
							</div>

							<Button type="submit" disabled={saving || !title || !category}>
								{saving ? "Creating..." : "Create as Draft"}
							</Button>
						</form>
					</CardContent>
				</Card>
			)}

			{/* Jobs list */}
			{loading ? (
				<div className="space-y-4">
					{[1, 2, 3].map((i) => (
						<div key={i} className="h-24 animate-pulse rounded bg-muted" />
					))}
				</div>
			) : jobs.length === 0 ? (
				<Card>
					<CardContent className="py-8 text-center text-muted-foreground">
						No jobs yet. Create your first job posting to start hiring.
					</CardContent>
				</Card>
			) : (
				<div className="space-y-4">
					{jobs.map((job) => {
						const transitions = getValidTransitions(
							job.state as Parameters<typeof getValidTransitions>[0],
						);
						return (
							<Card key={job.id}>
								<CardContent className="flex items-center justify-between pt-6">
									<div className="space-y-1">
										<div className="flex items-center gap-2">
											<h3 className="font-semibold">{job.title}</h3>
											<Badge
												variant={ROLE_STATUS_COLORS[job.state] ?? "outline"}
											>
												{job.state}
											</Badge>
										</div>
										<p className="text-sm text-muted-foreground">
											{job.category} |{" "}
											{[job.district, job.division].filter(Boolean).join(", ")}
											{job.salaryMin && job.salaryMax
												? ` | ৳${job.salaryMin.toLocaleString()} - ৳${job.salaryMax.toLocaleString()}`
												: ""}
										</p>
									</div>
									<div className="flex gap-2">
										{transitions.map((t) => (
											<Button
												key={t}
												variant={t === "CANCELLED" ? "destructive" : "outline"}
												size="sm"
												onClick={() => handleTransition(job.id, t)}
											>
												{t === "PUBLISHED"
													? "Publish"
													: t === "PAUSED"
														? "Pause"
														: t === "FILLED"
															? "Mark Filled"
															: t === "CLOSED"
																? "Close"
																: t === "CANCELLED"
																	? "Cancel"
																	: t}
											</Button>
										))}
									</div>
								</CardContent>
							</Card>
						);
					})}
				</div>
			)}
		</div>
	);
}
