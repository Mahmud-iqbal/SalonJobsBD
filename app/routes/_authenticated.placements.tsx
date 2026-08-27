import {
	listPlacementsForUser,
	updatePlacementStatus,
} from "@server/placement/functions";
import { createFileRoute } from "@tanstack/react-router";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/placements")({
	component: PlacementsPage,
});

type PlacementItem = Awaited<
	ReturnType<typeof listPlacementsForUser>
>["items"][number];

const PLACEMENT_STATUS_VARIANT: Record<string, string> = {
	PENDING_PAYMENT: "outline",
	PAYMENT_RECEIVED: "default",
	COMPLETED: "success",
	CANCELLED: "destructive",
};

function PlacementsPage() {
	const [placements, setPlacements] = useState<PlacementItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	const totalPlacements = placements.length;
	const totalCommission = placements
		.filter((p) => p.status === "COMPLETED")
		.reduce((sum, p) => sum + p.commissionAmount, 0);
	const pendingPayments = placements
		.filter(
			(p) => p.status === "PENDING_PAYMENT" || p.status === "PAYMENT_RECEIVED",
		)
		.reduce((sum, p) => sum + p.commissionAmount, 0);

	useEffect(() => {
		setLoading(true);
		listPlacementsForUser()
			.then((result) => {
				setPlacements(result.items);
				setLoading(false);
			})
			.catch((err) => {
				setError(
					err instanceof Error ? err.message : "Failed to load placements",
				);
				setLoading(false);
			});
	}, []);

	async function handleUpdateStatus(placementId: string, status: string) {
		setError("");
		try {
			await updatePlacementStatus(placementId, status);
			const updated = await listPlacementsForUser();
			setPlacements(updated.items);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Failed to update placement status",
			);
		}
	}

	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Placements</h1>

			<div className="grid gap-4 md:grid-cols-3">
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Total Placements</CardDescription>
						<CardTitle className="text-2xl">{totalPlacements}</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Total Commission</CardDescription>
						<CardTitle className="text-2xl">
							{"\u09F3"}
							{totalCommission.toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardDescription>Pending Payments</CardDescription>
						<CardTitle className="text-2xl">
							{"\u09F3"}
							{pendingPayments.toLocaleString()}
						</CardTitle>
					</CardHeader>
				</Card>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			{loading ? (
				<div className="space-y-4">
					{[1, 2, 3].map((i) => (
						<Skeleton key={i} className="h-14 rounded-lg" />
					))}
				</div>
			) : placements.length === 0 ? (
				<Card>
					<CardContent className="py-8 text-center text-muted-foreground">
						No placements yet.
					</CardContent>
				</Card>
			) : (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Professional</TableHead>
							<TableHead>Recruiter</TableHead>
							<TableHead>Job</TableHead>
							<TableHead>Commission</TableHead>
							<TableHead>Status</TableHead>
							<TableHead className="text-right">Actions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{placements.map((placement) => (
							<TableRow key={placement.id}>
								<TableCell>
									{placement.professional?.name ?? "Unknown"}
								</TableCell>
								<TableCell>{placement.recruiter?.name ?? "Unknown"}</TableCell>
								<TableCell>{placement.job?.title ?? "-"}</TableCell>
								<TableCell className="font-medium">
									{"\u09F3"}
									{placement.commissionAmount.toLocaleString()}
								</TableCell>
								<TableCell>
									<Badge
										variant={
											(PLACEMENT_STATUS_VARIANT[placement.status] as
												| "outline"
												| "destructive"
												| "success"
												| "default") ?? "outline"
										}
									>
										{placement.status.replace(/_/g, " ")}
									</Badge>
								</TableCell>
								<TableCell className="text-right">
									<div className="flex justify-end gap-1">
										{placement.status === "PENDING_PAYMENT" && (
											<Button
												size="sm"
												variant="default"
												onClick={() =>
													handleUpdateStatus(placement.id, "PAYMENT_RECEIVED")
												}
											>
												Confirm Payment
											</Button>
										)}
										{placement.status === "PAYMENT_RECEIVED" && (
											<Button
												size="sm"
												variant="default"
												onClick={() =>
													handleUpdateStatus(placement.id, "COMPLETED")
												}
											>
												Complete
											</Button>
										)}
										{placement.status !== "CANCELLED" &&
											placement.status !== "COMPLETED" && (
												<Button
													size="sm"
													variant="destructive"
													onClick={() =>
														handleUpdateStatus(placement.id, "CANCELLED")
													}
												>
													Cancel
												</Button>
											)}
									</div>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</div>
	);
}
