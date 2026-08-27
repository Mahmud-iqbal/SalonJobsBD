import {
	getAnalyticsSummary,
	getPlatformAnalytics,
	getProfessionalAnalytics,
	getRecruiterAnalytics,
} from "@server/analytics/functions";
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
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/analytics")({
	component: AnalyticsPage,
});

const PERIODS = [
	{ value: "week", label: "This Week" },
	{ value: "month", label: "This Month" },
	{ value: "quarter", label: "This Quarter" },
	{ value: "all", label: "All Time" },
] as const;

type PeriodValue = (typeof PERIODS)[number]["value"];
type AnalyticsSummary = Awaited<ReturnType<typeof getAnalyticsSummary>>;

function AnalyticsPage() {
	const { user } = Route.useRouteContext();
	const u = user as Record<string, unknown>;
	const role = (u.role as string) ?? "UNKNOWN";

	const [period, setPeriod] = useState<PeriodValue>("month");
	const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
	const [roleAnalytics, setRoleAnalytics] = useState<Record<
		string,
		unknown
	> | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		setLoading(true);
		setError("");

		Promise.all([
			getAnalyticsSummary(u.id as string).catch(() => null),
			...(role === "RECRUITER"
				? [getRecruiterAnalytics(u.id as string).catch(() => null)]
				: role === "PROFESSIONAL"
					? [getProfessionalAnalytics(u.id as string).catch(() => null)]
					: role === "ADMIN"
						? [getPlatformAnalytics().catch(() => null)]
						: [Promise.resolve(null)]),
		])
			.then(([s, r]) => {
				setSummary(s ?? null);
				setRoleAnalytics(r as Record<string, unknown> | null);
			})
			.catch((e) => {
				setError(e instanceof Error ? e.message : "Failed to load analytics");
			})
			.finally(() => setLoading(false));
	}, [role, u.id]);

	if (loading) {
		return (
			<div className="container mx-auto max-w-4xl space-y-6 p-6">
				<Skeleton className="h-8 w-48" />
				<div className="flex gap-2">
					{PERIODS.map((p) => (
						<Skeleton key={p.value} className="h-9 w-28" />
					))}
				</div>
				<div className="grid gap-4 md:grid-cols-3">
					{[1, 2, 3, 4, 5, 6].map((i) => (
						<Skeleton key={i} className="h-32" />
					))}
				</div>
			</div>
		);
	}

	function renderStatCards(
		data: Record<string, unknown> | null,
		title: string,
	) {
		if (!data) return null;

		const entries = Object.entries(data).filter(
			([, v]) => typeof v === "number" || typeof v === "string",
		);

		if (entries.length === 0) return null;

		return (
			<div className="space-y-3">
				<h2 className="text-lg font-semibold">{title}</h2>
				<div className="grid gap-4 md:grid-cols-3">
					{entries.map(([key, value]) => {
						const label = key
							.replace(/([A-Z])/g, " $1")
							.replace(/^./, (s) => s.toUpperCase());
						const isNumber = typeof value === "number";
						const isPositive =
							isNumber &&
							(key.toLowerCase().includes("growth") ||
								key.toLowerCase().includes("increase"));
						const isNegative =
							isNumber &&
							(key.toLowerCase().includes("decline") ||
								key.toLowerCase().includes("decrease") ||
								key.toLowerCase().includes("churn"));

						return (
							<Card key={key}>
								<CardHeader className="pb-2">
									<CardDescription className="text-xs">{label}</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="flex items-center gap-2">
										<span className="text-2xl font-bold">
											{isNumber ? value.toLocaleString() : String(value)}
										</span>
										{isPositive && (
											<Badge variant="outline" className="text-success">
												+{value}
											</Badge>
										)}
										{isNegative && (
											<Badge variant="outline" className="text-danger">
												{value}
											</Badge>
										)}
									</div>
								</CardContent>
							</Card>
						);
					})}
				</div>
			</div>
		);
	}

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">Analytics</h1>
				<Badge variant="outline">{role}</Badge>
			</div>

			{error && <Alert variant="destructive">{error}</Alert>}

			<div className="flex gap-2">
				{PERIODS.map((p) => (
					<Button
						key={p.value}
						variant={period === p.value ? "default" : "outline"}
						size="sm"
						onClick={() => setPeriod(p.value)}
					>
						{p.label}
					</Button>
				))}
			</div>

			{renderStatCards(summary, "Platform Summary")}

			{roleAnalytics && renderStatCards(roleAnalytics, `${role} Analytics`)}

			{!summary && !roleAnalytics && (
				<Card>
					<CardContent className="py-12 text-center text-muted-foreground">
						No analytics data available for the selected period.
					</CardContent>
				</Card>
			)}
		</div>
	);
}
