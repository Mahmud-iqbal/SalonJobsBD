import {
	getPreferences,
	getUnreadCount,
	listNotifications,
	markAllRead,
	markAsRead,
	updatePreferences,
} from "@server/notification/functions";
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
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";

export const Route = createFileRoute("/_authenticated/notifications")({
	loader: async () => {
		const [allResult, unreadResult, preferences] = await Promise.all([
			listNotifications({
				type: null,
				unreadOnly: false,
				cursor: null,
				limit: 50,
			}),
			getUnreadCount(),
			getPreferences(),
		]);
		return {
			notifications: allResult.items,
			nextCursor: allResult.nextCursor,
			unreadCount: unreadResult.count,
			preferences,
		};
	},
	component: NotificationsPage,
});

type NotificationItem = {
	id: string;
	type: string;
	title: string;
	body: string;
	readAt: Date | string | null;
	createdAt: Date | string;
	payload?: Record<string, unknown>;
};

type Preference = {
	userId: string;
	eventTypes: string[] | null;
	emailEnabled: boolean;
	inAppEnabled: boolean;
};

function NotificationsPage() {
	const loaderData = Route.useLoaderData();
	const [notifications, setNotifications] = useState<NotificationItem[]>(
		loaderData.notifications as unknown as NotificationItem[],
	);
	const [unreadCount, setUnreadCount] = useState<number>(
		loaderData.unreadCount,
	);
	const [preferences, setPreferences] = useState<Preference>(
		loaderData.preferences as Preference,
	);
	const [filter, setFilter] = useState<"all" | "unread">("all");

	async function handleMarkRead(id: string) {
		try {
			await markAsRead(id);
			setNotifications((prev) =>
				prev.map((n) =>
					n.id === id ? { ...n, readAt: new Date().toISOString() } : n,
				),
			);
			setUnreadCount((prev) => Math.max(0, prev - 1));
		} catch {
			toast.add({ title: "Failed to mark as read", type: "error" });
		}
	}

	async function handleMarkAllRead() {
		try {
			const result = await markAllRead();
			setNotifications((prev) =>
				prev.map((n) =>
					n.readAt ? n : { ...n, readAt: new Date().toISOString() },
				),
			);
			setUnreadCount(0);
			toast.add({
				title: `${result.count} notifications marked as read`,
				type: "success",
			});
		} catch {
			toast.add({ title: "Failed to mark all as read", type: "error" });
		}
	}

	async function handleTogglePref(key: keyof Preference, value: unknown) {
		try {
			const updated = await updatePreferences({ [key]: value });
			setPreferences(updated as Preference);
			toast.add({ title: "Preferences updated", type: "success" });
		} catch {
			toast.add({ title: "Failed to update preferences", type: "error" });
		}
	}

	function formatTime(dateInput: Date | string) {
		const date = new Date(dateInput);
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffMin = Math.floor(diffMs / 60000);
		if (diffMin < 1) return "Just now";
		if (diffMin < 60) return `${diffMin}m ago`;
		const diffHr = Math.floor(diffMin / 60);
		if (diffHr < 24) return `${diffHr}h ago`;
		const diffDay = Math.floor(diffHr / 24);
		if (diffDay < 7) return `${diffDay}d ago`;
		return date.toLocaleDateString("en-BD", { month: "short", day: "numeric" });
	}

	function typeBadgeColor(type: string) {
		switch (type) {
			case "APPLICATION_RECEIVED":
			case "APPLICATION_STATUS_CHANGED":
				return "info";
			case "JOB_PUBLISHED":
			case "JOB_STATUS_CHANGED":
				return "success";
			case "MESSAGE_RECEIVED":
				return "warning";
			case "VERIFICATION_COMPLETED":
			case "BACKGROUND_CHECK_COMPLETED":
				return "success";
			case "PROFILE_REMINDER":
				return "warning";
			case "SYSTEM_ANNOUNCEMENT":
				return "outline";
			default:
				return "outline";
		}
	}

	const displayed =
		filter === "unread"
			? notifications.filter((n) => !n.readAt)
			: notifications;

	return (
		<div className="container mx-auto max-w-3xl space-y-6 p-6">
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-3">
					<h1 className="text-2xl font-bold">Notifications</h1>
					{unreadCount > 0 && (
						<Badge variant="warning">{unreadCount} unread</Badge>
					)}
				</div>
				{unreadCount > 0 && (
					<Button variant="outline" size="sm" onClick={handleMarkAllRead}>
						Mark all read
					</Button>
				)}
			</div>

			<Tabs
				value={filter}
				onValueChange={(v) => setFilter(v as "all" | "unread")}
			>
				<TabsList>
					<TabsTrigger value="all">All</TabsTrigger>
					<TabsTrigger value="unread">
						Unread
						{unreadCount > 0 && (
							<Badge variant="warning" className="ml-1.5 text-xs">
								{unreadCount}
							</Badge>
						)}
					</TabsTrigger>
				</TabsList>

				<TabsContent value="all" className="mt-4">
					<NotificationList
						items={displayed}
						onMarkRead={handleMarkRead}
						formatTime={formatTime}
						typeBadgeColor={typeBadgeColor}
					/>
				</TabsContent>

				<TabsContent value="unread" className="mt-4">
					<NotificationList
						items={displayed}
						onMarkRead={handleMarkRead}
						formatTime={formatTime}
						typeBadgeColor={typeBadgeColor}
					/>
				</TabsContent>
			</Tabs>

			<Separator />

			<Collapsible>
				<CollapsibleTrigger
					render={<button type="button" />}
					className="flex w-full items-center justify-between rounded-lg border p-4 text-left text-sm font-medium hover:bg-muted"
				>
					Notification Preferences
					<span className="text-muted-foreground">Expand</span>
				</CollapsibleTrigger>
				<CollapsibleContent className="mt-2 space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Settings</CardTitle>
							<CardDescription>
								Control how you receive notifications.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="flex items-center justify-between">
								<div>
									<p className="text-sm font-medium">In-app notifications</p>
									<p className="text-xs text-muted-foreground">
										Receive notifications within the app.
									</p>
								</div>
								<button
									type="button"
									onClick={() =>
										handleTogglePref("inAppEnabled", !preferences.inAppEnabled)
									}
									className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
										preferences.inAppEnabled ? "bg-primary" : "bg-muted"
									}`}
								>
									<span
										className={`pointer-events-none inline-block size-5 rounded-full bg-background shadow-lg transition-transform ${
											preferences.inAppEnabled
												? "translate-x-5"
												: "translate-x-0"
										}`}
									/>
								</button>
							</div>

							<Separator />

							<div className="flex items-center justify-between">
								<div>
									<p className="text-sm font-medium">Email notifications</p>
									<p className="text-xs text-muted-foreground">
										Receive notifications via email.
									</p>
								</div>
								<button
									type="button"
									onClick={() =>
										handleTogglePref("emailEnabled", !preferences.emailEnabled)
									}
									className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
										preferences.emailEnabled ? "bg-primary" : "bg-muted"
									}`}
								>
									<span
										className={`pointer-events-none inline-block size-5 rounded-full bg-background shadow-lg transition-transform ${
											preferences.emailEnabled
												? "translate-x-5"
												: "translate-x-0"
										}`}
									/>
								</button>
							</div>
						</CardContent>
					</Card>
				</CollapsibleContent>
			</Collapsible>
		</div>
	);
}

