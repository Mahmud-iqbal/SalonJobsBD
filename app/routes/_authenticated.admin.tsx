import {
	getDashboardStats,
	listDisputes,
	listPendingVerifications,
	listUsers,
	suspendUser,
	updateUserRole,
} from "@server/admin/functions";
import { ROLE_STATUS_COLORS } from "@shared/constants/status";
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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

export const Route = createFileRoute("/_authenticated/admin")({
	component: AdminConsolePage,
});

type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;
type UserItem = Awaited<ReturnType<typeof listUsers>>["items"][number];
type VerificationItem = Awaited<
	ReturnType<typeof listPendingVerifications>
>["identityVerifications"][number];
type DisputeItem = Awaited<ReturnType<typeof listDisputes>>["items"][number];

function AdminConsolePage() {
	Route.useRouteContext();

	const [stats, setStats] = useState<DashboardStats | null>(null);
	const [users, setUsers] = useState<UserItem[]>([]);
	const [verifications, setVerifications] = useState<VerificationItem[]>([]);
	const [disputes, setDisputes] = useState<DisputeItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [search, setSearch] = useState("");
	const [activeTab, setActiveTab] = useState("users");

	useEffect(() => {
		Promise.all([
			getDashboardStats().catch(() => null),
			listUsers().catch(() => []),
			listPendingVerifications().catch(() => []),
			listDisputes().catch(() => []),
		])
			.then(([s, uList, vList, dList]) => {
				setStats(s ?? null);
				setUsers(Array.isArray(uList) ? uList : uList.items);
				setVerifications(
					Array.isArray(vList)
						? vList
						: ([
								...vList.identityVerifications,
								...vList.backgroundChecks,
							] as VerificationItem[]),
				);
				setDisputes(Array.isArray(dList) ? dList : dList.items);
			})
			.catch((e) => {
				setError(e instanceof Error ? e.message : "Failed to load admin data");
			})
			.finally(() => setLoading(false));
	}, []);

	async function handleRoleChange(userId: string, role: string) {
		setError("");
		setSuccess("");
		try {
			await updateUserRole(userId, role);
			setUsers((prev) =>
				prev.map((u) => (u.id === userId ? { ...u, role } : u)),
			);
			setSuccess("Role updated.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to update role");
		}
	}

	async function handleSuspend(userId: string) {
		setError("");
		setSuccess("");
		try {
			await suspendUser(userId, "Suspended by admin");
			setUsers((prev) =>
				prev.map((u) => (u.id === userId ? { ...u, suspended: true } : u)),
			);
			setSuccess("User suspended.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to suspend user");
		}
	}

	const filteredUsers = users.filter(
		(u) =>
			u.name?.toLowerCase().includes(search.toLowerCase()) ||
			u.email?.toLowerCase().includes(search.toLowerCase()),
	);

	const roles = ["PROFESSIONAL", "RECRUITER", "ADMIN"];

	if (loading) {
		return (
			<div className="container mx-auto max-w-4xl space-y-6 p-6">
				<Skeleton className="h-8 w-48" />
				<div className="grid gap-4 md:grid-cols-4">
					{[1, 2, 3, 4].map((i) => (
						<Skeleton key={i} className="h-24" />
					))}
				</div>
				<Skeleton className="h-10 w-64" />
				{[1, 2, 3, 4, 5].map((i) => (
					<Skeleton key={i} className="h-12" />
				))}
			</div>
		);
	}

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Admin Console</h1>

			{error && <Alert variant="destructive">{error}</Alert>}
			{success && <Alert>{success}</Alert>}

			{stats && (
				<div className="grid gap-4 md:grid-cols-4">
					{Object.entries(stats).map(([key, value]) => {
						const label = key
							.replace(/([A-Z])/g, " $1")
							.replace(/^./, (s) => s.toUpperCase());
						return (
							<Card key={key}>
								<CardHeader className="pb-2">
									<CardDescription className="text-xs">{label}</CardDescription>
								</CardHeader>
								<CardContent>
									<span className="text-2xl font-bold">
										{typeof value === "number"
											? value.toLocaleString()
											: String(value ?? "N/A")}
									</span>
								</CardContent>
							</Card>
						);
					})}
				</div>
			)}

			<Tabs value={activeTab} onValueChange={setActiveTab}>
				<TabsList>
					<TabsTrigger value="users">Users</TabsTrigger>
					<TabsTrigger value="verifications">Verifications</TabsTrigger>
					<TabsTrigger value="disputes">Disputes</TabsTrigger>
				</TabsList>

				<TabsContent value="users" className="space-y-4">
					<Input
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder="Search users by name or email..."
						className="max-w-sm"
					/>

					{filteredUsers.length === 0 ? (
						<Card>
							<CardContent className="py-8 text-center text-muted-foreground">
								No users found.
							</CardContent>
						</Card>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Name</TableHead>
									<TableHead>Email</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredUsers.map((usr) => (
									<TableRow key={usr.id}>
										<TableCell className="font-medium">
											{usr.name || "Unnamed"}
										</TableCell>
										<TableCell className="text-sm text-muted-foreground">
											{usr.email}
										</TableCell>
										<TableCell>
											<Badge
												variant={ROLE_STATUS_COLORS[usr.role] ?? "outline"}
											>
												{usr.role}
											</Badge>
										</TableCell>
										<TableCell>
											{(usr as Record<string, unknown>).suspended ? (
												<Badge variant="destructive">Suspended</Badge>
											) : (
												<Badge variant="outline">Active</Badge>
											)}
										</TableCell>
										<TableCell>
											<div className="flex gap-2">
												<DropdownMenu>
													<DropdownMenuTrigger
														render={<Button variant="outline" size="sm" />}
													>
														Role
													</DropdownMenuTrigger>
													<DropdownMenuContent>
														{roles.map((r) => (
															<DropdownMenuItem
																key={r}
																onClick={() => handleRoleChange(usr.id, r)}
															>
																{r}
															</DropdownMenuItem>
														))}
													</DropdownMenuContent>
												</DropdownMenu>
												{!(usr as Record<string, unknown>).suspended && (
													<Button
														variant="destructive"
														size="sm"
														onClick={() => handleSuspend(usr.id)}
													>
														Suspend
													</Button>
												)}
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</TabsContent>

				<TabsContent value="verifications" className="space-y-4">
					{verifications.length === 0 ? (
						<Card>
							<CardContent className="py-8 text-center text-muted-foreground">
								No pending verifications.
							</CardContent>
						</Card>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>User</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Submitted</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{verifications.map((v) => (
									<TableRow key={v.id}>
										<TableCell className="font-medium">
											{((v as Record<string, unknown>).userName as string) ??
												"Unknown"}
										</TableCell>
										<TableCell>
											<Badge variant="secondary">
												{((v as Record<string, unknown>).type as string) ??
													"Document"}
											</Badge>
										</TableCell>
										<TableCell className="text-sm text-muted-foreground">
											{((v as Record<string, unknown>).createdAt as string) ??
												"N/A"}
										</TableCell>
										<TableCell>
											<div className="flex gap-2">
												<Button variant="outline" size="sm">
													Approve
												</Button>
												<Button variant="destructive" size="sm">
													Reject
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</TabsContent>

				<TabsContent value="disputes" className="space-y-4">
					{disputes.length === 0 ? (
						<Card>
							<CardContent className="py-8 text-center text-muted-foreground">
								No open disputes.
							</CardContent>
						</Card>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>ID</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Created</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{disputes.map((d) => (
									<TableRow key={d.id}>
										<TableCell className="font-mono text-sm">
											{d.id.slice(0, 8)}...
										</TableCell>
										<TableCell>
											<Badge
												variant={
													ROLE_STATUS_COLORS[
														(d as Record<string, unknown>).status as string
													] ?? "outline"
												}
											>
												{((d as Record<string, unknown>).status as string) ??
													"UNKNOWN"}
											</Badge>
										</TableCell>
										<TableCell className="text-sm text-muted-foreground">
											{((d as Record<string, unknown>).createdAt as string) ??
												"N/A"}
										</TableCell>
										<TableCell>
											<div className="flex gap-2">
												<Button variant="outline" size="sm">
													Resolve
												</Button>
												<Button variant="destructive" size="sm">
													Dismiss
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}
