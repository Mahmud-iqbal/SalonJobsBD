import {
	getSupportedLocales,
	getUserLocale,
	setUserLocale,
} from "@server/localization/functions";
import {
	getPreferences,
	updatePreferences,
} from "@server/notification/functions";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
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

export const Route = createFileRoute("/_authenticated/settings")({
	component: SettingsPage,
});

type LocaleOption = { code: string; label: string };

function Toggle({
	checked,
	onCheckedChange,
	disabled,
}: {
	checked: boolean;
	onCheckedChange: (v: boolean) => void;
	disabled?: boolean;
}) {
	return (
		<button
			type="button"
			disabled={disabled}
			onClick={() => onCheckedChange(!checked)}
			className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
				checked ? "bg-primary" : "bg-muted"
			} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
		>
			<span
				className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
					checked ? "translate-x-5" : "translate-x-0"
				}`}
			/>
		</button>
	);
}

function SettingsPage() {
	const { user } = Route.useRouteContext();
	const u = user as Record<string, unknown>;
	const userId = u.id as string;

	const [locales, setLocales] = useState<LocaleOption[]>([]);
	const [currentLocale, setCurrentLocale] = useState("");
	const [loadingLocale, setLoadingLocale] = useState(true);
	const [savingLocale, setSavingLocale] = useState(false);

	const [loadingPrefs, setLoadingPrefs] = useState(true);
	const [savingPrefs, setSavingPrefs] = useState(false);

	const [emailJobs, setEmailJobs] = useState(false);
	const [emailApplications, setEmailApplications] = useState(false);
	const [emailMessages, setEmailMessages] = useState(false);
	const [emailPromotions, setEmailPromotions] = useState(false);
	const [inAppJobs, setInAppJobs] = useState(false);
	const [inAppApplications, setInAppApplications] = useState(false);
	const [inAppMessages, setInAppMessages] = useState(false);
	const [inAppPromotions, setInAppPromotions] = useState(false);

	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	useEffect(() => {
		try {
			const supportedLocales = getSupportedLocales();
			setLocales(
				supportedLocales.map((l) => ({
					code: l,
					label: l === "bn" ? "বাংলা" : "English",
				})),
			);
		} catch (e) {
			setError(
				e instanceof Error ? e.message : "Failed to load locale settings",
			);
		}

		getUserLocale(userId)
			.then((loc) => {
				if (loc) setCurrentLocale(loc);
			})
			.catch((e) =>
				setError(
					e instanceof Error ? e.message : "Failed to load locale settings",
				),
			)
			.finally(() => setLoadingLocale(false));

		getPreferences()
			.then((p) => {
				if (p) {
					const eventTypes = (p.eventTypes as Record<string, boolean>) ?? {};
					setEmailJobs(eventTypes.jobs ?? p.emailEnabled ?? false);
					setEmailApplications(
						eventTypes.applications ?? p.emailEnabled ?? false,
					);
					setEmailMessages(eventTypes.messages ?? p.emailEnabled ?? false);
					setEmailPromotions(eventTypes.promotions ?? p.emailEnabled ?? false);
					setInAppJobs(eventTypes.inAppJobs ?? p.inAppEnabled ?? false);
					setInAppApplications(
						eventTypes.inAppApplications ?? p.inAppEnabled ?? false,
					);
					setInAppMessages(eventTypes.inAppMessages ?? p.inAppEnabled ?? false);
					setInAppPromotions(
						eventTypes.inAppPromotions ?? p.inAppEnabled ?? false,
					);
				}
			})
			.catch((e) =>
				setError(e instanceof Error ? e.message : "Failed to load preferences"),
			)
			.finally(() => setLoadingPrefs(false));
	}, [userId]);

	async function handleSaveLocale() {
		setSavingLocale(true);
		setError("");
		setSuccess("");
		try {
			await setUserLocale(userId, currentLocale as "bn" | "en");
			setSuccess("Language updated.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to save locale");
		}
		setSavingLocale(false);
	}

	async function handleSavePreferences() {
		setSavingPrefs(true);
		setError("");
		setSuccess("");
		try {
			await updatePreferences({
				eventTypes: {
					jobs: emailJobs,
					applications: emailApplications,
					messages: emailMessages,
					promotions: emailPromotions,
					inAppJobs,
					inAppApplications,
					inAppMessages,
					inAppPromotions,
				},
				emailEnabled:
					emailJobs || emailApplications || emailMessages || emailPromotions,
				inAppEnabled:
					inAppJobs || inAppApplications || inAppMessages || inAppPromotions,
			});
			setSuccess("Notification preferences updated.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to save preferences");
		}
		setSavingPrefs(false);
	}

	return (
		<div className="container mx-auto max-w-2xl space-y-6 p-6">
			<h1 className="text-2xl font-bold">Settings</h1>

			{error && <Alert variant="destructive">{error}</Alert>}
			{success && <Alert>{success}</Alert>}

			<Card>
				<CardHeader>
					<CardTitle>Language Preference</CardTitle>
					<CardDescription>
						Choose your preferred language for the interface.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{loadingLocale ? (
						<Skeleton className="h-10 w-48" />
					) : (
						<div className="flex items-end gap-4">
							<div className="flex-1 space-y-2">
								<Label>Language</Label>
								<Select
									value={currentLocale}
									onValueChange={(v) => setCurrentLocale(v ?? "")}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select language" />
									</SelectTrigger>
									<SelectContent>
										{locales.map((l) => (
											<SelectItem key={l.code} value={l.code}>
												{l.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<Button onClick={handleSaveLocale} disabled={savingLocale}>
								{savingLocale ? "Saving..." : "Save"}
							</Button>
						</div>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Notification Preferences</CardTitle>
					<CardDescription>
						Control which notifications you receive via email and in-app.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					{loadingPrefs ? (
						<div className="space-y-3">
							{[1, 2, 3, 4].map((i) => (
								<Skeleton key={i} className="h-10" />
							))}
						</div>
					) : (
						<>
							<div className="space-y-3">
								<h3 className="text-sm font-medium">Email Notifications</h3>
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">Job Alerts</Label>
										<Toggle
											checked={emailJobs}
											onCheckedChange={setEmailJobs}
										/>
									</div>
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">
											Application Updates
										</Label>
										<Toggle
											checked={emailApplications}
											onCheckedChange={setEmailApplications}
										/>
									</div>
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">Messages</Label>
										<Toggle
											checked={emailMessages}
											onCheckedChange={setEmailMessages}
										/>
									</div>
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">Promotions</Label>
										<Toggle
											checked={emailPromotions}
											onCheckedChange={setEmailPromotions}
										/>
									</div>
								</div>
							</div>

							<Separator />

							<div className="space-y-3">
								<h3 className="text-sm font-medium">In-App Notifications</h3>
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">Job Alerts</Label>
										<Toggle
											checked={inAppJobs}
											onCheckedChange={setInAppJobs}
										/>
									</div>
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">
											Application Updates
										</Label>
										<Toggle
											checked={inAppApplications}
											onCheckedChange={setInAppApplications}
										/>
									</div>
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">Messages</Label>
										<Toggle
											checked={inAppMessages}
											onCheckedChange={setInAppMessages}
										/>
									</div>
									<div className="flex items-center justify-between">
										<Label className="text-sm font-normal">Promotions</Label>
										<Toggle
											checked={inAppPromotions}
											onCheckedChange={setInAppPromotions}
										/>
									</div>
								</div>
							</div>

							<Button onClick={handleSavePreferences} disabled={savingPrefs}>
								{savingPrefs ? "Saving..." : "Save Preferences"}
							</Button>
						</>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