function NotificationList({
	items,
	onMarkRead,
	formatTime,
	typeBadgeColor,
}: {
	items: NotificationItem[];
	onMarkRead: (id: string) => void;
	formatTime: (dateInput: Date | string) => string;
	typeBadgeColor: (type: string) => string;
}) {
	if (items.length === 0) {
		return (
			<Card>
				<CardContent className="py-12 text-center text-muted-foreground">
					No notifications to display.
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="space-y-3">
			{items.map((n) => (
				<Card
					key={n.id}
					className={`transition-colors ${
						!n.readAt
							? "border-l-4 border-l-primary bg-primary/5"
							: "opacity-75"
					}`}
				>
					<CardContent className="flex items-start gap-4 pt-6">
						<div className="flex-1 min-w-0">
							<div className="flex items-center gap-2">
								<Badge variant={typeBadgeColor(n.type) as "info"}>
									{n.type.replace(/_/g, " ")}
								</Badge>
								{!n.readAt && (
									<span className="inline-block size-2 rounded-full bg-primary" />
								)}
							</div>
							<p className="mt-2 font-medium">{n.title}</p>
							<p className="mt-1 text-sm text-muted-foreground line-clamp-2">
								{n.body}
							</p>
							<p className="mt-2 text-xs text-muted-foreground">
								{formatTime(n.createdAt)}
							</p>
						</div>
						<div className="shrink-0">
							{!n.readAt && (
								<Button
									variant="ghost"
									size="sm"
									onClick={() => onMarkRead(n.id)}
								>
									Mark read
								</Button>
							)}
						</div>
					</CardContent>
				</Card>
			))}
		</div>
	);
}
