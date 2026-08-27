import {
	createPromotion,
	listPromotionsForUser,
	updatePromotionStatus,
} from "@server/promotion/functions";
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
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/promotions")({
	component: PromotionsPage,
});

const PROMOTION_TYPES = [
	{
		type: "FEATURED_JOB",
		name: "Featured Job",
		price: 500,
		description: "Highlight your job posting at the top of search results.",
	},
	{
		type: "FEATURED_PROFILE",
		name: "Featured Profile",
		price: 300,
		description: "Showcase your profile to recruiters on the homepage.",
	},
	{
		type: "BANNER_AD",
		name: "Banner Ad",
		price: 1000,
		description:
			"Display a banner ad across the platform for maximum visibility.",
	},
	{
		type: "SPONSORED_LISTING",
		name: "Sponsored Listing",
		price: 200,
		description: "Sponsor a listing to appear in promoted positions.",
	},
] as const;

type PromotionItem = Awaited<
	ReturnType<typeof listPromotionsForUser>
>["items"][number];

function PromotionsPage() {
	Route.useRouteContext();

	const [promotions, setPromotions] = useState<PromotionItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [creating, setCreating] = useState(false);

	const [selectedType, setSelectedType] = useState("");
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [budget, setBudget] = useState("");

	useEffect(() => {
		listPromotionsForUser()
			.then((result) => setPromotions(result.items))
			.catch((e) =>
				setError(e instanceof Error ? e.message : "Failed to load promotions"),
			)
			.finally(() => setLoading(false));
	}, []);

	function openCreate(type: string) {
		setSelectedType(type);
		setStartDate("");
		setEndDate("");
		setBudget("");
		setCreateDialogOpen(true);
	}

	async function handleCreate(e: React.FormEvent) {
		e.preventDefault();
		setCreating(true);
		setError("");
		setSuccess("");
		try {
			await createPromotion({
				type: selectedType as
					| "FEATURED_JOB"
					| "FEATURED_PROFILE"
					| "BANNER_AD"
					| "SPONSORED_LISTING",
				startDate,
				endDate,
				budget: budget ? Number(budget) : undefined,
			});
			const updated = await listPromotionsForUser();
			setPromotions(updated.items);
			setCreateDialogOpen(false);
			setSuccess("Promotion created successfully.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to create promotion");
		}
		setCreating(false);
	}

	async function handleStatusUpdate(id: string, status: string) {
		try {
			await updatePromotionStatus(id, status);
			const updated = await listPromotionsForUser();
			setPromotions(updated.items);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to update status");
		}
	}

	function statusVariant(s: string) {
		if (s === "ACTIVE" || s === "COMPLETED") return "default" as const;
		if (s === "PENDING") return "secondary" as const;
		return "outline" as const;
	}

	const activePromotions = promotions.filter((p) => p.status === "ACTIVE");
	const otherPromotions = promotions.filter((p) => p.status !== "ACTIVE");

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Promotions & Advertising</h1>

			{error && <Alert variant="destructive">{error}</Alert>}
			{success && <Alert>{success}</Alert>}

			<div className="grid gap-4 md:grid-cols-2">
				{PROMOTION_TYPES.map((pt) => (
					<Card
						key={pt.type}
						className="cursor-pointer transition-colors hover:bg-muted/50"
						onClick={() => openCreate(pt.type)}
					>
						<CardHeader>
							<CardTitle className="flex items-center justify-between text-base">
								{pt.name}
								<span className="text-lg font-bold">
									{"\u09F3"}
									{pt.price.toLocaleString()}
								</span>
							</CardTitle>
							<CardDescription>{pt.description}</CardDescription>
						</CardHeader>
					</Card>
				))}
			</div>

			<Separator />

			{loading ? (
				<div className="space-y-4">
					<Skeleton className="h-8 w-48" />
					{[1, 2, 3].map((i) => (
						<Skeleton key={i} className="h-16" />
					))}
				</div>
			) : promotions.length === 0 ? (
				<Card>
					<CardContent className="py-12 text-center text-muted-foreground">
						No promotions yet. Click a promotion type above to get started.
					</CardContent>
				</Card>
			) : (
				<div className="space-y-6">
					{activePromotions.length > 0 && (
						<div className="space-y-3">
							<h2 className="text-lg font-semibold">Active Promotions</h2>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Type</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Date Range</TableHead>
										<TableHead>Impressions</TableHead>
										<TableHead>Clicks</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{activePromotions.map((p) => (
										<TableRow key={p.id}>
											<TableCell className="font-medium">
												{p.type.replace(/_/g, " ")}
											</TableCell>
											<TableCell>
												<Badge variant={statusVariant(p.status)}>
													{p.status}
												</Badge>
											</TableCell>
											<TableCell className="text-sm text-muted-foreground">
												{p.startDate
													? new Date(p.startDate).toLocaleDateString()
													: "N/A"}{" "}
												-{" "}
												{p.endDate
													? new Date(p.endDate).toLocaleDateString()
													: "N/A"}
											</TableCell>
											<TableCell>
												{(p.impressions ?? 0).toLocaleString()}
											</TableCell>
											<TableCell>{(p.clicks ?? 0).toLocaleString()}</TableCell>
											<TableCell>
												<Button
													variant="outline"
													size="sm"
													onClick={() => handleStatusUpdate(p.id, "PAUSED")}
												>
													Pause
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}

					{otherPromotions.length > 0 && (
						<div className="space-y-3">
							<h2 className="text-lg font-semibold">Past Promotions</h2>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Type</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Date Range</TableHead>
										<TableHead>Impressions</TableHead>
										<TableHead>Clicks</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{otherPromotions.map((p) => (
										<TableRow key={p.id}>
											<TableCell className="font-medium">
												{p.type.replace(/_/g, " ")}
											</TableCell>
											<TableCell>
												<Badge variant={statusVariant(p.status)}>
													{p.status}
												</Badge>
											</TableCell>
											<TableCell className="text-sm text-muted-foreground">
												{p.startDate
													? new Date(p.startDate).toLocaleDateString()
													: "N/A"}{" "}
												-{" "}
												{p.endDate
													? new Date(p.endDate).toLocaleDateString()
													: "N/A"}
											</TableCell>
											<TableCell>
												{(p.impressions ?? 0).toLocaleString()}
											</TableCell>
											<TableCell>{(p.clicks ?? 0).toLocaleString()}</TableCell>
											<TableCell>
												{p.status === "PAUSED" && (
													<Button
														variant="outline"
														size="sm"
														onClick={() => handleStatusUpdate(p.id, "ACTIVE")}
													>
														Resume
													</Button>
												)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</div>
			)}

			<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Create Promotion</DialogTitle>
						<DialogDescription>
							Set up your{" "}
							{PROMOTION_TYPES.find((pt) => pt.type === selectedType)?.name ??
								"promotion"}
							.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handleCreate} className="space-y-4">
						<div className="space-y-2">
							<Label>Type</Label>
							<Select
								value={selectedType}
								onValueChange={(v) => setSelectedType(v ?? "")}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{PROMOTION_TYPES.map((pt) => (
										<SelectItem key={pt.type} value={pt.type}>
											{pt.name} - {"\u09F3"}
											{pt.price.toLocaleString()}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Start Date</Label>
								<Input
									type="date"
									value={startDate}
									onChange={(e) => setStartDate(e.target.value)}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label>End Date</Label>
								<Input
									type="date"
									value={endDate}
									onChange={(e) => setEndDate(e.target.value)}
									required
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label>Budget (BDT, optional)</Label>
							<Input
								type="number"
								min={0}
								value={budget}
								onChange={(e) => setBudget(e.target.value)}
								placeholder="Override default price"
							/>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setCreateDialogOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={creating || !selectedType}>
								{creating ? "Creating..." : "Create Promotion"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
