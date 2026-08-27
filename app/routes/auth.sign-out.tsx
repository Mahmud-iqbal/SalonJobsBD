import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/auth/sign-out")({
	component: SignOutPage,
});

function SignOutPage() {
	const navigate = useNavigate();

	useEffect(() => {
		authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					navigate({ to: "/auth/sign-in" });
				},
			},
		});
	}, [navigate]);

	return (
		<div className="flex min-h-svh items-center justify-center">
			<p className="text-muted-foreground">Signing out...</p>
		</div>
	);
}
