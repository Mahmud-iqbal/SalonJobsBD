import {
	getDispute,
	listDisputes,
	openDispute,
	updateDisputeStatus,
} from "@server/dispute/functions";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/disputes")({
	component: DisputesPage,
});

type DisputeItem = Awaited<ReturnType<typeof listDisputes>>["items"][number];
type DisputeDetail = Awaited<ReturnType<typeof getDispute>>;

const DISPUTE_STATUS_VARIANT: Record<string, string> = {
	OPEN: "default",
	IN_REVIEW: "secondary",
	RESOLVED: "success",
	DISMISSED: "destructive",
};

function DisputesPage() {
	const [disputes, setDisputes] = useState<DisputeItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [openNew, setOpenNew] = useState(false);
	const [newSummary, setNewSummary] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const [selectedDispute, setSelectedDispute] = useState<DisputeDetail | null>(
		null,
	);
	const [_detailLoading, setDetailLoading] = useState(false);
	const [statusUpdateNote, setStatusUpdateNote] = useState("");
	const [updatingStatus, setUpdatingStatus] = useState(false);

	useEffect(() => {
		setLoading(true);
		listDisputes()
			.then((result) => {
				setDisputes(result.items);
				setLoading(false);
			})
			.catch((err) => {
				setError(
					err instanceof Error ? err.message : "Failed to load disputes",
				);
				setLoading(false);
			});
	}, []);

	async function handleOpenDispute(e: React.FormEvent) {
		e.preventDefault();
		if (!newSummary.trim()) return;
		setSubmitting(true);
		setError("");
		try {
			await openDispute(undefined, newSummary.trim());
			setOpenNew(false);
			setNewSummary("");
			const updated = await listDisputes();
			setDisputes(updated.items);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to open dispute");
		}
		setSubmitting(false);
	}

	async function handleViewDetail(disputeId: string) {
		setDetailLoading(true);
		setStatusUpdateNote("");
		try {
			const detail = await getDispute(disputeId);
			setSelectedDispute(detail);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to load dispute");
		}
		setDetailLoading(false);
	}

	async function handleUpdateStatus(disputeId: string, status: string) {
		setUpdatingStatus(true);
		setError("");
		try {
			await updateDisputeStatus(
				disputeId,
				status,
				statusUpdateNote.trim() || undefined,
			);
			setStatusUpdateNote("");
			const detail = await getDispute(disputeId);
			setSelectedDispute(detail);
			const updated = await listDisputes();
			setDisputes(updated.items);
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to update dispute status",
			);
		}
		setUpdatingStatus(false);
	}

	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">Disputes</h1>
				<Dialog open={openNew} onOpenChange={setOpenNew}>
					<DialogTrigger render={<Button>Open New Dispute</Button>} />
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Open New Dispute</DialogTitle>
						</DialogHeader>
						<form onSubmit={handleOpenDispute} className="space-y-4">
							<div className="space-y-2">
								<label
									htmlFor="dispute-summary"
									className="text-sm font-medium"
								>
									Summary
								</label>
								<Textarea
									id="dispute-summary"
									value={newSummary}
									onChange={(e) => setNewSummary(e.target.value)}
									rows={5}
									placeholder="Describe the issue you want to report..."
									required
								/>
							</div>
							<Button
								type="submit"
								disabled={submitting || !newSummary.trim()}
								className="w-full"
							>
								{submitting ? "Submitting..." : "Submit Dispute"}
							</Button>
						</form>
					</DialogContent>
				</Dialog>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			{selectedDispute ? (
				<div className="space-y-4">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setSelectedDispute(null)}
					>
						Back to list
					</Button>
					<Card>
						<CardHeader>
							<div className="flex items-start justify-between">
								<div className="space-y-1">
									<CardTitle>Dispute Details</CardTitle>
									<p className="text-sm text-muted-foreground">
										Opened{" "}
										{new Date(selectedDispute.createdAt).toLocaleDateString()}
									</p>
								</div>
								<Badge
									variant={
										(DISPUTE_STATUS_VARIANT[selectedDispute.status] as
											| "outline"
											| "destructive"
											| "success"
											| "default"
											| "secondary") ?? "outline"
									}
								>
									{selectedDispute.status}
								</Badge>
							</div>
						</CardHeader>
						<CardContent className="space-y-4">
							<div>
								<p className="text-sm font-medium text-muted-foreground">
									Reported by
								</p>
								<p className="text-sm">
									{selectedDispute.reporter?.name ?? "Unknown"}
								</p>
							</div>
							{selectedDispute.transaction && (
								<div>
									<p className="text-sm font-medium text-muted-foreground">
										Related Transaction
									</p>
									<p className="text-sm">
										{"\u09F3"}
										{selectedDispute.transaction.amount.toLocaleString()} -{" "}
										{selectedDispute.transaction.description ??
											"No description"}
									</p>
								</div>
							)}
							<div>
								<p className="text-sm font-medium text-muted-foreground">
									Summary
								</p>
								<p className="text-sm">{selectedDispute.summary}</p>
							</div>
							{selectedDispute.resolutionNote && (
								<>
									<Separator />
									<div>
										<p className="text-sm font-medium text-muted-foreground">
											Resolution Note
										</p>
										<p className="text-sm">{selectedDispute.resolutionNote}</p>
									</div>
								</>
							)}
							{selectedDispute.status !== "RESOLVED" &&
								selectedDispute.status !== "DISMISSED" && (
									<>
										<Separator />
										<div className="space-y-2">
											<label
												htmlFor="resolution-note"
												className="text-sm font-medium"
											>
												Resolution Note (optional)
											</label>
											<Textarea
												id="resolution-note"
												value={statusUpdateNote}
												onChange={(e) => setStatusUpdateNote(e.target.value)}
												rows={2}
												placeholder="Add a note..."
											/>
											<div className="flex gap-2">
												<Button
													size="sm"
													variant="default"
													disabled={updatingStatus}
													onClick={() =>
														handleUpdateStatus(selectedDispute.id, "RESOLVED")
													}
												>
													Mark Resolved
												</Button>
												<Button
													size="sm"
													variant="destructive"
													disabled={updatingStatus}
													onClick={() =>
														handleUpdateStatus(selectedDispute.id, "DISMISSED")
													}
												>
													Dismiss
												</Button>
											</div>
										</div>
									</>
								)}
						</CardContent>
					</Card>
				</div>
			) : loading ? (
				<div className="space-y-4">
					{[1, 2, 3].map((i) => (
						<Skeleton key={i} className="h-20 rounded-lg" />
					))}
				</div>
			) : disputes.length === 0 ? (
				<Card>
					<CardContent className="py-8 text-center text-muted-foreground">
						No disputes yet.
					</CardContent>
				</Card>
			) : (
				<div className="space-y-3">
					{disputes.map((dispute) => (
						<Card
							key={dispute.id}
							className="cursor-pointer transition-colors hover:bg-muted/50"
							onClick={() => handleViewDetail(dispute.id)}
						>
							<CardContent className="flex items-center justify-between py-4">
								<div className="space-y-1">
									<p className="font-medium line-clamp-1">{dispute.summary}</p>
									<p className="text-sm text-muted-foreground">
										{new Date(dispute.createdAt).toLocaleDateString()}
									</p>
								</div>
								<Badge
									variant={
										(DISPUTE_STATUS_VARIANT[dispute.status] as
											| "outline"
											| "destructive"
											| "success"
											| "default"
											| "secondary") ?? "outline"
									}
								>
									{dispute.status}
								</Badge>
							</CardContent>
						</Card>
					))}
				</div>
			)}
		</div>
	);
}
