import { listPublicJobs } from "@server/job/functions";
import { DIVISIONS } from "@shared/constants/bangladesh";
import { JOB_CATEGORIES } from "@shared/schemas/job";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/job-board")({
	component: JobBoardPage,
});

type JobItem = Awaited<ReturnType<typeof listPublicJobs>>[number];

function JobBoardPage() {
	const [jobs, setJobs] = useState<JobItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [categoryFilter, setCategoryFilter] = useState("");
	const [divisionFilter, setDivisionFilter] = useState("");

	useEffect(() => {
		listPublicJobs({
			category: categoryFilter || undefined,
			division: divisionFilter || undefined,
		}).then((j) => {
			setJobs(j);
			setLoading(false);
		});
	}, [categoryFilter, divisionFilter]);

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Job Board</h1>

			{/* Filters */}
			<div className="flex gap-4">
				<Select
					value={categoryFilter}
					onValueChange={(v) => setCategoryFilter(v ?? "")}
				>
					<SelectTrigger className="w-48">
						<SelectValue placeholder="All Categories" />
					</SelectTrigger>
					<SelectContent>
						{JOB_CATEGORIES.map((c) => (
							<SelectItem key={c} value={c}>
								{c.replace(/_/g, " ")}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<Select
					value={divisionFilter}
					onValueChange={(v) => setDivisionFilter(v ?? "")}
				>
					<SelectTrigger className="w-48">
						<SelectValue placeholder="All Locations" />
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

			{/* Jobs list */}
			{loading ? (
				<div className="space-y-4">
					{[1, 2, 3, 4].map((i) => (
						<div key={i} className="h-32 animate-pulse rounded bg-muted" />
					))}
				</div>
			) : jobs.length === 0 ? (
				<Card>
					<CardContent className="py-8 text-center text-muted-foreground">
						No jobs found matching your filters.
					</CardContent>
				</Card>
			) : (
				<div className="space-y-4">
					{jobs.map((job) => (
						<Card key={job.id}>
							<CardHeader className="pb-2">
								<div className="flex items-start justify-between">
									<div>
										<CardTitle className="text-lg">{job.title}</CardTitle>
										<p className="text-sm text-muted-foreground">
											by {job.recruiter?.name ?? "Unknown"}
										</p>
									</div>
									<Badge variant="success">Published</Badge>
								</div>
							</CardHeader>
							<CardContent className="space-y-2 text-sm">
								<p className="text-muted-foreground">
									{job.category.replace(/_/g, " ")}
									{job.division &&
										` | ${[job.district, job.division].filter(Boolean).join(", ")}`}
									{job.employmentType &&
										` | ${job.employmentType.replace(/_/g, " ")}`}
								</p>
								{job.description && (
									<p className="line-clamp-2 text-muted-foreground">
										{job.description}
									</p>
								)}
								<div className="flex items-center gap-4 text-muted-foreground">
									{job.salaryMin && job.salaryMax && (
										<span>
											৳{job.salaryMin.toLocaleString()} - ৳
											{job.salaryMax.toLocaleString()}/month
										</span>
									)}
									{job.skills?.length > 0 && (
										<span className="flex flex-wrap gap-1">
											{job.skills.map((js) => (
												<Badge
													key={js.id}
													variant="secondary"
													className="text-xs"
												>
													{js.skill.name}
												</Badge>
											))}
										</span>
									)}
								</div>
								{job.deadline && (
									<p className="text-xs text-muted-foreground">
										Deadline: {new Date(job.deadline).toLocaleDateString()}
									</p>
								)}
							</CardContent>
						</Card>
					))}
				</div>
			)}
		</div>
	);
}
