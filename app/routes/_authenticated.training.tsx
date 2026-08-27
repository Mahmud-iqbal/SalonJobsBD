import {
	createTrainingProvider,
	listBookings,
	listTrainingProviders,
	requestBooking,
	updateBookingStatus,
} from "@server/training/functions";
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
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/training")({
	component: TrainingPage,
});

type Provider = Awaited<ReturnType<typeof listTrainingProviders>>[number];
type Booking = Awaited<ReturnType<typeof listBookings>>[number];

const BOOKING_STATUS_VARIANT: Record<string, string> = {
	PENDING: "outline",
	ACCEPTED: "success",
	CONFIRMED: "success",
	COMPLETED: "success",
	CANCELLED: "destructive",
};

function TrainingPage() {
	const { user } = Route.useRouteContext();
	const u = user as Record<string, unknown>;
	const role = (u.role as string) ?? "";

	const [providers, setProviders] = useState<Provider[]>([]);
	const [bookings, setBookings] = useState<Booking[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
	const [selectedProvider, setSelectedProvider] = useState<Provider | null>(
		null,
	);
	const [requestingBooking, setRequestingBooking] = useState(false);

	const [bookingDate, setBookingDate] = useState("");
	const [bookingTime, setBookingTime] = useState("");
	const [bookingDuration, setBookingDuration] = useState("60");
	const [bookingSkill, setBookingSkill] = useState("");

	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [savingProfile, setSavingProfile] = useState(false);
	const [providerBio, setProviderBio] = useState("");
	const [providerSpecialties, setProviderSpecialties] = useState("");
	const [providerRate, setProviderRate] = useState("");
	const [providerLocation, setProviderLocation] = useState("");

	useEffect(() => {
		setLoading(true);
		listTrainingProviders()
			.then((p) => {
				setProviders(p);
				setLoading(false);
			})
			.catch((err) => {
				setError(
					err instanceof Error ? err.message : "Failed to load trainers",
				);
				setLoading(false);
			});
	}, []);

	function loadBookings() {
		setLoading(true);
		listBookings()
			.then((b) => {
				setBookings(b);
				setLoading(false);
			})
			.catch((err) => {
				setError(
					err instanceof Error ? err.message : "Failed to load bookings",
				);
				setLoading(false);
			});
	}

	function openBookingDialog(provider: Provider) {
		setSelectedProvider(provider);
		setBookingDate("");
		setBookingTime("");
		setBookingDuration("60");
		setBookingSkill("");
		setBookingDialogOpen(true);
	}

	async function handleRequestBooking() {
		if (!selectedProvider || !bookingDate || !bookingTime || !bookingDuration)
			return;
		setRequestingBooking(true);
		setError("");
		try {
			await requestBooking(selectedProvider.id, {
				proposedDate: bookingDate,
				proposedTime: bookingTime,
				durationMinutes: Number(bookingDuration),
				skillId: bookingSkill || undefined,
			});
			setBookingDialogOpen(false);
			loadBookings();
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to request booking",
			);
		}
		setRequestingBooking(false);
	}

	async function handleBookingAction(bookingId: string, status: string) {
		setError("");
		try {
			await updateBookingStatus(bookingId, status);
			const updated = await listBookings();
			setBookings(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to update booking");
		}
	}

	async function handleCreateProfile(e: React.FormEvent) {
		e.preventDefault();
		setSavingProfile(true);
		setError("");
		try {
			await createTrainingProvider({
				bio: providerBio || undefined,
				specialties: providerSpecialties
					.split(",")
					.map((s) => s.trim())
					.filter(Boolean),
				hourlyRate: Number(providerRate),
				currency: "BDT",
				location: providerLocation || undefined,
			});
			setCreateDialogOpen(false);
			const updated = await listTrainingProviders();
			setProviders(updated);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to create profile");
		}
		setSavingProfile(false);
	}

	function getBookingActions(booking: Booking) {
		const isTrainer = booking.trainerId === (u.id as string);
		const isTrainee = booking.traineeId === (u.id as string);
		const actions: Array<{ label: string; status: string; variant: string }> =
			[];

		if (isTrainer && booking.status === "PENDING") {
			actions.push({ label: "Accept", status: "ACCEPTED", variant: "default" });
			actions.push({
				label: "Cancel",
				status: "CANCELLED",
				variant: "destructive",
			});
		}
		if (isTrainer && booking.status === "ACCEPTED") {
			actions.push({
				label: "Confirm",
				status: "CONFIRMED",
				variant: "default",
			});
		}
		if (isTrainer && booking.status === "CONFIRMED") {
			actions.push({
				label: "Complete",
				status: "COMPLETED",
				variant: "default",
			});
		}
		if (isTrainee && booking.status === "PENDING") {
			actions.push({
				label: "Cancel",
				status: "CANCELLED",
				variant: "destructive",
			});
		}

		return actions;
	}

	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">Training</h1>
				{role === "PROFESSIONAL" && (
					<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
						<DialogTrigger render={<Button>Become a Trainer</Button>} />
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Create Training Profile</DialogTitle>
							</DialogHeader>
							<form onSubmit={handleCreateProfile} className="space-y-4">
								<div className="space-y-2">
									<Label>Bio</Label>
									<Textarea
										value={providerBio}
										onChange={(e) => setProviderBio(e.target.value)}
										rows={3}
										placeholder="Describe your expertise..."
									/>
								</div>
								<div className="space-y-2">
									<Label>Specialties (comma-separated)</Label>
									<Input
										value={providerSpecialties}
										onChange={(e) => setProviderSpecialties(e.target.value)}
										placeholder="e.g. Hair Cutting, Coloring, Styling"
									/>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Hourly Rate (BDT)</Label>
										<Input
											type="number"
											min={0}
											value={providerRate}
											onChange={(e) => setProviderRate(e.target.value)}
											required
										/>
									</div>
									<div className="space-y-2">
										<Label>Location</Label>
										<Input
											value={providerLocation}
											onChange={(e) => setProviderLocation(e.target.value)}
											placeholder="e.g. Dhaka"
										/>
									</div>
								</div>
								<Button type="submit" disabled={savingProfile || !providerRate}>
									{savingProfile ? "Creating..." : "Create Profile"}
								</Button>
							</form>
						</DialogContent>
					</Dialog>
				)}
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			<Tabs defaultValue="browse">
				<TabsList variant="line">
					<TabsTrigger value="browse">Browse Trainers</TabsTrigger>
					<TabsTrigger value="bookings">My Bookings</TabsTrigger>
				</TabsList>

				<TabsContent value="browse">
					{loading ? (
						<div className="grid gap-4 pt-4 md:grid-cols-2 lg:grid-cols-3">
							{[1, 2, 3, 4, 5, 6].map((i) => (
								<Skeleton key={i} className="h-56 rounded-lg" />
							))}
						</div>
					) : providers.length === 0 ? (
						<Card className="mt-4">
							<CardContent className="py-8 text-center text-muted-foreground">
								No trainers available yet.
							</CardContent>
						</Card>
					) : (
						<div className="grid gap-4 pt-4 md:grid-cols-2 lg:grid-cols-3">
							{providers.map((provider) => (
								<Card key={provider.id}>
									<CardHeader className="pb-2">
										<CardTitle className="text-lg">Trainer</CardTitle>
										<CardDescription>
											{provider.location ?? "No location"}
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										{provider.specialties?.length > 0 && (
											<div className="flex flex-wrap gap-1">
												{provider.specialties.map((s) => (
													<Badge
														key={s}
														variant="secondary"
														className="text-xs"
													>
														{s}
													</Badge>
												))}
											</div>
										)}
										{provider.bio && (
											<p className="line-clamp-2 text-sm text-muted-foreground">
												{provider.bio}
											</p>
										)}
										<Separator />
										<div className="flex items-center justify-between">
											<span className="text-lg font-semibold">
												{"\u09F3"}
												{provider.hourlyRate?.toLocaleString() ?? "N/A"}/hr
											</span>
											<Button
												size="sm"
												onClick={() => openBookingDialog(provider)}
											>
												Request Booking
											</Button>
										</div>
									</CardContent>
								</Card>
							))}
						</div>
					)}
				</TabsContent>

				<TabsContent value="bookings">
					{loading ? (
						<div className="space-y-4 pt-4">
							{[1, 2, 3].map((i) => (
								<Skeleton key={i} className="h-16 rounded-lg" />
							))}
						</div>
					) : bookings.length === 0 ? (
						<Card className="mt-4">
							<CardContent className="py-8 text-center text-muted-foreground">
								No bookings yet. Browse trainers to request a session.
							</CardContent>
						</Card>
					) : (
						<Table className="mt-4">
							<TableHeader>
								<TableRow>
									<TableHead>Date</TableHead>
									<TableHead>Time</TableHead>
									<TableHead>Duration</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{bookings.map((booking) => (
									<TableRow key={booking.id}>
										<TableCell>
											{booking.proposedDate
												? new Date(
														String(booking.proposedDate),
													).toLocaleDateString()
												: "-"}
										</TableCell>
										<TableCell>{booking.proposedTime ?? "-"}</TableCell>
										<TableCell>{booking.durationMinutes} min</TableCell>
										<TableCell>
											{booking.traineeId === (u.id as string)
												? "Trainee"
												: "Trainer"}
										</TableCell>
										<TableCell>
											<Badge
												variant={
													(BOOKING_STATUS_VARIANT[booking.status] as
														| "outline"
														| "destructive"
														| "success"
														| "default") ?? "outline"
												}
											>
												{booking.status}
											</Badge>
										</TableCell>
										<TableCell className="text-right">
											<div className="flex justify-end gap-1">
												{getBookingActions(booking).map((action) => (
													<Button
														key={action.status}
														size="sm"
														variant={
															action.variant as
																| "default"
																| "destructive"
																| "outline"
														}
														onClick={() =>
															handleBookingAction(booking.id, action.status)
														}
													>
														{action.label}
													</Button>
												))}
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</TabsContent>
			</Tabs>

			<Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Request Booking with Trainer</DialogTitle>
					</DialogHeader>
					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Date</Label>
								<Input
									type="date"
									value={bookingDate}
									onChange={(e) => setBookingDate(e.target.value)}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label>Time</Label>
								<Input
									type="time"
									value={bookingTime}
									onChange={(e) => setBookingTime(e.target.value)}
									required
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label>Duration</Label>
							<Select
								value={bookingDuration}
								onValueChange={(v) => setBookingDuration(v ?? "60")}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="30">30 minutes</SelectItem>
									<SelectItem value="60">60 minutes</SelectItem>
									<SelectItem value="90">90 minutes</SelectItem>
									<SelectItem value="120">120 minutes</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Preferred Skill (optional)</Label>
							<Input
								value={bookingSkill}
								onChange={(e) => setBookingSkill(e.target.value)}
								placeholder="e.g. Advanced Hair Coloring"
							/>
						</div>
						<Button
							onClick={handleRequestBooking}
							disabled={requestingBooking || !bookingDate || !bookingTime}
							className="w-full"
						>
							{requestingBooking ? "Submitting..." : "Submit Request"}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
