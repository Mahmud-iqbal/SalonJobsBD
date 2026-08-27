import { ROLE_STATUS_COLORS } from "@shared/constants/status";
import { createFileRoute } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/dashboard")({
	component: DashboardPage,
});

function DashboardPage() {
	const { user } = Route.useRouteContext();
	const u = user as Record<string, unknown>;
	const role = (u.role as string) ?? "UNKNOWN";

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Dashboard</h1>
			<p className="text-muted-foreground">
				Welcome back, {(u.name as string) || (u.email as string)}.
			</p>

			<div className="grid gap-4 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Account</CardTitle>
						<CardDescription>Your account details.</CardDescription>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						<div className="flex items-center gap-2">
							<span className="font-medium">Role:</span>
							<Badge variant={ROLE_STATUS_COLORS[role] ?? "outline"}>
								{role}
							</Badge>
						</div>
						<p>
							<span className="font-medium">Name:</span> {u.name as string}
						</p>
						<p>
							<span className="font-medium">Email:</span> {u.email as string}
						</p>
						<p>
							<span className="font-medium">Email verified:</span>{" "}
							{(u.emailVerified as boolean) ? "Yes" : "No"}
						</p>
					</CardContent>
				</Card>

				{role === "PROFESSIONAL" && (
					<Card>
						<CardHeader>
							<CardTitle>Professional</CardTitle>
							<CardDescription>Your professional status.</CardDescription>
						</CardHeader>
						<CardContent className="text-sm text-muted-foreground">
							<p>Category: {(u.category as string) || "Not set"}</p>
							<p>
								Service segment: {(u.serviceSegment as string) || "Not set"}
							</p>
							<p className="mt-2">
								Complete your profile to start receiving job matches.
							</p>
						</CardContent>
					</Card>
				)}

				{role === "RECRUITER" && (
					<Card>
						<CardHeader>
							<CardTitle>Business</CardTitle>
							<CardDescription>Your business details.</CardDescription>
						</CardHeader>
						<CardContent className="text-sm text-muted-foreground">
							<p>Business name: {(u.businessName as string) || "Not set"}</p>
							<p>Business type: {(u.businessType as string) || "Not set"}</p>
							<p className="mt-2">Post your first job to start hiring.</p>
						</CardContent>
					</Card>
				)}
			</div>
		</div>
	);
}
