import {
	getIdentityStatus,
	requestBackgroundCheck,
	requestIdentityVerification,
} from "@server/verification/functions";
import { ROLE_STATUS_COLORS } from "@shared/constants/status";
import { IDENTITY_PROVIDERS } from "@shared/schemas/verification";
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
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

export const Route = createFileRoute("/_authenticated/verification")({
	loader: async () => {
		const identityResult = await getIdentityStatus();
		const latestIdentity = identityResult[0] ?? null;
		return { latestIdentity, latestBgCheck: null };
	},
	component: VerificationPage,
});

type IdentityRecord = {
	id: string;
	status: string;
	provider: string | null;
	requestedAt: Date | string | null;
	completedAt: Date | string | null;
} | null;

type BgCheckRecord = {
	id: string;
	status: string;
	requestedAt: Date | string | null;
	completedAt: Date | string | null;
	consentGiven: boolean;
} | null;

function VerificationPage() {
	const { latestIdentity, latestBgCheck } = Route.useLoaderData();

	const [identity, setIdentity] = useState<IdentityRecord>(
		latestIdentity as IdentityRecord,
	);
	const [bgCheck, setBgCheck] = useState<BgCheckRecord>(
		latestBgCheck as BgCheckRecord,
	);
	const [loadingIdentity, setLoadingIdentity] = useState(false);
	const [loadingBg, setLoadingBg] = useState(false);
	const [identityProvider, setIdentityProvider] = useState<string>("");
	const [error, setError] = useState("");

	const identityStatus = identity?.status ?? "NOT_STARTED";
	const bgStatus = bgCheck?.status ?? "NOT_STARTED";

	const canRequestIdentity = ["NOT_STARTED", "FAILED", "EXPIRED"].includes(
		identityStatus,
	);
	const canRequestBg = [
		"NOT_STARTED",
		"FAILED",
		"EXPIRED",
		"CANCELLED",
	].includes(bgStatus);

	async function handleRequestIdentity() {
		if (!identityProvider) {
			setError("Please select a verification provider");
			return;
		}
		setError("");
		setLoadingIdentity(true);
		try {
			const result = await requestIdentityVerification({
				provider: identityProvider,
			});
			setIdentity(result as IdentityRecord);
			toast.add({
				title: "Identity verification requested",
				type: "success",
			});
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to request verification",
			);
		}
		setLoadingIdentity(false);
	}

	async function handleRequestBgCheck() {
		setError("");
		setLoadingBg(true);
		try {
			const result = await requestBackgroundCheck({ consentGiven: true });
			setBgCheck(result as BgCheckRecord);
			toast.add({
				title: "Background check requested",
				type: "success",
			});
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Failed to request background check",
			);
		}
		setLoadingBg(false);
	}

	function statusBadge(status: string) {
		const variant = ROLE_STATUS_COLORS[status] ?? "outline";
		return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>;
	}

	function formatDate(dateInput: Date | string | null) {
		if (!dateInput) return "N/A";
		return new Date(dateInput).toLocaleDateString("en-BD", {
			year: "numeric",
			month: "short",
			day: "numeric",
		});
	}

	const providerLabels: Record<string, string> = {
		nid_verification: "National ID (NID)",
		passport: "Passport",
		driving_license: "Driving License",
	};

	return (
		<div className="container mx-auto max-w-3xl space-y-6 p-6">
			<div>
				<h1 className="text-2xl font-bold">Verification & Background Checks</h1>
				<p className="mt-1 text-muted-foreground">
					Complete verifications to increase your trustworthiness on the
					platform.
				</p>
			</div>

			{error && (
				<div className="rounded-md bg-danger/10 p-3 text-sm text-danger">
					{error}
				</div>
			)}

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						Identity Verification
						{statusBadge(identityStatus)}
					</CardTitle>
					<CardDescription>
						Verify your identity using a government-issued document.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{identity && (
						<div className="space-y-2 text-sm">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Provider</span>
								<span>
									{identity.provider
										? (providerLabels[identity.provider] ?? identity.provider)
										: "Not set"}
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Requested</span>
								<span>{formatDate(identity.requestedAt)}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Completed</span>
								<span>{formatDate(identity.completedAt)}</span>
							</div>
						</div>
					)}

					{!identity && (
						<p className="text-sm text-muted-foreground">
							No identity verification has been requested yet.
						</p>
					)}

					<Separator />

					{canRequestIdentity ? (
						<div className="space-y-3">
							<p className="text-sm font-medium">Select verification method:</p>
							<div className="flex items-end gap-3">
								<div className="flex-1 space-y-2">
									<Select
										value={identityProvider}
										onValueChange={(v) => setIdentityProvider(v ?? "")}
									>
										<SelectTrigger>
											<SelectValue placeholder="Choose provider" />
										</SelectTrigger>
										<SelectContent>
											{IDENTITY_PROVIDERS.map((p: string) => (
												<SelectItem key={p} value={p}>
													{providerLabels[p] ?? p}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<Button
									onClick={handleRequestIdentity}
									disabled={loadingIdentity || !identityProvider}
								>
									{loadingIdentity ? "Requesting..." : "Request Verification"}
								</Button>
							</div>
						</div>
					) : (
						<p className="text-sm text-muted-foreground">
							{identityStatus === "PENDING"
								? "Your identity verification is being reviewed."
								: identityStatus === "VERIFIED"
									? "Your identity has been verified."
									: "A verification request is currently active."}
						</p>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						Background Check
						{statusBadge(bgStatus)}
					</CardTitle>
					<CardDescription>
						A background check helps employers trust your candidacy.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					{bgCheck && (
						<div className="space-y-2 text-sm">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Status</span>
								<span>{bgCheck.status.replace(/_/g, " ")}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Requested</span>
								<span>{formatDate(bgCheck.requestedAt)}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Completed</span>
								<span>{formatDate(bgCheck.completedAt)}</span>
							</div>
						</div>
					)}

					{!bgCheck && (
						<p className="text-sm text-muted-foreground">
							No background check has been requested yet.
						</p>
					)}

					<Separator />

					{canRequestBg ? (
						<div className="space-y-3">
							<p className="text-sm text-muted-foreground">
								By requesting a background check, you consent to having your
								information verified by our third-party partner. This includes
								criminal records and employment history.
							</p>
							<Button onClick={handleRequestBgCheck} disabled={loadingBg}>
								{loadingBg ? "Requesting..." : "Request Background Check"}
							</Button>
						</div>
					) : (
						<p className="text-sm text-muted-foreground">
							{bgStatus === "PENDING" || bgStatus === "IN_REVIEW"
								? "Your background check is being processed."
								: bgStatus === "CLEARED"
									? "Your background check has been cleared."
									: "A background check is currently active."}
						</p>
					)}
				</CardContent>
			</Card>

			{loadingIdentity || loadingBg ? (
				<div className="space-y-4">
					<Skeleton className="h-12 w-full" />
					<Skeleton className="h-12 w-full" />
				</div>
			) : null}
		</div>
	);
}
